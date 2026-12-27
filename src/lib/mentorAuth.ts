import crypto from "crypto";
import { NextRequest } from "next/server";
import { getSupabaseServerClient } from "./supabaseServer";
import { getAllMentors, Mentor } from "./mentors";
import { getMentorGateStatus } from "./securityCredentials";

export const MENTOR_COOKIE_NAME = "edgeiit_mentor_session";
export const MENTOR_SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

// In-memory brute-force rate limiter for mentor login
interface RateLimitRecord {
  attempts: number;
  lastAttempt: number;
  lockedUntil: number;
}

const mentorRateLimitMap = new Map<string, RateLimitRecord>();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

export function checkMentorRateLimit(ip: string): { allowed: boolean; waitSeconds?: number } {
  const now = Date.now();
  const record = mentorRateLimitMap.get(ip);
  if (!record) return { allowed: true };
  if (record.lockedUntil > now) {
    return { allowed: false, waitSeconds: Math.ceil((record.lockedUntil - now) / 1000) };
  }
  return { allowed: true };
}

export function recordMentorFailedAttempt(ip: string): { attempts: number; isLocked: boolean; waitSeconds?: number } {
  const now = Date.now();
  const record = mentorRateLimitMap.get(ip) || { attempts: 0, lastAttempt: now, lockedUntil: 0 };
  record.attempts += 1;
  record.lastAttempt = now;
  if (record.attempts >= MAX_FAILED_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_DURATION_MS;
    mentorRateLimitMap.set(ip, record);
    return { attempts: record.attempts, isLocked: true, waitSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000) };
  }
  mentorRateLimitMap.set(ip, record);
  return { attempts: record.attempts, isLocked: false };
}

export function resetMentorRateLimit(ip: string): void {
  mentorRateLimitMap.delete(ip);
}

function getMentorSigningSecret(): string {
  return (
    process.env.MENTOR_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "edgeiit_mentor_session_secret_2026_secure"
  );
}

/**
 * Generates a secure readable temporary password for a mentor account.
 * Format: e.g. "Mnt#9kR4!pL"
 */
export function generateSecureMentorPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const special = "!@#$%&*";
  const allChars = upper + lower + digits + special;

  const chars = [
    upper[crypto.randomInt(0, upper.length)],
    lower[crypto.randomInt(0, lower.length)],
    digits[crypto.randomInt(0, digits.length)],
    special[crypto.randomInt(0, special.length)],
  ];
  for (let i = chars.length; i < length; i++) {
    chars.push(allChars[crypto.randomInt(0, allChars.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

/**
 * Generates a unique Mentor ID in format MNT-YYYY-XXXX (completely distinct from EDGE-YYYY-XXXX).
 */
export function generateUniqueMentorCode(existingMentors: Mentor[]): string {
  const year = new Date().getFullYear();
  const prefix = `MNT-${year}-`;
  let maxSeq = 0;

  for (const m of existingMentors) {
    if (m.mentor_code && m.mentor_code.startsWith(prefix)) {
      const seq = parseInt(m.mentor_code.replace(prefix, ""), 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  const existingCodes = new Set(existingMentors.map((m) => (m.mentor_code || "").toUpperCase()));
  let candidateSeq = maxSeq + 1;
  while (true) {
    const candidate = `${prefix}${String(candidateSeq).padStart(4, "0")}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
    candidateSeq += 1;
  }
}

export function hashMentorPassword(plaintext: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(plaintext, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

export function verifyMentorPassword(candidate: string, storedHash: string): boolean {
  if (!candidate || !storedHash || !storedHash.includes(":")) return false;
  const [salt, hash] = storedHash.split(":");
  if (!salt || !hash) return false;
  try {
    const candidateKey = crypto.scryptSync(candidate, salt, 64);
    const storedBuf = Buffer.from(hash, "hex");
    if (candidateKey.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(candidateKey, storedBuf);
  } catch {
    return false;
  }
}

export interface MentorSessionPayload {
  role: "mentor";
  mentorId: string;
  mentorCode: string;
  name: string;
  ver: number;
  gateVer: number;
  iat: number;
  exp: number;
  nonce: string;
}

export function createMentorSessionToken(params: {
  mentorId: string;
  mentorCode: string;
  name: string;
  sessionVersion: number;
  gateVersion: number;
}): string {
  const secret = getMentorSigningSecret();
  const now = Date.now();
  const payload: MentorSessionPayload = {
    role: "mentor",
    mentorId: params.mentorId,
    mentorCode: params.mentorCode,
    name: params.name,
    ver: params.sessionVersion,
    gateVer: params.gateVersion,
    iat: now,
    exp: now + MENTOR_SESSION_MAX_AGE_SECONDS * 1000,
    nonce: crypto.randomBytes(16).toString("hex"),
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payloadBase64).digest("base64url");
  return `${payloadBase64}.${signature}`;
}

export function verifyMentorSessionToken(token?: string | null): {
  valid: boolean;
  payload?: MentorSessionPayload;
} {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [payloadBase64, signature] = parts;
  const secret = getMentorSigningSecret();
  const expectedSig = crypto.createHmac("sha256", secret).update(payloadBase64).digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf-8"));
    if (!payload || payload.role !== "mentor" || typeof payload.exp !== "number") {
      return { valid: false };
    }
    if (Date.now() > payload.exp) {
      return { valid: false };
    }
    if (!payload.mentorId || !payload.mentorCode) {
      return { valid: false };
    }
    return { valid: true, payload: payload as MentorSessionPayload };
  } catch {
    return { valid: false };
  }
}

export function formatMentorCredentialsText(params: {
  name: string;
  college: string;
  mentorCode: string;
  temporaryPassword: string;
}): string {
  return [
    "EdgeIIT Mentor Portal",
    "Mentor Portal Link: https://edgeiit.in/AB/BC/CD/mentor",
    `Mentor Name: ${params.name}`,
    `College: ${params.college}`,
    `Mentor ID: ${params.mentorCode}`,
    `Temporary Password: ${params.temporaryPassword}`,
  ].join("\n");
}

/**
 * Authoritative server-side mentor session check:
 * verifies HMAC token, expiry, active mentor account, session_version, and optional gate version.
 */
export async function getAuthenticatedMentor(
  requestOrToken: NextRequest | string | null | undefined
): Promise<Omit<Mentor, "password_hash"> | null> {
  let token: string | null | undefined = null;
  if (typeof requestOrToken === "string") {
    token = requestOrToken;
  } else if (requestOrToken && typeof requestOrToken === "object" && "cookies" in requestOrToken) {
    token = requestOrToken.cookies.get(MENTOR_COOKIE_NAME)?.value;
  }

  const verified = verifyMentorSessionToken(token);
  if (!verified.valid || !verified.payload) return null;

  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  try {
    const [mentors, gateStatus] = await Promise.all([
      getAllMentors(supabase),
      getMentorGateStatus(supabase),
    ]);

    const mentor = mentors.find((m) => m.id === verified.payload!.mentorId);
    if (!mentor || !mentor.is_active) {
      return null;
    }

    const currentVersion = mentor.session_version ?? 1;
    if ((verified.payload.ver ?? 1) !== currentVersion) {
      return null;
    }

    if (gateStatus.enabled && (verified.payload.gateVer ?? 0) !== gateStatus.sessionVersion) {
      return null;
    }

    const { password_hash: _stripped, ...safeMentor } = mentor;
    return safeMentor;
  } catch {
    return null;
  }
}
