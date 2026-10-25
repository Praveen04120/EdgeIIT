import crypto from "crypto";
import { getSupabaseServerClient } from "./supabaseServer";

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

  // Guarantee at least one of each required character class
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
    // Fallback random 4-digit if DB not connected
    const rand = crypto.randomInt(1000, 9999);
    return `${prefix}${rand}`;
  }

  try {
    // Find highest student_id starting with prefix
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
