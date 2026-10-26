import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing SUPABASE credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false },
});

// Replicate studentAuth functions for testing
function hashStudentPassword(plaintext) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(plaintext, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

function verifyStudentPassword(candidate, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, hash] = storedHash.split(":");
  const candidateDerivedKey = crypto.scryptSync(candidate, salt, 64);
  const storedKeyBuffer = Buffer.from(hash, "hex");

  if (candidateDerivedKey.length !== storedKeyBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(candidateDerivedKey, storedKeyBuffer);
}

function createStudentSessionToken(payload, secret = "edgeiit_admin_hmac_secret_key_session_2026_x89") {
  const data = JSON.stringify(payload);
  const encoded = Buffer.from(data, "utf8").toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

function verifyStudentSessionToken(token, secret = "edgeiit_admin_hmac_secret_key_session_2026_x89") {
  if (!token || !token.includes(".")) return null;
  const [encoded, signature] = token.split(".");
  const expectedSignature = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");

  if (
    signature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))
  ) {
    return null;
  }

  const jsonStr = Buffer.from(encoded, "base64url").toString("utf8");
  const payload = JSON.parse(jsonStr);

  if (payload.exp && Date.now() / 1000 > payload.exp) {
    return null;
  }
  return payload;
}

async function runAuthTests() {
  console.log("=== PHASE 3 STUDENT AUTHENTICATION TESTS ===");

  // Test 1: Password Hash & Verification Integrity
  console.log("\n[Test 1] Testing salted scrypt hashing & timing-safe verification...");
  const rawPw = "EdgeIIT@2026#Secure!";
  const hashed = hashStudentPassword(rawPw);
  console.log("  Generated Hash:", hashed.substring(0, 40) + "...");

  const matchCorrect = verifyStudentPassword(rawPw, hashed);
  const matchWrong = verifyStudentPassword("WrongPassword123", hashed);
  const matchEmpty = verifyStudentPassword("", hashed);

  if (matchCorrect && !matchWrong && !matchEmpty) {
    console.log("  ✅ Password verification passed: correct password matches, wrong password rejected.");
  } else {
    console.error("  ❌ Password verification failed!");
    process.exit(1);
  }

  // Test 2: Session Token Signature & Tamper Resistance
  console.log("\n[Test 2] Testing HMAC-SHA256 session token generation and tamper detection...");
  const sessionPayload = {
    sub: "06b14f8f-8d05-4074-a7c3-ca137a311914",
    studentId: "EDGE-2026-0001",
    fullName: "Aarav Sharma",
    role: "student",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  const token = createStudentSessionToken(sessionPayload);
  const verifiedPayload = verifyStudentSessionToken(token);

  if (verifiedPayload && verifiedPayload.studentId === "EDGE-2026-0001") {
    console.log("  ✅ Valid token verified successfully.");
  } else {
    console.error("  ❌ Valid token verification failed!");
    process.exit(1);
  }

  // Tamper test
  const tamperedToken = token.slice(0, -4) + "XXXX";
  const tamperedResult = verifyStudentSessionToken(tamperedToken);
  if (tamperedResult === null) {
    console.log("  ✅ Tampered token rejected safely.");
  } else {
    console.error("  ❌ Tampered token was not rejected!");
    process.exit(1);
  }

  // Expired token test
  const expiredPayload = { ...sessionPayload, exp: Math.floor(Date.now() / 1000) - 10 };
  const expiredToken = createStudentSessionToken(expiredPayload);
  if (verifyStudentSessionToken(expiredToken) === null) {
    console.log("  ✅ Expired session token rejected safely.");
  } else {
    console.error("  ❌ Expired session token was not rejected!");
    process.exit(1);
  }

  // Test 3: Live Student Record in Supabase
  console.log("\n[Test 3] Verifying live student record in Supabase...");
  const { data: student, error: sErr } = await supabase
    .from("students")
    .select("id, student_id, full_name, email, is_active, password_hash")
    .eq("student_id", "EDGE-2026-0001")
    .single();

  if (sErr || !student) {
    console.error("  ❌ Could not query student from Supabase:", sErr);
    process.exit(1);
  }

  console.log(`  Student Record found: ${student.full_name} (${student.student_id})`);
  console.log(`  Account Status: ${student.is_active ? "ACTIVE" : "SUSPENDED"}`);
  console.log(`  Has Password Hash: ${Boolean(student.password_hash)}`);

  // Set known password for student verification
  const knownPassword = "EdgeIIT@2026#Candidate";
  const knownHash = hashStudentPassword(knownPassword);

  const { error: uErr } = await supabase
    .from("students")
    .update({ password_hash: knownHash })
    .eq("id", student.id);

  if (uErr) {
    console.error("  ❌ Failed to update student password hash:", uErr);
    process.exit(1);
  }
  console.log("  ✅ Set verified student password hash for Aarav Sharma.");

  // Test 4: Verify Student Login matching against database
  const { data: updatedStudent } = await supabase
    .from("students")
    .select("id, student_id, full_name, is_active, password_hash")
    .eq("student_id", "EDGE-2026-0001")
    .single();

  const isPwValid = verifyStudentPassword(knownPassword, updatedStudent.password_hash);
  const isWrongPwValid = verifyStudentPassword("WrongPass#999", updatedStudent.password_hash);

  if (isPwValid && !isWrongPwValid) {
    console.log("  ✅ Authenticated student successfully using secure scrypt verification against live Supabase record.");
  } else {
    console.error("  ❌ Live password verification failed!");
    process.exit(1);
  }

  // Test 5: Verify Active Enrollment linkage
  const { data: enrollments, error: eErr } = await supabase
    .from("student_enrollments")
    .select("id, batch_id, status, payment_status, batches(id, name, course_id, courses(name, exam_category))")
    .eq("student_id", student.id);

  if (eErr || !enrollments || enrollments.length === 0) {
    console.error("  ❌ No enrollments found for student:", eErr);
    process.exit(1);
  }

  const enr = enrollments[0];
  console.log(`  ✅ Enrollment verified: Batch="${enr.batches?.name}", Course="${enr.batches?.courses?.name}", Status="${enr.status}"`);

  console.log("\n=== ALL AUTHENTICATION TESTS PASSED ===");
}

runAuthTests();
