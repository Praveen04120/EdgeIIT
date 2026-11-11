/**
 * Canonical Student Mobile Number Normalization & Uniqueness Helpers
 * ------------------------------------------------------------------
 * Enforces EdgeIIT's global rule:
 *   ONE MOBILE NUMBER = ONE STUDENT ACCOUNT = ONE STUDENT ID
 *
 * Supported Indian mobile input formats normalize to canonical 10 digits:
 *   - "9876543210"         -> "9876543210"
 *   - "+919876543210"      -> "9876543210"
 *   - "91 98765 43210"     -> "9876543210"
 *   - "+91 98765 43210"    -> "9876543210"
 *   - "09876543210"        -> "9876543210" (trunk 0 prefix)
 *   - "(+91) 98765-43210"  -> "9876543210"
 *
 * Invalid numbers (too short/long, non-numeric text, all-zero, leading-zero after normalization,
 * or non-Indian country codes such as +44/+1) are strictly rejected.
 */

export const ADMIN_DUPLICATE_MOBILE_ERROR =
  "This mobile number is already registered with another student. Please use a different mobile number.";

export const STUDENT_DUPLICATE_MOBILE_ERROR =
  "This mobile number is already in use. Please use different mobile number or login.";

export const INVALID_MOBILE_ERROR =
  "Please enter a valid 10-digit Indian mobile number (e.g. 9876543210 or +91 98765 43210).";

export type NormalizeMobileResult =
  | {
      ok: true;
      normalized: string;
      display: string;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Normalizes a student mobile number into its canonical 10-digit Indian form.
 * Keeps the trimmed user input as `display` so UI formatting is preserved alongside
 * the canonical `normalized` key stored in `students.normalized_phone`.
 */
export function normalizeStudentMobile(rawInput: unknown): NormalizeMobileResult {
  const trimmed =
    typeof rawInput === "string"
      ? rawInput.trim()
      : rawInput === null || rawInput === undefined
        ? ""
        : String(rawInput).trim();

  if (!trimmed) {
    return {
      ok: false,
      error: INVALID_MOBILE_ERROR,
    };
  }

  // Only allow digits, whitespace, hyphens, parentheses, dots, and optional leading +
  if (!/^[+\d\s\-().]+$/.test(trimmed)) {
    return {
      ok: false,
      error: INVALID_MOBILE_ERROR,
    };
  }

  const plusCount = (trimmed.match(/\+/g) || []).length;
  if (plusCount > 1) {
    return {
      ok: false,
      error: INVALID_MOBILE_ERROR,
    };
  }

  const plusIdx = trimmed.indexOf("+");
  if (plusIdx > 0) {
    // Allow leading formatting like "(+91) 9876543210", but reject digits before '+'
    const beforePlus = trimmed.slice(0, plusIdx);
    if (!/^[\s(]+$/.test(beforePlus)) {
      return {
        ok: false,
        error: INVALID_MOBILE_ERROR,
      };
    }
  }

  const digits = trimmed.replace(/\D/g, "");
  let canonical = "";

  if (plusIdx !== -1) {
    // Explicit international '+' prefix: require Indian +91 followed by 10 digits.
    // Do NOT silently truncate other international formats (+1, +44, etc.).
    if (digits.length === 12 && digits.startsWith("91")) {
      canonical = digits.slice(2);
    } else {
      return {
        ok: false,
        error: INVALID_MOBILE_ERROR,
      };
    }
  } else if (digits.length === 10) {
    canonical = digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    canonical = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    canonical = digits.slice(2);
  } else {
    return {
      ok: false,
      error: INVALID_MOBILE_ERROR,
    };
  }

  // Canonical Indian mobile must be 10 digits and cannot start with 0 (catches 0000000000 and 0-prefixed partial inputs)
  if (!/^[1-9]\d{9}$/.test(canonical)) {
    return {
      ok: false,
      error: INVALID_MOBILE_ERROR,
    };
  }

  return {
    ok: true,
    normalized: canonical,
    display: trimmed,
  };
}

/**
 * Returns a list of legacy/canonical lookup values for backward compatibility when querying `phone`.
 */
export function buildPhoneLookupVariants(normalized10: string): string[] {
  const clean = normalized10.replace(/\D/g, "");
  if (clean.length !== 10) return clean ? [clean] : [];
  return Array.from(new Set([clean, `+91${clean}`, `91${clean}`, `0${clean}`]));
}

/**
 * Builds a PostgREST `.or(...)` filter matching `normalized_phone` (canonical) as well as legacy `phone` variants.
 */
export function buildPhoneOrFilter(normalized10: string): string {
  const clean = normalized10.replace(/\D/g, "");
  return [
    `normalized_phone.eq.${clean}`,
    `phone.eq.${clean}`,
    `phone.eq.+91${clean}`,
    `phone.eq.91${clean}`,
    `phone.eq.0${clean}`,
  ].join(",");
}

/**
 * Inspects a Supabase / PostgreSQL error object to determine if it is a unique violation (23505)
 * on the student's mobile number (`normalized_phone` / `phone`).
 */
export function isUniqueMobileViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string; details?: string; constraint?: string };
  const code = String(e.code || "");
  const combined = `${e.message || ""} ${e.details || ""} ${e.constraint || ""}`.toLowerCase();

  const isUniqueCode =
    code === "23505" || combined.includes("duplicate key value violates unique constraint");
  if (!isUniqueCode) return false;

  return (
    combined.includes("normalized_phone") ||
    combined.includes("students_normalized_phone") ||
    (combined.includes("phone") && !combined.includes("email"))
  );
}

/**
 * Inspects a Supabase / PostgreSQL error object to determine if it is a unique violation (23505)
 * on the student's email address (`email`).
 */
export function isUniqueEmailViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string; details?: string; constraint?: string };
  const code = String(e.code || "");
  const combined = `${e.message || ""} ${e.details || ""} ${e.constraint || ""}`.toLowerCase();

  const isUniqueCode =
    code === "23505" || combined.includes("duplicate key value violates unique constraint");
  if (!isUniqueCode) return false;

  return combined.includes("email") || combined.includes("students_email");
}

/**
 * Inspects a Supabase / PostgreSQL error object to determine if it is a sequential `student_id`
 * primary/unique key collision (`students_student_id_key`) triggered during concurrent inserts.
 */
export function isUniqueStudentIdViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  if (isUniqueMobileViolation(err) || isUniqueEmailViolation(err)) return false;

  const e = err as { code?: string; message?: string; details?: string; constraint?: string };
  const code = String(e.code || "");
  const combined = `${e.message || ""} ${e.details || ""} ${e.constraint || ""}`.toLowerCase();

  const isUniqueCode =
    code === "23505" || combined.includes("duplicate key value violates unique constraint");
  if (!isUniqueCode) return false;

  return combined.includes("student_id") || combined.includes("students_student_id");
}

