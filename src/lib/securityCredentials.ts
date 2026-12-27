import crypto from "crypto";
import { SupabaseClient } from "@supabase/supabase-js";

export type ManagedAuthKey = "super_admin" | "test_manager" | "mentor_portal_gate";

export interface StoredAuthConfig {
  key: ManagedAuthKey;
  password_hash: string | null;
  session_version: number;
  gate_enabled?: boolean;
  updated_at: string;
}

const AUDIT_ENTITY_TYPE = "system_auth_config";
const CACHE_TTL_MS = 10_000; // 10s read cache; invalidated immediately on write

const configCache = new Map<string, { value: StoredAuthConfig | null; expiresAt: number }>();

function cacheKey(key: ManagedAuthKey): string {
  return key;
}

export function invalidateAuthConfigCache(key?: ManagedAuthKey): void {
  if (key) {
    configCache.delete(cacheKey(key));
  } else {
    configCache.clear();
  }
}

export function hashSecretPassword(plaintext: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(plaintext, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

export function verifySecretPassword(candidate: string, storedHash: string): boolean {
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

export function validateNewPasswordPolicy(password: string): { ok: boolean; error?: string } {
  const clean = typeof password === "string" ? password.trim() : "";
  if (clean.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters long." };
  }
  if (clean.length > 128) {
    return { ok: false, error: "Password must not exceed 128 characters." };
  }
  return { ok: true };
}

export async function getStoredAuthConfig(
  supabase: SupabaseClient,
  key: ManagedAuthKey,
  forceRefresh = false
): Promise<StoredAuthConfig | null> {
  const cached = configCache.get(cacheKey(key));
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached.value;
  }

  try {
    const { data, error } = await supabase
      .from("admin_audit_logs")
      .select("details, created_at")
      .eq("entity_type", AUDIT_ENTITY_TYPE)
      .eq("entity_id", key)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data || !data.details) {
      configCache.set(cacheKey(key), { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    const d = data.details as Record<string, unknown>;
    const parsed: StoredAuthConfig = {
      key,
      password_hash: typeof d.password_hash === "string" && d.password_hash ? d.password_hash : null,
      session_version:
        typeof d.session_version === "number" && Number.isFinite(d.session_version) && d.session_version >= 1
          ? Math.floor(d.session_version)
          : 1,
      gate_enabled: typeof d.gate_enabled === "boolean" ? d.gate_enabled : false,
      updated_at: typeof d.updated_at === "string" ? d.updated_at : data.created_at,
    };

    configCache.set(cacheKey(key), { value: parsed, expiresAt: Date.now() + CACHE_TTL_MS });
    return parsed;
  } catch {
    return null;
  }
}

export async function getRoleSessionVersion(
  supabase: SupabaseClient,
  key: ManagedAuthKey,
  forceRefresh = false
): Promise<number> {
  const cfg = await getStoredAuthConfig(supabase, key, forceRefresh);
  return cfg?.session_version ?? 1;
}

function timingSafeEnvCompare(candidate: string, envSecret?: string): boolean {
  if (!envSecret || !candidate) return false;
  const candidateHash = crypto.createHash("sha256").update(candidate).digest();
  const envHash = crypto.createHash("sha256").update(envSecret).digest();
  return crypto.timingSafeEqual(candidateHash, envHash);
}

/**
 * Verifies Super Admin or Test Manager password against rotated DB hash first,
 * falling back to server environment variables when no DB override exists.
 */
export async function verifyAdminCredentialAsync(
  supabase: SupabaseClient | null,
  candidatePassword: string
): Promise<{
  valid: boolean;
  role?: "super_admin" | "test_manager";
  sessionVersion?: number;
}> {
  if (!candidatePassword || typeof candidatePassword !== "string") {
    return { valid: false };
  }

  // Load DB overrides if Supabase is available (force fresh read during login!)
  const superCfg = supabase ? await getStoredAuthConfig(supabase, "super_admin", true) : null;
  const tmCfg = supabase ? await getStoredAuthConfig(supabase, "test_manager", true) : null;

  // 1. Check Super Admin
  const superValid = superCfg?.password_hash
    ? verifySecretPassword(candidatePassword, superCfg.password_hash)
    : timingSafeEnvCompare(candidatePassword, process.env.ADMIN_PASSWORD);

  if (superValid) {
    return {
      valid: true,
      role: "super_admin",
      sessionVersion: superCfg?.session_version ?? 1,
    };
  }

  // 2. Check Test Manager
  const tmValid = tmCfg?.password_hash
    ? verifySecretPassword(candidatePassword, tmCfg.password_hash)
    : timingSafeEnvCompare(candidatePassword, process.env.TEST_MANAGER_ACCESS_SECRET);

  if (tmValid) {
    return {
      valid: true,
      role: "test_manager",
      sessionVersion: tmCfg?.session_version ?? 1,
    };
  }

  return { valid: false };
}

/**
 * Rotates a managed role password (super_admin or test_manager) using scrypt hashing
 * and increments session_version so all existing sessions for that role are invalidated.
 */
export async function rotateManagedPassword(
  supabase: SupabaseClient,
  key: "super_admin" | "test_manager",
  newPassword: string,
  meta?: { rotatedBy?: string; ip?: string }
): Promise<{ success: boolean; sessionVersion?: number; updatedAt?: string; error?: string }> {
  const policy = validateNewPasswordPolicy(newPassword);
  if (!policy.ok) {
    return { success: false, error: policy.error };
  }

  const current = await getStoredAuthConfig(supabase, key, true);
  const nextVersion = (current?.session_version ?? 1) + 1;
  const now = new Date().toISOString();
  const passwordHash = hashSecretPassword(newPassword.trim());

  const record: StoredAuthConfig = {
    key,
    password_hash: passwordHash,
    session_version: nextVersion,
    updated_at: now,
  };

  const { error } = await supabase.from("admin_audit_logs").insert({
    action: key === "super_admin" ? "ROTATE_SUPER_ADMIN_PASSWORD" : "ROTATE_TEST_MANAGER_PASSWORD",
    entity_type: AUDIT_ENTITY_TYPE,
    entity_id: key,
    ip_address: meta?.ip || null,
    details: {
      ...record,
      rotated_by: meta?.rotatedBy || "super_admin",
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  invalidateAuthConfigCache(key);
  return { success: true, sessionVersion: nextVersion, updatedAt: now };
}

/**
 * Returns public-safe status for the optional Mentor Portal Gate (never exposes hash).
 */
export async function getMentorGateStatus(
  supabase: SupabaseClient,
  forceRefresh = false
): Promise<{ enabled: boolean; configured: boolean; sessionVersion: number; updatedAt: string | null }> {
  const cfg = await getStoredAuthConfig(supabase, "mentor_portal_gate", forceRefresh);
  return {
    enabled: Boolean(cfg?.gate_enabled && cfg?.password_hash),
    configured: Boolean(cfg?.password_hash),
    sessionVersion: cfg?.session_version ?? 1,
    updatedAt: cfg?.updated_at ?? null,
  };
}

/**
 * Verifies the optional Mentor Portal Gate password if gate is enabled.
 */
export async function verifyMentorGate(
  supabase: SupabaseClient,
  candidatePassword?: string | null
): Promise<{ allowed: boolean; gateEnabled: boolean; gateVersion: number; error?: string }> {
  const cfg = await getStoredAuthConfig(supabase, "mentor_portal_gate", true);
  const gateEnabled = Boolean(cfg?.gate_enabled && cfg?.password_hash);
  const gateVersion = cfg?.session_version ?? 1;

  if (!gateEnabled || !cfg?.password_hash) {
    return { allowed: true, gateEnabled: false, gateVersion };
  }

  if (!candidatePassword || typeof candidatePassword !== "string") {
    return {
      allowed: false,
      gateEnabled: true,
      gateVersion,
      error: "Portal access passcode is required.",
    };
  }

  if (!verifySecretPassword(candidatePassword.trim(), cfg.password_hash)) {
    return {
      allowed: false,
      gateEnabled: true,
      gateVersion,
      error: "Invalid portal access passcode.",
    };
  }

  return { allowed: true, gateEnabled: true, gateVersion };
}

/**
 * Updates optional Mentor Portal Gate password and/or enabled flag.
 * Changing the passcode or toggling state increments session_version to revoke active mentor sessions.
 */
export async function updateMentorGateConfig(
  supabase: SupabaseClient,
  params: { enabled: boolean; newPassword?: string; ip?: string }
): Promise<{ success: boolean; enabled?: boolean; sessionVersion?: number; updatedAt?: string; error?: string }> {
  const current = await getStoredAuthConfig(supabase, "mentor_portal_gate", true);
  let passwordHash = current?.password_hash || null;

  if (params.newPassword && params.newPassword.trim()) {
    const policy = validateNewPasswordPolicy(params.newPassword);
    if (!policy.ok) {
      return { success: false, error: policy.error };
    }
    passwordHash = hashSecretPassword(params.newPassword.trim());
  }

  if (params.enabled && !passwordHash) {
    return {
      success: false,
      error: "Please configure a portal access passcode (minimum 8 characters) before enabling the gate.",
    };
  }

  const nextVersion = (current?.session_version ?? 1) + 1;
  const now = new Date().toISOString();

  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "UPDATE_MENTOR_PORTAL_GATE",
    entity_type: AUDIT_ENTITY_TYPE,
    entity_id: "mentor_portal_gate",
    ip_address: params.ip || null,
    details: {
      key: "mentor_portal_gate",
      password_hash: passwordHash,
      gate_enabled: Boolean(params.enabled),
      session_version: nextVersion,
      updated_at: now,
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  invalidateAuthConfigCache("mentor_portal_gate");
  return {
    success: true,
    enabled: Boolean(params.enabled),
    sessionVersion: nextVersion,
    updatedAt: now,
  };
}
