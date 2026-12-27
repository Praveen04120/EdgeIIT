"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  UserPlus,
  Edit2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  ShieldCheck,
  UserX,
  UserCheck,
  RotateCcw,
  Clock,
  ArrowRight,
  X,
  Plus,
  Mail,
  Phone,
  HelpCircle,
  Sparkles,
  Trash2,
  KeyRound,
  Copy,
  Check,
  Shield,
  Calendar,
  GraduationCap,
  ExternalLink,
} from "lucide-react";
import { Mentor } from "@/lib/mentors";

type AdminMentorRow = Mentor & {
  assigned_students_count?: number;
  bookings_count?: number;
};

interface MentorCredentialsState {
  open: boolean;
  title: string;
  mentorName: string;
  mentorCode: string;
  temporaryPassword: string;
  copyText: string;
  copied: boolean;
}

interface MentorStudentOption {
  id: string;
  student_id: string;
  full_name: string;
  email: string;
  phone: string;
  target_exam: string;
  batch_name: string;
  is_active: boolean;
  assigned_mentor_id: string;
  assigned_mentor_name: string;
}

interface MentorBookingRow {
  id: string;
  student_name: string;
  student_code?: string;
  batch_name?: string;
  booking_date: string;
  slot_time: string;
  motto?: string;
  status: string;
  admin_notes?: string | null;
}

interface GateStatus {
  enabled: boolean;
  configured: boolean;
  sessionVersion: number;
  updatedAt: string | null;
}

