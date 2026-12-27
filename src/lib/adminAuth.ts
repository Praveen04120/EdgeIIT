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

export type AdminRole = "super_admin" | "test_manager";

export interface AdminSessionPayload {
  role: AdminRole;
  ver?: number;
  iat: number;
  exp: number;
  nonce: string;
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
 * Verify candidate password against server-side credentials using timing-safe comparison.
 * Authenticates either:
 * - Super Admin via ADMIN_PASSWORD -> role: 'super_admin'
 * - Test Manager via TEST_MANAGER_ACCESS_SECRET -> role: 'test_manager'
 */
export function verifyAdminPasswordAndRole(candidatePassword: string): {
  valid: boolean;
  role?: AdminRole;
} {
  if (!candidatePassword || typeof candidatePassword !== "string") {
    return { valid: false };
  }

  const superAdminPassword = process.env.ADMIN_PASSWORD;
  const testManagerPassword = process.env.TEST_MANAGER_ACCESS_SECRET;

  const candidateHash = crypto.createHash("sha256").update(candidatePassword).digest();

  // 1. Check Super Admin credentials
  if (superAdminPassword) {
    const superAdminHash = crypto.createHash("sha256").update(superAdminPassword).digest();
    try {
      if (crypto.timingSafeEqual(candidateHash, superAdminHash)) {
        return { valid: true, role: "super_admin" };
      }
    } catch {
      // ignore length mismatch
    }
  }

  // 2. Check Test Manager credentials
  if (testManagerPassword) {
    const testManagerHash = crypto.createHash("sha256").update(testManagerPassword).digest();
    try {
      if (crypto.timingSafeEqual(candidateHash, testManagerHash)) {
        return { valid: true, role: "test_manager" };
      }
    } catch {
      // ignore length mismatch
    }
  }

  return { valid: false };
}

/**
 * Verify password against server-side ADMIN_PASSWORD or TEST_MANAGER_ACCESS_SECRET
 */
export function verifyAdminPassword(candidatePassword: string): boolean {
  return verifyAdminPasswordAndRole(candidatePassword).valid;
}

/**
 * Generate a cryptographically signed HMAC token for the admin session with specific role & session version
 */
export function createAdminSessionToken(role: AdminRole = "super_admin", sessionVersion = 1): string {
  const secret = getSigningSecret();
  const now = Date.now();
  const payload: AdminSessionPayload = {
    role,
    ver: sessionVersion,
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
 * Extract and verify admin session details from token
 */
export function getAdminSession(token?: string | null): {
  valid: boolean;
  role?: AdminRole;
  ver?: number;
} {
  if (!token || typeof token !== "string") {
    return { valid: false };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false };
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
    return { valid: false };
  }

  if (!crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)) {
    return { valid: false };
  }

  // Verify expiry and extract role
  try {
    const payloadJson = Buffer.from(payloadBase64, "base64url").toString("utf-8");
    const payload = JSON.parse(payloadJson);
    if (!payload || typeof payload.exp !== "number") {
      return { valid: false };
    }
    if (Date.now() > payload.exp) {
      return { valid: false }; // Expired
    }

    const rawRole = payload.role;
    let role: AdminRole = "super_admin";
    if (rawRole === "test_manager") {
      role = "test_manager";
    } else if (rawRole === "super_admin" || rawRole === "admin") {
      role = "super_admin";
    } else {
      return { valid: false };
    }

    return {
      valid: true,
      role,
      ver: typeof payload.ver === "number" && Number.isFinite(payload.ver) ? Math.floor(payload.ver) : 1,
    };
  } catch {
    return { valid: false };
  }
}

/**
 * Verify whether an admin session token is valid and unexpired (any role)
 */
export function verifyAdminSessionToken(token?: string | null): boolean {
  return getAdminSession(token).valid;
}

/**
 * Check if the session belongs specifically to super_admin
 */
export function isSuperAdmin(token?: string | null): boolean {
  const session = getAdminSession(token);
  return session.valid && session.role === "super_admin";
}

/**
 * Check if the session belongs to either test_manager or super_admin
 */
export function isTestManagerOrAdmin(token?: string | null): boolean {
  const session = getAdminSession(token);
  return session.valid && (session.role === "super_admin" || session.role === "test_manager");
}
