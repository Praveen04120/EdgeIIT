import fs from "fs";
import path from "path";

function runTests() {
  console.log("=== RESPONSIVE MODAL & VIEWPORT VERIFICATION TESTS ===");
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string) {
    total++;
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      process.exitCode = 1;
    }
  }

  const rootDir = process.cwd();

  // Test 1: CheckoutCouponModal.tsx existence & responsive viewport classes
  const checkoutModalPath = path.join(rootDir, "src/components/CheckoutCouponModal.tsx");
  assert(fs.existsSync(checkoutModalPath), "CheckoutCouponModal.tsx exists");
  const checkoutCode = fs.readFileSync(checkoutModalPath, "utf-8");

  assert(
    checkoutCode.includes("max-h-[calc(100dvh-1.5rem)]"),
    "CheckoutCouponModal card uses dynamic viewport height max-h-[calc(100dvh-1.5rem)]"
  );
  assert(
    checkoutCode.includes("my-auto"),
    "CheckoutCouponModal card uses my-auto for safe viewport centering without clipping"
  );
  assert(
    checkoutCode.includes("flex-1 min-h-0 overflow-y-auto"),
    "CheckoutCouponModal content area has flex-1 min-h-0 overflow-y-auto for internal scrolling"
  );
  assert(
    checkoutCode.includes("overscroll-contain"),
    "CheckoutCouponModal body uses overscroll-contain to prevent background scroll chaining"
  );
  assert(
    checkoutCode.includes("document.body.style.overflow = \"hidden\""),
    "CheckoutCouponModal implements background body scroll lock on open"
  );
  assert(
    checkoutCode.includes("Escape"),
    "CheckoutCouponModal implements Escape key listener to close modal"
  );
  assert(
    checkoutCode.includes("shrink-0") && checkoutCode.includes("border-t border-slate-200"),
    "CheckoutCouponModal has dedicated non-overlapping sticky footer with border-t"
  );
  assert(
    checkoutCode.includes("Proceed to Pay") || checkoutCode.includes("payableAmount"),
    "CheckoutCouponModal footer houses primary payment action button"
  );

  // Test 2: LoginModal.tsx responsive constraints
  const loginModalPath = path.join(rootDir, "src/components/LoginModal.tsx");
  assert(fs.existsSync(loginModalPath), "LoginModal.tsx exists");
  const loginCode = fs.readFileSync(loginModalPath, "utf-8");

  assert(
    loginCode.includes("max-h-[calc(100dvh-1.5rem)]"),
    "LoginModal card uses dynamic viewport height max-h-[calc(100dvh-1.5rem)]"
  );
  assert(
    loginCode.includes("my-auto"),
    "LoginModal card uses my-auto for safe viewport centering"
  );
  assert(
    loginCode.includes("flex-1 min-h-0 overflow-y-auto"),
    "LoginModal body has flex-1 min-h-0 overflow-y-auto"
  );
  assert(
    loginCode.includes("document.body.style.overflow = \"hidden\""),
    "LoginModal implements body scroll lock"
  );

  // Test 3: MentorshipSlotPlannerModal.tsx responsive constraints
  const plannerModalPath = path.join(rootDir, "src/components/MentorshipSlotPlannerModal.tsx");
  assert(fs.existsSync(plannerModalPath), "MentorshipSlotPlannerModal.tsx exists");
  const plannerCode = fs.readFileSync(plannerModalPath, "utf-8");

  assert(
    plannerCode.includes("max-h-[calc(100dvh-1.5rem)]"),
    "MentorshipSlotPlannerModal card uses dynamic viewport height max-h-[calc(100dvh-1.5rem)]"
  );
  assert(
    plannerCode.includes("flex-1 min-h-0 overflow-y-auto"),
    "MentorshipSlotPlannerModal body uses flex-1 min-h-0 overflow-y-auto"
  );
  assert(
    plannerCode.includes("my-auto"),
    "MentorshipSlotPlannerModal card uses my-auto"
  );

  // Test 4: PaymentSuccessModal.tsx responsive constraints
  const paymentSuccessPath = path.join(rootDir, "src/components/PaymentSuccessModal.tsx");
  assert(fs.existsSync(paymentSuccessPath), "PaymentSuccessModal.tsx exists");
  const successCode = fs.readFileSync(paymentSuccessPath, "utf-8");

  assert(
    successCode.includes("max-h-[calc(100dvh-1.5rem)]"),
    "PaymentSuccessModal card uses dynamic viewport height max-h-[calc(100dvh-1.5rem)]"
  );
  assert(
    successCode.includes("overflow-y-auto overscroll-contain flex-1 min-h-0"),
    "PaymentSuccessModal content has overflow-y-auto flex-1 min-h-0"
  );
  assert(
    successCode.includes("my-auto"),
    "PaymentSuccessModal card uses my-auto"
  );

  // Test 5: Coupon Partner Portal modal in src/app/coupon/page.tsx
  const couponPagePath = path.join(rootDir, "src/app/coupon/page.tsx");
  assert(fs.existsSync(couponPagePath), "coupon/page.tsx exists");
  const couponPageCode = fs.readFileSync(couponPagePath, "utf-8");

  assert(
    couponPageCode.includes("max-h-[calc(100dvh-1.5rem)]"),
    "Coupon student details modal uses dynamic viewport height max-h-[calc(100dvh-1.5rem)]"
  );
  assert(
    couponPageCode.includes("overflow-y-auto overscroll-contain flex-1 min-h-0"),
    "Coupon student details modal body has overflow-y-auto flex-1 min-h-0"
  );

  console.log(`\nResults: ${passed}/${total} tests passed.`);
}

runTests();
