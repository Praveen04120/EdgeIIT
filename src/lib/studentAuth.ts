import crypto from "crypto";
import { NextRequest } from "next/server";
import { getSupabaseServerClient } from "./supabaseServer";
import { isUniqueStudentIdViolation } from "./phone";
import { getStudentSessionVersion, isPaymentStatusSuspending, normalizePaymentStatus } from "./studentAdminMeta";

export const STUDENT_COOKIE_NAME = "edgeiit_student_session";
export const STUDENT_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

// In-memory rate limiter for student login
interface RateLimitRecord {
  attempts: number;
  lastAttempt: number;
  lockedUntil: number;
}

const studentRateLimitMap = new Map<string, RateLimitRecord>();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export function checkStudentRateLimit(ip: string): { allowed: boolean; waitSeconds?: number } {
  const now = Date.now();
  const record = studentRateLimitMap.get(ip);
  if (!record) return { allowed: true };

  if (record.lockedUntil > now) {
    return {
      allowed: false,
      waitSeconds: Math.ceil((record.lockedUntil - now) / 1000),
    };
  }
  return { allowed: true };
}

export function recordStudentFailedAttempt(ip: string): { attempts: number; isLocked: boolean; waitSeconds?: number } {
  const now = Date.now();
  const record = studentRateLimitMap.get(ip) || { attempts: 0, lastAttempt: now, lockedUntil: 0 };
  record.attempts += 1;
  record.lastAttempt = now;

  if (record.attempts >= MAX_FAILED_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_DURATION_MS;
    studentRateLimitMap.set(ip, record);
    return {
      attempts: record.attempts,
      isLocked: true,
      waitSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
    };
  }

  studentRateLimitMap.set(ip, record);
  return { attempts: record.attempts, isLocked: false };
}

export function resetStudentRateLimit(ip: string): void {
  studentRateLimitMap.delete(ip);
}

function getStudentSigningSecret(): string {
  return (
    process.env.STUDENT_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "edgeiit_student_session_secret_2026_secure"
  );
}

/**
 * Generate a cryptographically secure, readable temporary password
 * for initial student enrollment. Format: e.g. "Edg#7xK9!mQ"
 */
export function generateSecureTempPassword(length = 10): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const special = "!@#$%&*";
  const allChars = upper + lower + digits + special;

  const passwordArr = [
    upper[crypto.randomInt(0, upper.length)],
    lower[crypto.randomInt(0, lower.length)],
    digits[crypto.randomInt(0, digits.length)],
    special[crypto.randomInt(0, special.length)],
  ];

  for (let i = passwordArr.length; i < length; i++) {
    passwordArr.push(allChars[crypto.randomInt(0, allChars.length)]);
  }

  // Shuffle using Fisher-Yates
  for (let i = passwordArr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [passwordArr[i], passwordArr[j]] = [passwordArr[j], passwordArr[i]];
  }

  return passwordArr.join("");
}

/**
 * Securely hash a student password using Node.js scrypt with a unique cryptographically random salt.
 * Result format: "salt:derivedHash"
 */
