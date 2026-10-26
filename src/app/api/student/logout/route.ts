import { NextResponse } from "next/server";
import { STUDENT_COOKIE_NAME } from "@/lib/studentAuth";

export async function POST() {
  const response = NextResponse.json({ success: true, message: "Logged out successfully" });
  response.cookies.set({
    name: STUDENT_COOKIE_NAME,
    value: "",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
    httpOnly: true,
  });
  return response;
}
