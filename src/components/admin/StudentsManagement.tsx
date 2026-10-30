"use client";

import React, { useEffect, useState, useMemo } from "react";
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
  parent_phone?: string;
  target_exam: string;
  target_year: number;
  is_active: boolean;
  enrollment_date: string;
  created_at: string;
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
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [examFilter, setExamFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Success credential alert modal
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
  });

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/students");
      if (res.ok) {
        const data = await res.json();
        if (data.students) setStudents(data.students);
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

  useEffect(() => {
    fetchStudents();
    fetchBatches();
  }, []);

  // Filtered students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !search ||
        s.full_name.toLowerCase().includes(q) ||
        s.student_id.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.includes(q);

      const matchesExam = examFilter === "ALL" || s.target_exam === examFilter;
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && s.is_active) ||
        (statusFilter === "SUSPENDED" && !s.is_active);

      const payment = s.student_enrollments?.[0]?.payment_status || "pending";
      const matchesPayment = paymentFilter === "ALL" || payment.toLowerCase() === paymentFilter.toLowerCase();

      return matchesSearch && matchesExam && matchesStatus && matchesPayment;
    });
  }, [students, search, examFilter, statusFilter, paymentFilter]);

  // Handle student creation
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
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

  // Handle edit / transfer submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setSubmitting(true);
    setFormError(null);

    try {
      const enrollment = selectedStudent.student_enrollments?.[0];
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedStudent.id,
          full_name: selectedStudent.full_name,
          email: selectedStudent.email,
          phone: selectedStudent.phone,
          parent_phone: selectedStudent.parent_phone,
          target_exam: selectedStudent.target_exam,
          batch_id: enrollment?.batch_id,
          payment_status: enrollment?.payment_status,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to update student.");
        setSubmitting(false);
        return;
      }

      setEditModalOpen(false);
      setSelectedStudent(null);
      fetchStudents();
    } catch {
      setFormError("Network error. Please try again.");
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

  // Password reset action
  const handleResetPassword = async (student: Student) => {
    if (!window.confirm(`Generate a new temporary password for ${student.full_name} (${student.student_id})?`)) {
      return;
    }

    try {
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: student.id,
          action: "reset_password",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setCredentialModal({
          open: true,
          studentId: student.student_id,
          fullName: student.full_name,
          tempPassword: data.temporaryPassword,
          title: "Student Password Reset Successfully",
        });
      } else {
        alert(data.error || "Failed to reset password");
      }
    } catch (err) {
      console.error("Reset error:", err);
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

        <button
          onClick={() => setCreateModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] text-xs sm:text-sm font-bold transition-all shadow-md active:scale-98"
        >
          <UserPlus className="w-4 h-4 text-[#E5CBA9]" />
          <span>Register New Student</span>
        </button>
      </div>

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
                  <th className="py-3.5 px-3 whitespace-nowrap">Payment Status</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Account Status</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Password</th>
                  <th className="py-3.5 px-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const enrollment = student.student_enrollments?.[0];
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

                      {/* 7. Payment Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            paymentStatus === "verified"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : paymentStatus === "rejected"
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {paymentStatus === "verified" ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ) : paymentStatus === "rejected" ? (
                            <XCircle className="w-3 h-3 text-red-600" />
                          ) : (
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                          )}
                          <span className="capitalize">{paymentStatus}</span>
                        </span>
                      </td>

                      {/* 8. Account Status */}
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

                      {/* 9. Student Password (Masked with Reset/Reissue action) */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-slate-400 select-none">••••••••</span>
                          <button
                            onClick={() => handleResetPassword(student)}
                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-700 font-semibold text-[10px] border border-slate-200 hover:border-amber-200 transition-colors flex items-center gap-1"
                            title="Reset / Reissue credential"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Reset</span>
                          </button>
                        </div>
                      </td>

                      {/* 10. Actions */}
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
                          onClick={() => {
                            setSelectedStudent({
                              ...student,
                              student_enrollments: student.student_enrollments || [],
                            });
                            setEditModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#173F7A] hover:bg-slate-100 transition-colors"
                          title="Edit details or transfer batch"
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
                  <option value="verified">Verified (Paid & Authorized)</option>
                  <option value="pending">Pending Verification</option>
                  <option value="rejected">Rejected / Unpaid</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Admins must explicitly confirm payment before granting active course resources.
                </p>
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
      {editModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-[#173F7A]">
                Edit Student — {selectedStudent.student_id}
              </h3>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={selectedStudent.full_name}
                  onChange={(e) => setSelectedStudent({ ...selectedStudent, full_name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={selectedStudent.email}
                  onChange={(e) => setSelectedStudent({ ...selectedStudent, email: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={selectedStudent.phone}
                  onChange={(e) => setSelectedStudent({ ...selectedStudent, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Transfer Batch</label>
                <select
                  value={selectedStudent.student_enrollments?.[0]?.batch_id || ""}
                  onChange={(e) => {
                    const newBatchId = e.target.value;
                    const enrollments = [...(selectedStudent.student_enrollments || [])];
                    if (enrollments.length > 0) enrollments[0].batch_id = newBatchId;
                    else enrollments.push({ id: "", batch_id: newBatchId, status: "active", payment_status: "verified" });
                    setSelectedStudent({ ...selectedStudent, student_enrollments: enrollments });
                  }}
                  className="w-full px-3 py-2 border rounded-xl text-xs"
                >
                  <option value="">-- No Batch Assigned --</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.academic_year})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Manual Payment Status</label>
                <select
                  value={selectedStudent.student_enrollments?.[0]?.payment_status || "verified"}
                  onChange={(e) => {
                    const newStatus = e.target.value;
                    const enrollments = [...(selectedStudent.student_enrollments || [])];
                    if (enrollments.length > 0) enrollments[0].payment_status = newStatus;
                    setSelectedStudent({ ...selectedStudent, student_enrollments: enrollments });
                  }}
                  className="w-full px-3 py-2 border rounded-xl text-xs"
                >
                  <option value="verified">Verified (Authorized)</option>
                  <option value="pending">Pending Verification</option>
                  <option value="rejected">Rejected / Cancelled</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold rounded-xl"
                >
                  {submitting ? "Saving..." : "Save Changes"}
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
                <span className="text-slate-700 font-sans text-[11px]">/student</span>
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
                  const formatted = `EdgeIIT Student Portal Credentials\nStudent Name: ${credentialModal.fullName}\nStudent ID: ${credentialModal.studentId}\nPassword: ${credentialModal.tempPassword || ""}\nPortal URL: https://edgeiit.vercel.app/student`;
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
    </div>
  );
}
