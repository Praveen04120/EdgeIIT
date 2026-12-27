export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedMentor } from "@/lib/mentorAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getMentorGateStatus } from "@/lib/securityCredentials";

export async function GET(request: NextRequest) {
  const supabase = getSupabaseServerClient();
  const [mentor, gate] = await Promise.all([
    getAuthenticatedMentor(request),
    supabase ? getMentorGateStatus(supabase, true) : Promise.resolve({ enabled: false }),
  ]);

  if (!mentor) {
    return NextResponse.json(
      { authenticated: false, mentor: null, gateEnabled: gate.enabled },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      }
    );
  }

  return NextResponse.json(
    { authenticated: true, mentor, gateEnabled: gate.enabled },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    }
  );
}
