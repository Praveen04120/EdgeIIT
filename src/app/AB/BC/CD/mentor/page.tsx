import React from "react";
import { cookies } from "next/headers";
import { MENTOR_COOKIE_NAME, getAuthenticatedMentor } from "@/lib/mentorAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getMentorGateStatus } from "@/lib/securityCredentials";
import MentorPortalClient from "@/components/mentor/MentorPortalClient";

export const dynamic = "force-dynamic";

export default async function MentorPortalPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(MENTOR_COOKIE_NAME)?.value;
  const supabase = getSupabaseServerClient();

  const [mentor, gate] = await Promise.all([
    getAuthenticatedMentor(token),
    supabase ? getMentorGateStatus(supabase, true) : Promise.resolve({ enabled: false }),
  ]);

  return (
    <MentorPortalClient
      initialMentor={mentor}
      initialGateEnabled={gate.enabled}
    />
  );
}
