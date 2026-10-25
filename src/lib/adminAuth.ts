import crypto from "crypto";

export const ADMIN_COOKIE_NAME = "edgeiit_admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

// Rate limiter: in-memory state tracking IP address attempts
interface RateLimitRecord {
  attempts: number;
  lastAttempt: number;
  lockedUntil: number;
}

const rateLimitMap = new Map<string, RateLimitRecord>();

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes lockout after 5 consecutive failures

function cleanExpiredRateLimits() {
  const now = Date.now();
  for (const [ip, record] of rateLimitMap.entries()) {
    if (record.lockedUntil < now && now - record.lastAttempt > LOCKOUT_DURATION_MS) {
      rateLimitMap.delete(ip);
    }
  }
}

/**
 * Check if the given client IP is currently rate-limited
 */
export function checkRateLimit(ip: string): { allowed: boolean; waitSeconds?: number } {
  cleanExpiredRateLimits();
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record) {
    return { allowed: true };
  }

  if (record.lockedUntil > now) {
    const waitSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return { allowed: false, waitSeconds };
  }

  return { allowed: true };
}

/**
 * Record a failed password attempt and apply lockout/progressive delay if threshold reached
 */
export function recordFailedAttempt(ip: string): { attempts: number; isLocked: boolean; waitSeconds?: number } {
  const now = Date.now();
  const record = rateLimitMap.get(ip) || { attempts: 0, lastAttempt: now, lockedUntil: 0 };

  record.attempts += 1;
  record.lastAttempt = now;

  if (record.attempts >= MAX_FAILED_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_DURATION_MS;
    rateLimitMap.set(ip, record);
    return {
      attempts: record.attempts,
      isLocked: true,
      waitSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
    };
  }

  rateLimitMap.set(ip, record);
  return { attempts: record.attempts, isLocked: false };
}

/**
 * Reset rate limit counter on successful login
 */
export function resetRateLimit(ip: string): void {
  rateLimitMap.delete(ip);
}

/**
 * Get the secret key used for HMAC signing of sessions
 */
function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "edgeiit_admin_fallback_secret_key_production_grade_2026"
  );
}

/**
 * Verify password against server-side ADMIN_PASSWORD using timing-safe comparison
 */
export function verifyAdminPassword(candidatePassword: string): boolean {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword || typeof candidatePassword !== "string") {
    return false;
  }

  // Create SHA-256 hashes of both strings to ensure identical buffer lengths for timingSafeEqual
  const candidateHash = crypto.createHash("sha256").update(candidatePassword).digest();
  const configuredHash = crypto.createHash("sha256").update(configuredPassword).digest();

  try {
    return crypto.timingSafeEqual(candidateHash, configuredHash);
  } catch {
    return false;
  }
}

/**
 * Generate a cryptographically signed HMAC token for the admin session
 */
export function createAdminSessionToken(): string {
  const secret = getSigningSecret();
  const now = Date.now();
  const payload = {
    role: "admin",
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS * 1000,
    nonce: crypto.randomBytes(16).toString("hex"),
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payloadBase64);
  const signature = hmac.digest("base64url");

  return `${payloadBase64}.${signature}`;
}

/**
 * Verify whether an admin session token is valid and unexpired
 */
export function verifyAdminSessionToken(token?: string | null): boolean {
  if (!token || typeof token !== "string") {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [payloadBase64, signature] = parts;
  const secret = getSigningSecret();

  // Verify HMAC signature using timing-safe comparison
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payloadBase64);
  const expectedSignature = hmac.digest("base64url");

  const sigBuffer = Buffer.from(signature);
  const expectedSigBuffer = Buffer.from(expectedSignature);

  if (sigBuffer.length !== expectedSigBuffer.length) {
    return false;
  }

  if (!crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)) {
    return false;
  }

  // Verify expiry
  try {
    const payloadJson = Buffer.from(payloadBase64, "base64url").toString("utf-8");
    const payload = JSON.parse(payloadJson);
    if (!payload || payload.role !== "admin" || typeof payload.exp !== "number") {
      return false;
    }
    if (Date.now() > payload.exp) {
      return false; // Expired
    }
    return true;
  } catch {
    return false;
  }
}
