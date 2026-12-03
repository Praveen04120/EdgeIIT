"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { fetchLivePricing } from "@/lib/livePricingSync";
import type { PaymentProcessingStage } from "@/components/PaymentProcessingOverlay";

const PENDING_ORDER_STORAGE_KEY = "edgeiit_pending_payment_v1";
const PENDING_ORDER_MAX_AGE_MS = 20 * 60 * 1000; // 20 minutes

interface PendingOrderSnapshot {
  orderId: string;
  programId: string;
  programName: string;
  couponCode?: string;
  amountPaise?: number;
  paymentId?: string;
  signature?: string;
  updatedAt: number;
}

export interface ToastNoticeState {
  type: "info" | "error";
  message: string;
}

export interface PaymentProcessingState {
  isOpen: boolean;
  stage: PaymentProcessingStage;
  programId: string;
  programName: string;
  orderId: string | null;
  paymentId: string | null;
  amountInr: number | null;
  couponCode?: string;
  statusMessage?: string | null;
  errorMessage?: string | null;
  isRetrying?: boolean;
  redirectUrl?: string | null;
}

const INITIAL_PROCESSING_STATE: PaymentProcessingState = {
  isOpen: false,
  stage: "received",
  programId: "",
  programName: "",
  orderId: null,
  paymentId: null,
  amountInr: null,
};

let razorpayScriptPromise: Promise<boolean> | null = null;

