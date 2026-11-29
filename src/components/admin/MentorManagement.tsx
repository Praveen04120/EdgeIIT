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
} from "lucide-react";
import { Mentor } from "@/lib/mentors";

export default function MentorManagement() {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [substitutionModalOpen, setSubstitutionModalOpen] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState<Mentor | null>(null);

  // Status Change Confirmation Modal
  const [statusModal, setStatusModal] = useState<{
    open: boolean;
    mentor: Mentor | null;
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
    mentor: Mentor | null;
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

  const fetchMentors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/mentors");
      const data = await res.json();
      if (data.success) {
        setMentors(data.mentors || []);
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
        setSuccessMessage(data.message || "Mentor added successfully.");
        setAddModalOpen(false);
        setFormData({ name: "", email: "", phone: "", notes: "" });
        fetchMentors();
      } else {
        setError(data.error || "Failed to add mentor.");
      }
    } catch {
      setError("Network error adding mentor.");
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
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-[#173F7A] dark:text-[#E5CBA9] text-xs font-bold border border-blue-500/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Internal Administration</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-display text-foreground">
              IITian Mentor Management
            </h1>
            <p className="text-xs text-muted-foreground max-w-xl">
              Configure active mentors, manage temporary substitutions, and assign mentors to enrolled students.
              Mentor assignments and substitutions are completely hidden from student-facing interfaces.
            </p>
          </div>

          <button
            onClick={() => {
              setFormData({ name: "", email: "", phone: "", notes: "" });
              setAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-md transition-all self-start sm:self-center"
          >
            <Plus className="w-4 h-4 text-[#E5CBA9]" />
            <span>Add New Mentor</span>
          </button>
        </div>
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
            <p>Click &quot;Add New Mentor&quot; above to register an IITian mentor.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border/60 text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Mentor Name</th>
                  <th className="py-3.5 px-4">Specialization / Notes</th>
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
                          <div className="w-8 h-8 rounded-full bg-[#173F7A]/10 text-[#173F7A] dark:text-[#E5CBA9] font-bold flex items-center justify-center text-xs">
                            {mentor.name.slice(0, 1)}
                          </div>
                          <div>
                            <span className="text-sm font-bold text-foreground block">{mentor.name}</span>
                            {mentor.email && (
                              <span className="text-[10px] text-muted-foreground font-normal">{mentor.email}</span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-muted-foreground">
                        {mentor.notes || "IITian Mentor"}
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
                        <div className="inline-flex items-center gap-1.5 justify-end">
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
                            <span>{mentor.is_available ? "Set Substitute" : "Edit Sub"}</span>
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

      {/* ADD MENTOR MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <h2 className="text-base font-bold text-foreground">Add IITian Mentor</h2>
              <button onClick={() => setAddModalOpen(false)} className="p-1 rounded-lg text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-foreground mb-1">Mentor Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Shankar"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. shankar@edgeiit.in"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Phone Number (Optional)</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. 9876543210"
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Specialization / Expertise</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. IIT Kanpur - Advanced Physics & Problem Solving"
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
                  disabled={isSubmitting || !formData.name.trim()}
                  className="px-5 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isSubmitting ? "Adding..." : "Add Mentor"}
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
                <label className="block font-bold text-foreground mb-1">Mentor Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                <label className="block font-bold text-foreground mb-1">Phone Number</label>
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
