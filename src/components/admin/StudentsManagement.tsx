"use client";

import React, { useEffect, useState, useMemo } from "react";
import { STUDENT_PORTAL_URL, formatStudentCredentialsText } from "@/data/config";
import { normalizeStudentMobile } from "@/lib/phone";
import {
  Users,
  UserPlus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  RefreshCw,
  KeyRound,
  Shield,
  Phone,
  Mail,
  GraduationCap,
  Calendar,
  CreditCard,
  Edit,
  ArrowRight,
  UserX,
  UserCheck,
  X,
  ExternalLink,
  Trash2,
  AlertOctagon,
  Lock,
  Eye,
  EyeOff,
  Download,
} from "lucide-react";

interface Batch {
  id: string;
  name: string;
  academic_year: string;
  courses?: { id: string; name: string; exam_category: string };
}

interface Student {
  id: string;
  student_id: string;
  full_name: string;
  email: string;
  phone: string;
  normalized_phone?: string;
  parent_phone?: string;
  target_exam: string;
  target_year: number;
  is_active: boolean;
  enrollment_date: string;
  created_at: string;
  assigned_mentor_id?: string;
  assigned_mentor_name?: string;
  effective_mentor_name?: string;
  is_mentor_substituted?: boolean;
  razorpay_amount_paid?: number | null;
  razorpay_payment_count?: number;
  manual_amount_paid?: number | null;
  manual_amount_updated_at?: string | null;
  amount_paid_display?: number | null;
  amount_paid_source?: "razorpay" | "manual" | "none";
  reason_for_buying?: string;
  reason_updated_at?: string | null;
  student_enrollments?: Array<{
    id: string;
    batch_id: string;
    status: string;
    payment_status: string;
    batches?: {
      id: string;
      name: string;
      academic_year: string;
    };
  }>;
}

