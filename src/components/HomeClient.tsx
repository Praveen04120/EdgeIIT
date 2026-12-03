"use client";

import React, { useState, useCallback } from "react";
import { X, AlertCircle, CheckCircle2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import FreeCounsellingBanner from "@/components/FreeCounsellingBanner";
import IntroSection from "@/components/IntroSection";
import FeaturePreviews from "@/components/FeaturePreviews";
import DetailedFeatures from "@/components/DetailedFeatures";
import ProgramsSection from "@/components/ProgramsSection";
import dynamic from "next/dynamic";
import ScrollObserver from "@/components/ScrollObserver";
import CheckoutCouponModal from "@/components/CheckoutCouponModal";
import PaymentProcessingOverlay from "@/components/PaymentProcessingOverlay";
import { BatchPosterData } from "@/lib/batchPosters";
import { CoursePricingCardInfo } from "@/lib/livePricingSync";
import { useRazorpayCheckout, preloadRazorpayScript } from "@/lib/useRazorpayCheckout";

const GuaranteePromoSection = dynamic(() => import("@/components/GuaranteePromoSection"));
const MentorshipSection = dynamic(() => import("@/components/MentorshipSection"));
const WhyScoreGrade = dynamic(() => import("@/components/WhyScoreGrade"));
const HowItWorks = dynamic(() => import("@/components/HowItWorks"));
const VisualShowcase = dynamic(() => import("@/components/VisualShowcase"));
const PerspectiveSection = dynamic(() => import("@/components/PerspectiveSection"));
const AboutSection = dynamic(() => import("@/components/AboutSection"));
const FaqSection = dynamic(() => import("@/components/FaqSection"));
const FinalCta = dynamic(() => import("@/components/FinalCta"));
const Footer = dynamic(() => import("@/components/Footer"));
const FloatingActionBar = dynamic(() => import("@/components/FloatingActionBar"), { ssr: false });
const LoginModal = dynamic(() => import("@/components/LoginModal"), { ssr: false });
const PaymentSuccessModal = dynamic(() => import("@/components/PaymentSuccessModal"), { ssr: false });
const DraggableCounsellingWidget = dynamic(() => import("@/components/DraggableCounsellingWidget"), { ssr: false });

declare global {
  interface Window {
    Razorpay?: any;
  }
}

interface HomeClientProps {
  initialPosters?: Record<string, BatchPosterData>;
  initialPricing?: Record<string, CoursePricingCardInfo>;
}

export default function HomeClient({ initialPosters, initialPricing }: HomeClientProps) {
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [activeExam, setActiveExam] = useState<"JEE" | "NEET">("JEE");

  // Buy Now payment state
  const [checkoutModalProgram, setCheckoutModalProgram] = useState<{
    id: string;
    name: string;
    pricing?: {
      actualPrice: number;
      discountedPrice: number;
      hasDiscount: boolean;
      courseDiscount: number;
      sellingPrice: number;
    };
  } | null>(null);
  const [successPayment, setSuccessPayment] = useState<{
    orderId: string;
    paymentId: string;
    programName: string;
    amount: number;
  } | null>(null);

  const closeCheckoutModal = useCallback(() => {
    setCheckoutModalProgram(null);
  }, []);

  const {
    isProcessingPayment,
    toastNotice,
    setToastNotice,
    processingState,
    initiatePayment,
    retryPendingVerification,
    dismissProcessingOverlay,
  } = useRazorpayCheckout({
    onCheckoutModalClose: closeCheckoutModal,
  });

  // Open Coupon & Checkout modal immediately when user clicks "Buy Now"
  const handleBuyNow = (programId: string, programName: string, pricing?: any) => {
    setToastNotice(null);
    preloadRazorpayScript();
    setCheckoutModalProgram({ id: programId, name: programName, pricing });
  };

  // Proceed with Razorpay payment (single-flight locked, with server-side idempotency & recovery)
  const handleProceedWithPayment = async (
    couponCode?: string,
    expectedSellingPrice?: number,
    idempotencyKey?: string
  ) => {
    if (!checkoutModalProgram) return;
    await initiatePayment({
      programId: checkoutModalProgram.id,
      programName: checkoutModalProgram.name,
      couponCode,
      expectedSellingPrice,
      idempotencyKey,
    });
  };

  const handleScrollToPrograms = () => {
    const el = document.getElementById("programs");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased relative selection:bg-[#E5CBA9] selection:text-[#173F7A]">
      <ScrollObserver />

      {/* SECTION A — Header and navigation */}
      <Navbar
        onOpenLogin={() => setLoginModalOpen(true)}
      />

      <main className="flex-1">
        {/* SECTION B — Hero section */}
        <Hero
          onExplorePrograms={handleScrollToPrograms}
        />

        {/* Prominent Free Counselling Callout Banner */}
        <FreeCounsellingBanner />

        {/* SECTION C — Short introduction */}
        <IntroSection />

        {/* SECTION F — Three key feature previews */}
        <FeaturePreviews />

        {/* SECTION G — Three detailed feature sections */}
        <DetailedFeatures />

        {/* SECTION H — Programs and course categories */}
        <ProgramsSection
          onBuyNow={handleBuyNow}
          purchasingProgramId={isProcessingPayment ? checkoutModalProgram?.id || null : null}
          activeExam={activeExam}
          onTabChange={setActiveExam}
          initialPosters={initialPosters}
          initialPricing={initialPricing}
        />

        {/* SECTION H.2 — Guarantee Promotion Section (JEE / NEET) */}
        <GuaranteePromoSection
          exam={activeExam}
          onSelectBatch={(batchId) => {
            const el = document.getElementById(batchId);
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          }}
        />

        {/* SECTION I — Mentorship and student support */}
        <MentorshipSection />

        {/* SECTION J — Why EdgeIIT */}
        <WhyScoreGrade />

        {/* SECTION K — How It Works */}
        <HowItWorks />

        {/* SECTION L — Original visual showcase */}
        <VisualShowcase />

        {/* SECTION M — Student and parent perspective */}
        <PerspectiveSection />

        {/* SECTION N — About EdgeIIT */}
        <AboutSection />

        {/* SECTION O — FAQ accordion */}
        <FaqSection />

        {/* SECTION P — Final call to action */}
        <FinalCta
          onExplorePrograms={handleScrollToPrograms}
        />
      </main>

      {/* SECTION Q — Footer */}
      <Footer
        onOpenLogin={() => setLoginModalOpen(true)}
      />

      {/* Checkout and Coupon Code Modal */}
      {checkoutModalProgram && (
        <CheckoutCouponModal
          isOpen={Boolean(checkoutModalProgram)}
          onClose={() => setCheckoutModalProgram(null)}
          programId={checkoutModalProgram.id}
          programName={checkoutModalProgram.name}
          initialPricing={checkoutModalProgram.pricing}
          onProceedToPay={handleProceedWithPayment}
          isProcessingPayment={isProcessingPayment}
        />
      )}

      {/* Full-Screen Dedicated Payment Processing & Recovery Overlay */}
      <PaymentProcessingOverlay
        isOpen={processingState.isOpen}
        stage={processingState.stage}
        programName={processingState.programName}
        orderId={processingState.orderId}
        paymentId={processingState.paymentId}
        amountInr={processingState.amountInr}
        statusMessage={processingState.statusMessage}
        errorMessage={processingState.errorMessage}
        isRetrying={processingState.isRetrying}
        onRetryVerification={retryPendingVerification}
        onDismissError={dismissProcessingOverlay}
        redirectUrl={processingState.redirectUrl}
      />

      {/* Payment Success Confirmation Modal */}
      <PaymentSuccessModal
        isOpen={Boolean(successPayment)}
        onClose={() => setSuccessPayment(null)}
        data={successPayment}
      />

      {/* Toast Notice (Cancellation, Network Error, Payment Decline) */}
      {toastNotice && (
        <div
          role="alert"
          className={`fixed bottom-20 sm:bottom-24 right-4 sm:right-6 z-50 p-4 rounded-2xl shadow-xl border flex items-center gap-3 max-w-md animate-scaleUp ${
            toastNotice.type === "error"
              ? "bg-red-50 border-red-200 text-red-900"
              : "bg-blue-50 border-blue-200 text-[#173F7A]"
          }`}
        >
          {toastNotice.type === "error" ? (
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#315C96] flex-shrink-0" />
          )}
          <span className="text-xs font-medium leading-snug flex-1">{toastNotice.message}</span>
          <button
            onClick={() => setToastNotice(null)}
            className="p-1 rounded-lg hover:bg-black/5 text-slate-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Login Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />

      {/* Floating Quick Navigation Bar */}
      <FloatingActionBar
        onExplorePrograms={handleScrollToPrograms}
      />

      {/* Single Consistent Floating Counselling Widget */}
      <DraggableCounsellingWidget />
    </div>
  );
}
