import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false },
});

async function checkTables() {
  console.log("Checking Supabase connection and tables...");

  const tables = [
    "students",
    "courses",
    "batches",
    "student_enrollments",
    "admin_audit_logs",
    "counselling_sessions",
    "resource_folders",
    "study_resources",
    "resource_assignments",
    "test_folders",
    "tests",
    "test_questions",
    "questions",
    "question_options",
    "test_assignments",
    "exam_attempts",
    "attempt_responses",
  ];

  for (const table of tables) {
    const { data, error } = await supabase.from(table).select("*").limit(1);
    if (error) {
      console.log(`❌ Table '${table}': ERROR -> ${error.message} (code: ${error.code})`);
    } else {
      console.log(`✅ Table '${table}': Available (${data.length} sample rows returned)`);
    }
  }
}

checkTables();
