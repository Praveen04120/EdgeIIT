"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { COUPON_PORTAL_URL } from "@/data/config";
import {
  TicketPercent,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Edit2,
  Trash2,
  Eye,
  Power,
  PowerOff,
  Copy,
  Calendar,
  Users,
  Percent,
  IndianRupee,
  Clock,
  Sparkles,
  ExternalLink,
  X,
  ChevronRight,
  ShieldCheck,
  Check,
  TrendingUp,
  KeyRound,
  EyeOff,
  Building2,
} from "lucide-react";

export interface BatchItem {
  id: string;
  name: string;
  course_id?: string;
  courses?: {
    name: string;
    exam_category: string;
    code?: string;
  };
  selling_price?: number;
  actual_price?: number;
  discounted_price?: number;
}

export interface CouponItem {
  id: string;
  code: string;
  discount_amount: number;
  applicable_batch_ids: string[];
  max_redemptions: number | null;
  successful_redemptions: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  description: string | null;
  created_at: string;
  updated_at: string;
  status?: "active" | "inactive" | "expired";
  discount_percentage?: number;
  total_discount_given?: number;
  referral_portal_enabled?: boolean;
  referral_status?: "CONFIGURED" | "DISABLED" | "NOT_CONFIGURED";
  partner_name?: string | null;
}

export interface RedemptionItem {
  id: string;
  coupon_id: string;
  coupon_code_snapshot: string;
  student_id: string | null;
  studentId?: string | null;
  student_name: string | null;
  student_email: string | null;
  studentName?: string | null;
  studentEmail?: string | null;
  batch_id: string;
  batchName?: string | null;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  original_amount: number;
  discount_amount: number;
  final_amount: number;
  status: string;
  redeemed_at: string;
  created_at: string;
}

function formatRupees(amount: number | null | undefined): number {
  if (typeof amount !== "number" || isNaN(amount)) return 0;
  // If stored in paise (> 5000), convert to integer rupees
  if (amount > 5000) return Math.round(amount / 100);
  return amount;
}

