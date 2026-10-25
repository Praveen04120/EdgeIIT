import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-Side Supabase Client (EdgeIIT Management System)
 * Strictly executes on the server side using the service role key.
 * Never import or expose this client in client-side components.
 */

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(url && key && url.trim() !== "" && key.trim() !== "");
}

export function getSupabaseServerClient(): SupabaseClient | null {
  if (cachedClient) {
    return cachedClient;
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey || supabaseUrl.trim() === "" || supabaseServiceKey.trim() === "") {
    return null;
  }

  try {
    cachedClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    return cachedClient;
  } catch (error) {
    console.error("[EdgeIIT Supabase] Initialization error:", error);
    return null;
  }
}
