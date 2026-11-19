import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, getAdminSession } from "@/lib/adminAuth";
import CouponsManagement from "@/components/admin/CouponsManagement";

export const metadata = {
  title: "Coupon Codes Management | EdgeIIT Admin Portal",
  description: "Create and manage promotional discount coupons for EdgeIIT courses and batches.",
};

export default async function AdminCouponsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = getAdminSession(token);

  if (!session.valid || !session.role) {
    redirect("/AB/BC/CD/admin");
  }

  if (session.role !== "super_admin") {
    redirect("/AB/BC/CD/admin/tests");
  }

  return <CouponsManagement />;
}
