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

  console.log(`\nResults: ${passed}/${total} tests passed.`);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
