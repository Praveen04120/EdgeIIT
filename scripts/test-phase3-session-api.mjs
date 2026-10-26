import { NextRequest } from "next/server";
import { GET as getSession } from "../src/app/api/student/session/route.ts";
import { createStudentSessionToken, STUDENT_COOKIE_NAME } from "../src/lib/studentAuth.ts";

async function testSessionApi() {
  console.log("Testing Student Session API with live database...");

  const token = createStudentSessionToken({
    id: "06b14f8f-8d05-4074-a7c3-ca137a311914",
    student_id: "EDGE-2026-0001",
    full_name: "Aarav Sharma",
  });

  const req = new NextRequest("http://localhost:3000/api/student/session", {
    headers: {
      cookie: `${STUDENT_COOKIE_NAME}=${token}`,
    },
  });

  const res = await getSession(req);
  const json = await res.json();

  console.log("Response:", JSON.stringify(json, null, 2));

  if (json.success && json.student?.studentId === "EDGE-2026-0001") {
    console.log("✅ Student session retrieved successfully!");
  } else {
    console.error("❌ Student session retrieval failed!");
    process.exit(1);
  }
}

testSessionApi();
