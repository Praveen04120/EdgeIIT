import { NextRequest } from "next/server";
import { GET as getCounselling } from "../src/app/api/student/counselling/route.ts";
import { createStudentSessionToken, STUDENT_COOKIE_NAME } from "../src/lib/studentAuth.ts";

async function testCounselling() {
  console.log("Testing Student Counselling API with live database...");

  const token = createStudentSessionToken({
    id: "06b14f8f-8d05-4074-a7c3-ca137a311914",
    student_id: "EDGE-2026-0001",
    full_name: "Aarav Sharma",
  });

  const req = new NextRequest("http://localhost:3000/api/student/counselling", {
    headers: {
      cookie: `${STUDENT_COOKIE_NAME}=${token}`,
    },
  });

  const res = await getCounselling(req);
  const json = await res.json();

  console.log("Response:", JSON.stringify(json, null, 2));

  if (json.success && json.counselling?.calendlyLink === "https://calendly.com/edgeiit/iitian-couselling-edgeiit") {
    console.log("✅ Batch-specific IITian counselling link retrieved successfully!");
  } else {
    console.error("❌ Batch-specific counselling retrieval failed!");
    process.exit(1);
  }
}

testCounselling();
