import { SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";

export interface Mentor {
  id: string;
  mentor_code?: string;
  name: string;
  college?: string;
  email?: string;
  phone?: string;
  password_hash?: string;
  session_version?: number;
  has_credentials?: boolean;
  is_active: boolean;
  is_available: boolean;
  substitute_mentor_id?: string | null;
  substitution_notes?: string | null;
  substitution_start_date?: string | null;
  substitution_end_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export function sanitizeMentor(mentor: Mentor): Omit<Mentor, "password_hash"> {
  const { password_hash, ...rest } = mentor;
  return {
    ...rest,
    has_credentials: Boolean(password_hash && mentor.mentor_code),
  };
}

export interface StudentMentorAssignment {
  student_id: string;
  mentor_id: string; // "anyone" or specific mentor ID
  assigned_at: string;
  updated_at?: string;
}

export const DEFAULT_INITIAL_MENTORS: Mentor[] = [
  {
    id: "mentor_shankar",
    name: "Shankar",
    email: "shankar@edgeiit.in",
    phone: "",
    is_active: true,
    is_available: true,
    substitute_mentor_id: null,
    substitution_notes: null,
    notes: "IITian Mentor - Mathematics & Physics",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "mentor_praveen",
    name: "Praveen",
    email: "praveen@edgeiit.in",
    phone: "",
    is_active: true,
    is_available: true,
    substitute_mentor_id: null,
    substitution_notes: null,
    notes: "IITian Mentor - Chemistry & Strategy",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "mentor_arun",
    name: "Arun",
    email: "arun@edgeiit.in",
    phone: "",
    is_active: true,
    is_available: true,
    substitute_mentor_id: null,
    substitution_notes: null,
    notes: "IITian Mentor - Test Strategy & Error Analysis",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

/**
 * Fetches all mentors from admin_audit_logs (entity_type: 'mentors')
 */
export async function getAllMentors(supabase: SupabaseClient): Promise<Mentor[]> {
  try {
    // 1. Check tombstoned / permanently deleted mentors
    const { data: tombstones } = await supabase
      .from("admin_audit_logs")
      .select("entity_id")
      .eq("entity_type", "deleted_mentors");

    const deletedSet = new Set((tombstones || []).map((t) => t.entity_id));

    const { data, error } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, action, details, created_at")
      .eq("entity_type", "mentors")
      .in("action", ["CREATE_MENTOR", "UPDATE_MENTOR"])
      .order("created_at", { ascending: false });

    const map = new Map<string, Mentor>();
    if (data && data.length > 0) {
      data.forEach((row) => {
        const d = (row.details as Record<string, any>) || {};
        const mentorId = row.entity_id;
        if (mentorId && !deletedSet.has(mentorId) && !map.has(mentorId)) {
          map.set(mentorId, {
            id: mentorId,
            mentor_code: d.mentor_code || undefined,
            name: d.name || "Mentor",
            college: d.college || "",
            email: d.email || "",
            phone: d.phone || "",
            password_hash: d.password_hash || undefined,
            session_version:
              typeof d.session_version === "number" && Number.isFinite(d.session_version)
                ? Math.floor(d.session_version)
                : 1,
            is_active: d.is_active !== undefined ? Boolean(d.is_active) : true,
            is_available: d.is_available !== undefined ? Boolean(d.is_available) : true,
            substitute_mentor_id: d.substitute_mentor_id || null,
            substitution_notes: d.substitution_notes || null,
            substitution_start_date: d.substitution_start_date || null,
            substitution_end_date: d.substitution_end_date || null,
            notes: d.notes || null,
            created_at: d.created_at || row.created_at,
            updated_at: d.updated_at || row.created_at,
          });
        }
      });
    }

    const list = Array.from(map.values());

    // Merge default mentors if they haven't been stored yet and are not deleted
    for (const def of DEFAULT_INITIAL_MENTORS) {
      if (!map.has(def.id) && !deletedSet.has(def.id)) {
        list.push(def);
      }
    }

    return list;
  } catch {
    return DEFAULT_INITIAL_MENTORS;
  }
}

/**
 * Creates a new mentor
 */
export async function createMentor(
  supabase: SupabaseClient,
  data: {
    name: string;
    college?: string;
    email?: string;
    phone?: string;
    notes?: string;
    mentor_code?: string;
    password_hash?: string;
  }
): Promise<{ success: boolean; mentor?: Mentor; error?: string }> {
  const name = (data.name || "").trim();
  if (!name || name.length < 2) {
    return { success: false, error: "Mentor name is required (at least 2 characters)." };
  }

  const id = `mentor_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const now = new Date().toISOString();

  const newMentor: Mentor = {
    id,
    mentor_code: data.mentor_code?.trim().toUpperCase() || undefined,
    name,
    college: data.college?.trim() || "",
    email: data.email?.trim().toLowerCase() || "",
    phone: data.phone?.trim() || "",
    password_hash: data.password_hash || undefined,
    session_version: 1,
    is_active: true,
    is_available: true,
    substitute_mentor_id: null,
    substitution_notes: null,
    substitution_start_date: null,
    substitution_end_date: null,
    notes: data.notes?.trim() || null,
    created_at: now,
    updated_at: now,
  };

  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "CREATE_MENTOR",
    entity_type: "mentors",
    entity_id: id,
    details: newMentor,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, mentor: newMentor };
}

/**
 * Updates an existing mentor's details or availability/substitution
 */
export async function updateMentor(
  supabase: SupabaseClient,
  mentorId: string,
  updates: Partial<Mentor>
): Promise<{ success: boolean; mentor?: Mentor; error?: string }> {
  const mentors = await getAllMentors(supabase);
  const existing = mentors.find((m) => m.id === mentorId);

  if (!existing) {
    return { success: false, error: "Mentor record not found." };
  }

  // Circular substitution guard: cannot substitute with self
  if (updates.substitute_mentor_id && updates.substitute_mentor_id === mentorId) {
    return { success: false, error: "A mentor cannot be their own substitute." };
  }

  // Check that substitute exists and is active
  if (updates.substitute_mentor_id) {
    const sub = mentors.find((m) => m.id === updates.substitute_mentor_id);
    if (!sub || !sub.is_active) {
      return { success: false, error: "Selected substitute mentor must be an active mentor." };
    }
  }

  const now = new Date().toISOString();
  const updatedMentor: Mentor = {
    ...existing,
    ...updates,
    updated_at: now,
  };

  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "UPDATE_MENTOR",
    entity_type: "mentors",
    entity_id: mentorId,
    details: updatedMentor,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, mentor: updatedMentor };
}

/**
 * Resolves Effective Mentor based on Assignment and Temporary Substitution rules (Requirement 6.4)
 */
export function resolveEffectiveMentor(
  assignedMentorId: string | null | undefined,
  mentors: Mentor[]
): {
  assignedMentor: Mentor | null;
  effectiveMentor: Mentor | null;
  isSubstituted: boolean;
  displayEffectiveName: string;
} {
  if (!assignedMentorId || assignedMentorId === "anyone") {
    return {
      assignedMentor: null,
      effectiveMentor: null,
      isSubstituted: false,
      displayEffectiveName: "Anyone",
    };
  }

  const assigned = mentors.find((m) => m.id === assignedMentorId);
  if (!assigned) {
    return {
      assignedMentor: null,
      effectiveMentor: null,
      isSubstituted: false,
      displayEffectiveName: "Anyone",
    };
  }

  // If mentor is active and available, they are the effective mentor
  if (assigned.is_active && assigned.is_available) {
    return {
      assignedMentor: assigned,
      effectiveMentor: assigned,
      isSubstituted: false,
      displayEffectiveName: assigned.name,
    };
  }

  // Temporary Substitution: mentor is unavailable and has an active substitute
  if (assigned.substitute_mentor_id) {
    const substitute = mentors.find((m) => m.id === assigned.substitute_mentor_id);
    if (substitute && substitute.id !== assigned.id && substitute.is_active && substitute.is_available) {
      return {
        assignedMentor: assigned,
        effectiveMentor: substitute,
        isSubstituted: true,
        displayEffectiveName: `${substitute.name} (Sub for ${assigned.name})`,
      };
    }
  }

  return {
    assignedMentor: assigned,
    effectiveMentor: assigned,
    isSubstituted: false,
    displayEffectiveName: assigned.name,
  };
}

/**
 * Fetches all student mentor assignments
 */
export async function getAllStudentMentorAssignments(
  supabase: SupabaseClient
): Promise<Map<string, string>> {
  const { data, error } = await supabase
    .from("admin_audit_logs")
    .select("entity_id, details, created_at")
    .eq("entity_type", "student_mentor_assignments")
    .order("created_at", { ascending: false });

  const assignmentMap = new Map<string, string>();
  if (error || !data) return assignmentMap;

  data.forEach((row) => {
    const studentId = row.entity_id;
    const d = (row.details as Record<string, any>) || {};
    if (studentId && !assignmentMap.has(studentId)) {
      assignmentMap.set(studentId, d.mentor_id || "anyone");
    }
  });

  return assignmentMap;
}

/**
 * Assigns mentor to student (Requirement 6.3)
 */
export async function assignMentorToStudent(
  supabase: SupabaseClient,
  studentId: string,
  mentorId: string
): Promise<{ success: boolean; error?: string }> {
  const now = new Date().toISOString();
  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "ASSIGN_MENTOR",
    entity_type: "student_mentor_assignments",
    entity_id: studentId,
    details: {
      student_id: studentId,
      mentor_id: mentorId || "anyone",
      assigned_at: now,
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Checks if a mentor can be safely deleted without breaking student assignments or substitutions
 */
export async function checkMentorDeletionDependencies(
  supabase: SupabaseClient,
  mentorId: string
): Promise<{
  canDelete: boolean;
  assignedStudentsCount: number;
  substitutedForNames: string[];
  error?: string;
}> {
  // 1. Check student assignments
  const assignments = await getAllStudentMentorAssignments(supabase);
  let assignedStudentsCount = 0;
  for (const [, assignedMId] of assignments.entries()) {
    if (assignedMId === mentorId) {
      assignedStudentsCount++;
    }
  }

  // 2. Check if configured as substitute for other mentors
  const allMentors = await getAllMentors(supabase);
  const substitutedFor = allMentors.filter((m) => m.substitute_mentor_id === mentorId);
  const substitutedForNames = substitutedFor.map((m) => m.name);

  if (assignedStudentsCount > 0) {
    return {
      canDelete: false,
      assignedStudentsCount,
      substitutedForNames,
      error: `Cannot permanently delete mentor: ${assignedStudentsCount} student(s) are currently assigned to this mentor. Please reassign these students before deleting.`,
    };
  }

  if (substitutedForNames.length > 0) {
    return {
      canDelete: false,
      assignedStudentsCount: 0,
      substitutedForNames,
      error: `Cannot permanently delete mentor: this mentor is currently configured as a temporary substitute for: ${substitutedForNames.join(", ")}. Please clear or change that substitution first.`,
    };
  }

  return {
    canDelete: true,
    assignedStudentsCount: 0,
    substitutedForNames: [],
  };
}

/**
 * Permanently deletes a mentor with dependency check and tombstoning
 */
export async function deleteMentorPermanently(
  supabase: SupabaseClient,
  mentorId: string
): Promise<{ success: boolean; error?: string; mentorName?: string }> {
  // 1. Dependency check
  const depCheck = await checkMentorDeletionDependencies(supabase, mentorId);
  if (!depCheck.canDelete) {
    return { success: false, error: depCheck.error };
  }

  const allMentors = await getAllMentors(supabase);
  const targetMentor = allMentors.find((m) => m.id === mentorId);
  if (!targetMentor) {
    return { success: false, error: "Mentor not found." };
  }

  const now = new Date().toISOString();

  // 2. Record tombstone in admin_audit_logs to prevent re-appearance
  const { error: tombstoneError } = await supabase.from("admin_audit_logs").insert({
    action: "PERMANENT_DELETE_MENTOR",
    entity_type: "deleted_mentors",
    entity_id: mentorId,
    details: {
      mentor_id: mentorId,
      mentor_name: targetMentor.name,
      deleted_at: now,
      deleted_by: "super_admin",
      prior_details: targetMentor,
    },
  });

  if (tombstoneError) {
    return { success: false, error: tombstoneError.message };
  }

  // 3. Remove all 'mentors' audit log entries for this mentor
  await supabase
    .from("admin_audit_logs")
    .delete()
    .eq("entity_type", "mentors")
    .eq("entity_id", mentorId);

  return { success: true, mentorName: targetMentor.name };
}