export function hashStudentPassword(plaintext: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(plaintext, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Verify student password hash against plaintext candidate using timing-safe comparison.
 */
export function verifyStudentPassword(candidate: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, hash] = storedHash.split(":");
  const candidateDerivedKey = crypto.scryptSync(candidate, salt, 64);
  const storedKeyBuffer = Buffer.from(hash, "hex");

  if (candidateDerivedKey.length !== storedKeyBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(candidateDerivedKey, storedKeyBuffer);
}

/**
 * Generate a unique, readable Student ID in format: EDGE-YYYY-XXXX (e.g. EDGE-2026-0001)
 * Queries Supabase to prevent collisions and automatically increments sequence.
 */
export async function generateUniqueStudentId(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `EDGE-${year}-`;

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    const rand = crypto.randomInt(1000, 9999);
    return `${prefix}${rand}`;
  }

  try {
    const { data, error } = await supabase
      .from("students")
      .select("student_id")
      .like("student_id", `${prefix}%`)
      .order("student_id", { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      return `${prefix}0001`;
    }

    const latestId = data[0].student_id;
    const seqStr = latestId.replace(prefix, "");
    const seqNum = parseInt(seqStr, 10);

    if (isNaN(seqNum)) {
      const rand = crypto.randomInt(1000, 9999);
      return `${prefix}${rand}`;
    }

    const nextSeq = (seqNum + 1).toString().padStart(4, "0");
    return `${prefix}${nextSeq}`;
  } catch {
    const rand = crypto.randomInt(1000, 9999);
    return `${prefix}${rand}`;
  }
}

/**
 * Inserts a new student record with automatic retry when concurrent requests allocate
 * the same sequential `student_id`. Ensures DB-level unique constraints on other columns
 * (such as `normalized_phone` or `email`) are still evaluated directly instead of masked
 * by an ephemeral `students_student_id_key` race collision.
 */
export async function insertStudentWithIdRetry<T = Record<string, unknown>>(
  supabase: NonNullable<ReturnType<typeof getSupabaseServerClient>>,
  buildPayload: (studentId: string) => Record<string, unknown>,
  selectColumns = "id, student_id, full_name, email",
  maxAttempts = 6
): Promise<{
  data: T | null;
  error: { code?: string; message?: string; details?: string; constraint?: string } | null;
  studentId: string;
}> {
  let lastError: { code?: string; message?: string; details?: string; constraint?: string } | null = null;
  let lastStudentId = "";

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 15 + crypto.randomInt(0, 35)));
    }

    const studentId = await generateUniqueStudentId();
    lastStudentId = studentId;
    const row = buildPayload(studentId);

    const { data, error } = await supabase
      .from("students")
      .insert(row)
      .select(selectColumns)
      .single();

    if (!error && data) {
      return { data: data as T, error: null, studentId };
    }

    lastError = error;
    if (!isUniqueStudentIdViolation(error)) {
      return { data: null, error, studentId };
    }
  }

  return { data: null, error: lastError, studentId: lastStudentId };
}

/**
 * Generate a signed HMAC session token for authenticated student
 */
export function createStudentSessionToken(student: {
  id: string;
  student_id: string;
  full_name: string;
  isImpersonated?: boolean;
  supportMode?: "admin" | "mentor";
  sessionVersion?: number;
}): string {
  const secret = getStudentSigningSecret();
  const now = Date.now();
  const isImpersonated = Boolean(student.isImpersonated);
  const supportMode = isImpersonated ? student.supportMode || "admin" : undefined;
  const payload = {
    role: "student",
    studentDbId: student.id,
    studentId: student.student_id,
    fullName: student.full_name,
    isImpersonated,
    ...(supportMode ? { supportMode } : {}),
    ver: typeof student.sessionVersion === "number" && student.sessionVersion >= 1 ? Math.floor(student.sessionVersion) : 1,
    iat: now,
    exp: isImpersonated
      ? now + 60 * 60 * 1000 // 1 hour for support session
      : now + STUDENT_SESSION_MAX_AGE_SECONDS * 1000,
    nonce: crypto.randomBytes(16).toString("hex"),
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payloadBase64);
  const signature = hmac.digest("base64url");

  return `${payloadBase64}.${signature}`;
}

/**
 * Verify whether a student session token is valid and unexpired
 */
export function verifyStudentSessionToken(token?: string | null): {
  isValid: boolean;
  studentDbId?: string;
  studentId?: string;
  fullName?: string;
  isImpersonated?: boolean;
  supportMode?: "admin" | "mentor";
  ver?: number;
} {
  if (!token || typeof token !== "string") {
    return { isValid: false };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { isValid: false };
  }

  const [payloadBase64, signature] = parts;
  const secret = getStudentSigningSecret();

  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payloadBase64);
  const expectedSignature = hmac.digest("base64url");

  const sigBuffer = Buffer.from(signature);
  const expectedSigBuffer = Buffer.from(expectedSignature);

  if (sigBuffer.length !== expectedSigBuffer.length) {
    return { isValid: false };
  }

  if (!crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)) {
    return { isValid: false };
  }

  try {
    const payloadJson = Buffer.from(payloadBase64, "base64url").toString("utf-8");
    const payload = JSON.parse(payloadJson);
    if (!payload || payload.role !== "student" || typeof payload.exp !== "number") {
      return { isValid: false };
    }
    if (Date.now() > payload.exp) {
      return { isValid: false }; // Expired
    }
    const isImpersonated = Boolean(payload.isImpersonated);
    const supportMode: "admin" | "mentor" | undefined = isImpersonated
      ? payload.supportMode === "mentor"
        ? "mentor"
        : "admin"
      : undefined;
    return {
      isValid: true,
      studentDbId: payload.studentDbId,
      studentId: payload.studentId,
      fullName: payload.fullName,
      isImpersonated,
      ...(supportMode ? { supportMode } : {}),
      ver: typeof payload.ver === "number" && Number.isFinite(payload.ver) ? Math.floor(payload.ver) : 1,
    };
  } catch {
    return { isValid: false };
  }
}

