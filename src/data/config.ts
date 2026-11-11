/**
 * Central EdgeIIT Website Configuration
 * All public booking, contact, and branding configurations are managed here.
 */

// Calendly Free Counselling Booking Link (easily configurable)
export const BOOKING_URL = "https://calendly.com/edgeiit/iitian-couselling-edgeiit";

// Official Verified EdgeIIT Helpline & Contact
export const CONTACT_PHONE = "+91 78368 29289";
export const CONTACT_PHONE_TEL = "+917836829289";
export const CONTACT_EMAIL = "contact@EdgeIIT.in";

// Canonical Production Site URL (Confirmed Apex Production Destination)
export const SITE_URL = "https://edgeiit.in";
export const STUDENT_PORTAL_URL = `${SITE_URL}/student`;
export const COUPON_PORTAL_URL = `${SITE_URL}/coupon`;

const CANONICAL_HOST = new URL(SITE_URL).hostname;

/**
 * Resolves the canonical production base URL without trailing slash.
 * Ignores preview, deployment, localhost, and non-canonical hosts so
 * production metadata, sitemaps, and credentials strictly use https://edgeiit.in.
 */
export function getCanonicalSiteUrl(candidateUrl?: string | null): string {
  const raw = (candidateUrl ?? process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  if (!raw) return SITE_URL;

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    if (host === CANONICAL_HOST && parsed.protocol === "https:") {
      return `${parsed.protocol}//${host}`;
    }
    return SITE_URL;
  } catch {
    return SITE_URL;
  }
}

/**
 * Builds an absolute canonical URL on https://edgeiit.in without double slashes.
 */
export function getCanonicalUrl(pathname: string = "/"): string {
  const trimmed = pathname.trim();
  if (!trimmed || trimmed === "/") return SITE_URL;
  const normalized = trimmed.replace(/^\/+/, "").replace(/\/+$/, "");
  return normalized ? `${SITE_URL}/${normalized}` : SITE_URL;
}

/**
 * Formats student login credentials with the canonical production portal URL.
 */
export function formatStudentCredentialsText(params: {
  fullName: string;
  studentId: string;
  password?: string | null;
}): string {
  return [
    "EdgeIIT Student Portal Credentials",
    `Student Name: ${params.fullName}`,
    `Student ID: ${params.studentId}`,
    `Password: ${params.password || ""}`,
    `Portal URL: ${STUDENT_PORTAL_URL}`,
  ].join("\n");
}

// Brand Information
export const BRAND_NAME = "EdgeIIT";
export const BRAND_TAGLINE = "Academic Mentorship & Preparation for JEE & NEET";
