import { describe, it } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

describe("EdgeIIT Production Legal Policies and Checkout Acceptance Audit", () => {
  const termsPath = path.join(process.cwd(), "src/app/terms-and-conditions/page.tsx");
  const privacyPath = path.join(process.cwd(), "src/app/privacy-policy/page.tsx");
  const checkoutModalPath = path.join(process.cwd(), "src/components/CheckoutCouponModal.tsx");
  const createOrderRoutePath = path.join(process.cwd(), "src/app/api/create-order/route.ts");

  const termsContent = fs.readFileSync(termsPath, "utf-8");
  const privacyContent = fs.readFileSync(privacyPath, "utf-8");
  const checkoutContent = fs.readFileSync(checkoutModalPath, "utf-8");
  const createOrderContent = fs.readFileSync(createOrderRoutePath, "utf-8");

  it("Terms & Conditions does NOT contain temporary draft review labels", () => {
    assert(
      !termsContent.includes("Draft Version for Public Review"),
      "Terms & Conditions must not contain 'Draft Version for Public Review'"
    );
    assert(
      !termsContent.includes("testing-stage"),
      "Terms & Conditions must not contain 'testing-stage'"
    );
  });

  it("Terms & Conditions contains accurate EdgeIIT services and no discontinued items", () => {
    assert(termsContent.includes("6 Full-Length CBT Mock Tests") || termsContent.includes("6 full CBT mock tests") || termsContent.includes("6 Full Computer-Based Tests"), "Must mention 6 full CBT mock tests");
    assert(termsContent.includes("Mind Maps"), "Must mention Mind Maps");
    assert(termsContent.includes("Question Bank"), "Must mention Question Bank");
    assert(termsContent.includes("1-on-1") || termsContent.includes("One-on-One"), "Must mention 1-on-1 mentorship");
    assert(!termsContent.toLowerCase().includes("formula sheet"), "Must NOT include formula sheets");
    assert(!termsContent.toLowerCase().includes("short note"), "Must NOT include short notes");
  });

  it("Terms & Conditions specifies both promotional performance-based refund commitments", () => {
    assert(termsContent.includes("97.00 percentile") || termsContent.includes("97%"), "Must specify JEE 97 percentile refund offer");
    assert(termsContent.includes("50,000") && termsContent.includes("NEET"), "Must specify NEET AIR 50,000 refund offer");
  });

  it("Terms & Conditions disclaims official affiliations and sets lawful non-refundable rules", () => {
    assert(termsContent.includes("National Testing Agency") || termsContent.includes("NTA"), "Must disclaim NTA affiliation");
    assert(termsContent.includes("Indian Institutes of Technology") || termsContent.includes("IIT"), "Must disclaim IIT affiliation");
    assert(!termsContent.includes("no refund under any circumstances whatsoever without exception"), "Must not use unlawful absolute waiver");
  });

  it("Terms & Conditions defines Grievance Redressal with 48h acknowledgement and 30-day resolution", () => {
    assert(termsContent.includes("48 hours"), "Must state 48h grievance acknowledgement");
    assert(termsContent.includes("30 days") || termsContent.includes("30 working days"), "Must state 30d grievance resolution");
    assert(termsContent.includes("CONTACT_EMAIL") || termsContent.includes("contact@EdgeIIT.in") || termsContent.includes("contact@edgeiit.in"), "Must include official support email");
  });

  it("Privacy Policy does NOT contain draft labels and covers verified vendors", () => {
    assert(!privacyContent.includes("Draft Version for Public Review"), "Privacy Policy must not contain draft label");
    assert(privacyContent.includes("Vercel"), "Must disclose Vercel infrastructure");
    assert(privacyContent.includes("Supabase"), "Must disclose Supabase infrastructure");
    assert(privacyContent.includes("Razorpay"), "Must disclose Razorpay payment gateway");
    assert(privacyContent.includes("Calendly"), "Must disclose Calendly counseling tool");
  });

  it("Privacy Policy pledges non-storage of sensitive payment instruments & CERT-In reporting", () => {
    assert(privacyContent.includes("CVV"), "Must state CVVs are never stored");
    assert(privacyContent.includes("UPI PIN"), "Must state UPI PINs are never stored");
    assert(privacyContent.includes("CERT-In") || privacyContent.includes("6 hours"), "Must cite CERT-In breach reporting protocol");
  });

  it("CheckoutCouponModal has mandatory unchecked acceptance checkbox and disclosure text", () => {
    assert(
      checkoutContent.includes("Please review your selected batch, course validity, included benefits and payment terms before proceeding"),
      "Must include required disclosure text"
    );
    assert(
      checkoutContent.includes("/terms-and-conditions") && checkoutContent.includes("/privacy-policy"),
      "Must link to /terms-and-conditions and /privacy-policy"
    );
    assert(
      checkoutContent.includes("termsAccepted") && checkoutContent.includes("!termsAccepted"),
      "Must validate and require termsAccepted before payment"
    );
  });

  it("create-order route attaches acceptance audit metadata to order notes", () => {
    assert(createOrderContent.includes("termsAccepted"), "create-order must record termsAccepted");
    assert(createOrderContent.includes("policyVersion"), "create-order must record policyVersion");
  });
});