/**
 * Payload interface for post-payment registration tokens
 */
export interface RegistrationTokenPayload {
  orderId: string;
  paymentId: string;
  courseId: string;
  courseName: string;
  batchName: string;
  examCategory: string;
  customerEmail?: string;
  customerPhone?: string;
  amountPaise: number;
}

/**
 * Generate a cryptographically signed registration token after verified payment.
 * Valid for 24 hours to allow customer to complete registration or resume if closed.
 */
export function createRegistrationToken(data: RegistrationTokenPayload): string {
  const secret = getStudentSigningSecret();
  const now = Date.now();
  const payload = {
    ...data,
    role: "registration_intent",
    iat: now,
    exp: now + 24 * 60 * 60 * 1000, // 24 hours validity
    nonce: crypto.randomBytes(16).toString("hex"),
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payloadBase64).digest("base64url");
  return `${payloadBase64}.${signature}`;
}

/**
 * Verify post-payment registration token using timing-safe comparison.
 */
export function verifyRegistrationToken(token?: string | null): {
  isValid: boolean;
  payload?: RegistrationTokenPayload;
} {
  if (!token || typeof token !== "string") return { isValid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { isValid: false };
  const [payloadBase64, signature] = parts;
  const secret = getStudentSigningSecret();

  const expectedSignature = crypto.createHmac("sha256", secret).update(payloadBase64).digest("base64url");
  const sigBuffer = Buffer.from(signature);
  const expectedSigBuffer = Buffer.from(expectedSignature);

  if (sigBuffer.length !== expectedSigBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)) {
    return { isValid: false };
  }

  try {
    const json = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf-8"));
    if (json.role !== "registration_intent" || typeof json.exp !== "number" || Date.now() > json.exp) {
      return { isValid: false };
    }
    return {
      isValid: true,
      payload: {
        orderId: json.orderId,
        paymentId: json.paymentId,
        courseId: json.courseId,
        courseName: json.courseName,
        batchName: json.batchName,
        examCategory: json.examCategory,
        customerEmail: json.customerEmail,
        customerPhone: json.customerPhone,
        amountPaise: json.amountPaise,
      },
    };
  } catch {
    return { isValid: false };
  }
}

// In-memory replay guard for single-use admin impersonation nonces
const consumedImpersonationNonces = new Set<string>();

/**
 * Generate a short-lived (5 min), single-use signed impersonation handoff token
 */
export function createImpersonationToken(params: {
  studentDbId: string;
  studentId: string;
  fullName: string;
  adminIp?: string;
}): string {
  const secret = getStudentSigningSecret();
  const now = Date.now();
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = {
    role: "impersonation_handoff",
    studentDbId: params.studentDbId,
    studentId: params.studentId,
    fullName: params.fullName,
    adminIp: params.adminIp || "unknown",
    iat: now,
    exp: now + 5 * 60 * 1000, // 5 minutes single-use
    nonce,
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payloadBase64).digest("base64url");
  return `${payloadBase64}.${signature}`;
}

/**
 * Verify and consume single-use impersonation token with anti-replay guard
 */