export default function CouponsManagement() {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [deletingCouponId, setDeletingCouponId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "expired">("all");
  const [batchFilter, setBatchFilter] = useState<string>("all");

  // Modals & Drawers
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);
  const [viewingCoupon, setViewingCoupon] = useState<CouponItem | null>(null);
  const [redemptions, setRedemptions] = useState<RedemptionItem[]>([]);
  const [loadingRedemptions, setLoadingRedemptions] = useState(false);

  // Form State
  const [formCode, setFormCode] = useState("");
  const [formDiscount, setFormDiscount] = useState<number>(500);
  const [formBatches, setFormBatches] = useState<string[]>([]);
  const [formUnlimitedUsage, setFormUnlimitedUsage] = useState(true);
  const [formMaxUsage, setFormMaxUsage] = useState<number>(100);
  const [formUnlimitedValidity, setFormUnlimitedValidity] = useState(true);
  const [formStartDate, setFormStartDate] = useState<string>("");
  const [formExpiryDate, setFormExpiryDate] = useState<string>("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formDescription, setFormDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Referral Portal Access State
  const [formReferralEnabled, setFormReferralEnabled] = useState(false);
  const [formPartnerName, setFormPartnerName] = useState("");
  const [formReferralPassword, setFormReferralPassword] = useState("");
  const [formConfirmPassword, setFormConfirmPassword] = useState("");
  const [showFormPassword, setShowFormPassword] = useState(false);

  // Dedicated Referral Access Management Modal State
  const [accessModalCoupon, setAccessModalCoupon] = useState<CouponItem | null>(null);
  const [accessEnabled, setAccessEnabled] = useState(false);
  const [accessPartnerName, setAccessPartnerName] = useState("");
  const [accessPassword, setAccessPassword] = useState("");
  const [accessConfirmPassword, setAccessConfirmPassword] = useState("");
  const [showAccessPassword, setShowAccessPassword] = useState(false);
  const [isSubmittingAccess, setIsSubmittingAccess] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  // Fetch Coupons and Batches directly from real Supabase database
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const timestamp = Date.now();
      const [couponsRes, batchesRes] = await Promise.all([
        fetch(`/api/admin/coupons?_t=${timestamp}`, { cache: "no-store" }),
        fetch(`/api/admin/batches?_t=${timestamp}`, { cache: "no-store" }),
      ]);

      const couponsData = await couponsRes.json().catch(() => null);
      if (couponsRes.ok && couponsData?.success) {
        setCoupons(couponsData.coupons || []);
        if (Array.isArray(couponsData.batches) && couponsData.batches.length > 0) {
          setBatches((prev) => (prev.length === 0 ? couponsData.batches : prev));
        }
      } else {
        setError(couponsData?.error || "Unable to load coupons. Please try again.");
      }

      if (batchesRes.ok) {
        const batchesData = await batchesRes.json().catch(() => null);
        if (batchesData?.success && Array.isArray(batchesData.batches) && batchesData.batches.length > 0) {
          setBatches(batchesData.batches);
        }
      }
    } catch {
      setError("Unable to load coupons. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Copy code helper
  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Helper map for batch id -> batch name
  const batchMap = useMemo(() => {
    const map = new Map<string, string>();
    batches.forEach((b) => map.set(b.id, b.name));
    return map;
  }, [batches]);

  // Helper map for batch id -> authentic dynamic selling price
  const batchPriceMap = useMemo(() => {
    const map = new Map<string, number>();
    batches.forEach((b) => {
      if (typeof b.selling_price === "number") {
        map.set(b.id, b.selling_price);
      }
    });
    return map;
  }, [batches]);

  // Selected batch selling prices from authentic database
  const selectedBatchPrices = useMemo(() => {
    return formBatches
      .map((id) => batchPriceMap.get(id))
      .filter((p): p is number => typeof p === "number" && !isNaN(p));
  }, [formBatches, batchPriceMap]);

  // Minimum selected batch price determines the maximum allowed coupon discount at creation
  const minBatchPrice = useMemo(() => {
    if (selectedBatchPrices.length === 0) return null;
    return Math.min(...selectedBatchPrices);
  }, [selectedBatchPrices]);

  const maxAllowedDiscount = minBatchPrice;

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = coupons.length;
    let active = 0;
    let inactive = 0;
    let expired = 0;
    let totalRedemptions = 0;
    let totalDiscountGiven = 0;

    const now = new Date();

    coupons.forEach((c) => {
      const isExpired = c.expires_at ? new Date(c.expires_at) < now : false;
      if (isExpired) {
        expired++;
      } else if (c.is_active) {
        active++;
      } else {
        inactive++;
      }
      totalRedemptions += c.successful_redemptions || 0;
      totalDiscountGiven += (c.successful_redemptions || 0) * c.discount_amount;
    });

    return {
      total,
      active,
      inactive,
      expired,
      totalRedemptions,
      totalDiscountGiven,
    };
  }, [coupons]);

  // Filtered Coupons
  const filteredCoupons = useMemo(() => {
    const now = new Date();
    return coupons.filter((c) => {
      // Search
      const search = searchQuery.trim().toLowerCase();
      if (search) {
        const matchesCode = c.code.toLowerCase().includes(search);
        const matchesDesc = (c.description || "").toLowerCase().includes(search);
        if (!matchesCode && !matchesDesc) return false;
      }

      // Status
      const isExpired = c.expires_at ? new Date(c.expires_at) < now : false;
      if (statusFilter === "active" && (!c.is_active || isExpired)) return false;
      if (statusFilter === "inactive" && (c.is_active || isExpired)) return false;
      if (statusFilter === "expired" && !isExpired) return false;

      // Batch
      if (batchFilter !== "all") {
        if (!c.applicable_batch_ids.includes(batchFilter)) return false;
      }

      return true;
    });
  }, [coupons, searchQuery, statusFilter, batchFilter]);

  // Open Create Modal
  const openCreateModal = () => {
    setEditingCoupon(null);
    setFormCode("");
    setFormDiscount(500);
    setFormBatches(batches.map((b) => b.id)); // Default: select all batches
    setFormUnlimitedUsage(true);
    setFormMaxUsage(100);
    setFormUnlimitedValidity(true);
    setFormStartDate("");
    setFormExpiryDate("");
    setFormIsActive(true);
    setFormDescription("");
    setFormReferralEnabled(false);
    setFormPartnerName("");
    setFormReferralPassword("");
    setFormConfirmPassword("");
    setShowFormPassword(false);
    setShowCreateModal(true);
  };

  // Open Edit Modal
  const openEditModal = (coupon: CouponItem) => {
    setEditingCoupon(coupon);
    setFormCode(coupon.code);
    setFormDiscount(coupon.discount_amount);
    setFormBatches(coupon.applicable_batch_ids || []);
    setFormUnlimitedUsage(coupon.max_redemptions === null);
    setFormMaxUsage(coupon.max_redemptions || 100);
    setFormUnlimitedValidity(!coupon.expires_at);
    setFormStartDate(coupon.starts_at ? new Date(coupon.starts_at).toISOString().slice(0, 16) : "");
    setFormExpiryDate(coupon.expires_at ? new Date(coupon.expires_at).toISOString().slice(0, 16) : "");
    setFormIsActive(coupon.is_active);
    setFormDescription(coupon.description || "");
    setFormReferralEnabled(Boolean(coupon.referral_portal_enabled));
    setFormPartnerName(coupon.partner_name || "");
    setFormReferralPassword("");
    setFormConfirmPassword("");
    setShowFormPassword(false);
    setShowCreateModal(true);
  };

  // Open Dedicated Referral Access Modal
  const openAccessModal = (coupon: CouponItem) => {
    setAccessModalCoupon(coupon);
    setAccessEnabled(Boolean(coupon.referral_portal_enabled));
    setAccessPartnerName(coupon.partner_name || "");
    setAccessPassword("");
    setAccessConfirmPassword("");
    setShowAccessPassword(false);
    setAccessError(null);
  };

  // Handle Save Dedicated Referral Access Modal
  const handleSaveAccessModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessModalCoupon) return;
    setIsSubmittingAccess(true);
    setAccessError(null);

    if (accessPassword) {
      if (accessPassword.length < 8) {
        setAccessError("Referral password must be at least 8 characters in length.");
        setIsSubmittingAccess(false);
        return;
      }
      if (accessPassword !== accessConfirmPassword) {
        setAccessError("Passwords do not match. Please verify both password fields.");
        setIsSubmittingAccess(false);
        return;
      }
    } else if (accessEnabled && accessModalCoupon.referral_status === "NOT_CONFIGURED") {
      setAccessError("Please enter a referral password (min 8 chars) to configure portal access.");
      setIsSubmittingAccess(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: accessModalCoupon.id,
          referral_portal_enabled: accessEnabled,
          partner_name: accessPartnerName.trim() || null,
          ...(accessPassword ? { referral_password: accessPassword } : {}),
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data?.coupon) {
        setSuccessMessage(
          `Referral Code Tracking Portal access for coupon "${accessModalCoupon.code}" updated successfully!`
        );
        setAccessModalCoupon(null);
        fetchData();
      } else {
        setAccessError(data?.error || "Failed to update referral access.");
      }
    } catch {
      setAccessError("Network error while updating referral access. Please try again.");
    } finally {
      setIsSubmittingAccess(false);
    }
  };

  // Open View Details Drawer
  const openViewDrawer = async (coupon: CouponItem) => {
    setViewingCoupon(coupon);
    setLoadingRedemptions(true);
    try {
      const res = await fetch(`/api/admin/coupons/redemptions?couponId=${encodeURIComponent(coupon.id)}`);
      const data = await res.json();
      if (data.success) {
        setRedemptions(data.redemptions || []);
      } else {
        setRedemptions([]);
      }
    } catch {
      setRedemptions([]);
    } finally {
      setLoadingRedemptions(false);
    }
  };

  // Form Batch Checkbox Toggle
  const toggleBatchSelection = (batchId: string) => {
    setFormBatches((prev) =>
      prev.includes(batchId) ? prev.filter((id) => id !== batchId) : [...prev, batchId]
    );
  };

  const selectAllBatches = () => {
    setFormBatches(batches.map((b) => b.id));
  };

  const deselectAllBatches = () => {
    setFormBatches([]);
  };

  // Handle Create or Update Submission
  const handleSubmitCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    // Validation
    const cleanCode = formCode.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanCode) {
      setError("Please provide a valid coupon code.");
      setIsSubmitting(false);
      return;
    }

    if (!formDiscount || formDiscount <= 0) {
      setError("Discount amount must be a positive number.");
      setIsSubmitting(false);
      return;
    }

    if (formBatches.length === 0) {
      setError("Please select at least one applicable batch.");
      setIsSubmitting(false);
      return;
    }

    if (minBatchPrice === null) {
      setError("Unable to resolve batch pricing. Please ensure eligible batches are selected.");
      setIsSubmitting(false);
      return;
    }

    if (formDiscount > minBatchPrice) {
      setError(`The coupon discount cannot exceed the minimum current price of the selected batches (₹${minBatchPrice}).`);
      setIsSubmitting(false);
      return;
    }

    // Referral Code Tracking Portal validation
    if (formReferralEnabled) {
      if (!editingCoupon && !formReferralPassword) {
        setError("Please enter a Referral Code Tracking Portal password (minimum 8 characters).");
        setIsSubmitting(false);
        return;
      }
      if (formReferralPassword) {
        if (formReferralPassword.length < 8) {
          setError("Referral Code Tracking Portal password must be at least 8 characters in length.");
          setIsSubmitting(false);
          return;
        }
        if (formReferralPassword !== formConfirmPassword) {
          setError("Referral Code Tracking Portal passwords do not match. Please verify.");
          setIsSubmitting(false);
          return;
        }
      }
    }

    const payload: any = {
      id: editingCoupon?.id,
      code: cleanCode,
      discount_amount: Number(formDiscount),
      applicable_batch_ids: formBatches,
      max_redemptions: formUnlimitedUsage ? null : Number(formMaxUsage),
      starts_at: formStartDate ? new Date(formStartDate).toISOString() : null,
      expires_at: formUnlimitedValidity || !formExpiryDate ? null : new Date(formExpiryDate).toISOString(),
      is_active: formIsActive,
      description: formDescription.trim() || null,
      referral_portal_enabled: formReferralEnabled,
      partner_name: formPartnerName.trim() || null,
    };

    if (formReferralPassword) {
      payload.referral_password = formReferralPassword;
    }

    try {
      const url = "/api/admin/coupons";
      const method = editingCoupon ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data?.coupon) {
        setSuccessMessage(
          editingCoupon
            ? `Coupon "${cleanCode}" updated successfully in Supabase!`
            : `Coupon "${cleanCode}" created successfully with ₹${formDiscount} discount!`
        );
        setShowCreateModal(false);
        setEditingCoupon(null);
        // Clear active filters so the newly created coupon is immediately in view
        setSearchQuery("");
        setStatusFilter("all");
        setBatchFilter("all");
        // Prepend confirmed coupon immediately into state
        setCoupons((prev) => [data.coupon, ...prev.filter((c) => c.id !== data.coupon.id)]);
        fetchData();
      } else {
        setError(data?.error || "Failed to save coupon in database.");
      }
    } catch {
      setError("Network error while saving coupon. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active/Inactive Status
  const handleToggleActive = async (coupon: CouponItem) => {
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: coupon.id,
          is_active: !coupon.is_active,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setSuccessMessage(
          `Coupon "${coupon.code}" is now ${!coupon.is_active ? "ACTIVE" : "INACTIVE"}.`
        );
        setCoupons((prev) =>
          prev.map((c) => (c.id === coupon.id ? { ...c, is_active: !coupon.is_active } : c))
        );
        fetchData();
      } else {
        setError(data?.error || "Failed to toggle status");
      }
    } catch {
      setError("Failed to change coupon status. Please try again.");
    }
  };

  // Delete or Archive Coupon (strictly synchronized with database confirmation)
  const handleDeleteCoupon = async (coupon: CouponItem) => {
    if (deletingCouponId) return;

    const isRedeemed = coupon.successful_redemptions > 0;
    const confirmPrompt = isRedeemed
      ? `Coupon "${coupon.code}" has ${coupon.successful_redemptions} historical redemption(s). Confirming will archive and remove it from your active coupon list while preserving all student payment and redemption audit records. Proceed?`
      : `Are you sure you want to permanently delete coupon "${coupon.code}"? This will permanently remove the record from the database.`;

    if (!window.confirm(confirmPrompt)) return;

    setDeletingCouponId(coupon.id);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch(`/api/admin/coupons?id=${encodeURIComponent(coupon.id)}`, {
        method: "DELETE",
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        // Refresh fresh list directly from database first so UI matches persisted state
        await fetchData();

        if (data.disabledInstead) {
          setSuccessMessage(
            data.message ||
              `Coupon "${coupon.code}" has ${coupon.successful_redemptions} redemptions and was deactivated to protect financial audit history.`
          );
        } else if (data.archived) {
          setSuccessMessage(
            data.message ||
              `Coupon "${coupon.code}" was archived and removed from your active list while preserving financial audit history.`
          );
        } else {
          setSuccessMessage(
            data.message || `Coupon "${coupon.code}" was permanently deleted from the database.`
          );
        }
      } else {
        setError(data?.error || "Failed to delete coupon from database. Please try again.");
      }
    } catch {
      setError("Unable to delete coupon. Please check your connection and try again.");
    } finally {
      setDeletingCouponId(null);
    }
  };

  // Real-time calculation helpers for form
  const calcDiscountPercent = useMemo(() => {
    if (!formDiscount || formDiscount <= 0 || !minBatchPrice) return 0;
    return Number(((formDiscount / minBatchPrice) * 100).toFixed(2));
  }, [formDiscount, minBatchPrice]);

  const calcFinalPayable = useMemo(() => {
    if (!minBatchPrice) return 0;
    return Math.max(0, minBatchPrice - (formDiscount || 0));
  }, [formDiscount, minBatchPrice]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-[#102A54] via-[#173F7A] to-[#1E4D8F] text-[#FFFDF9] shadow-lg border border-[#315C96]/30">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#E5CBA9]/20 text-[#E5CBA9] border border-[#E5CBA9]/30">
              <TicketPercent className="w-3.5 h-3.5" /> Promotion Engine
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" /> Razorpay LIVE Connected
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FFFDF9]">
            Coupon Codes Management
          </h1>
          <p className="text-xs sm:text-sm text-[#FFFDF9]/80 max-w-2xl">
            Create fixed rupee discounts (e.g. ₹500 off), restrict coupons to specific batches, configure usage limits, and track real-time Razorpay redemptions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={fetchData}
            title="Refresh coupons"
            className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-[#FFFDF9] transition-all border border-white/10"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-[#E5CBA9] text-[#102A54] hover:bg-[#F0DECA] transition-all shadow-md shadow-black/20"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        </div>
      </div>

      {/* 2. Notifications */}
      {error && (
        <div className="flex items-center justify-between p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs sm:text-sm animate-in fade-in">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center justify-between p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-xs sm:text-sm animate-in fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 3. Coupon Dashboard Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Coupons</span>
            <TicketPercent className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-black text-foreground">{metrics.total}</p>
          <p className="text-[10px] text-muted-foreground">Configured in system</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Active</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-emerald-600">{metrics.active}</p>
          <p className="text-[10px] text-muted-foreground">Ready for checkout</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Inactive</span>
            <PowerOff className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600">{metrics.inactive}</p>
          <p className="text-[10px] text-muted-foreground">Disabled by admin</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Expired</span>
            <Clock className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-black text-rose-600">{metrics.expired}</p>
          <p className="text-[10px] text-muted-foreground">Past validity date</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Redemptions</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-black text-indigo-600">{metrics.totalRedemptions}</p>
          <p className="text-[10px] text-muted-foreground">Successful live orders</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Discount Given</span>
            <IndianRupee className="w-4 h-4 text-[#173F7A]" />
          </div>
          <p className="text-2xl font-black text-[#173F7A]">
            ₹{metrics.totalDiscountGiven.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-muted-foreground">Total student savings</p>
        </div>
      </div>

      {/* 4. Search and Filter Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl bg-card border border-border/60 shadow-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search coupon code (e.g. EDGE500)..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/40 border border-border/50 text-xs">
            <Filter className="w-3.5 h-3.5 text-muted-foreground" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-transparent text-xs text-foreground font-medium focus:outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
              <option value="expired">Expired Only</option>
            </select>
          </div>

          {/* Batch Filter */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/40 border border-border/50 text-xs">
            <Users className="w-3.5 h-3.5 text-muted-foreground" />
            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="bg-transparent text-xs text-foreground font-medium focus:outline-none cursor-pointer"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-muted-foreground px-2 hidden lg:block">
            Showing <strong className="text-foreground">{filteredCoupons.length}</strong> of {coupons.length}
          </div>
        </div>
      </div>

      {/* 5. Coupons Table */}
      <div className="rounded-3xl bg-card border border-border/60 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <RefreshCw className="w-8 h-8 animate-spin text-[#173F7A] mb-3" />
            <p className="text-xs font-semibold">Loading EdgeIIT coupon codes...</p>
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground mx-auto flex items-center justify-center">
              <TicketPercent className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-foreground">
              {coupons.length === 0 ? "No coupons created yet." : "No matching coupon codes found"}
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {coupons.length === 0
                ? "No promotional coupons have been created in the database yet. Click below to add one."
                : "Try clearing search or filters to see existing coupons."}
            </p>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F]"
            >
              <Plus className="w-3.5 h-3.5" /> Create Coupon
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 border-b border-border/60 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Coupon Code</th>
                  <th className="py-3.5 px-4">Discount</th>
                  <th className="py-3.5 px-4">Applicable Batches</th>
                  <th className="py-3.5 px-4">Usage</th>
                  <th className="py-3.5 px-4">Validity</th>
                  <th className="py-3.5 px-4">Referral Access</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredCoupons.map((coupon) => {
                  const now = new Date();
                  const isExpired = coupon.expires_at ? new Date(coupon.expires_at) < now : false;
                  const isFuture = coupon.starts_at ? new Date(coupon.starts_at) > now : false;
                  const couponBatchPrices = (coupon.applicable_batch_ids || [])
                    .map((id) => batchPriceMap.get(id))
                    .filter((p): p is number => typeof p === "number" && p > 0);
                  const couponMinPrice = couponBatchPrices.length > 0 ? Math.min(...couponBatchPrices) : null;
                  const isAllBatches =
                    coupon.applicable_batch_ids.length === batches.length ||
                    coupon.applicable_batch_ids.length >= 6;

                  return (
                    <tr
                      key={coupon.id}
                      className="hover:bg-muted/30 transition-colors group"
                    >
                      {/* 1. Code */}
                      <td className="py-4 px-4 font-mono font-bold text-foreground">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20 text-xs tracking-wider">
                            {coupon.code}
                          </span>
                          <button
                            onClick={() => handleCopy(coupon.code)}
                            title="Copy code"
                            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {copiedCode === coupon.code ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        {coupon.description && (
                          <p className="text-[10px] text-muted-foreground font-sans font-normal mt-1 max-w-xs truncate">
                            {coupon.description}
                          </p>
                        )}
                      </td>

                      {/* 2. Discount */}
                      <td className="py-4 px-4">
                        <div className="flex items-baseline gap-1.5 font-bold text-foreground">
                          <span className="text-sm text-emerald-600">
                            -₹{coupon.discount_amount}
                          </span>
                          <span className="text-[10px] font-semibold text-muted-foreground">
                            Fixed Rupee
                          </span>
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {couponMinPrice
                            ? `From ₹${Math.max(0, couponMinPrice - coupon.discount_amount)} payable`
                            : "Fixed Discount"}
                        </div>
                      </td>

                      {/* 3. Batches */}
                      <td className="py-4 px-4">
                        {isAllBatches ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            All Batches (6)
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {coupon.applicable_batch_ids.map((id) => (
                              <span
                                key={id}
                                className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-foreground border border-border/60"
                              >
                                {batchMap.get(id) || "Batch"}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* 4. Usage */}
                      <td className="py-4 px-4">
                        <div className="font-semibold text-foreground">
                          Used: {coupon.successful_redemptions} /{" "}
                          {coupon.max_redemptions === null ? "Unlimited" : coupon.max_redemptions}
                        </div>
                        {coupon.max_redemptions !== null && (
                          <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full bg-primary rounded-full"
                              style={{
                                width: `${Math.min(
                                  100,
                                  (coupon.successful_redemptions / coupon.max_redemptions) * 100
                                )}%`,
                              }}
                            />
                          </div>
                        )}
                      </td>

                      {/* 5. Validity */}
                      <td className="py-4 px-4 text-muted-foreground text-[11px]">
                        {!coupon.expires_at ? (
                          <span className="font-semibold text-emerald-600">No Expiry / Forever</span>
                        ) : (
                          <div>
                            <div>Exp: {new Date(coupon.expires_at).toLocaleDateString()}</div>
                            {coupon.starts_at && (
                              <div className="text-[10px]">
                                Start: {new Date(coupon.starts_at).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* 6. Referral Portal Access */}
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          {coupon.referral_status === "CONFIGURED" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              Access Configured
                            </span>
                          ) : coupon.referral_status === "DISABLED" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              <AlertCircle className="w-3 h-3 text-amber-600" />
                              Access Disabled
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-muted text-muted-foreground border border-border/60">
                              Not Configured
                            </span>
                          )}
                          {coupon.partner_name && (
                            <p className="text-[10px] text-muted-foreground font-medium truncate max-w-[130px]" title={coupon.partner_name}>
                              {coupon.partner_name}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* 7. Status */}
                      <td className="py-4 px-4">
                        {isExpired ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                            Expired
                          </span>
                        ) : isFuture ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                            Scheduled
                          </span>
                        ) : coupon.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground border border-border/60">
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* 8. Actions */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openViewDrawer(coupon)}
                            title="View Details & Redemptions"
                            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => openAccessModal(coupon)}
                            title="Configure / Reset Referral Code Tracking Portal Access"
                            className="p-1.5 rounded-lg hover:bg-indigo-100 text-muted-foreground hover:text-indigo-600 transition-colors"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => openEditModal(coupon)}
                            title="Edit Coupon"
                            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleToggleActive(coupon)}
                            title={coupon.is_active ? "Disable Coupon" : "Enable Coupon"}
                            className={`p-1.5 rounded-lg transition-colors ${
                              coupon.is_active
                                ? "hover:bg-amber-100 text-amber-600"
                                : "hover:bg-emerald-100 text-emerald-600"
                            }`}
                          >
                            {coupon.is_active ? (
                              <PowerOff className="w-3.5 h-3.5" />
                            ) : (
                              <Power className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            onClick={() => handleDeleteCoupon(coupon)}
                            disabled={deletingCouponId === coupon.id}
                            title={
                              coupon.successful_redemptions > 0
                                ? "Archive & Remove Coupon"
                                : "Delete Coupon Permanently"
                            }
                            className="p-1.5 rounded-lg hover:bg-rose-100 text-muted-foreground hover:text-rose-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {deletingCouponId === coupon.id ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin text-rose-600" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. CREATE / EDIT COUPON MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-card w-full max-w-2xl rounded-3xl border border-border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-border/60 bg-muted/20 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-foreground">
                  {editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : "Create New Coupon"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Set fixed rupee discount, batch eligibility, and usage rules.
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitCoupon} className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
              {/* Row 1: Code and Discount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Coupon Code */}
                <div className="space-y-1.5">
                  <label className="font-bold text-foreground flex items-center justify-between">
                    <span>Coupon Code *</span>
                    <span className="text-[10px] text-muted-foreground uppercase">Uppercase only</span>
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    placeholder="e.g. EDGE500"
                    disabled={Boolean(editingCoupon && editingCoupon.successful_redemptions > 0)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-muted/30 border border-border/60 text-foreground font-mono font-bold tracking-wider placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
                  />
                  {editingCoupon && editingCoupon.successful_redemptions > 0 && (
                    <p className="text-[10px] text-amber-600 font-semibold">
                      Code is locked because it has {editingCoupon.successful_redemptions} successful redemptions.
                    </p>
                  )}
                </div>

                {/* 2. Fixed Rupee Discount */}
                <div className="space-y-1.5">
                  <label className="font-bold text-foreground flex items-center justify-between">
                    <span>Discount Amount (₹) *</span>
                    <span className="text-[10px] text-emerald-600 font-semibold">Fixed Rupees</span>
                  </label>
                  <div className="relative">
                    <IndianRupee className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="number"
                      min={1}
                      max={maxAllowedDiscount ?? undefined}
                      value={formDiscount || ""}
                      onChange={(e) => setFormDiscount(Number(e.target.value))}
                      placeholder={minBatchPrice ? `e.g. ${Math.min(500, minBatchPrice)}` : "500"}
                      required
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-muted/30 border border-border/60 text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>

              {/* Price Calculation Preview Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-muted/50 to-muted/20 border border-border/60 space-y-2.5">
                <div className="flex items-center justify-between font-semibold text-muted-foreground">
                  <span>Price Breakdown Preview</span>
                  <span className="text-[10px] uppercase tracking-wider text-primary font-bold">
                    Dynamic Batch Pricing
                  </span>
                </div>

                {isLoading && batches.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground text-xs flex items-center justify-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading current batch pricing...</span>
                  </div>
                ) : formBatches.length === 0 ? (
                  <div className="p-3 text-center text-amber-700 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl text-xs">
                    Please select at least one applicable batch to calculate allowed discount and pricing.
                  </div>
                ) : minBatchPrice === null ? (
                  <div className="p-3 text-center text-destructive bg-destructive/10 border border-destructive/20 rounded-xl text-xs">
                    Unable to load batch pricing. Please check database connection or refresh.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                      <div className="p-2 rounded-xl bg-card border border-border/40">
                        <div className="text-[10px] text-muted-foreground">Minimum Batch Price</div>
                        <div className="font-bold text-foreground">₹{minBatchPrice.toLocaleString("en-IN")}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-card border border-border/40">
                        <div className="text-[10px] text-muted-foreground">Max Allowed Discount</div>
                        <div className="font-bold text-emerald-600">₹{maxAllowedDiscount?.toLocaleString("en-IN")}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-card border border-border/40">
                        <div className="text-[10px] text-muted-foreground">Coupon Discount</div>
                        <div className="font-bold text-emerald-600">-₹{(formDiscount || 0).toLocaleString("en-IN")}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-primary/10 border border-primary/20">
                        <div className="text-[10px] text-primary font-bold">Student Pays (Min)</div>
                        <div className="font-extrabold text-primary text-sm">₹{calcFinalPayable.toLocaleString("en-IN")}</div>
                      </div>
                    </div>

                    {formDiscount > minBatchPrice && (
                      <div className="p-2 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-[11px] font-semibold flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          The coupon discount cannot exceed the minimum current price of the selected batches (₹{minBatchPrice}).
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* 3. Applicable Batches Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-foreground">
                    Applicable Batches * ({formBatches.length} selected)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllBatches}
                      className="text-[10px] font-bold text-primary hover:underline"
                    >
                      Select All
                    </button>
                    <span className="text-muted-foreground text-[10px]">|</span>
                    <button
                      type="button"
                      onClick={deselectAllBatches}
                      className="text-[10px] font-bold text-muted-foreground hover:underline"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {batches.map((b) => {
                    const isSelected = formBatches.includes(b.id);
                    return (
                      <button
                        type="button"
                        key={b.id}
                        onClick={() => toggleBatchSelection(b.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-1.5 ${
                          isSelected
                            ? "bg-[#173F7A]/10 border-[#173F7A] text-[#173F7A] font-bold"
                            : "bg-muted/20 border-border/60 text-muted-foreground hover:bg-muted/40 font-medium"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs">{b.name}</div>
                          {typeof b.selling_price === "number" ? (
                            <div className="text-[10px] text-muted-foreground font-mono">
                              ₹{b.selling_price.toLocaleString("en-IN")}
                            </div>
                          ) : (
                            <div className="text-[10px] text-muted-foreground">Price loading...</div>
                          )}
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[#173F7A]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Maximum Usage Limit */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-muted/20 border border-border/60">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-foreground">Redemption Limit</label>
                  <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-foreground">
                    <input
                      type="checkbox"
                      checked={formUnlimitedUsage}
                      onChange={(e) => setFormUnlimitedUsage(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-primary w-3.5 h-3.5"
                    />
                    <span>Unlimited Usage</span>
                  </label>
                </div>

                {!formUnlimitedUsage && (
                  <div className="space-y-1 mt-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={editingCoupon?.successful_redemptions || 1}
                        value={formMaxUsage}
                        onChange={(e) => setFormMaxUsage(Number(e.target.value))}
                        placeholder="100"
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border/60 text-foreground font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <div className="flex items-center gap-1">
                        {[10, 25, 100, 500].map((preset) => (
                          <button
                            type="button"
                            key={preset}
                            onClick={() => setFormMaxUsage(preset)}
                            className="px-2 py-1.5 rounded-lg border border-border/60 bg-card hover:bg-muted text-[10px] font-semibold"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    {editingCoupon && editingCoupon.successful_redemptions > 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        Limit cannot be set below {editingCoupon.successful_redemptions} (already redeemed).
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* 5. Validity Dates */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-muted/20 border border-border/60">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-foreground">Coupon Validity Period</label>
                  <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-foreground">
                    <input
                      type="checkbox"
                      checked={formUnlimitedValidity}
                      onChange={(e) => setFormUnlimitedValidity(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-primary w-3.5 h-3.5"
                    />
                    <span>No Expiry / Forever Valid</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                  <div className="space-y-1">
                    <label className="text-[10px] text-muted-foreground font-semibold">
                      Start Date & Time (Optional)
                    </label>
                    <input
                      type="datetime-local"
                      value={formStartDate}
                      onChange={(e) => setFormStartDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-card border border-border/60 text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  {!formUnlimitedValidity && (
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground font-semibold">
                        Expiry Date & Time *
                      </label>
                      <input
                        type="datetime-local"
                        value={formExpiryDate}
                        onChange={(e) => setFormExpiryDate(e.target.value)}
                        required={!formUnlimitedValidity}
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border/60 text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 6. Active Switch & 7. Description */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="font-bold text-foreground">Internal Description (Optional)</label>
                  <input
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="e.g. Special launch discount for JEE 12 students"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-muted/30 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-foreground">Status</label>
                  <button
                    type="button"
                    onClick={() => setFormIsActive((prev) => !prev)}
                    className={`w-full p-2.5 rounded-xl border flex items-center justify-center gap-2 font-bold transition-all ${
                      formIsActive
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700"
                        : "bg-muted border-border/60 text-muted-foreground"
                    }`}
                  >
                    {formIsActive ? <Power className="w-3.5 h-3.5" /> : <PowerOff className="w-3.5 h-3.5" />}
                    <span>{formIsActive ? "Active" : "Inactive"}</span>
                  </button>
                </div>
              </div>

              {/* 8. Referral Code Tracking Portal Access (Optional) */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-indigo-700" />
                    <label className="font-bold text-foreground">
                      Referral Code Tracking Portal Access
                    </label>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-foreground">
                    <input
                      type="checkbox"
                      checked={formReferralEnabled}
                      onChange={(e) => setFormReferralEnabled(e.target.checked)}
                      className="rounded border-border text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <span className="text-xs">Enable Portal Access</span>
                  </label>
                </div>

                <p className="text-[11px] text-muted-foreground">
                  Allow authorised partners and coaching centres to log in at <strong className="text-foreground font-mono">/coupon</strong> with this code and track their referred student registrations & revenue.
                </p>

                {formReferralEnabled && (
                  <div className="space-y-3 pt-2 border-t border-indigo-200/50">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>Coaching Centre / Partner Name (Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={formPartnerName}
                        onChange={(e) => setFormPartnerName(e.target.value)}
                        placeholder="e.g. Apex IIT Academy, Kota"
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border/60 text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-foreground flex items-center justify-between">
                          <span>{editingCoupon ? "New Password (Leave blank to keep)" : "Referral Password *"}</span>
                          <button
                            type="button"
                            onClick={() => setShowFormPassword((prev) => !prev)}
                            className="text-[10px] text-indigo-700 font-semibold hover:underline flex items-center gap-1"
                          >
                            {showFormPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            <span>{showFormPassword ? "Hide" : "Show"}</span>
                          </button>
                        </label>
                        <input
                          type={showFormPassword ? "text" : "password"}
                          value={formReferralPassword}
                          onChange={(e) => setFormReferralPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border/60 text-foreground text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-foreground">
                          Confirm Password {formReferralPassword ? "*" : ""}
                        </label>
                        <input
                          type={showFormPassword ? "text" : "password"}
                          value={formConfirmPassword}
                          onChange={(e) => setFormConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border/60 text-foreground text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="text-[10px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
                      Note: Referral Code Tracking Portal access and student checkout discounts are independent. Disabling access never disrupts student discount redemptions.
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-border/60 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-muted-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-all disabled:opacity-60 shadow-md shadow-[#173F7A]/20"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{editingCoupon ? "Save Changes" : "Create Coupon"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6.1 DEDICATED REFERRAL CODE TRACKING PORTAL ACCESS MODAL */}
      {accessModalCoupon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-card w-full max-w-lg rounded-3xl border border-border shadow-2xl overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-border/60 bg-gradient-to-r from-[#102A54] to-[#173F7A] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/10 text-white border border-white/15">
                  <KeyRound className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h2 className="text-base font-black tracking-tight">
                    Referral Code Tracking Portal Access
                  </h2>
                  <p className="text-xs text-white/80 font-mono">
                    Code: <strong className="text-amber-300">{accessModalCoupon.code}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAccessModalCoupon(null)}
                className="p-2 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveAccessModal} className="p-6 space-y-4 text-xs">
              {accessError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <p className="font-semibold">{accessError}</p>
                </div>
              )}

              {/* Portal Access Toggle */}
              <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 flex items-center justify-between">
                <div>
                  <div className="font-bold text-foreground">Portal Access Status</div>
                  <div className="text-[11px] text-muted-foreground">
                    Enable or disable login at /coupon for Referral Code Tracking Portal access
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAccessEnabled((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all text-xs ${
                    accessEnabled
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-muted text-muted-foreground border border-border/60"
                  }`}
                >
                  {accessEnabled ? <Power className="w-3.5 h-3.5" /> : <PowerOff className="w-3.5 h-3.5" />}
                  <span>{accessEnabled ? "Enabled" : "Disabled"}</span>
                </button>
              </div>

              {/* Coaching Centre / Partner Name */}
              <div className="space-y-1.5">
                <label className="font-bold text-foreground flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Coaching Centre / Partner Name</span>
                </label>
                <input
                  type="text"
                  value={accessPartnerName}
                  onChange={(e) => setAccessPartnerName(e.target.value)}
                  placeholder="e.g. Apex IIT Academy, Kota"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-muted/20 border border-border/60 text-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Set / Reset Password */}
              <div className="space-y-2.5 p-3.5 rounded-2xl bg-muted/20 border border-border/60">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <span>
                    {accessModalCoupon.referral_status === "CONFIGURED"
                      ? "Reset Password (Leave blank to keep existing)"
                      : "Configure Referral Password *"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAccessPassword((prev) => !prev)}
                    className="text-[10px] text-primary font-semibold hover:underline flex items-center gap-1"
                  >
                    {showAccessPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showAccessPassword ? "Hide" : "Show"}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  <input
                    type={showAccessPassword ? "text" : "password"}
                    value={accessPassword}
                    onChange={(e) => setAccessPassword(e.target.value)}
                    placeholder="Enter new password (min 8 characters)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-card border border-border/60 text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <input
                    type={showAccessPassword ? "text" : "password"}
                    value={accessConfirmPassword}
                    onChange={(e) => setAccessConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-card border border-border/60 text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <p className="text-[10px] text-muted-foreground">
                  Passwords are securely hashed with scrypt. Existing passwords cannot be read back. Changing password invalidates old sessions immediately.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Strict Checkout Independence</span>
                </div>
                <p>
                  Disabling portal access prevents login to the Referral Code Tracking Portal dashboard, but <strong>does not disable student coupon discounts</strong> during checkout.
                </p>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-border/60 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAccessModalCoupon(null)}
                  className="px-4 py-2.5 rounded-xl font-bold text-muted-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAccess}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-all disabled:opacity-60 shadow-md shadow-[#173F7A]/20"
                >
                  {isSubmittingAccess ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save Access Settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. COUPON DETAILS & REDEMPTIONS DRAWER / MODAL */}
      {viewingCoupon && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-card w-full max-w-2xl h-full border-l border-border shadow-2xl flex flex-col animate-in slide-in-from-right">
            {/* Drawer Header */}
            <div className="p-6 border-b border-border/60 bg-muted/20 flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-lg text-primary px-3 py-1 rounded-xl bg-primary/10 border border-primary/20">
                    {viewingCoupon.code}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      viewingCoupon.is_active
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {viewingCoupon.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {viewingCoupon.description || "No internal description set."}
                </p>
              </div>

              <button
                onClick={() => setViewingCoupon(null)}
                className="p-2 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Stats Overview Grid */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 text-center">
                  <div className="text-[10px] text-muted-foreground font-semibold">Fixed Discount</div>
                  <div className="text-lg font-black text-emerald-600">
                    ₹{viewingCoupon.discount_amount}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Fixed Rupee Off
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 text-center">
                  <div className="text-[10px] text-muted-foreground font-semibold">Redemptions</div>
                  <div className="text-lg font-black text-foreground">
                    {viewingCoupon.successful_redemptions}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    of {viewingCoupon.max_redemptions === null ? "Unlimited" : viewingCoupon.max_redemptions}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 text-center">
                  <div className="text-[10px] text-muted-foreground font-semibold">Total Given</div>
                  <div className="text-lg font-black text-[#173F7A]">
                    ₹
                    {(
                      viewingCoupon.successful_redemptions * viewingCoupon.discount_amount
                    ).toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-muted-foreground">Student savings</div>
                </div>
              </div>

              {/* Batches & Rules */}
              <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-2">
                <h4 className="font-bold text-foreground">Applicable Batches</h4>
                <div className="flex flex-wrap gap-1.5">
                  {viewingCoupon.applicable_batch_ids.map((id) => (
                    <span
                      key={id}
                      className="px-2.5 py-1 rounded-lg bg-muted text-foreground font-semibold text-[11px] border border-border/60"
                    >
                      {batchMap.get(id) || id}
                    </span>
                  ))}
                </div>
              </div>

              {/* Referral Code Tracking Portal Details */}
              <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-foreground flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-indigo-600" />
                    <span>Referral Code Tracking Portal Access</span>
                  </h4>
                  {viewingCoupon.referral_status === "CONFIGURED" ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Configured & Active
                    </span>
                  ) : viewingCoupon.referral_status === "DISABLED" ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      Disabled
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-muted text-muted-foreground border border-border/60">
                      Not Configured
                    </span>
                  )}
                </div>
                {viewingCoupon.partner_name && (
                  <p className="text-xs text-foreground font-semibold flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Partner: {viewingCoupon.partner_name}</span>
                  </p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Portal URL: <span className="font-mono text-foreground font-semibold">{COUPON_PORTAL_URL}</span>
                </p>
              </div>

              {/* Redemption History Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-foreground text-sm flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <span>Redemption History ({redemptions.length})</span>
                  </h4>
                  <span className="text-[10px] text-muted-foreground">
                    Authoritative Razorpay LIVE Records
                  </span>
                </div>

                {loadingRedemptions ? (
                  <div className="flex items-center justify-center py-10 text-muted-foreground">
                    <RefreshCw className="w-5 h-5 animate-spin text-primary mr-2" />
                    <span>Loading redemptions...</span>
                  </div>
                ) : redemptions.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-border/60 bg-muted/10 text-muted-foreground">
                    No successful payments have used this coupon yet.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-border/60 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border/60 text-[10px] font-bold text-muted-foreground uppercase">
                          <tr>
                            <th className="py-2.5 px-3">Student</th>
                            <th className="py-2.5 px-3">Student ID</th>
                            <th className="py-2.5 px-3">Batch</th>
                            <th className="py-2.5 px-3">Paid</th>
                            <th className="py-2.5 px-3">Payment ID</th>
                            <th className="py-2.5 px-3 text-right">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/40">
                          {redemptions.map((redemption) => {
                            const rawId = redemption.studentId || redemption.student_id;
                            const isUuid = rawId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId);
                            const validStudentId = rawId && !isUuid ? rawId : null;

                            return (
                              <tr key={redemption.id} className="hover:bg-muted/30">
                                <td className="py-3 px-3 font-semibold text-foreground">
                                  <div>
                                    {(() => {
                                      const raw = redemption.student_name || redemption.studentName;
                                      if (raw && !raw.includes("@")) {
                                        return raw;
                                      }
                                      return "Student";
                                    })()}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground font-normal">
                                    {redemption.student_email || redemption.studentEmail || "—"}
                                  </div>
                                </td>
                                <td className="py-3 px-3 font-mono font-bold">
                                  {validStudentId ? (
                                    <span className="px-2 py-0.5 rounded bg-muted text-[11px] text-foreground border border-border/50">
                                      {validStudentId}
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground text-xs">—</span>
                                  )}
                                </td>
                                <td className="py-3 px-3">
                                  <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-medium">
                                    {batchMap.get(redemption.batch_id) || redemption.batchName || "Batch"}
                                  </span>
                                </td>
                                <td className="py-3 px-3 font-bold text-emerald-600">
                                  ₹{formatRupees(redemption.final_amount)}
                                  <span className="text-[10px] text-muted-foreground line-through ml-1">
                                    ₹{formatRupees(redemption.original_amount)}
                                  </span>
                                </td>
                                <td className="py-3 px-3 font-mono text-[10px] text-muted-foreground">
                                  {redemption.razorpay_payment_id}
                                </td>
                                <td className="py-3 px-3 text-right text-[10px] text-muted-foreground">
                                  {new Date(redemption.redeemed_at).toLocaleDateString()}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