export default function StudentsManagement() {
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [availableMentors, setAvailableMentors] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [examFilter, setExamFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [mentorFilter, setMentorFilter] = useState("ALL");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({
    id: "",
    student_id: "",
    full_name: "",
    email: "",
    phone: "",
    parent_phone: "",
    target_exam: "JEE",
    target_year: new Date().getFullYear(),
    batch_id: "",
    current_batch_name: "",
    assigned_mentor_id: "anyone",
    payment_status: "verified",
    is_active: true,
    amount_paid: "",
    initial_amount_paid: "",
    razorpay_amount_paid: null as number | null,
    reason_for_buying: "",
  });

  // Success credential alert modal
  // Reset Password Modal
  const [resetModal, setResetModal] = useState<{
    open: boolean;
    student: Student | null;
    mode: "custom" | "generate";
    customPassword: string;
    showPassword: boolean;
    submitting: boolean;
    error: string | null;
  }>({
    open: false,
    student: null,
    mode: "custom",
    customPassword: "",
    showPassword: false,
    submitting: false,
    error: null,
  });

  // Two-Step Delete Student Modal
  const [deleteModal, setDeleteModal] = useState<{
    open: boolean;
    student: Student | null;
    step: 1 | 2;
    confirmationInput: string;
    deleting: boolean;
    error: string | null;
  }>({
    open: false,
    student: null,
    step: 1,
    confirmationInput: "",
    deleting: false,
    error: null,
  });

    const [credentialModal, setCredentialModal] = useState<{
    open: boolean;
    studentId: string;
    fullName: string;
    tempPassword?: string;
    title: string;
  }>({
    open: false,
    studentId: "",
    fullName: "",
    title: "",
  });

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    parentPhone: "",
    targetExam: "JEE",
    targetYear: new Date().getFullYear(),
    batchId: "",
    paymentStatus: "verified",
    manualAmountPaid: "",
    reasonForBuying: "",
  });

  // Reason for Buying modal state
  const [reasonModal, setReasonModal] = useState<{
    open: boolean;
    student: Student | null;
    text: string;
    saving: boolean;
    error: string | null;
  }>({ open: false, student: null, text: "", saving: false, error: null });

  // Manual Amount Paid modal state
  const [manualAmountModal, setManualAmountModal] = useState<{
    open: boolean;
    student: Student | null;
    value: string;
    saving: boolean;
    error: string | null;
  }>({ open: false, student: null, value: "", saving: false, error: null });

  const handleSaveReason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonModal.student) return;
    setReasonModal((prev) => ({ ...prev, saving: true, error: null }));
    try {
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: reasonModal.student.id,
          action: "update_reason",
          reason_for_buying: reasonModal.text,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setReasonModal((prev) => ({ ...prev, saving: false, error: data.error || "Failed to save reason." }));
        return;
      }
      setSuccessBanner(`Reason for buying updated for ${reasonModal.student.full_name}.`);
      setReasonModal({ open: false, student: null, text: "", saving: false, error: null });
      await fetchStudents();
    } catch {
      setReasonModal((prev) => ({ ...prev, saving: false, error: "Network error saving reason." }));
    }
  };

  const handleSaveManualAmount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAmountModal.student) return;
    const trimmed = manualAmountModal.value.trim();
    if (trimmed !== "") {
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setManualAmountModal((prev) => ({
          ...prev,
          error: "Enter a valid non-negative INR amount (or leave blank to clear).",
        }));
        return;
      }
    }
    setManualAmountModal((prev) => ({ ...prev, saving: true, error: null }));
    try {
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: manualAmountModal.student.id,
          action: "update_manual_amount",
          manual_amount_paid: trimmed === "" ? null : Number(trimmed),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setManualAmountModal((prev) => ({
          ...prev,
          saving: false,
          error: data.error || "Failed to update amount paid.",
        }));
        return;
      }
      setSuccessBanner(`Amount paid updated for ${manualAmountModal.student.full_name}.`);
      setManualAmountModal({ open: false, student: null, value: "", saving: false, error: null });
      await fetchStudents();
    } catch {
      setManualAmountModal((prev) => ({ ...prev, saving: false, error: "Network error saving amount." }));
    }
  };

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/students?_t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.students) setStudents(data.students);
        if (data.mentors) setAvailableMentors(data.mentors);
      }
    } catch (err) {
      console.error("Error fetching students:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBatches = async () => {
    try {
      const res = await fetch("/api/admin/batches");
      if (res.ok) {
        const data = await res.json();
        if (data.batches) setBatches(data.batches);
      }
    } catch (err) {
      console.error("Error fetching batches:", err);
    }
  };

  const handleDownloadExcel = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError(null);

    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (examFilter !== "ALL") params.set("target_exam", examFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (paymentFilter !== "ALL") params.set("payment", paymentFilter);
      if (mentorFilter !== "ALL") params.set("assigned_mentor", mentorFilter);

      const res = await fetch(`/api/admin/students/export?${params.toString()}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error || "Failed to download student records.");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dateStr = new Date().toISOString().split("T")[0];
      a.download = `EdgeIIT_Student_Access_${dateStr}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      console.error("Excel export error:", err);
      setExportError(err.message || "Failed to download Excel file. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchBatches();
  }, []);

  // Filtered students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = search.toLowerCase();
      const qDigits = q.replace(/\D/g, "");
      const matchesSearch =
        !search ||
        s.full_name.toLowerCase().includes(q) ||
        s.student_id.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.includes(q) ||
        (Boolean(qDigits) && Boolean(s.normalized_phone?.includes(qDigits)));

      const matchesExam = examFilter === "ALL" || s.target_exam === examFilter;
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && s.is_active) ||
        (statusFilter === "SUSPENDED" && !s.is_active);

      const activeEnrollment = s.student_enrollments?.find((e) => e.status === "active") || s.student_enrollments?.[0];
      const payment = activeEnrollment?.payment_status || "pending";
      const matchesPayment = paymentFilter === "ALL" || payment.toLowerCase() === paymentFilter.toLowerCase();

      const matchesMentor =
        mentorFilter === "ALL" ||
        (mentorFilter === "anyone" && (!s.assigned_mentor_id || s.assigned_mentor_id === "anyone")) ||
        s.assigned_mentor_id === mentorFilter;

      return matchesSearch && matchesExam && matchesStatus && matchesPayment && matchesMentor;
    });
  }, [students, search, examFilter, statusFilter, paymentFilter, mentorFilter]);

  // Handle student creation
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const phoneNorm = normalizeStudentMobile(formData.phone);
    if (!phoneNorm.ok) {
      setFormError(phoneNorm.error);
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          phone: phoneNorm.display,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to create student account.");
        setSubmitting(false);
        return;
      }

      setCreateModalOpen(false);
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        parentPhone: "",
        targetExam: "JEE",
        targetYear: new Date().getFullYear(),
        batchId: "",
        paymentStatus: "verified",
        manualAmountPaid: "",
        reasonForBuying: "",
      });

      fetchStudents();

      // Show temporary credential modal
      setCredentialModal({
        open: true,
        studentId: data.student.student_id,
        fullName: data.student.full_name,
        tempPassword: data.temporaryPassword,
        title: "Student Account Created Successfully",
      });
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Open edit modal with authentic existing student values
  const handleOpenEditModal = (student: Student) => {
    const activeEnrollment =
      student.student_enrollments?.find((e) => e.status === "active") ||
      student.student_enrollments?.[0];
    const currentBatchObj =
      batches.find((b) => b.id === activeEnrollment?.batch_id) || activeEnrollment?.batches;
    const currentBatchLabel = currentBatchObj
      ? `${currentBatchObj.name} (${currentBatchObj.academic_year || ""})`
      : "No Batch Assigned";

    const displayedAmount =
      student.manual_amount_paid !== null && student.manual_amount_paid !== undefined
        ? String(student.manual_amount_paid)
        : student.razorpay_amount_paid !== null && student.razorpay_amount_paid !== undefined
        ? String(student.razorpay_amount_paid)
        : "";

    setEditFormData({
      id: student.id,
      student_id: student.student_id,
      full_name: student.full_name || "",
      email: student.email || "",
      phone: student.phone || "",
      parent_phone: student.parent_phone || "",
      target_exam: student.target_exam || "JEE",
      target_year: student.target_year || new Date().getFullYear(),
      batch_id: activeEnrollment?.batch_id || "",
      current_batch_name: currentBatchLabel,
      assigned_mentor_id: student.assigned_mentor_id || "anyone",
      payment_status: activeEnrollment?.payment_status || "verified",
      is_active: student.is_active ?? true,
      amount_paid: displayedAmount,
      initial_amount_paid: displayedAmount,
      razorpay_amount_paid:
        student.razorpay_amount_paid !== null && student.razorpay_amount_paid !== undefined
          ? Number(student.razorpay_amount_paid)
          : null,
      reason_for_buying: student.reason_for_buying || "",
    });
    setSelectedStudent(student);
    setEditError(null);
    setEditModalOpen(true);
  };

  // Handle edit / transfer submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFormData.id) return;

    // Client-side validations
    const trimmedName = editFormData.full_name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setEditError("Student full name is required (at least 2 characters).");
      return;
    }

    const trimmedEmail = editFormData.email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setEditError("Please enter a valid email address.");
      return;
    }

    const rawPhone = editFormData.phone.trim();
    const phoneNorm = normalizeStudentMobile(rawPhone);
    if (!phoneNorm.ok) {
      setEditError(phoneNorm.error);
      return;
    }

    const rawParentPhone = editFormData.parent_phone.trim();
    if (rawParentPhone) {
      const parentDigits = rawParentPhone.replace(/\D/g, "");
      if (parentDigits.length < 10 || parentDigits.length > 15) {
        setEditError("Parent phone must be 10-15 digits if provided.");
        return;
      }
    }

    const amountTrimmed = editFormData.amount_paid.trim();
    const amountChanged = amountTrimmed !== editFormData.initial_amount_paid.trim();
    if (amountChanged && amountTrimmed !== "") {
      const parsedAmount = Number(amountTrimmed);
      if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
        setEditError("Amount Paid must be a valid non-negative INR number (or leave blank to clear).");
        return;
      }
    }

    setSubmitting(true);
    setEditError(null);

    try {
      const payload: Record<string, unknown> = {
        id: editFormData.id,
        full_name: trimmedName,
        email: trimmedEmail,
        phone: rawPhone,
        parent_phone: rawParentPhone || null,
        target_exam: editFormData.target_exam,
        target_year: Number(editFormData.target_year),
        batch_id: editFormData.batch_id,
        assigned_mentor_id: editFormData.assigned_mentor_id,
        payment_status: editFormData.payment_status,
        is_active: editFormData.is_active,
        reason_for_buying: editFormData.reason_for_buying,
      };
      if (amountChanged) {
        payload.manual_amount_paid = amountTrimmed === "" ? null : Number(amountTrimmed);
      }

      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setEditError(data.error || "Failed to update student details.");
        setSubmitting(false);
        return;
      }

      setEditModalOpen(false);
      setSelectedStudent(null);
      setSuccessBanner(data.message || `Student details for ${trimmedName} updated successfully.`);
      await fetchStudents();
    } catch {
      setEditError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle active / suspended status
  const handleToggleStatus = async (student: Student) => {
    const newActive = !student.is_active;
    const confirmMsg = newActive
      ? `Activate student account for ${student.full_name}?`
      : `Suspend student account for ${student.full_name}? They will lose access to CBT and resources.`;

    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: student.id,
          action: "toggle_status",
          is_active: newActive,
        }),
      });

      if (res.ok) fetchStudents();
    } catch (err) {
      console.error("Failed to toggle status:", err);
    }
  };

  // Open Reset Password Modal
  const handleOpenResetModal = (student: Student) => {
    setResetModal({
      open: true,
      student,
      mode: "custom",
      customPassword: "",
      showPassword: false,
      submitting: false,
      error: null,
    });
  };

  // Submit Reset Password (either custom password >= 8 chars or auto-generate)
  const handlePerformResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModal.student) return;

    if (resetModal.mode === "custom") {
      if (resetModal.customPassword.trim().length < 8) {
        setResetModal((prev) => ({
          ...prev,
          error: "Password must be at least 8 characters long.",
        }));
        return;
      }
    }

    setResetModal((prev) => ({ ...prev, submitting: true, error: null }));

    try {
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: resetModal.student.id,
          action: "reset_password",
          newPassword:
            resetModal.mode === "custom"
              ? resetModal.customPassword.trim()
              : undefined,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const student = resetModal.student;
        setResetModal({
          open: false,
          student: null,
          mode: "custom",
          customPassword: "",
          showPassword: false,
          submitting: false,
          error: null,
        });
        setCredentialModal({
          open: true,
          studentId: student.student_id,
          fullName: student.full_name,
          tempPassword: data.temporaryPassword,
          title: "Student Password Updated Successfully",
        });
      } else {
        setResetModal((prev) => ({
          ...prev,
          submitting: false,
          error: data.error || "Failed to reset student password.",
        }));
      }
    } catch (err) {
      setResetModal((prev) => ({
        ...prev,
        submitting: false,
        error: "Network error occurred while resetting password.",
      }));
    }
  };

  // Open Two-Step Delete Modal (Step 1)
  const handleOpenDeleteModal = (student: Student) => {
    setDeleteModal({
      open: true,
      student,
      step: 1,
      confirmationInput: "",
      deleting: false,
      error: null,
    });
  };

  // Proceed to Step 2 of Delete Modal
  const handleProceedDeleteStep2 = () => {
    setDeleteModal((prev) => ({
      ...prev,
      step: 2,
      error: null,
    }));
  };

  // Confirm Permanent Deletion of Student (Step 2)
  const handleConfirmDeleteStudent = async () => {
    if (!deleteModal.student) return;
    setDeleteModal((prev) => ({ ...prev, deleting: true, error: null }));

    try {
      const res = await fetch(`/api/admin/students?id=${deleteModal.student.id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setDeleteModal({
          open: false,
          student: null,
          step: 1,
          confirmationInput: "",
          deleting: false,
          error: null,
        });
        fetchStudents();
      } else {
        setDeleteModal((prev) => ({
          ...prev,
          deleting: false,
          error: data.error || "Failed to delete student account.",
        }));
      }
    } catch (err) {
      setDeleteModal((prev) => ({
        ...prev,
        deleting: false,
        error: "Network error while connecting to server.",
      }));
    }
  };

  // Open student portal in secure administrator support session
  const handleOpenStudentPortal = async (student: Student) => {
    try {
      const res = await fetch("/api/admin/students/impersonate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentDbId: student.id,
          studentId: student.student_id,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.handoffUrl) {
        window.open(data.handoffUrl, "_blank", "noopener,noreferrer");
      } else {
        alert(data.error || "Failed to initiate student portal support session.");
      }
    } catch (err) {
      console.error("Open student portal error:", err);
      alert("Network error initiating support session.");
    }
  };

  const copyToClipboard = async (text: string, key?: string): Promise<boolean> => {
    if (!text) return false;
    let successful = false;

    if (typeof navigator !== "undefined" && navigator?.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        successful = true;
      } catch (err) {
        console.warn("navigator.clipboard.writeText failed, using fallback:", err);
      }
    }

    if (!successful && typeof document !== "undefined") {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.setAttribute("readonly", "");
        textArea.style.position = "fixed";
        textArea.style.top = "-9999px";
        textArea.style.left = "-9999px";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        successful = document.execCommand("copy");
        document.body.removeChild(textArea);
      } catch (err) {
        console.error("execCommand fallback failed:", err);
      }
    }

    if (successful && key) {
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2000);
    }
    return successful;
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#173F7A]">
            <Users className="w-4 h-4 text-[#173F7A]" />
            <span>Student Roster & Cohort Enrollment</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202124] tracking-tight mt-1">
            Students & Access Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Create verified student accounts, auto-generate Student IDs & passwords, and manage batch enrollments.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-all shadow-xs active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            title="Download student roster as an Excel (.xlsx) file"
          >
            {isExporting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
                <span>Generating Excel...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#173F7A]" />
                <span>Download Excel</span>
              </>
            )}
          </button>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] text-xs sm:text-sm font-bold transition-all shadow-md active:scale-98 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#E5CBA9]" />
            <span>Register New Student</span>
          </button>
        </div>
      </div>

      {/* Export Error Alert Banner */}
      {exportError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl flex items-center justify-between shadow-xs animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="text-sm font-semibold">{exportError}</span>
          </div>
          <button
            onClick={() => setExportError(null)}
            className="text-rose-700 hover:text-rose-900 p-1 rounded-lg"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Success Notification Banner */}
      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center justify-between shadow-xs animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-sm font-semibold">{successBanner}</span>
          </div>
          <button
            onClick={() => setSuccessBanner(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1 rounded-lg"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, ID (e.g. EDGE-2026-0001), phone, or email..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] transition-all"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-xl focus:outline-none"
          >
            <option value="ALL">All Exams</option>
            <option value="JEE">JEE</option>
            <option value="NEET">NEET</option>
            <option value="BOTH">JEE & NEET</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-xl focus:outline-none"
          >
            <option value="ALL">All Account Status</option>
            <option value="ACTIVE">Active Only</option>
            <option value="SUSPENDED">Suspended Only</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-xl focus:outline-none"
          >
            <option value="ALL">All Payments</option>
            <option value="verified">Verified Paid</option>
            <option value="pending">Pending Verification</option>
            <option value="rejected">Rejected / Unpaid</option>
          </select>

          <select
            value={mentorFilter}
            onChange={(e) => setMentorFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-xl focus:outline-none"
            title="Filter by assigned mentor"
          >
            <option value="ALL">All Mentors</option>
            <option value="anyone">Anyone (Default / Unassigned)</option>
            {availableMentors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <button
            onClick={fetchStudents}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
            title="Refresh list"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
            <span>Loading genuine student records from Supabase...</span>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#202124]">No Student Records Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {students.length === 0
                ? "There are no students in the database yet. Click 'Register New Student' above to enroll your first student."
                : "No students matched your search criteria."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3.5 px-3 whitespace-nowrap">Student ID</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Student Name</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Mobile Number</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Email Address</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Course</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Batch</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Assigned Mentor</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Amount Paid</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Payment Status</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Account Status</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Reason for Buying</th>
                  <th className="py-3.5 px-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const enrollment = student.student_enrollments?.find((e) => e.status === "active") || student.student_enrollments?.[0];
                  const batchName = enrollment?.batches?.name || "Unassigned";
                  const paymentStatus = enrollment?.payment_status || "pending";

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* 1. Student ID */}
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1.5 font-bold text-[#173F7A] font-mono bg-blue-50/60 px-2 py-0.5 rounded border border-blue-100">
                          <span className="select-text">{student.student_id}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(student.student_id, `id_${student.id}`);
                            }}
                            className="p-1 rounded hover:bg-blue-100 text-slate-500 hover:text-[#173F7A] transition-colors"
                            title="Copy Student ID"
                            aria-label={`Copy Student ID ${student.student_id}`}
                          >
                            {copiedKey === `id_${student.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* 2. Student Name */}
                      <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap select-text">
                        {student.full_name}
                      </td>

                      {/* 3. Mobile Number */}
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap font-mono">
                        <div className="inline-flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="select-text">{student.phone}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(student.phone, `phone_${student.id}`);
                            }}
                            className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-[#173F7A] transition-colors"
                            title="Copy Mobile Number"
                            aria-label={`Copy mobile number ${student.phone}`}
                          >
                            {copiedKey === `phone_${student.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* 4. Email Address */}
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="select-text">{student.email}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(student.email, `email_${student.id}`);
                            }}
                            className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-[#173F7A] transition-colors"
                            title="Copy Email Address"
                            aria-label={`Copy email ${student.email}`}
                          >
                            {copiedKey === `email_${student.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* 5. Course */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold text-[10px] bg-blue-50 text-blue-700 border border-blue-200">
                          {student.target_exam} ({student.target_year})
                        </span>
                      </td>

                      {/* 6. Batch */}
                      <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                        {batchName}
                      </td>

                      {/* 6.5 Assigned / Effective Mentor (Part 6.5) */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 text-xs">
                            {student.effective_mentor_name || student.assigned_mentor_name || "Anyone"}
                          </span>
                          {student.is_mentor_substituted && (
                            <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded w-fit mt-0.5">
                              Sub Active
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 7. Amount Paid (Admin-editable; preserves verified Razorpay records separately) */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {(() => {
                          const effectiveAmount =
                            student.manual_amount_paid !== null && student.manual_amount_paid !== undefined
                              ? student.manual_amount_paid
                              : student.razorpay_amount_paid !== null && student.razorpay_amount_paid !== undefined
                              ? student.razorpay_amount_paid
                              : null;
                          return (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold text-xs text-slate-800">
                                {effectiveAmount !== null
                                  ? `₹${Number(effectiveAmount).toLocaleString("en-IN")}`
                                  : "—"}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setManualAmountModal({
                                    open: true,
                                    student,
                                    value: effectiveAmount !== null ? String(effectiveAmount) : "",
                                    saving: false,
                                    error: null,
                                  })
                                }
                                className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-[10px] font-bold text-[#173F7A] border border-slate-200 transition-colors"
                                title="Add or edit Amount Paid (INR)"
                              >
                                {effectiveAmount !== null ? "Edit" : "Add"}
                              </button>
                            </div>
                          );
                        })()}
                      </td>

                      {/* 8. Payment Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            paymentStatus === "verified"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : paymentStatus === "refunded" || paymentStatus === "rejected"
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : paymentStatus === "partial"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {paymentStatus === "verified" ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ) : paymentStatus === "refunded" || paymentStatus === "rejected" ? (
                            <XCircle className="w-3 h-3 text-red-600" />
                          ) : (
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                          )}
                          <span>
                            {paymentStatus === "partial"
                              ? "Partial Payment"
                              : paymentStatus === "refunded" || paymentStatus === "rejected"
                              ? "Refund"
                              : paymentStatus === "verified"
                              ? "Verified"
                              : "Pending"}
                          </span>
                        </span>
                      </td>

                      {/* 9. Account Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            student.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {student.is_active ? "Active" : "Suspended"}
                        </span>
                      </td>

                      {/* 10. Reason for Buying */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setReasonModal({
                              open: true,
                              student,
                              text: student.reason_for_buying || "",
                              saving: false,
                              error: null,
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                            student.reason_for_buying
                              ? "bg-[#173F7A]/10 text-[#173F7A] border-[#173F7A]/20 hover:bg-[#173F7A] hover:text-white"
                              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          View Reason
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => handleOpenStudentPortal(student)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#173F7A] hover:bg-blue-50 transition-colors"
                          title="Open Student Portal (Support Inspection)"
                          aria-label={`Open Student Portal for ${student.full_name}`}
                        >
                          <ExternalLink className="w-4 h-4 text-[#173F7A]" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenResetModal(student)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                          title="Set / Reset Student Password"
                          aria-label={`Reset password for ${student.full_name}`}
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(student)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#173F7A] hover:bg-slate-100 transition-colors"
                          title="Edit student details or transfer batch"
                          aria-label={`Edit details for ${student.full_name}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleToggleStatus(student)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            student.is_active
                              ? "text-slate-500 hover:text-red-600 hover:bg-red-50"
                              : "text-slate-500 hover:text-emerald-600 hover:bg-emerald-50"
                          }`}
                          title={student.is_active ? "Suspend access" : "Activate access"}
                        >
                          {student.is_active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenDeleteModal(student)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Permanently Delete Student"
                          aria-label={`Permanently Delete Student ${student.full_name}`}
                        >
                          <Trash2 className="w-4 h-4 text-red-500 hover:text-red-700" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE STUDENT MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#173F7A]/10 text-[#173F7A]">
                  <UserPlus className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#173F7A]">Register New Student</h3>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 pt-4 text-xs">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="student@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit number"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Parent Mobile (Optional)</label>
                <input
                  type="tel"
                  placeholder="Parent phone number"
                  value={formData.parentPhone}
                  onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Exam *</label>
                  <select
                    value={formData.targetExam}
                    onChange={(e) => setFormData({ ...formData, targetExam: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                  >
                    <option value="JEE">JEE Main & Adv</option>
                    <option value="NEET">NEET UG</option>
                    <option value="BOTH">Both / Foundation</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Exam Year *</label>
                  <input
                    type="number"
                    value={formData.targetYear}
                    onChange={(e) => setFormData({ ...formData, targetYear: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Assign Initial Batch</label>
                <select
                  value={formData.batchId}
                  onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                >
                  <option value="">-- Assign Later --</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.academic_year})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Manual Offline/Online Payment Status *</label>
                <select
                  value={formData.paymentStatus}
                  onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                >
                  <option value="verified">Verified (Active Access)</option>
                  <option value="partial">Partial Payment (Active — Shows Partial Payment Pending)</option>
                  <option value="pending">Pending (Account Suspended)</option>
                  <option value="refunded">Refund (Account Suspended)</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Pending and Refund automatically suspend Student Portal access server-side.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount Paid (INR, Optional)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={formData.manualAmountPaid}
                  onChange={(e) => setFormData({ ...formData, manualAmountPaid: e.target.value })}
                  placeholder="Leave empty if not entered yet"
                  className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason for Buying (Optional, Internal)</label>
                <textarea
                  rows={2}
                  value={formData.reasonForBuying}
                  onChange={(e) => setFormData({ ...formData, reasonForBuying: e.target.value })}
                  placeholder="Internal mentorship context..."
                  className="w-full px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold rounded-xl disabled:opacity-60"
                >
                  {submitting ? "Registering & Generating ID..." : "Create Student Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT / TRANSFER STUDENT MODAL */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-[#173F7A]">
                  Edit Student Details
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  ID: <span className="font-bold text-[#173F7A]">{editFormData.student_id}</span>
                </p>
              </div>
              <button
                onClick={() => {
                  setEditModalOpen(false);
                  setEditError(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4 text-xs">
              {/* Inline Error Alert */}
              {editError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{editError}</span>
                </div>
              )}

              {/* Student Name */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.full_name}
                  onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                  placeholder="Student Full Name"
                />
              </div>

              {/* Email Address */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                  placeholder="student@example.com"
                />
              </div>

              {/* Mobile Number & Parent Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                    placeholder="10-digit mobile"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Parent Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={editFormData.parent_phone}
                    onChange={(e) => setEditFormData({ ...editFormData, parent_phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                    placeholder="Optional parent number"
                  />
                </div>
              </div>

              {/* Target Exam & Target Year */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Exam</label>
                  <select
                    value={editFormData.target_exam}
                    onChange={(e) => setEditFormData({ ...editFormData, target_exam: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                  >
                    <option value="JEE">JEE (Main & Advanced)</option>
                    <option value="NEET">NEET</option>
                    <option value="FOUNDATION">Foundation</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Year</label>
                  <input
                    type="number"
                    value={editFormData.target_year}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        target_year: parseInt(e.target.value, 10) || new Date().getFullYear(),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                  />
                </div>
              </div>

              {/* Current Batch Info & Transfer Batch */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500">Current Assigned Batch:</span>
                  <span className="text-xs font-bold text-[#173F7A] bg-blue-100/70 px-2 py-0.5 rounded">
                    {editFormData.current_batch_name}
                  </span>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Transfer / Assign Batch</label>
                  <select
                    value={editFormData.batch_id}
                    onChange={(e) => setEditFormData({ ...editFormData, batch_id: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                  >
                    <option value="">-- No Batch Assigned / Unassign --</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.academic_year})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Part 6.3: Assign Mentor (Internal Only, Default: Anyone) */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <label className="block font-bold text-slate-700">Assign Mentor (Internal)</label>
                <select
                  value={editFormData.assigned_mentor_id}
                  onChange={(e) => setEditFormData({ ...editFormData, assigned_mentor_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                >
                  <option value="anyone">Anyone (Default)</option>
                  {availableMentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-500 block">
                  Students never see mentor assignment details. If a temporary substitute is active, internal views display the effective substitute automatically.
                </span>
              </div>

              {/* Access Status & Payment Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Account Access Status</label>
                  <select
                    value={editFormData.is_active ? "active" : "suspended"}
                    onChange={(e) => setEditFormData({ ...editFormData, is_active: e.target.value === "active" })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                  >
                    <option value="active">Active (Full Access)</option>
                    <option value="suspended">Suspended (Access Revoked)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={editFormData.payment_status}
                    onChange={(e) => {
                      const nextPay = e.target.value;
                      setEditFormData({
                        ...editFormData,
                        payment_status: nextPay,
                        is_active: nextPay === "pending" || nextPay === "refunded" ? false : true,
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                  >
                    <option value="verified">Verified (Active Access)</option>
                    <option value="partial">Partial Payment (Active Access)</option>
                    <option value="pending">Pending (Auto-Suspends Access)</option>
                    <option value="refunded">Refund (Auto-Suspends Access)</option>
                  </select>
                </div>
              </div>

              {/* Editable Amount Paid */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <label htmlFor="edit-amount-paid" className="block font-bold text-slate-700">
                  Amount Paid
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-xs">
                    ₹
                  </span>
                  <input
                    id="edit-amount-paid"
                    type="number"
                    min={0}
                    step="0.01"
                    value={editFormData.amount_paid}
                    onChange={(e) => setEditFormData({ ...editFormData, amount_paid: e.target.value })}
                    placeholder="Leave blank if not entered"
                    className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-xl text-xs font-mono bg-white focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                  />
                </div>
                {editFormData.razorpay_amount_paid !== null && (
                  <p className="text-[10px] text-slate-600">
                    Verified Razorpay transaction: <span className="font-mono font-semibold">₹{Number(editFormData.razorpay_amount_paid).toLocaleString("en-IN")}</span> (original transaction record preserved separately).
                  </p>
                )}
              </div>

              {/* Reason for Buying (Single Source of Truth synced with Mentor Portal) */}
              <div>
                <label htmlFor="edit-reason-for-buying" className="block font-bold text-slate-700 mb-1">
                  Reason for Buying (Internal — read-only to assigned mentor)
                </label>
                <textarea
                  id="edit-reason-for-buying"
                  rows={3}
                  value={editFormData.reason_for_buying}
                  onChange={(e) => setEditFormData({ ...editFormData, reason_for_buying: e.target.value })}
                  placeholder="Enter reason for buying..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditModalOpen(false);
                    setEditError(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold rounded-xl disabled:opacity-60 transition-all flex items-center gap-1.5 shadow-xs"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREDENTIALS ALERT MODAL (Displayed once on creation / password reset) */}
      {credentialModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border-2 border-[#E5CBA9]">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">{credentialModal.title}</h3>
              <p className="text-xs text-slate-500">
                Share these official credentials with <strong>{credentialModal.fullName}</strong>.
              </p>
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 font-mono text-xs">
              {/* Student ID Row */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-sans font-bold">Student ID:</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#173F7A] font-bold text-sm bg-white px-2.5 py-0.5 rounded border border-slate-200 select-text">
                    {credentialModal.studentId}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(credentialModal.studentId, "modal_id")}
                    className="py-1 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 hover:text-[#173F7A] transition-all flex items-center gap-1 text-[11px] font-sans font-semibold"
                    title="Copy Student ID only"
                  >
                    {copiedKey === "modal_id" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Password Row */}
              {credentialModal.tempPassword && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-sans font-bold">Password:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-700 font-bold text-sm bg-white px-2.5 py-0.5 rounded border border-emerald-200 select-text">
                      {credentialModal.tempPassword}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(credentialModal.tempPassword || "", "modal_password")}
                      className="py-1 px-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-all flex items-center gap-1 text-[11px] font-sans font-bold"
                      title="Copy Password only"
                    >
                      {copiedKey === "modal_password" ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Password</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-500 font-sans font-bold">Student Portal:</span>
                <span className="text-slate-700 font-mono text-[11px]">{STUDENT_PORTAL_URL}</span>
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
              <strong>Notice: </strong>
              Please copy and provide this password to the student now. For security, it is stored on the server as a cryptographic hash and cannot be retrieved later in plaintext.
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const formatted = formatStudentCredentialsText({
                    fullName: credentialModal.fullName,
                    studentId: credentialModal.studentId,
                    password: credentialModal.tempPassword,
                  });
                  copyToClipboard(formatted, "modal_all");
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#173F7A] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                {copiedKey === "modal_all" ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedKey === "modal_all" ? "Credentials Copied!" : "Copy Full Details"}</span>
              </button>

              <button
                type="button"
                onClick={() => setCredentialModal({ open: false, studentId: "", fullName: "", title: "" })}
                className="py-2.5 px-5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetModal.open && resetModal.student && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#173F7A]">
                    Reset Student Password
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {resetModal.student.full_name} ({resetModal.student.student_id})
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  setResetModal((prev) => ({ ...prev, open: false, student: null }))
                }
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePerformResetPassword} className="space-y-4 pt-4 text-xs">
              {resetModal.error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                  {resetModal.error}
                </div>
              )}

              {/* Mode Selection */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() =>
                    setResetModal((prev) => ({ ...prev, mode: "custom", error: null }))
                  }
                  className={`py-2 px-3 rounded-lg font-bold text-xs transition-all ${
                    resetModal.mode === "custom"
                      ? "bg-white text-[#173F7A] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Set Custom Password
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setResetModal((prev) => ({ ...prev, mode: "generate", error: null }))
                  }
                  className={`py-2 px-3 rounded-lg font-bold text-xs transition-all ${
                    resetModal.mode === "generate"
                      ? "bg-white text-[#173F7A] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Auto-Generate
                </button>
              </div>

              {resetModal.mode === "custom" ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    New Password (Min 8 characters) *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={resetModal.showPassword ? "text" : "password"}
                      value={resetModal.customPassword}
                      onChange={(e) =>
                        setResetModal((prev) => ({
                          ...prev,
                          customPassword: e.target.value,
                          error: null,
                        }))
                      }
                      placeholder="Enter at least 8 characters"
                      required
                      className="w-full pl-9 pr-10 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#173F7A]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResetModal((prev) => ({
                          ...prev,
                          showPassword: !prev.showPassword,
                        }))
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {resetModal.showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Password will be hashed with scrypt before storing. Plaintext will not be saved.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/60 text-blue-900 text-xs leading-relaxed">
                  A high-entropy, cryptographically random temporary password will be created, hashed, and displayed once for you to provide to the student.
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() =>
                    setResetModal((prev) => ({ ...prev, open: false, student: null }))
                  }
                  className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetModal.submitting}
                  className="px-5 py-2 bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold rounded-xl disabled:opacity-60 transition-colors"
                >
                  {resetModal.submitting
                    ? "Updating..."
                    : resetModal.mode === "custom"
                    ? "Set Password"
                    : "Generate Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TWO-STEP DELETE STUDENT MODAL */}
      {deleteModal.open && deleteModal.student && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-red-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-red-100 text-red-600">
                  <AlertOctagon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-red-950">
                    {deleteModal.step === 1
                      ? "Delete Student Account — Step 1 of 2"
                      : "Final Confirmation — Step 2 of 2"}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {deleteModal.student.full_name} ({deleteModal.student.student_id})
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  setDeleteModal({
                    open: false,
                    student: null,
                    step: 1,
                    confirmationInput: "",
                    deleting: false,
                    error: null,
                  })
                }
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {deleteModal.error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                {deleteModal.error}
              </div>
            )}

            {/* STEP 1: Impact Warning */}
            {deleteModal.step === 1 ? (
              <div className="mt-4 space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Review Impact Before Deletion:</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px] leading-relaxed">
                    <li>
                      <strong>Login Access:</strong> The student will immediately lose access to the Student Portal, CBT test engine, and IITian mentorship.
                    </li>
                    <li>
                      <strong>Assignments:</strong> All individual and batch resource/test assignments will be unlinked.
                    </li>
                    <li>
                      <strong>Attempts:</strong> Test attempt history for this student will be permanently removed.
                    </li>
                    <li>
                      <strong>Financial Audit Safety:</strong> Official payment records and coupon redemption statistics are safely preserved with an anonymous reference to protect accounting integrity.
                    </li>
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-400 block">Student ID:</span>
                      <span className="font-bold font-mono text-[#173F7A]">
                        {deleteModal.student.student_id}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Email:</span>
                      <span className="font-semibold text-slate-800 truncate block">
                        {deleteModal.student.email}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteModal({
                        open: false,
                        student: null,
                        step: 1,
                        confirmationInput: "",
                        deleting: false,
                        error: null,
                      })
                    }
                    className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleProceedDeleteStep2}
                    className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    <span>Proceed to Final Confirmation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              /* STEP 2: Explicit Confirmation */
              <div className="mt-4 space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-950 space-y-2">
                  <p className="font-bold text-red-900">
                    Are you absolutely certain you want to permanently delete this student?
                  </p>
                  <p className="text-[11px] text-red-800 leading-relaxed">
                    This action is immediate and cannot be undone. To prevent accidental deletion, type the Student ID{" "}
                    <strong className="font-mono bg-red-100 px-1 py-0.5 rounded text-red-900">
                      {deleteModal.student.student_id}
                    </strong>{" "}
                    below to confirm:
                  </p>
                </div>

                <div>
                  <input
                    type="text"
                    value={deleteModal.confirmationInput}
                    onChange={(e) =>
                      setDeleteModal((prev) => ({
                        ...prev,
                        confirmationInput: e.target.value,
                        error: null,
                      }))
                    }
                    placeholder={`Type "${deleteModal.student.student_id}" to confirm`}
                    className="w-full px-3 py-2 border border-red-300 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteModal((prev) => ({ ...prev, step: 1, error: null }))
                    }
                    className="px-3 py-2 text-slate-500 hover:text-slate-800 text-xs"
                  >
                    ← Back to Step 1
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteModal({
                          open: false,
                          student: null,
                          step: 1,
                          confirmationInput: "",
                          deleting: false,
                          error: null,
                        })
                      }
                      className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={
                        deleteModal.confirmationInput.trim() !==
                          deleteModal.student.student_id || deleteModal.deleting
                      }
                      onClick={handleConfirmDeleteStudent}
                      className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
                    >
                      {deleteModal.deleting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Deleting...</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Permanently Delete Student</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* REASON FOR BUYING MODAL (Admin Add / View / Edit) */}
      {reasonModal.open && reasonModal.student && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#173F7A]">Reason for Buying</h3>
                <p className="text-xs text-slate-500">
                  {reasonModal.student.full_name} ({reasonModal.student.student_id}) — Internal &amp; read-only to assigned mentor
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReasonModal({ open: false, student: null, text: "", saving: false, error: null })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReason} className="space-y-3 text-xs">
              {reasonModal.error && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {reasonModal.error}
                </div>
              )}
              <textarea
                rows={6}
                value={reasonModal.text}
                onChange={(e) => setReasonModal((prev) => ({ ...prev, text: e.target.value }))}
                placeholder="Enter the student's goals, challenges, or reason for enrolling..."
                className="w-full p-3 border border-slate-200 rounded-2xl text-xs text-slate-800 focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
              />
              {reasonModal.student.reason_updated_at && (
                <p className="text-[11px] text-slate-400">
                  Last updated: {new Date(reasonModal.student.reason_updated_at).toLocaleString("en-IN")}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReasonModal({ open: false, student: null, text: "", saving: false, error: null })}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={reasonModal.saving}
                  className="px-5 py-2 bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold rounded-xl disabled:opacity-60"
                >
                  {reasonModal.saving ? "Saving..." : "Save Reason"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANUAL AMOUNT PAID MODAL (For manually created / non-Razorpay students) */}
      {manualAmountModal.open && manualAmountModal.student && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#173F7A]">Amount Paid (INR)</h3>
                <p className="text-xs text-slate-500">
                  {manualAmountModal.student.full_name} ({manualAmountModal.student.student_id})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualAmountModal({ open: false, student: null, value: "", saving: false, error: null })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveManualAmount} className="space-y-3 text-xs">
              {manualAmountModal.error && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {manualAmountModal.error}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount Paid in ₹ (INR)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={manualAmountModal.value}
                  onChange={(e) => setManualAmountModal((prev) => ({ ...prev, value: e.target.value }))}
                  placeholder="Leave empty to clear"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
                />
                {manualAmountModal.student.razorpay_amount_paid !== null &&
                  manualAmountModal.student.razorpay_amount_paid !== undefined && (
                    <p className="text-[11px] text-slate-600 mt-1.5">
                      Verified Razorpay transaction: <span className="font-mono font-semibold">₹{Number(manualAmountModal.student.razorpay_amount_paid).toLocaleString("en-IN")}</span> (preserved separately).
                    </p>
                  )}
                <p className="text-[11px] text-slate-500 mt-1">
                  Stored separately as the administrative Amount Paid without modifying payment status or original Razorpay transaction records.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setManualAmountModal({ open: false, student: null, value: "", saving: false, error: null })}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualAmountModal.saving}
                  className="px-5 py-2 bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold rounded-xl disabled:opacity-60"
                >
                  {manualAmountModal.saving ? "Saving..." : "Save Amount"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