export function verifyAndConsumeImpersonationToken(token?: string | null): {
  isValid: boolean;
  studentDbId?: string;
  studentId?: string;
  fullName?: string;
} {
  if (!token || typeof token !== "string") return { isValid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { isValid: false };
  const [payloadBase64, signature] = parts;
  const secret = getStudentSigningSecret();

  const expectedSignature = crypto.createHmac("sha256", secret).update(payloadBase64).digest("base64url");
  const sigBuffer = Buffer.from(signature);
  const expectedSigBuffer = Buffer.from(expectedSignature);

  if (sigBuffer.length !== expectedSigBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)) {
    return { isValid: false };
  }

  try {
    const json = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf-8"));
    if (json.role !== "impersonation_handoff" || typeof json.exp !== "number" || Date.now() > json.exp) {
      return { isValid: false };
    }
    if (consumedImpersonationNonces.has(json.nonce)) {
      return { isValid: false }; // Replay blocked
    }
    consumedImpersonationNonces.add(json.nonce);
    return {
      isValid: true,
      studentDbId: json.studentDbId,
      studentId: json.studentId,
      fullName: json.fullName,
    };
  } catch {
    return { isValid: false };
  }
}

export interface AuthenticatedStudentData {
  id: string;
  student_id: string;
  full_name: string;
  email: string;
  phone: string;
  isImpersonated?: boolean;
  supportMode?: "admin" | "mentor";
  target_exam: string;
  target_year: string;
  is_active: boolean;
  enrollment?: {
    id: string;
    course_id: string;
    batch_id: string;
    status: string;
    payment_status: string;
    courses?: {
      id: string;
      code: string;
      name: string;
      exam_category: string;
    };
    batches?: {
      id: string;
      name: string;
      academic_year: string;
      calendly_link?: string;
      is_active: boolean;
    };
  };
}

/**
 * Server-side helper to verify request cookie and retrieve authenticated student
 * with full authorization check (verifies student is active and not suspended).
 */
export async function getAuthenticatedStudent(
  requestOrToken: NextRequest | string | null | undefined
): Promise<AuthenticatedStudentData | null> {
  let token: string | null | undefined = null;

  if (typeof requestOrToken === "string") {
    token = requestOrToken;
  } else if (requestOrToken && typeof requestOrToken === "object" && "cookies" in requestOrToken) {
    token = requestOrToken.cookies.get(STUDENT_COOKIE_NAME)?.value;
  }

  const { isValid, studentDbId, isImpersonated, supportMode, ver } = verifyStudentSessionToken(token);
  if (!isValid || !studentDbId) return null;

  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  try {
    const [{ data: student, error }, currentSessionVersion] = await Promise.all([
      supabase
        .from("students")
        .select(
          `
          id,
          student_id,
          full_name,
          email,
          phone,
          target_exam,
          target_year,
          is_active,
          student_enrollments (
            id,
            batch_id,
            status,
            payment_status,
            created_at,
            batches (
              id,
              name,
              academic_year,
              calendly_link,
              is_active,
              courses (
                id,
                code,
                name,
                exam_category
              )
            )
          )
        `
        )
        .eq("id", studentDbId)
        .single(),
      getStudentSessionVersion(supabase, studentDbId),
    ]);

    if (error || !student || !student.is_active) {
      return null;
    }

    // Revoke stale sessions created prior to suspension / payment-status lockout
    if ((ver ?? 1) !== currentSessionVersion) {
      return null;
    }

    // Attach active enrollment: prioritize the most recently enrolled active batch
    const rawEnrollments = ((student.student_enrollments as any[]) || []).slice();
    const sortedEnrollments = rawEnrollments.sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return timeB - timeA;
    });

    const activeEnrollment =
      sortedEnrollments.find((e) => e.status === "active") || sortedEnrollments[0];

    // Enforce server-side payment status access rules (Pending & Refund suspend access)
    if (activeEnrollment) {
      const normPay = normalizePaymentStatus(activeEnrollment.payment_status);
      if (isPaymentStatusSuspending(normPay)) {
        return null;
      }
    }

    return {
      id: student.id,
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      phone: student.phone,
      isImpersonated: Boolean(isImpersonated),
      ...(supportMode ? { supportMode } : {}),
      target_exam: student.target_exam,
      target_year: student.target_year,
      is_active: student.is_active,
      enrollment: activeEnrollment,
    };
  } catch {
    return null;
  }
}