export function preloadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if ((window as any).Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener(
        "error",
        () => {
          razorpayScriptPromise = null;
          resolve(false);
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

function savePendingOrder(snapshot: PendingOrderSnapshot) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(snapshot);
  try {
    window.sessionStorage.setItem(PENDING_ORDER_STORAGE_KEY, serialized);
  } catch {
    // ignore storage quota errors
  }
  try {
    window.localStorage.setItem(PENDING_ORDER_STORAGE_KEY, serialized);
  } catch {
    // ignore storage quota errors
  }
}

function loadPendingOrder(): PendingOrderSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.sessionStorage.getItem(PENDING_ORDER_STORAGE_KEY) ||
      window.localStorage.getItem(PENDING_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingOrderSnapshot;
    if (!parsed?.orderId || !parsed.updatedAt) return null;
    if (Date.now() - parsed.updatedAt > PENDING_ORDER_MAX_AGE_MS) {
      clearPendingOrder();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function clearPendingOrder() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PENDING_ORDER_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(PENDING_ORDER_STORAGE_KEY);
  } catch {
    // ignore
  }
}

async function fetchJsonWithTimeout(url: string, init: RequestInit, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

export function useRazorpayCheckout(options?: {
  scopeProgramId?: string;
  onCheckoutModalClose?: () => void;
}) {
  const scopeProgramId = options?.scopeProgramId;
  const onCheckoutModalClose = options?.onCheckoutModalClose;

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [toastNotice, setToastNotice] = useState<ToastNoticeState | null>(null);
  const [processingState, setProcessingState] = useState<PaymentProcessingState>(
    INITIAL_PROCESSING_STATE
  );

  // Synchronous submission lock prevents duplicate order creation on rapid multi-clicks
  const submitLockRef = useRef(false);
  const recoveryCheckedRef = useRef(false);

  const verifyOrRecoverPayment = useCallback(
    async (params: {
      orderId: string;
      programId: string;
      programName: string;
      couponCode?: string;
      amountInr?: number | null;
      paymentId?: string;
      signature?: string;
      quietIfUnpaid?: boolean;
    }) => {
      const {
        orderId,
        programId,
        programName,
        couponCode,
        amountInr,
        paymentId,
        signature,
        quietIfUnpaid = false,
      } = params;

      if (!quietIfUnpaid) {
        onCheckoutModalClose?.();
        setProcessingState({
          isOpen: true,
          stage: "verifying",
          programId,
          programName,
          orderId,
          paymentId: paymentId || null,
          amountInr: amountInr ?? null,
          couponCode,
          statusMessage: "Validating cryptographic payment signature with Razorpay...",
          isRetrying: true,
        });
      }

      const retryDelaysMs = [1500, 2500, 4000, 6000];

      for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
        try {
          const useVerifyEndpoint = Boolean(paymentId && signature && attempt === 0);
          const endpoint = useVerifyEndpoint
            ? "/api/verify-payment"
            : "/api/razorpay/recover-order";
          const payload = useVerifyEndpoint
            ? {
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signature,
                orderCreationId: orderId,
                razorpayOrderId: orderId,
                razorpayPaymentId: paymentId,
                razorpaySignature: signature,
                programId,
                programName,
                couponCode: couponCode || undefined,
              }
            : {
                orderId,
                programId,
                couponCode: couponCode || undefined,
              };

          const { ok, status, data } = await fetchJsonWithTimeout(
            endpoint,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            },
            15000
          );

          if (ok && data?.success && data?.verified) {
            const destUrl =
              data.redirectUrl ||
              `/student?reg_token=${encodeURIComponent(data.registrationToken || "")}`;

            onCheckoutModalClose?.();
            clearPendingOrder();

            setProcessingState({
              isOpen: true,
              stage: "account_setup",
              programId,
              programName: data.courseName || programName,
              orderId,
              paymentId: data.paymentId || paymentId || null,
              amountInr: data.amount ?? amountInr ?? null,
              couponCode,
              statusMessage: "Payment verified! Preparing account setup & Student ID...",
              redirectUrl: destUrl,
              isRetrying: false,
            });

            setTimeout(() => {
              setProcessingState((prev) => ({
                ...prev,
                stage: "redirecting",
                statusMessage: "Redirecting to complete your enrollment...",
              }));
              window.location.assign(destUrl);
            }, 350);
            return;
          }

          // Order exists in Razorpay as strictly unpaid (cancelled cleanly before bank charge)
          if (status === 200 && data?.status === "unpaid") {
            clearPendingOrder();
            if (!quietIfUnpaid) {
              setProcessingState(INITIAL_PROCESSING_STATE);
              setToastNotice({
                type: "info",
                message: "Checkout was cancelled. Your card or UPI was not charged.",
              });
            }
            return;
          }

          // Confirmed bank decline / failed payment
          if (status === 400 && data?.status === "failed") {
            clearPendingOrder();
            onCheckoutModalClose?.();
            if (!quietIfUnpaid) {
              setProcessingState({
                isOpen: true,
                stage: "error",
                programId,
                programName,
                orderId,
                paymentId: paymentId || null,
                amountInr: amountInr ?? null,
                errorMessage:
                  data?.error || "Payment was declined by your bank or UPI provider.",
                isRetrying: false,
              });
            }
            return;
          }

          // Settlement pending (HTTP 202) or transient 5xx: retry cleanly with bounded backoff
          if (status === 202 || status >= 500) {
            if (quietIfUnpaid && status >= 500) {
              return;
            }
            onCheckoutModalClose?.();
            setProcessingState({
              isOpen: true,
              stage: "verifying",
              programId,
              programName,
              orderId,
              paymentId: data?.paymentId || paymentId || null,
              amountInr: amountInr ?? null,
              couponCode,
              statusMessage:
                data?.message ||
                `Confirming bank settlement (attempt ${attempt + 1} of ${retryDelaysMs.length + 1})...`,
              isRetrying: true,
            });

            if (attempt < retryDelaysMs.length) {
              await new Promise((r) => setTimeout(r, retryDelaysMs[attempt]));
              continue;
            }

            // Exhausted auto-retries: keep calm recovery screen with manual check button
            setProcessingState({
              isOpen: true,
              stage: "delayed",
              programId,
              programName,
              orderId,
              paymentId: data?.paymentId || paymentId || null,
              amountInr: amountInr ?? null,
              couponCode,
              statusMessage:
                "Bank confirmation is taking slightly longer than usual. Please click below to re-check your payment without paying again.",
              isRetrying: false,
            });
            return;
          }

          // Unrecoverable 4xx validation error
          clearPendingOrder();
          setProcessingState({
            isOpen: true,
            stage: "error",
            programId,
            programName,
            orderId,
            paymentId: paymentId || null,
            amountInr: amountInr ?? null,
            errorMessage:
              data?.error ||
              "Unable to verify this transaction automatically. Please retry or contact EdgeIIT support.",
            isRetrying: false,
          });
          return;
        } catch {
          if (quietIfUnpaid) {
            return;
          }
          if (attempt < retryDelaysMs.length) {
            setProcessingState((prev) => ({
              ...prev,
              isOpen: true,
              stage: "verifying",
              statusMessage: `Temporary network interruption — retrying verification (${attempt + 2}/${retryDelaysMs.length + 1})...`,
              isRetrying: true,
            }));
            await new Promise((r) => setTimeout(r, retryDelaysMs[attempt]));
            continue;
          }

          setProcessingState({
            isOpen: true,
            stage: "error",
            programId,
            programName,
            orderId,
            paymentId: paymentId || null,
            amountInr: amountInr ?? null,
            couponCode,
            errorMessage:
              "Temporary network error while verifying payment. Your Order Reference is saved — click Retry below without paying again.",
            isRetrying: false,
          });
          return;
        }
      }
    },
    [onCheckoutModalClose]
  );

  // Automatic recovery check on mount (e.g. if user refreshed mid-verification or after UPI app switch)
  useEffect(() => {
    if (recoveryCheckedRef.current) return;
    recoveryCheckedRef.current = true;

    const pending = loadPendingOrder();
    if (!pending) return;

    if (scopeProgramId && pending.programId && pending.programId !== scopeProgramId) {
      return;
    }

    const hasCapturedPayload = Boolean(pending.paymentId && pending.signature);
    verifyOrRecoverPayment({
      orderId: pending.orderId,
      programId: pending.programId,
      programName: pending.programName,
      couponCode: pending.couponCode,
      amountInr: pending.amountPaise ? pending.amountPaise / 100 : null,
      paymentId: pending.paymentId,
      signature: pending.signature,
      quietIfUnpaid: !hasCapturedPayload,
    });
  }, [scopeProgramId, verifyOrRecoverPayment]);

  const initiatePayment = useCallback(
    async (args: {
      programId: string;
      programName: string;
      couponCode?: string;
      expectedSellingPrice?: number;
      idempotencyKey?: string;
    }) => {
      if (submitLockRef.current) return;
      submitLockRef.current = true;
      setIsProcessingPayment(true);
      setToastNotice(null);

      try {
        // Kick off script check and order creation concurrently for maximum speed
        const [scriptReady, orderRes] = await Promise.all([
          preloadRazorpayScript(),
          fetchJsonWithTimeout(
            "/api/create-order",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                programId: args.programId,
                couponCode: args.couponCode || undefined,
                expectedSellingPrice: args.expectedSellingPrice,
                idempotencyKey: args.idempotencyKey || undefined,
                termsAccepted: true,
                termsAcceptedAt: new Date().toISOString(),
                policyVersion: "2026.11",
              }),
            },
            15000
          ),
        ]);

        const orderData = orderRes.data;

        if (!orderRes.ok || !orderData?.success) {
          if (orderRes.status === 409 && orderData?.priceChanged) {
            await fetchLivePricing(true);
          }
          setToastNotice({
            type: "error",
            message: orderData?.error || "Failed to initialize payment order. Please try again.",
          });
          setIsProcessingPayment(false);
          submitLockRef.current = false;
          return;
        }

        // Handle 100% Free Coupon directly
        if (orderData.isFree) {
          clearPendingOrder();
          onCheckoutModalClose?.();
          setIsProcessingPayment(false);
          submitLockRef.current = false;

          const destUrl = orderData.redirectUrl || "/student";
          setProcessingState({
            isOpen: true,
            stage: "redirecting",
            programId: args.programId,
            programName: args.programName,
            orderId: orderData.orderId || null,
            paymentId: orderData.paymentId || null,
            amountInr: 0,
            statusMessage:
              orderData.message || "Enrollment verified! Redirecting to account setup...",
            redirectUrl: destUrl,
          });
          window.location.assign(destUrl);
          return;
        }

        if (!scriptReady || typeof (window as any).Razorpay !== "function") {
          setToastNotice({
            type: "error",
            message:
              "Unable to load Razorpay payment gateway. Please check your internet connection and retry.",
          });
          setIsProcessingPayment(false);
          submitLockRef.current = false;
          return;
        }

        if (!orderData.orderId) {
          setToastNotice({
            type: "error",
            message: "Failed to initialize payment order with Razorpay.",
          });
          setIsProcessingPayment(false);
          submitLockRef.current = false;
          return;
        }

        const finalAmountInr = orderData.amount / 100;

        // Persist order reference BEFORE opening Razorpay for interrupted callback recovery
        savePendingOrder({
          orderId: orderData.orderId,
          programId: args.programId,
          programName: args.programName,
          couponCode: args.couponCode,
          amountPaise: orderData.amount,
          updatedAt: Date.now(),
        });

        const razorpayOptions = {
          key: orderData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          amount: orderData.amount,
          currency: orderData.currency || "INR",
          name: "EdgeIIT",
          description: `${args.programName} (₹${finalAmountInr})`,
          image: "/icon.png",
          order_id: orderData.orderId,
          prefill: {
            name: "",
            email: "",
            contact: "",
          },
          theme: {
            color: "#173F7A",
          },
          modal: {
            ondismiss: () => {
              setIsProcessingPayment(false);
              submitLockRef.current = false;

              // Quietly confirm with backend whether UPI/bank capture completed right before modal closed
              verifyOrRecoverPayment({
                orderId: orderData.orderId,
                programId: args.programId,
                programName: args.programName,
                couponCode: args.couponCode,
                amountInr: finalAmountInr,
                quietIfUnpaid: true,
              });
              setToastNotice({
                type: "info",
                message: "Checkout was closed. If money was not debited, you can retry anytime.",
              });
            },
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            setIsProcessingPayment(false);
            submitLockRef.current = false;
            onCheckoutModalClose?.();

            // Persist payment callback tokens immediately & show full-screen Processing screen
            savePendingOrder({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              programId: args.programId,
              programName: args.programName,
              couponCode: args.couponCode,
              amountPaise: orderData.amount,
              updatedAt: Date.now(),
            });

            setProcessingState({
              isOpen: true,
              stage: "received",
              programId: args.programId,
              programName: args.programName,
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              amountInr: finalAmountInr,
              couponCode: args.couponCode,
              statusMessage: "Payment received from Razorpay. Verifying signature...",
              isRetrying: true,
            });

            await verifyOrRecoverPayment({
              orderId: response.razorpay_order_id,
              programId: args.programId,
              programName: args.programName,
              couponCode: args.couponCode,
              amountInr: finalAmountInr,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              quietIfUnpaid: false,
            });
          },
        };

        const rzpInstance = new (window as any).Razorpay(razorpayOptions);
        rzpInstance.on("payment.failed", (failedRes: any) => {
          setIsProcessingPayment(false);
          submitLockRef.current = false;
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
      } catch (err: any) {
        console.error("[Checkout Launch Error]:", err);
        setToastNotice({
          type: "error",
          message:
            err?.name === "AbortError"
              ? "Request timed out while preparing checkout. Please retry."
              : "An unexpected error occurred while launching checkout. Please retry.",
        });
        setIsProcessingPayment(false);
        submitLockRef.current = false;
      }
    },
    [onCheckoutModalClose, verifyOrRecoverPayment]
  );

  const retryPendingVerification = useCallback(() => {
    if (!processingState.orderId) return;
    verifyOrRecoverPayment({
      orderId: processingState.orderId,
      programId: processingState.programId,
      programName: processingState.programName,
      couponCode: processingState.couponCode,
      amountInr: processingState.amountInr,
      paymentId: processingState.paymentId || undefined,
      quietIfUnpaid: false,
    });
  }, [processingState, verifyOrRecoverPayment]);

  const dismissProcessingOverlay = useCallback(() => {
    clearPendingOrder();
    setProcessingState(INITIAL_PROCESSING_STATE);
  }, []);

  return {
    isProcessingPayment,
    toastNotice,
    setToastNotice,
    processingState,
    initiatePayment,
    retryPendingVerification,
    dismissProcessingOverlay,
  };
}
