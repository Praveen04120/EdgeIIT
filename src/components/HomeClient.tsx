"use client";

import React, { useState } from "react";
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
import { BatchPosterData } from "@/lib/batchPosters";
import { CoursePricingCardInfo, fetchLivePricing } from "@/lib/livePricingSync";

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
const CheckoutCouponModal = dynamic(() => import("@/components/CheckoutCouponModal"), { ssr: false });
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
  const [purchasingProgramId, setPurchasingProgramId] = useState<string | null>(null);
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
  const [toastNotice, setToastNotice] = useState<{
    type: "info" | "error";
    message: string;
  } | null>(null);

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window !== "undefined" && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Open Coupon & Checkout modal when user clicks "Buy Now" on any program card
  const handleBuyNow = (programId: string, programName: string, pricing?: any) => {
    setToastNotice(null);
    setCheckoutModalProgram({ id: programId, name: programName, pricing });
  };

  // Proceed with Razorpay payment after coupon application or at original price
  const handleProceedWithPayment = async (couponCode?: string, expectedSellingPrice?: number) => {
    if (!checkoutModalProgram) return;
    const { id: programId, name: programName } = checkoutModalProgram;
    if (purchasingProgramId) return; // Prevent duplicate clicks

    setPurchasingProgramId(programId);
    setToastNotice(null);

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setToastNotice({
          type: "error",
          message: "Unable to load Razorpay payment gateway. Please check your internet connection.",
        });
        setPurchasingProgramId(null);
        return;
      }

      // 1. Create order on backend (validates coupon and enforces exact server price)
      const orderRes = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId,
          couponCode: couponCode || undefined,
          expectedSellingPrice,
          termsAccepted: true,
          termsAcceptedAt: new Date().toISOString(),
          policyVersion: "2026.11",
        }),
      });

      const orderData = await orderRes.json().catch(() => null);

      if (!orderRes.ok || !orderData?.success) {
        if (orderRes.status === 409 && orderData?.priceChanged) {
          await fetchLivePricing(true);
        }
        setToastNotice({
          type: "error",
          message: orderData?.error || "Failed to initialize payment order. Please try again.",
        });
        setPurchasingProgramId(null);
        return;
      }

      // Handle 100% Free Coupon directly
      if (orderData.isFree) {
        setCheckoutModalProgram(null);
        setPurchasingProgramId(null);
        setToastNotice({
          type: "info",
          message: orderData.message || "Enrollment activated! Redirecting to student dashboard...",
        });
        setTimeout(() => {
          window.location.href = orderData.redirectUrl || "/student";
        }, 800);
        return;
      }

      if (!orderData.orderId) {
        setToastNotice({
          type: "error",
          message: "Failed to initialize payment order with Razorpay.",
        });
        setPurchasingProgramId(null);
        return;
      }

      const finalAmountInr = orderData.amount / 100;

      // 2. Open official Razorpay Standard Checkout modal with discounted amount
      const options = {
        key: orderData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount, // discounted paise (e.g. ₹250 = 25000 paise)
        currency: orderData.currency || "INR",
        name: "EdgeIIT",
        description: `${programName} — Online Prep (₹${finalAmountInr})`,
        image: "/icon.png",
        order_id: orderData.orderId,
        prefill: {
          name: "",
          email: "",
          contact: "",
        },
        theme: {
          color: "#173F7A", // EdgeIIT Deep Blue
        },
        modal: {
          ondismiss: () => {
            setPurchasingProgramId(null);
            setToastNotice({
              type: "info",
              message: "Checkout was cancelled. Your card or UPI was not charged.",
            });
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setPurchasingProgramId(null);
          setCheckoutModalProgram(null);

          // 3. Verify Payment Signature on backend
          try {
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderCreationId: response.razorpay_order_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                programId,
                couponCode: couponCode || undefined,
              }),
            });

            const verifyData = await verifyRes.json().catch(() => null);

            if (verifyRes.ok && verifyData?.success && verifyData?.verified) {
              setToastNotice({
                type: "info",
                message: `Payment of ₹${verifyData.amount} verified! Directing to student portal to complete your registration...`,
              });
              const destUrl =
                verifyData.redirectUrl ||
                `/student?reg_token=${encodeURIComponent(verifyData.registrationToken || "")}`;
              setTimeout(() => {
                window.location.href = destUrl;
              }, 800);
            } else {
              setToastNotice({
                type: "error",
                message:
                  verifyData?.error ||
                  "Payment signature verification failed. Please contact admissions with your payment reference.",
              });
            }
          } catch {
            setToastNotice({
              type: "error",
              message:
                "Network interruption during verification. Your payment reference was recorded and will be verified via webhook.",
            });
          }
        },
      };

      const rzpInstance = new (window as any).Razorpay(options);

      rzpInstance.on("payment.failed", (failedRes: any) => {
        setPurchasingProgramId(null);
        const reason =
          failedRes?.error?.description ||
          failedRes?.error?.reason ||
          "Payment was declined by your bank or UPI provider.";
        setToastNotice({
          type: "error",
          message: `Payment Failed: ${reason}`,
        });
      });

      rzpInstance.open();
    } catch {
      setPurchasingProgramId(null);
      setToastNotice({
        type: "error",
        message: "An unexpected error occurred while launching payment checkout.",
      });
    }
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
          purchasingProgramId={purchasingProgramId}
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
          isProcessingPayment={Boolean(purchasingProgramId)}
        />
      )}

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