export default function MentorManagement() {
  const [mentors, setMentors] = useState<AdminMentorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Optional Mentor Portal Gate configuration (disabled by default)
  const [gateStatus, setGateStatus] = useState<GateStatus | null>(null);
  const [gateExpanded, setGateExpanded] = useState(false);
  const [gateEnabledInput, setGateEnabledInput] = useState(false);
  const [gatePassword, setGatePassword] = useState("");
  const [gateConfirmPassword, setGateConfirmPassword] = useState("");
  const [gateSaving, setGateSaving] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [substitutionModalOpen, setSubstitutionModalOpen] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState<AdminMentorRow | null>(null);

  // One-time Credentials Modal (Create & Reset Password)
  const [credentialsModal, setCredentialsModal] = useState<MentorCredentialsState>({
    open: false,
    title: "",
    mentorName: "",
    mentorCode: "",
    temporaryPassword: "",
    copyText: "",
    copied: false,
  });

  // Reset Password Confirmation Modal
  const [resetModal, setResetModal] = useState<{
    open: boolean;
    mentor: AdminMentorRow | null;
    submitting: boolean;
    error: string | null;
  }>({ open: false, mentor: null, submitting: false, error: null });

  // Manage Assigned Students & Bookings Modal
  const [detailsModal, setDetailsModal] = useState<{
    open: boolean;
    mentor: AdminMentorRow | null;
    loading: boolean;
    error: string | null;
    assignedStudents: MentorStudentOption[];
    allStudents: MentorStudentOption[];
    bookings: MentorBookingRow[];
    selectedStudentId: string;
    savingAssign: boolean;
  }>({
    open: false,
    mentor: null,
    loading: false,
    error: null,
    assignedStudents: [],
    allStudents: [],
    bookings: [],
    selectedStudentId: "",
    savingAssign: false,
  });

  // Status Change Confirmation Modal
  const [statusModal, setStatusModal] = useState<{
    open: boolean;
    mentor: AdminMentorRow | null;
    targetStatus: boolean;
    submitting: boolean;
  }>({
    open: false,
    mentor: null,
    targetStatus: true,
    submitting: false,
  });

  // Permanent Delete Modal (Two-Step with dependency check)
  const [deleteModal, setDeleteModal] = useState<{
    open: boolean;
    mentor: AdminMentorRow | null;
    step: 1 | 2;
    confirmationName: string;
    assignedStudentsCount: number;
    substitutedForNames: string[];
    checkingDeps: boolean;
    canDelete: boolean;
    depError: string | null;
    deleting: boolean;
    submitError: string | null;
  }>({
    open: false,
    mentor: null,
    step: 1,
    confirmationName: "",
    assignedStudentsCount: 0,
    substitutedForNames: [],
    checkingDeps: false,
    canDelete: false,
    depError: null,
    deleting: false,
    submitError: null,
  });

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    college: "",
    email: "",
    phone: "",
    notes: "",
  });

  const [substitutionForm, setSubstitutionForm] = useState({
    is_available: true,
    substitute_mentor_id: "",
    substitution_notes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openingPortalId, setOpeningPortalId] = useState<string | null>(null);

  const handleOpenMentorPortal = async (mentor: AdminMentorRow) => {
    setError(null);
    setOpeningPortalId(mentor.id);
    // Open tab synchronously inside click handler to avoid popup blockers
    const newTab = window.open("", "_blank");
    try {
      const res = await fetch("/api/admin/mentors/open-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mentorId: mentor.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.redirectUrl) {
        if (newTab) newTab.close();
        setError(data.error || `Unable to open portal for ${mentor.name}.`);
        return;
      }
      if (newTab) {
        newTab.location.href = data.redirectUrl;
      } else {
        window.location.href = data.redirectUrl;
      }
    } catch {
      if (newTab) newTab.close();
      setError("Network error opening mentor portal.");
    } finally {
      setOpeningPortalId(null);
    }
  };

  const fetchMentors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/mentors?_t=${Date.now()}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setMentors(data.mentors || []);
        if (data.mentorPortalGate) {
          setGateStatus(data.mentorPortalGate);
          setGateEnabledInput(Boolean(data.mentorPortalGate.enabled));
        }
      } else {
        setError(data.error || "Failed to load mentors");
      }
    } catch {
      setError("Network error fetching mentor records");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMentors();
  }, [fetchMentors]);

  // Handle Add Mentor
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/mentors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (data.success) {
        setSuccessMessage(data.message || "Mentor created successfully.");
        setAddModalOpen(false);
        setFormData({ name: "", college: "", email: "", phone: "", notes: "" });
        if (data.credentials) {
          setCredentialsModal({
            open: true,
            title: "Mentor Created — Save Login Credentials",
            mentorName: data.mentor?.name || formData.name,
            mentorCode: data.credentials.mentorCode,
            temporaryPassword: data.credentials.temporaryPassword,
            copyText: data.credentials.copyText,
            copied: false,
          });
        }
        fetchMentors();
      } else {
        setError(data.error || "Failed to create mentor.");
      }
    } catch {
      setError("Network error creating mentor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Edit Mentor
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/mentors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorId: selectedMentor.id,
          name: formData.name,
          college: formData.college,
          email: formData.email,
          phone: formData.phone,
          notes: formData.notes,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setSuccessMessage(data.message || "Mentor updated successfully.");
        setEditModalOpen(false);
        setSelectedMentor(null);
        fetchMentors();
      } else {
        setError(data.error || "Failed to update mentor.");
      }
    } catch {
      setError("Network error updating mentor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset Mentor Password
  const handleConfirmResetPassword = async () => {
    if (!resetModal.mentor) return;
    setResetModal((prev) => ({ ...prev, submitting: true, error: null }));
    try {
      const res = await fetch("/api/admin/mentors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_password",
          mentorId: resetModal.mentor.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setResetModal((prev) => ({
          ...prev,
          submitting: false,
          error: data.error || "Failed to reset mentor password.",
        }));
        return;
      }
      const targetName = resetModal.mentor.name;
      setResetModal({ open: false, mentor: null, submitting: false, error: null });
      setSuccessMessage(data.message || `Password reset for ${targetName}.`);
      if (data.credentials) {
        setCredentialsModal({
          open: true,
          title: "Mentor Password Reset — Save New Credentials",
          mentorName: targetName,
          mentorCode: data.credentials.mentorCode,
          temporaryPassword: data.credentials.temporaryPassword,
          copyText: data.credentials.copyText,
          copied: false,
        });
      }
      fetchMentors();
    } catch {
      setResetModal((prev) => ({
        ...prev,
        submitting: false,
        error: "Network error resetting mentor password.",
      }));
    }
  };

  const handleCopyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(credentialsModal.copyText);
      setCredentialsModal((prev) => ({ ...prev, copied: true }));
      setTimeout(() => {
        setCredentialsModal((prev) => ({ ...prev, copied: false }));
      }, 2500);
    } catch {
      setError("Could not copy automatically. Please copy the details manually.");
    }
  };

  const handleCloseCredentials = () => {
    setCredentialsModal({
      open: false,
      title: "",
      mentorName: "",
      mentorCode: "",
      temporaryPassword: "",
      copyText: "",
      copied: false,
    });
  };

  // Load Mentor Details (Assigned Students & Bookings)
  const loadMentorDetails = async (mentor: AdminMentorRow) => {
    setDetailsModal({
      open: true,
      mentor,
      loading: true,
      error: null,
      assignedStudents: [],
      allStudents: [],
      bookings: [],
      selectedStudentId: "",
      savingAssign: false,
    });
    try {
      const res = await fetch(
        `/api/admin/mentors?action=details&mentorId=${encodeURIComponent(mentor.id)}&_t=${Date.now()}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setDetailsModal((prev) => ({
          ...prev,
          loading: false,
          error: data.error || "Failed to load mentor details.",
        }));
        return;
      }
      setDetailsModal((prev) => ({
        ...prev,
        loading: false,
        assignedStudents: data.assignedStudents || [],
        allStudents: data.allStudents || [],
        bookings: data.bookings || [],
      }));
    } catch {
      setDetailsModal((prev) => ({
        ...prev,
        loading: false,
        error: "Network error loading mentor details.",
      }));
    }
  };

  const handleAssignStudent = async () => {
    if (!detailsModal.mentor || !detailsModal.selectedStudentId) return;
    setDetailsModal((prev) => ({ ...prev, savingAssign: true, error: null }));
    try {
      const res = await fetch("/api/admin/mentors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign_student",
          studentId: detailsModal.selectedStudentId,
          mentorId: detailsModal.mentor.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setDetailsModal((prev) => ({
          ...prev,
          savingAssign: false,
          error: data.error || "Failed assigning student.",
        }));
        return;
      }
      setSuccessMessage(data.message || "Student assigned successfully.");
      await Promise.all([loadMentorDetails(detailsModal.mentor), fetchMentors()]);
    } catch {
      setDetailsModal((prev) => ({
        ...prev,
        savingAssign: false,
        error: "Network error assigning student.",
      }));
    }
  };

  const handleUnassignStudent = async (studentId: string) => {
    if (!detailsModal.mentor) return;
    setDetailsModal((prev) => ({ ...prev, savingAssign: true, error: null }));
    try {
      const res = await fetch("/api/admin/mentors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "unassign_student",
          studentId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setDetailsModal((prev) => ({
          ...prev,
          savingAssign: false,
          error: data.error || "Failed unassigning student.",
        }));
        return;
      }
      setSuccessMessage(data.message || "Student unassigned safely.");
      await Promise.all([loadMentorDetails(detailsModal.mentor), fetchMentors()]);
    } catch {
      setDetailsModal((prev) => ({
        ...prev,
        savingAssign: false,
        error: "Network error unassigning student.",
      }));
    }
  };

  // Optional Mentor Portal Gate Save
  const handleSaveMentorGate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    if (gateEnabledInput && !gateStatus?.configured && !gatePassword.trim()) {
      setGateError("Enter a passcode (min 8 characters) to enable the Mentor Portal access gate.");
      return;
    }
    if (gatePassword.trim() && gatePassword.trim().length < 8) {
      setGateError("Access passcode must be at least 8 characters.");
      return;
    }
    if (gatePassword !== gateConfirmPassword) {
      setGateError("Passcode and confirmation do not match.");
      return;
    }
    setGateSaving(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "mentor_portal_gate",
          enabled: gateEnabledInput,
          ...(gatePassword.trim()
            ? { newPassword: gatePassword.trim(), confirmPassword: gateConfirmPassword.trim() }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setGateError(data.error || "Failed updating Mentor Portal access gate.");
        return;
      }
      setSuccessMessage(data.message || "Mentor Portal access gate updated.");
      setGatePassword("");
      setGateConfirmPassword("");
      setGateExpanded(false);
      await fetchMentors();
    } catch {
      setGateError("Network error updating Mentor Portal gate.");
    } finally {
      setGateSaving(false);
    }
  };

  // Handle Temporary Substitution
  const handleSubstitutionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/mentors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorId: selectedMentor.id,
          is_available: substitutionForm.is_available,
          substitute_mentor_id: substitutionForm.is_available ? null : substitutionForm.substitute_mentor_id || null,
          substitution_notes: substitutionForm.is_available ? null : substitutionForm.substitution_notes || null,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setSuccessMessage(
          substitutionForm.is_available
            ? `Availability restored for ${selectedMentor.name}.`
            : `Temporary substitute configured for ${selectedMentor.name}.`
        );
        setSubstitutionModalOpen(false);
        setSelectedMentor(null);
        fetchMentors();
      } else {
        setError(data.error || "Failed to configure substitution.");
      }
    } catch {
      setError("Network error updating substitution.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Activate/Deactivate Confirmation Modal
  const handleOpenStatusModal = (mentor: Mentor) => {
    setStatusModal({
      open: true,
      mentor,
      targetStatus: !mentor.is_active,
      submitting: false,
    });
  };

  // Confirm Status Change
  const handleConfirmStatusChange = async () => {
    if (!statusModal.mentor) return;
    setStatusModal((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await fetch("/api/admin/mentors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorId: statusModal.mentor.id,
          is_active: statusModal.targetStatus,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(
          `Mentor "${statusModal.mentor.name}" is now ${statusModal.targetStatus ? "active" : "inactive"}.`
        );
        setStatusModal({ open: false, mentor: null, targetStatus: true, submitting: false });
        fetchMentors();
      } else {
        setError(data.error || "Failed to update mentor status.");
        setStatusModal((prev) => ({ ...prev, submitting: false }));
      }
    } catch {
      setError("Failed to toggle mentor status.");
      setStatusModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Open Permanent Delete Modal (Step 1 with dependency checking)
  const handleOpenDeleteModal = async (mentor: Mentor) => {
    setDeleteModal({
      open: true,
      mentor,
      step: 1,
      confirmationName: "",
      assignedStudentsCount: 0,
      substitutedForNames: [],
      checkingDeps: true,
      canDelete: false,
      depError: null,
      deleting: false,
      submitError: null,
    });

    try {
      const res = await fetch(`/api/admin/mentors?action=check_dependencies&mentorId=${mentor.id}`);
      const data = await res.json();
      if (data.success) {
        setDeleteModal((prev) => ({
          ...prev,
          checkingDeps: false,
          canDelete: Boolean(data.canDelete),
          assignedStudentsCount: data.assignedStudentsCount || 0,
          substitutedForNames: data.substitutedForNames || [],
          depError: data.canDelete ? null : data.error || "Cannot delete mentor due to active dependencies.",
        }));
      } else {
        setDeleteModal((prev) => ({
          ...prev,
          checkingDeps: false,
          canDelete: false,
          depError: data.error || "Failed to verify mentor dependencies.",
        }));
      }
    } catch {
      setDeleteModal((prev) => ({
        ...prev,
        checkingDeps: false,
        canDelete: false,
        depError: "Network error checking mentor dependencies.",
      }));
    }
  };

  const handleProceedDeleteStep2 = () => {
    setDeleteModal((prev) => ({
      ...prev,
      step: 2,
      submitError: null,
    }));
  };

  const handleConfirmPermanentDelete = async () => {
    if (!deleteModal.mentor) return;
    setDeleteModal((prev) => ({ ...prev, deleting: true, submitError: null }));

    try {
      const res = await fetch("/api/admin/mentors", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorId: deleteModal.mentor.id,
          confirmationName: deleteModal.confirmationName.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const deletedName = deleteModal.mentor.name;
        setDeleteModal({
          open: false,
          mentor: null,
          step: 1,
          confirmationName: "",
          assignedStudentsCount: 0,
          substitutedForNames: [],
          checkingDeps: false,
          canDelete: false,
          depError: null,
          deleting: false,
          submitError: null,
        });
        setSuccessMessage(data.message || `Mentor "${deletedName}" has been permanently deleted.`);
        fetchMentors();
      } else {
        setDeleteModal((prev) => ({
          ...prev,
          deleting: false,
          submitError: data.error || "Failed to permanently delete mentor.",
        }));
      }
    } catch {
      setDeleteModal((prev) => ({
        ...prev,
        deleting: false,
        submitError: "Network error while connecting to server.",
      }));
    }
  };

  // Quick Restore Availability
  const handleQuickRestore = async (mentor: Mentor) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/mentors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorId: mentor.id,
          is_available: true,
          substitute_mentor_id: null,
          substitution_notes: null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Availability restored for ${mentor.name}. Original assignments are now active.`);
        fetchMentors();
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to restore mentor availability.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredMentors = mentors.filter((m) => {
    const q = search.toLowerCase();
    return (
      !search ||
      m.name.toLowerCase().includes(q) ||
      (m.mentor_code && m.mentor_code.toLowerCase().includes(q)) ||
      (m.college && m.college.toLowerCase().includes(q)) ||
      (m.email && m.email.toLowerCase().includes(q)) ||
      (m.notes && m.notes.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-card rounded-3xl p-6 sm:p-8 border border-border shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold border border-[#173F7A]/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Internal Administration</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-display text-foreground">
              IITian Mentor Management
            </h1>
            <p className="text-xs text-muted-foreground max-w-xl">
              Create mentors with unique Portal IDs, reset credentials, assign students, configure temporary substitutions,
              and track mentorship bookings. Mentor assignments and substitutions remain hidden from students.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => {
                setGateError(null);
                setGateExpanded((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border border-border bg-background hover:bg-muted text-foreground font-bold text-xs transition-all"
            >
              <Shield className="w-3.5 h-3.5 text-[#173F7A]" />
              <span>
                Portal Gate: {gateStatus?.enabled ? "Enabled" : "Off"}
              </span>
            </button>
            <button
              onClick={() => {
                setFormData({ name: "", college: "", email: "", phone: "", notes: "" });
                setAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-md transition-all"
            >
              <Plus className="w-4 h-4 text-[#E5CBA9]" />
              <span>Create Mentor</span>
            </button>
          </div>
        </div>

        {/* Optional Mentor Portal Access Gate Card */}
        {gateExpanded && (
          <form
            onSubmit={handleSaveMentorGate}
            className="mt-5 pt-5 border-t border-border/60 space-y-3 text-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Optional Mentor Portal Access Passcode
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Disabled by default so mentors sign in with Mentor ID + password directly. Enabling requires an extra shared passcode at login.
                  Updating or toggling immediately invalidates active mentor sessions.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 font-bold text-foreground cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={gateEnabledInput}
                  onChange={(e) => setGateEnabledInput(e.target.checked)}
                  className="rounded border-border"
                />
                <span>{gateEnabledInput ? "Enabled" : "Disabled"}</span>
              </label>
            </div>

            {gateEnabledInput && (
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-foreground mb-1">
                    {gateStatus?.configured ? "New Passcode (leave blank to keep current)" : "Access Passcode *"}
                  </label>
                  <input
                    type="password"
                    value={gatePassword}
                    onChange={(e) => setGatePassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-foreground mb-1">Confirm Passcode</label>
                  <input
                    type="password"
                    value={gateConfirmPassword}
                    onChange={(e) => setGateConfirmPassword(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                  />
                </div>
              </div>
            )}

            {gateError && (
              <p className="text-rose-600 font-semibold text-[11px]">{gateError}</p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setGateExpanded(false);
                  setGatePassword("");
                  setGateConfirmPassword("");
                  setGateError(null);
                  if (gateStatus) setGateEnabledInput(gateStatus.enabled);
                }}
                className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={gateSaving}
                className="px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold disabled:opacity-50"
              >
                {gateSaving ? "Saving..." : "Save Gate Settings"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Notifications */}
      {successMessage && (
        <div 
          style={{ color: "#000000" }}
          className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 !text-black text-xs font-semibold flex items-center justify-between"
        >
          <div style={{ color: "#000000" }} className="flex items-center gap-2 !text-black">
            <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
            <span style={{ color: "#000000" }} className="!text-black">{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="p-1 hover:opacity-75 cursor-pointer">
            <X className="w-3.5 h-3.5 text-black" />
          </button>
        </div>
      )}

      {error && (
        <div 
          style={{ color: "#000000" }}
          className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 !text-black text-xs font-semibold flex items-center justify-between"
        >
          <div style={{ color: "#000000" }} className="flex items-center gap-2 !text-black">
            <AlertCircle className="w-4 h-4 text-rose-800 shrink-0" />
            <span style={{ color: "#000000" }} className="!text-black">{error}</span>
          </div>
          <button onClick={() => setError(null)} className="p-1 hover:opacity-75 cursor-pointer">
            <X className="w-3.5 h-3.5 text-black" />
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search mentors by name or expertise..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-card border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
          />
        </div>
      </div>

      {/* Mentors Grid / Table */}
      <div className="bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-primary" />
            <span>Loading mentor records...</span>
          </div>
        ) : filteredMentors.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
            <Users className="w-8 h-8 mx-auto text-muted-foreground/60" />
            <p className="font-bold text-foreground">No mentors found</p>
            <p>Click &quot;Create Mentor&quot; above to register an IITian mentor.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border/60 text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Mentor</th>
                  <th className="py-3.5 px-4">Portal ID / College</th>
                  <th className="py-3.5 px-4">Assigned</th>
                  <th className="py-3.5 px-4">Active Status</th>
                  <th className="py-3.5 px-4">Availability & Substitution</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredMentors.map((mentor) => {
                  const substitute = mentor.substitute_mentor_id
                    ? mentors.find((m) => m.id === mentor.substitute_mentor_id)
                    : null;

                  return (
                    <tr key={mentor.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-bold text-foreground">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20 font-bold flex items-center justify-center text-xs shrink-0">
                            {mentor.name.slice(0, 1)}
                          </div>
                          <div className="min-w-0">
                            <span className="text-sm font-bold text-foreground block">{mentor.name}</span>
                            {mentor.email && (
                              <span className="text-[10px] text-muted-foreground font-normal block truncate max-w-[180px]">{mentor.email}</span>
                            )}
                            {mentor.phone && (
                              <span className="text-[10px] text-muted-foreground font-normal block">{mentor.phone}</span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          {mentor.mentor_code ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/25 font-mono text-[10px] font-bold tracking-wide">
                              {mentor.mentor_code}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-800 border border-amber-500/25 text-[10px] font-semibold">
                              Reset password to issue ID
                            </span>
                          )}
                          <div className="text-[11px] text-foreground font-medium">
                            {mentor.college || mentor.notes || "IITian Mentor"}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => loadMentorDetails(mentor)}
                          className="text-left group"
                          title="Manage assigned students"
                        >
                          <div className="text-[11px] font-bold text-[#173F7A] group-hover:underline">
                            {mentor.assigned_students_count ?? 0}{" "}
                            {(mentor.assigned_students_count ?? 0) === 1 ? "student" : "students"}
                          </div>
                        </button>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            mentor.is_active
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-slate-500/10 text-slate-500 border border-slate-500/20"
                          }`}
                        >
                          {mentor.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {mentor.is_available ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Available</span>
                          </span>
                        ) : (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                              <Clock className="w-3 h-3" />
                              <span>Unavailable</span>
                            </span>
                            {substitute && (
                              <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                                <ArrowRight className="w-3 h-3 shrink-0" />
                                <span>Effective Sub: <strong>{substitute.name}</strong></span>
                              </div>
                            )}
                            {mentor.substitution_notes && (
                              <p className="text-[10px] text-muted-foreground italic">
                                &quot;{mentor.substitution_notes}&quot;
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1 justify-end">
                          {/* Direct Open Mentor Portal */}
                          <button
                            type="button"
                            disabled={!mentor.is_active || !mentor.mentor_code || openingPortalId === mentor.id}
                            onClick={() => handleOpenMentorPortal(mentor)}
                            className="px-2 py-1.5 rounded-lg bg-[#173F7A]/10 hover:bg-[#173F7A] text-[#173F7A] hover:text-white border border-[#173F7A]/20 text-[11px] font-bold transition-colors flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                            title={
                              !mentor.is_active
                                ? "Activate mentor to open portal"
                                : !mentor.mentor_code
                                ? "Reset password to issue Mentor ID first"
                                : `Open ${mentor.name}'s Mentor Portal`
                            }
                          >
                            {openingPortalId === mentor.id ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              <ExternalLink className="w-3 h-3" />
                            )}
                            <span className="hidden xl:inline">Open Portal</span>
                          </button>

                          {/* Manage Assigned Students & Bookings */}
                          <button
                            onClick={() => loadMentorDetails(mentor)}
                            className="px-2 py-1.5 rounded-lg border border-border text-[11px] font-semibold text-foreground hover:bg-muted transition-colors flex items-center gap-1"
                            title="Manage Assigned Students & Bookings"
                          >
                            <Users className="w-3 h-3 text-[#173F7A]" />
                            <span className="hidden xl:inline">Students</span>
                          </button>

                          {/* Reset Password */}
                          <button
                            onClick={() =>
                              setResetModal({ open: true, mentor, submitting: false, error: null })
                            }
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-[#173F7A] hover:bg-blue-500/10 transition-colors"
                            title="Reset Mentor Password"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          {/* Configure / Manage Substitution */}
                          <button
                            onClick={() => {
                              setSelectedMentor(mentor);
                              setSubstitutionForm({
                                is_available: mentor.is_available,
                                substitute_mentor_id: mentor.substitute_mentor_id || "",
                                substitution_notes: mentor.substitution_notes || "",
                              });
                              setSubstitutionModalOpen(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-border text-[11px] font-semibold text-foreground hover:bg-muted transition-colors flex items-center gap-1"
                            title="Manage Availability & Substitution"
                          >
                            <RotateCcw className="w-3 h-3 text-amber-600" />
                            <span>{mentor.is_available ? "Set Sub" : "Edit Sub"}</span>
                          </button>

                          {!mentor.is_available && (
                            <button
                              onClick={() => handleQuickRestore(mentor)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-[11px] transition-colors"
                              title="Restore Availability"
                            >
                              Restore
                            </button>
                          )}

                          {/* Edit Details */}
                          <button
                            onClick={() => {
                              setSelectedMentor(mentor);
                              setFormData({
                                name: mentor.name,
                                college: mentor.college || "",
                                email: mentor.email || "",
                                phone: mentor.phone || "",
                                notes: mentor.notes || "",
                              });
                              setEditModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            title="Edit Mentor Details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Toggle Active (with confirmation) */}
                          <button
                            onClick={() => handleOpenStatusModal(mentor)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              mentor.is_active
                                ? "text-slate-400 hover:text-amber-600 hover:bg-amber-500/10"
                                : "text-slate-400 hover:text-emerald-600 hover:bg-emerald-500/10"
                            }`}
                            title={mentor.is_active ? "Deactivate Mentor" : "Activate Mentor"}
                          >
                            {mentor.is_active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>

                          {/* Delete Permanently (Two-step with dependency safety) */}
                          <button
                            onClick={() => handleOpenDeleteModal(mentor)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                            title="Delete Mentor Permanently"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* CREATE MENTOR MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <h2 className="text-base font-bold text-foreground">Create IITian Mentor</h2>
              <button onClick={() => setAddModalOpen(false)} className="p-1 rounded-lg text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-foreground mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Rohan Sharma"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">College *</label>
                <input
                  type="text"
                  required
                  value={formData.college}
                  onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                  placeholder="e.g. IIT Bombay"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. 9876543210"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. mentor@edgeiit.in"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Specialization / Notes (Optional)</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Physics & Revision Strategy"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    !formData.name.trim() ||
                    !formData.college.trim() ||
                    !formData.phone.trim() ||
                    !formData.email.trim()
                  }
                  className="px-5 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isSubmitting ? "Creating..." : "Create Mentor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MENTOR MODAL */}
      {editModalOpen && selectedMentor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <h2 className="text-base font-bold text-foreground">Edit Mentor Details</h2>
              <button onClick={() => setEditModalOpen(false)} className="p-1 rounded-lg text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-foreground mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">College</label>
                <input
                  type="text"
                  value={formData.college}
                  onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                  placeholder="e.g. IIT Kanpur"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Specialization / Expertise</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !formData.name.trim()}
                  className="px-5 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ONE-TIME CREDENTIALS MODAL (CREATE & RESET PASSWORD) */}
      {credentialsModal.open && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center gap-2 pb-3 border-b border-border/50">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <h2 className="text-base font-bold text-foreground">{credentialsModal.title}</h2>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-slate-900">
              Copy and share these credentials securely now. The temporary password is stored only as a cryptographic hash and cannot be viewed again after you click <strong>Done</strong>.
            </div>

            <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground font-semibold">Mentor</span>
                <span className="font-bold text-foreground">{credentialsModal.mentorName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground font-semibold">Mentor ID</span>
                <span className="font-mono font-bold text-[#173F7A]">{credentialsModal.mentorCode}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground font-semibold">Temporary Password</span>
                <span className="font-mono font-bold text-foreground select-all">{credentialsModal.temporaryPassword}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground font-semibold">Portal Link</span>
                <span className="font-mono text-[11px] text-foreground">edgeiit.in/AB/BC/CD/mentor</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted font-bold text-xs text-foreground"
              >
                {credentialsModal.copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Full Details</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCloseCredentials}
                className="px-5 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESET PASSWORD CONFIRMATION MODAL */}
      {resetModal.open && resetModal.mentor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#173F7A]" />
                <h2 className="text-base font-bold text-foreground">Reset Mentor Password</h2>
              </div>
              <button
                onClick={() => setResetModal({ open: false, mentor: null, submitting: false, error: null })}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Generate a new temporary password for <strong className="text-foreground">{resetModal.mentor.name}</strong>?
              {!resetModal.mentor.mentor_code && " A unique Mentor ID (MNT-YYYY-XXXX) will also be assigned automatically."} All existing Mentor Portal sessions for this mentor will be invalidated immediately.
            </p>

            {resetModal.error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-700">
                {resetModal.error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
              <button
                type="button"
                onClick={() => setResetModal({ open: false, mentor: null, submitting: false, error: null })}
                className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetModal.submitting}
                onClick={handleConfirmResetPassword}
                className="px-5 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs disabled:opacity-50"
              >
                {resetModal.submitting ? "Resetting..." : "Generate New Password"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANAGE ASSIGNED STUDENTS & BOOKINGS MODAL */}
      {detailsModal.open && detailsModal.mentor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-5 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  {detailsModal.mentor.name} — Assigned Students & Bookings
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Assign, reassign, or unassign students safely. Unassigning preserves student accounts and mentorship booking history.
                </p>
              </div>
              <button
                onClick={() =>
                  setDetailsModal((prev) => ({ ...prev, open: false, mentor: null }))
                }
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailsModal.error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-700">
                {detailsModal.error}
              </div>
            )}

            {detailsModal.loading ? (
              <div className="py-12 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                <span>Loading mentor assignments and bookings...</span>
              </div>
            ) : (
              <div className="space-y-6 text-xs">
                {/* Assign / Reassign student control */}
                <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-2.5">
                  <div className="font-bold text-foreground flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-[#173F7A]" />
                    <span>Assign or Reassign a Student</span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={detailsModal.selectedStudentId}
                      onChange={(e) =>
                        setDetailsModal((prev) => ({
                          ...prev,
                          selectedStudentId: e.target.value,
                        }))
                      }
                      className="flex-1 p-2.5 rounded-xl bg-background border border-border text-foreground font-medium"
                    >
                      <option value="">-- Select student to assign to {detailsModal.mentor.name} --</option>
                      {detailsModal.allStudents
                        .filter((s) => s.assigned_mentor_id !== detailsModal.mentor?.id)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.full_name} ({s.student_id}) — {s.batch_name} [Current: {s.assigned_mentor_name}]
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={!detailsModal.selectedStudentId || detailsModal.savingAssign}
                      onClick={handleAssignStudent}
                      className="px-4 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold disabled:opacity-50 shrink-0"
                    >
                      {detailsModal.savingAssign ? "Saving..." : "Assign Student"}
                    </button>
                  </div>
                </div>

                {/* Assigned Students Table */}
                <div className="space-y-2">
                  <h3 className="font-bold text-foreground">
                    Assigned Students ({detailsModal.assignedStudents.length})
                  </h3>
                  {detailsModal.assignedStudents.length === 0 ? (
                    <div className="p-6 rounded-2xl border border-dashed border-border text-center text-muted-foreground">
                      No students are currently assigned to this mentor.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-border">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-muted/50 text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                          <tr>
                            <th className="py-2.5 px-3">Student</th>
                            <th className="py-2.5 px-3">Batch</th>
                            <th className="py-2.5 px-3">Contact</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {detailsModal.assignedStudents.map((s) => (
                            <tr key={s.id}>
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-foreground">{s.full_name}</div>
                                <div className="font-mono text-[10px] text-muted-foreground">{s.student_id}</div>
                              </td>
                              <td className="py-2.5 px-3 text-muted-foreground">{s.batch_name}</td>
                              <td className="py-2.5 px-3 text-muted-foreground">
                                <div>{s.phone}</div>
                                <div className="text-[10px] truncate max-w-[160px]">{s.email}</div>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  type="button"
                                  disabled={detailsModal.savingAssign}
                                  onClick={() => handleUnassignStudent(s.id)}
                                  className="px-2.5 py-1 rounded-lg border border-border text-rose-600 hover:bg-rose-500/10 font-semibold text-[11px] disabled:opacity-50"
                                >
                                  Unassign
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Read-Only Booking History */}
                <div className="space-y-2">
                  <h3 className="font-bold text-foreground flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#173F7A]" />
                    <span>Mentorship Bookings ({detailsModal.bookings.length})</span>
                  </h3>
                  {detailsModal.bookings.length === 0 ? (
                    <div className="p-6 rounded-2xl border border-dashed border-border text-center text-muted-foreground">
                      No mentorship bookings found for this mentor&apos;s assigned students.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-border">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-muted/50 text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                          <tr>
                            <th className="py-2.5 px-3">Student</th>
                            <th className="py-2.5 px-3">Slot</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3">Notes / Motive</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {detailsModal.bookings.map((b) => (
                            <tr key={b.id}>
                              <td className="py-2.5 px-3 font-semibold text-foreground">
                                {b.student_name}
                                {b.student_code && (
                                  <span className="block font-mono text-[10px] text-muted-foreground">{b.student_code}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-muted-foreground">
                                {b.booking_date} • {b.slot_time}
                              </td>
                              <td className="py-2.5 px-3 capitalize font-semibold">{b.status}</td>
                              <td className="py-2.5 px-3 text-muted-foreground max-w-[240px]">
                                {b.admin_notes || b.motto || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TEMPORARY SUBSTITUTION MODAL (Requirement 6.4) */}
      {substitutionModalOpen && selectedMentor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <h2 className="text-base font-bold text-foreground">Temporary Mentor Substitution</h2>
              </div>
              <button
                onClick={() => setSubstitutionModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div 
              style={{ color: "#000000" }}
              className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-1 !text-black"
            >
              <span style={{ color: "#000000" }} className="font-bold !text-black block">
                Target Mentor: {selectedMentor.name}
              </span>
              <p style={{ color: "#000000" }} className="!text-black font-medium leading-relaxed text-[11px]">
                When a mentor is marked temporarily unavailable, an active substitute mentor must be assigned.
                The system will automatically resolve the substitute as the effective mentor for internal admin views while preserving the student&apos;s original assigned mentor.
              </p>
            </div>

            <form onSubmit={handleSubstitutionSubmit} className="space-y-4 text-xs">
              {/* Availability Toggle */}
              <div>
                <label className="block font-bold text-foreground mb-1.5 uppercase tracking-wider text-[11px]">
                  Mentor Availability Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSubstitutionForm({ ...substitutionForm, is_available: true })}
                    className={`p-3 rounded-2xl border text-xs font-bold transition-all ${
                      substitutionForm.is_available
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 shadow-xs ring-1 ring-emerald-500/20"
                        : "bg-muted/30 border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    Available (Normal)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubstitutionForm({ ...substitutionForm, is_available: false })}
                    className={`p-3 rounded-2xl border text-xs font-bold transition-all ${
                      !substitutionForm.is_available
                        ? "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300 shadow-xs ring-1 ring-amber-500/20"
                        : "bg-muted/30 border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    Temporarily Unavailable
                  </button>
                </div>
              </div>

              {/* Substitute Mentor Selection */}
              {!substitutionForm.is_available && (
                <div className="space-y-3 pt-2 border-t border-border/50 animate-fadeIn">
                  <div>
                    <label className="block font-bold text-foreground mb-1">
                      Select Substitute Mentor *
                    </label>
                    <select
                      required
                      value={substitutionForm.substitute_mentor_id}
                      onChange={(e) =>
                        setSubstitutionForm({ ...substitutionForm, substitute_mentor_id: e.target.value })
                      }
                      className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                    >
                      <option value="">-- Choose an Active Substitute Mentor --</option>
                      {mentors
                        .filter((m) => m.id !== selectedMentor.id && m.is_active)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} {m.is_available ? "(Available)" : "(Unavailable)"}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-muted-foreground mb-1">
                      Reason / Internal Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={substitutionForm.substitution_notes}
                      onChange={(e) =>
                        setSubstitutionForm({ ...substitutionForm, substitution_notes: e.target.value })
                      }
                      placeholder="e.g. Taking leave for exams; Praveen covering 1-on-1 sessions until Monday."
                      className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setSubstitutionModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    (!substitutionForm.is_available && !substitutionForm.substitute_mentor_id)
                  }
                  className="px-5 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isSubmitting ? "Saving..." : "Apply Substitution Rules"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STATUS TOGGLE CONFIRMATION MODAL */}
      {statusModal.open && statusModal.mentor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div className="flex items-center gap-2">
                <AlertCircle className={`w-5 h-5 ${statusModal.targetStatus ? "text-emerald-800 dark:text-emerald-300" : "text-amber-800 dark:text-amber-300"}`} />
                <h2 className="text-base font-bold text-foreground">
                  {statusModal.targetStatus ? "Confirm Mentor Activation" : "Confirm Mentor Deactivation"}
                </h2>
              </div>
              <button
                onClick={() => setStatusModal({ open: false, mentor: null, targetStatus: true, submitting: false })}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div 
              style={{ color: "#000000" }}
              className={`p-4 rounded-2xl border text-xs space-y-2 !text-black ${
                statusModal.targetStatus
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-amber-500/10 border-amber-500/30"
              }`}
            >
              <p style={{ color: "#000000" }} className="font-bold text-sm !text-black">
                Mentor: {statusModal.mentor.name}
              </p>
              <p style={{ color: "#000000" }} className="font-medium leading-relaxed !text-black">
                {statusModal.targetStatus
                  ? `Are you sure you want to activate "${statusModal.mentor.name}"? This mentor will become active and available for student assignments and sessions.`
                  : `Are you sure you want to deactivate "${statusModal.mentor.name}"? While inactive, this mentor will be excluded from new student assignments. Existing assignments remain preserved.`}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
              <button
                type="button"
                onClick={() => setStatusModal({ open: false, mentor: null, targetStatus: true, submitting: false })}
                className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={statusModal.submitting}
                onClick={handleConfirmStatusChange}
                className={`px-5 py-2 rounded-xl text-white font-bold text-xs disabled:opacity-50 transition-colors shadow-xs ${
                  statusModal.targetStatus ? "bg-emerald-600 hover:bg-emerald-700" : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {statusModal.submitting ? "Updating..." : statusModal.targetStatus ? "Confirm Activation" : "Confirm Deactivation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PERMANENT DELETE TWO-STEP MODAL */}
      {deleteModal.open && deleteModal.mentor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-5 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div className="flex items-center gap-2 text-rose-600">
                <Trash2 className="w-5 h-5 text-rose-600 shrink-0" />
                <h2 className="text-base font-bold text-foreground">
                  {deleteModal.step === 1 ? "Permanently Delete Mentor" : "Confirm Deletion (Step 2 of 2)"}
                </h2>
              </div>
              <button
                onClick={() =>
                  setDeleteModal({
                    open: false,
                    mentor: null,
                    step: 1,
                    confirmationName: "",
                    assignedStudentsCount: 0,
                    substitutedForNames: [],
                    checkingDeps: false,
                    canDelete: false,
                    depError: null,
                    deleting: false,
                    submitError: null,
                  })
                }
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step 1: Explanation & Dependency Protection */}
            {deleteModal.step === 1 && (
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-1">
                  <div className="font-bold text-sm text-foreground">{deleteModal.mentor.name}</div>
                  {deleteModal.mentor.email && (
                    <div className="text-muted-foreground">{deleteModal.mentor.email}</div>
                  )}
                  {deleteModal.mentor.notes && (
                    <div className="text-[11px] text-muted-foreground italic">{deleteModal.mentor.notes}</div>
                  )}
                </div>

                {deleteModal.checkingDeps ? (
                  <div className="p-6 rounded-2xl bg-muted/20 border border-border flex items-center justify-center gap-2 text-muted-foreground font-semibold">
                    <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                    <span>Verifying student assignments and substitution dependencies...</span>
                  </div>
                ) : !deleteModal.canDelete ? (
                  <div 
                    style={{ color: "#000000" }}
                    className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 !text-black space-y-2"
                  >
                    <div style={{ color: "#000000" }} className="flex items-center gap-2 font-bold !text-black">
                      <AlertTriangle className="w-4 h-4 text-rose-800 shrink-0" />
                      <span style={{ color: "#000000" }} className="!text-black">Deletion Blocked: Active Dependencies Detected</span>
                    </div>
                    <p style={{ color: "#000000" }} className="leading-relaxed text-[11px] !text-black font-medium">
                      {deleteModal.depError}
                    </p>
                    <p style={{ color: "#000000" }} className="text-[11px] font-bold !text-black">
                      To preserve student academic continuity and data integrity, you must reassign all enrolled students or remove substitution configurations before permanently deleting this mentor.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div 
                      style={{ color: "#000000" }}
                      className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 !text-black flex items-center gap-2.5 text-[11px] font-semibold"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                      <span style={{ color: "#000000" }} className="font-bold !text-black">
                        Zero active student assignments. No substitute dependencies detected.
                      </span>
                    </div>
                    <div 
                      style={{ color: "#000000" }}
                      className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 !text-black space-y-1.5 text-[11px]"
                    >
                      <div style={{ color: "#000000" }} className="flex items-center gap-2 font-bold !text-black">
                        <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
                        <span style={{ color: "#000000" }} className="!text-black">Warning: Permanent and Irreversible Action</span>
                      </div>
                      <p style={{ color: "#000000" }} className="leading-relaxed !text-black font-medium">
                        Permanently deleting this mentor will remove their master record and create an immutable tombstone so they do not resurrect.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteModal({
                        open: false,
                        mentor: null,
                        step: 1,
                        confirmationName: "",
                        assignedStudentsCount: 0,
                        substitutedForNames: [],
                        checkingDeps: false,
                        canDelete: false,
                        depError: null,
                        deleting: false,
                        submitError: null,
                      })
                    }
                    className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteModal.checkingDeps || !deleteModal.canDelete}
                    onClick={handleProceedDeleteStep2}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs"
                  >
                    Proceed to Confirmation (Step 2)
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Name Confirmation Input */}
            {deleteModal.step === 2 && (
              <div className="space-y-4 text-xs">
                <div 
                  style={{ color: "#000000" }}
                  className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 !text-black space-y-2"
                >
                  <div style={{ color: "#000000" }} className="flex items-center gap-2 font-bold !text-black">
                    <AlertTriangle className="w-4 h-4 text-rose-800 shrink-0" />
                    <span style={{ color: "#000000" }} className="!text-black">Final Confirmation Required</span>
                  </div>
                  <p style={{ color: "#000000" }} className="leading-relaxed text-[11px] !text-black font-medium">
                    To confirm permanent deletion of <strong style={{ color: "#000000" }} className="!text-black font-extrabold">{deleteModal.mentor.name}</strong>, please type the exact mentor name in the box below:
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-foreground mb-1 text-[11px]">
                    Type &quot;<span className="text-rose-600 font-extrabold">{deleteModal.mentor.name}</span>&quot; to confirm:
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={deleteModal.confirmationName}
                    onChange={(e) =>
                      setDeleteModal((prev) => ({ ...prev, confirmationName: e.target.value }))
                    }
                    placeholder={`Type ${deleteModal.mentor.name}`}
                    className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500 font-semibold"
                  />
                </div>

                {deleteModal.submitError && (
                  <div 
                    style={{ color: "#000000" }}
                    className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 !text-black text-xs font-semibold flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-800 shrink-0" />
                    <span style={{ color: "#000000" }} className="!text-black">{deleteModal.submitError}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() => setDeleteModal((prev) => ({ ...prev, step: 1, submitError: null }))}
                    className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold text-xs"
                  >
                    Back to Step 1
                  </button>

                  <button
                    type="button"
                    disabled={
                      deleteModal.deleting ||
                      deleteModal.confirmationName.trim().toLowerCase() !==
                        deleteModal.mentor.name.trim().toLowerCase()
                    }
                    onClick={handleConfirmPermanentDelete}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs flex items-center gap-1.5"
                  >
                    {deleteModal.deleting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Deleting Permanently...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Permanently</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
