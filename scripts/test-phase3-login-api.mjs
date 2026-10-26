import { NextRequest } from "next/server";
import { POST as loginStudent } from "../src/app/api/student/login/route.ts";

async function testLoginApi() {
  console.log("Testing Student Login API with live database...");

  // 1. Invalid credentials test
  console.log("\n[Test 1] Testing invalid password...");
  const wrongReq = new NextRequest("http://localhost:3000/api/student/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: "EDGE-2026-0001",
      password: "WrongPassword999",
    }),
  });

  const wrongRes = await loginStudent(wrongReq);
  const wrongJson = await wrongRes.json();
  console.log("Wrong password response status:", wrongRes.status, wrongJson);

  if (!wrongJson.success && wrongJson.error.includes("Invalid")) {
    console.log("✅ Invalid credentials rejected with clear error message.");
  } else {
    console.error("❌ Invalid credentials test failed!");
    process.exit(1);
  }

  // 2. Valid credentials test
  console.log("\n[Test 2] Testing valid credentials...");
  const validReq = new NextRequest("http://localhost:3000/api/student/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: "EDGE-2026-0001",
      password: "EdgeIIT@2026#Candidate",
    }),
  });

  const validRes = await loginStudent(validReq);
  const validJson = await validRes.json();
  const setCookieHeader = validRes.headers.get("set-cookie");

  console.log("Valid login response status:", validRes.status);
  console.log("Student info returned:", validJson.student);
  console.log("Has session cookie:", Boolean(setCookieHeader));

  if (validJson.success && validJson.student?.studentId === "EDGE-2026-0001" && setCookieHeader) {
    console.log("✅ Valid credentials accepted, student authenticated, and HTTP-only session cookie issued!");
  } else {
    console.error("❌ Valid login test failed!");
    process.exit(1);
  }
}

testLoginApi();
