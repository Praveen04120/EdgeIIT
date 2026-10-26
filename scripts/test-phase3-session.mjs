import { createStudentSessionToken, getAuthenticatedStudent } from "../src/lib/studentAuth.ts";

async function testSession() {
  console.log("Testing getAuthenticatedStudent with live database...");

  // Generate session token for Aarav Sharma
  const token = createStudentSessionToken({
    id: "06b14f8f-8d05-4074-a7c3-ca137a311914",
    student_id: "EDGE-2026-0001",
    full_name: "Aarav Sharma",
  });

  console.log("Generated token:", token.substring(0, 30) + "...");

  const student = await getAuthenticatedStudent(token);
  if (!student) {
    console.error("❌ Failed to authenticate student via session token!");
    process.exit(1);
  }

  console.log("✅ getAuthenticatedStudent succeeded!");
  console.log("Student details:", {
    id: student.id,
    studentId: student.student_id,
    fullName: student.full_name,
    isActive: student.is_active,
    batchId: student.enrollment?.batch_id,
    batchName: student.enrollment?.batches?.name,
    calendlyLink: student.enrollment?.batches?.calendly_link,
    courseName: student.enrollment?.batches?.courses?.name,
  });
}

testSession();
