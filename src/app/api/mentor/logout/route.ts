export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { MENTOR_COOKIE_NAME } from "@/lib/mentorAuth";

export async function POST() {
  const response = NextResponse.json({ success: true, message: "Signed out." });
  response.cookies.set({
    name: MENTOR_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return response;
}
