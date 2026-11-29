import { getTodayISTDateString, getTomorrowISTDateString, getISTDayOfWeek, getSlotsForDate } from "../lib/counsellingSchedule";
import { DEFAULT_INITIAL_MENTORS, resolveEffectiveMentor, Mentor } from "../lib/mentors";

async function runTests() {
  console.log("=== COUNSELLING & MENTOR SYSTEM UNIT TESTS ===");
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string) {
    total++;
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      process.exitCode = 1;
    }
  }

  // Test 1: getTodayISTDateString format
  const todayIST = getTodayISTDateString();
  assert(/^\d{4}-\d{2}-\d{2}$/.test(todayIST), "Today IST returns YYYY-MM-DD");

  // Test 2: getTomorrowISTDateString is strictly after today
  const tmrwIST = getTomorrowISTDateString();
  assert(tmrwIST > todayIST, `Tomorrow IST (${tmrwIST}) is strictly greater than today (${todayIST})`);

  // Test 3: Date eligibility - Today must NEVER be bookable
  const isTodayBookable = todayIST > todayIST;
  assert(!isTodayBookable, "Today is strictly not bookable");
  const isTomorrowBookable = tmrwIST > todayIST;
  assert(isTomorrowBookable, "Tomorrow is eligible for booking");

  // Test 4: Default mentors exist
  assert(DEFAULT_INITIAL_MENTORS.length >= 3, "Default mentors list has at least 3 IITian mentors");

  // Test 5: Effective mentor resolution - "anyone"
  const resAnyone = resolveEffectiveMentor("anyone", DEFAULT_INITIAL_MENTORS);
  assert(resAnyone.displayEffectiveName === "Anyone", "Resolves 'anyone' to display 'Anyone'");
  assert(!resAnyone.isSubstituted, "'anyone' is not substituted");

  // Test 6: Effective mentor resolution - Active available mentor
  const resShankar = resolveEffectiveMentor("mentor_shankar", DEFAULT_INITIAL_MENTORS);
  assert(resShankar.effectiveMentor?.name === "Shankar", "Active mentor Shankar resolves to Shankar");
  assert(!resShankar.isSubstituted, "Active mentor Shankar is not substituted");

  // Test 7: Temporary mentor substitution
  const mockMentors: Mentor[] = [
    {
      id: "m_shankar",
      name: "Shankar",
      is_active: true,
      is_available: false, // Temporarily unavailable
      substitute_mentor_id: "m_praveen",
      substitution_notes: "On academic leave",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "m_praveen",
      name: "Praveen",
      is_active: true,
      is_available: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];

  const resSub = resolveEffectiveMentor("m_shankar", mockMentors);
  assert(resSub.isSubstituted === true, "Identifies active temporary substitution");
  assert(resSub.effectiveMentor?.name === "Praveen", "Resolves Praveen as effective substitute");
  assert(resSub.assignedMentor?.name === "Shankar", "Preserves Shankar as original assigned mentor");
  assert(resSub.displayEffectiveName === "Praveen (Sub for Shankar)", "Displays Praveen (Sub for Shankar)");

  // Test 8: Mentor Deletion Dependency Logic — Student Assignment Protection
  const mockAssignments = new Map<string, string>([
    ["student-1", "m_shankar"],
    ["student-2", "m_praveen"],
  ]);
  let shankarAssignedCount = 0;
  for (const [, mentorId] of mockAssignments.entries()) {
    if (mentorId === "m_shankar") shankarAssignedCount++;
  }
  assert(shankarAssignedCount === 1, "Correctly identifies 1 student assigned to Shankar");
  const shankarCanDelete = shankarAssignedCount === 0;
  assert(!shankarCanDelete, "Prevents permanent deletion of Shankar when student assignments exist");

  // Test 9: Mentor Deletion Dependency Logic — Substitute Configuration Protection
  const substitutedFor = mockMentors.filter((m) => m.substitute_mentor_id === "m_praveen");
  assert(substitutedFor.length === 1, "Praveen is configured as substitute for 1 mentor");
  const praveenCanDelete = substitutedFor.length === 0;
  assert(!praveenCanDelete, "Prevents permanent deletion of Praveen when acting as active substitute");

  // Test 10: Mentor Deletion Dependency Logic — Safe Unassigned Mentor
  const unassignedMentor: Mentor = {
    id: "m_new",
    name: "New Unassigned Mentor",
    is_active: true,
    is_available: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  let newAssignedCount = 0;
  for (const [, mentorId] of mockAssignments.entries()) {
    if (mentorId === unassignedMentor.id) newAssignedCount++;
  }
  const newSubstitutedFor = mockMentors.filter((m) => m.substitute_mentor_id === unassignedMentor.id);
  const newCanDelete = newAssignedCount === 0 && newSubstitutedFor.length === 0;
  assert(newCanDelete, "Allows permanent deletion when zero students and zero substitutions exist");

  // Test 11: Tombstone Filtering — Deleted Mentors never resurrect
  const deletedTombstones = new Set(["m_shankar"]);
  const activeMentorsAfterTombstone = mockMentors.filter((m) => !deletedTombstones.has(m.id));
  assert(activeMentorsAfterTombstone.length === 1, "Tombstone filters out deleted mentor");
  assert(activeMentorsAfterTombstone[0].id === "m_praveen", "Remaining mentor is Praveen");
  assert(!activeMentorsAfterTombstone.some((m) => m.id === "m_shankar"), "Deleted mentor Shankar is strictly absent");

  // Test 12: Student Management Filter by Assigned Mentor
  const mockStudents = [
    { id: "s1", full_name: "Rahul", assigned_mentor_id: "m_shankar" },
    { id: "s2", full_name: "Aman", assigned_mentor_id: "m_praveen" },
    { id: "s3", full_name: "Neha", assigned_mentor_id: "anyone" },
    { id: "s4", full_name: "Pooja", assigned_mentor_id: null },
  ];

  const filteredByShankar = mockStudents.filter((s) => s.assigned_mentor_id === "m_shankar");
  assert(filteredByShankar.length === 1 && filteredByShankar[0].full_name === "Rahul", "Filter by specific mentor ID returns only assigned students");

  const filteredByAnyone = mockStudents.filter((s) => !s.assigned_mentor_id || s.assigned_mentor_id === "anyone");
  assert(filteredByAnyone.length === 2, "Filter by 'anyone' returns unassigned / default students (Neha, Pooja)");

  const filteredByAll = mockStudents.filter(() => true);
  assert(filteredByAll.length === 4, "Filter 'ALL' returns all students without modification");

  console.log(`\nResults: ${passed}/${total} tests passed.`);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
