"use client";

import { displayDigits } from "@/lib/display-digits";
import Button from "@/components/Button";
import StatusBadge from "@/components/StatusBadge";
import { useCallback, useEffect, useState } from "react";
import DashboardJobsSkeleton from "./_components/DashboardJobsSkeleton";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/Toast";
import FloatingInput from "@/components/FloatingInput";
import { jobFormSchema, officeRequestSchema, validateFields, type FieldErrors } from "@/lib/validation";
import VerifiedTick from "@/components/VerifiedTick";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
    createOfficeJob,
    getMyOfficeJobs,
    deleteOfficeJob,
    closeOfficeJob,
    updateOfficeJob,
    getOfficeJobApplicants,
    upgradeToOffice,
} from "@/services/officeDashboardService";
import type { Job } from "@/types";
import { Building2, ChevronDown, CircleStop, Loader2, LogIn, MapPin, Pencil, Plus, RotateCcw, Trash2, Users } from "lucide-react";

interface Applicant {
    _id: string;
    name: string;
    phone: string;
    note: string;
    applicantEmail: string;
    createdAt: string;
}

export default function OfficeDashboardPage() {
    const { user, dbUser, loading } = useAuth();
    const showToast = useToast();

    const [jobs, setJobs] = useState<Job[]>([]);
    const [loadingJobs, setLoadingJobs] = useState(false);
    const [posting, setPosting] = useState(false);
    const [title, setTitle] = useState("");
    const [location, setLocation] = useState("");
    const [salary, setSalary] = useState("");
    const [experience, setExperience] = useState("");
    const [summary, setSummary] = useState("");
    const [openApplicants, setOpenApplicants] = useState<string | null>(null);
    const [upOfficeName, setUpOfficeName] = useState("");
    const [upLicense, setUpLicense] = useState("");
    const [upgrading, setUpgrading] = useState(false);
    const [confirmDeleteJob, setConfirmDeleteJob] = useState<string | null>(null);
    const [confirmCloseJob, setConfirmCloseJob] = useState<string | null>(null);
    const [confirmReopenJob, setConfirmReopenJob] = useState<string | null>(null);
    const [editingJobId, setEditingJobId] = useState<string | null>(null);
    const [postErrors, setPostErrors] = useState<FieldErrors>({});
    const [editErrors, setEditErrors] = useState<FieldErrors>({});
    const [upErrors, setUpErrors] = useState<FieldErrors>({});
    const [editTitle, setEditTitle] = useState("");
    const [editLocation, setEditLocation] = useState("");
    const [editSalary, setEditSalary] = useState("");
    const [editExperience, setEditExperience] = useState("");
    const [editSummary, setEditSummary] = useState("");
    const [savingEdit, setSavingEdit] = useState(false);
    const [applicants, setApplicants] = useState<Record<string, Applicant[]>>({});

    const isOffice = dbUser?.role === "office";
    const approved = isOffice && dbUser?.officeStatus === "approved";

    const loadJobs = useCallback(async () => {
        setLoadingJobs(true);
        try {
            const res = await getMyOfficeJobs();
            setJobs(res.data ?? []);
        } catch {
            setJobs([]);
        } finally {
            setLoadingJobs(false);
        }
    }, []);

    useEffect(() => {
        if (approved) loadJobs();
    }, [approved, loadJobs]);

    if (loading) {
        return (
            <main className="min-h-[60vh] flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </main>
        );
    }

    if (!user) {
        return (
            <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
                <p className="text-text-main font-bold text-lg">لوحة مكتب إلحاق العمالة</p>
                <p className="text-text-body text-sm">سجّل دخولك بحساب المكتب عشان تدخل لوحتك.</p>
                <Link href="/login" className="inline-flex items-center gap-1.5 bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-bold"><LogIn aria-hidden="true" className="size-4 shrink-0" /> تسجيل الدخول</Link>
            </main>
        );
    }

    const submitUpgrade = async (e: React.FormEvent) => {
        e.preventDefault();
        const v = validateFields(officeRequestSchema, { officeName: upOfficeName, licenseNumber: upLicense });
        if (!v.ok) {
            setUpErrors(v.errors);
            return;
        }
        setUpErrors({});
        setUpgrading(true);
        try {
            await upgradeToOffice({ officeName: upOfficeName.trim(), licenseNumber: upLicense.trim() });
            showToast("طلبك وصل، حسابك بقى تحت المراجعة");
            window.location.reload();
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
            setUpgrading(false);
        }
    };

    if (!isOffice) {
        if (!user) {
            return (
                <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
                    <p className="text-text-main font-bold text-lg">اللوحة دي لحسابات مكاتب إلحاق العمالة</p>
                    <p className="text-text-body text-sm max-w-md">
                        عندك مكتب إلحاق عمالة؟ أنشئ حساب مكتب من صفحة التسجيل وهيتفعّل بعد مراجعة الإدارة.
                    </p>
                    <Link href="/register" className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-bold">إنشاء حساب مكتب</Link>
                </main>
            );
        }
        return (
            <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 py-10 text-center">
                <p className="text-text-main font-bold text-lg">حوّل حسابك لمكتب إلحاق عمالة</p>
                <p className="text-text-body text-sm max-w-md">
                    نفس حسابك الحالي هيبقى حساب مكتب. الإدارة بتراجع الطلب يدويًا، وأول ما يتفعّل هتقدر تنزل وظائف. مفيش إشعار بيوصلك لما يتفعّل، فادخل الصفحة دي تاني تتابع الحالة. شارة "مكتب موثّق" تمنحها الإدارة يدويًا بعد مراجعة ترخيص المكتب.
                </p>
                <form noValidate onSubmit={submitUpgrade} className="bg-white border border-border rounded-2xl p-5 flex flex-col gap-4 w-full max-w-md text-start">
                    <FloatingInput id="up-office" type="text" label="اسم المكتب" value={upOfficeName} onChange={(e) => { setUpOfficeName(e.target.value); if (upErrors.officeName) setUpErrors((p) => ({ ...p, officeName: "" })); }} error={upErrors.officeName} required />
                    <FloatingInput id="up-license" type="text" label="رقم الترخيص" value={upLicense} onChange={(e) => { setUpLicense(e.target.value); if (upErrors.licenseNumber) setUpErrors((p) => ({ ...p, licenseNumber: "" })); }} error={upErrors.licenseNumber} required />
                    <Button
                        type="submit"
                        disabled={upgrading}
                        className="py-2.5 text-sm font-bold"
                    >
                        {upgrading ? "جاري الإرسال..." : "قدّم طلب تحويل الحساب"}
                    </Button>
                </form>
            </main>
        );
    }

    if (dbUser?.officeStatus === "pending") {
        return (
            <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
                <div className="bg-primary-tint rounded-3xl p-8 max-w-md flex flex-col items-center gap-3">
                    <Building2 className="w-10 h-10 text-primary" />
                    <p className="text-text-main font-bold text-lg">حسابك تحت المراجعة</p>
                    <p className="text-text-body text-sm leading-relaxed">
                        طلب تسجيل مكتب <strong>{dbUser.officeName}</strong> وصلنا. الإدارة بتراجع حسابات مكاتب إلحاق العمالة يدويًا، وأول ما يتفعّل هتقدر تنزل وظائف. مفيش إشعار بيوصلك لما يتفعّل، فادخل الصفحة دي تاني تتابع الحالة. شارة "مكتب موثّق" تمنحها الإدارة يدويًا بعد مراجعة ترخيص المكتب.
                    </p>
                </div>
            </main>
        );
    }

    if (dbUser?.officeStatus === "rejected" || dbUser?.officeStatus === "suspended") {
        const suspended = dbUser.officeStatus === "suspended";
        return (
            <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
                <div className="bg-red-50 rounded-3xl p-8 max-w-md flex flex-col items-center gap-3">
                    <p className="text-text-main font-bold text-lg">{suspended ? "حساب المكتب موقوف" : "طلب التسجيل اترفض"}</p>
                    {dbUser.officeStatusReason && (
                        <p className="text-text-body text-sm leading-relaxed">السبب: {dbUser.officeStatusReason}</p>
                    )}
                    <p className="text-text-body text-sm">للاستفسار كلمنا على <a href="mailto:hellmyezzat@gmail.com" className="text-primary hover:underline">hellmyezzat@gmail.com</a>.</p>
                </div>
            </main>
        );
    }

    const submitJob = async (e: React.FormEvent) => {
        e.preventDefault();
        const v = validateFields(jobFormSchema, { title, location, summary, salary: salary || undefined, experience: experience || undefined });
        if (!v.ok) {
            setPostErrors(v.errors);
            return;
        }
        setPostErrors({});
        setPosting(true);
        try {
            await createOfficeJob({ title, location, summary, salary: salary || undefined, experience: experience || undefined });
            showToast("الوظيفة اتنشرت");
            setTitle(""); setLocation(""); setSalary(""); setExperience(""); setSummary("");
            await loadJobs();
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setPosting(false);
        }
    };

    const removeJob = async (jobId: string) => {
        try {
            await deleteOfficeJob(jobId);
            setJobs((prev) => prev.filter((j) => j._id !== jobId));
            showToast("الوظيفة اتمسحت");
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        }
    };

    const closeJob = async (jobId: string) => {
        try {
            await closeOfficeJob(jobId, true);
            setJobs((prev) => prev.map((j) => (j._id === jobId ? { ...j, approval_status: "closed" } : j)));
            showToast("اتقفل التقديم على الوظيفة");
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        }
    };

    // Reopen and edit both send the posting back through admin review.
    const reopenJob = async (jobId: string) => {
        try {
            await closeOfficeJob(jobId, false);
            setJobs((prev) => prev.map((j) => (j._id === jobId ? { ...j, approval_status: "pending" } : j)));
            showToast("الوظيفة رجعت للمراجعة وهتتنشر بعد موافقة الإدارة");
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        }
    };

    const startEdit = (job: Job) => {
        setEditErrors({});
        setEditingJobId(job._id);
        setEditTitle(job.job_info?.job_titles?.[0] ?? "");
        setEditLocation(job.job_info?.location ?? "");
        setEditSalary(job.job_info?.salary ?? "");
        setEditExperience(job.job_info?.experience ?? "");
        setEditSummary(job.job_info?.summary ?? "");
    };

    const submitEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingJobId) return;
        const v = validateFields(jobFormSchema, { title: editTitle, location: editLocation, summary: editSummary, salary: editSalary || undefined, experience: editExperience || undefined });
        if (!v.ok) {
            setEditErrors(v.errors);
            return;
        }
        setEditErrors({});
        setSavingEdit(true);
        try {
            await updateOfficeJob(editingJobId, {
                title: editTitle,
                location: editLocation,
                summary: editSummary,
                salary: editSalary || undefined,
                experience: editExperience || undefined,
            });
            setJobs((prev) =>
                prev.map((j) =>
                    j._id === editingJobId
                        ? {
                              ...j,
                              approval_status: "pending",
                              job_info: j.job_info
                                  ? {
                                        ...j.job_info,
                                        job_titles: [editTitle],
                                        location: editLocation,
                                        salary: editSalary || j.job_info.salary,
                                        experience: editExperience || j.job_info.experience,
                                        summary: editSummary,
                                    }
                                  : j.job_info,
                          }
                        : j
                )
            );
            setEditingJobId(null);
            showToast("التعديل اتبعت للمراجعة وهيظهر بعد موافقة الإدارة");
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setSavingEdit(false);
        }
    };

    const toggleApplicants = async (jobId: string) => {
        if (openApplicants === jobId) {
            setOpenApplicants(null);
            return;
        }
        setOpenApplicants(jobId);
        if (!applicants[jobId]) {
            try {
                const res = await getOfficeJobApplicants(jobId);
                setApplicants((prev) => ({ ...prev, [jobId]: res.data ?? [] }));
            } catch {
                setApplicants((prev) => ({ ...prev, [jobId]: [] }));
            }
        }
    };

    return (
        <main className="bg-background min-h-screen py-10 px-4">
            <div className="max-w-3xl mx-auto flex flex-col gap-8">
                {/* Header */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
                        <h1 className="text-2xl font-bold text-text-main">{dbUser?.officeName || "لوحة المكتب"}</h1>
                        {dbUser?.officeVerified === true && <VerifiedTick className="w-6 h-6" />}
                    </div>
                    {dbUser?.licenseNumber && (
                        <p className="text-text-muted text-xs">ترخيص رقم {dbUser.licenseNumber}</p>
                    )}
                </div>

                {/* Post a job */}
                <section className="bg-white border border-border rounded-2xl p-6 flex flex-col gap-4">
                    <h2 className="text-lg font-bold text-text-main">نزّل وظيفة جديدة</h2>
                    <form noValidate onSubmit={submitJob} className="flex flex-col gap-4">
                        <FloatingInput id="job-title" type="text" label="المسمى الوظيفي" value={title} onChange={(e) => { setTitle(e.target.value); if (postErrors.title) setPostErrors((p) => ({ ...p, title: "" })); }} error={postErrors.title} required />
                        <FloatingInput id="job-location" type="text" label="المدينة / الدولة" value={location} onChange={(e) => { setLocation(e.target.value); if (postErrors.location) setPostErrors((p) => ({ ...p, location: "" })); }} error={postErrors.location} required />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FloatingInput id="job-salary" type="text" label="الراتب (اختياري)" value={salary} onChange={(e) => { setSalary(e.target.value); if (postErrors.salary) setPostErrors((p) => ({ ...p, salary: "" })); }} error={postErrors.salary} />
                            <FloatingInput id="job-experience" type="text" label="الخبرة المطلوبة (اختياري)" value={experience} onChange={(e) => { setExperience(e.target.value); if (postErrors.experience) setPostErrors((p) => ({ ...p, experience: "" })); }} error={postErrors.experience} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label htmlFor="job-summary" className="text-sm font-semibold text-text-main">تفاصيل الوظيفة</label>
                            <textarea
                                id="job-summary"
                                value={summary}
                                onChange={(e) => { setSummary(e.target.value); if (postErrors.summary) setPostErrors((p) => ({ ...p, summary: "" })); }}
                                aria-invalid={!!postErrors.summary}
                                required
                                rows={5}
                                className={`w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none resize-y ${postErrors.summary ? "border-red-500 focus:border-red-500" : "border-border focus:border-primary"}`}
                            />
                            {postErrors.summary && <p className="text-red-500 text-sm" role="alert">{postErrors.summary}</p>}
                        </div>
                        <Button
                            type="submit"
                            disabled={posting}
                            className="font-bold py-3"
                        >
                            {!posting && <Plus aria-hidden="true" className="size-4 shrink-0" />}
                            {posting ? "جاري النشر..." : "انشر الوظيفة"}
                        </Button>
                    </form>
                </section>

                {/* My postings */}
                <section className="flex flex-col gap-3">
                    <h2 className="text-lg font-bold text-text-main">وظائفي ({jobs.length})</h2>
                    {loadingJobs ? (
                        <DashboardJobsSkeleton />
                    ) : jobs.length === 0 ? (
                        <p className="text-text-muted text-sm bg-white border border-border rounded-2xl p-6 text-center">لسه منزلتش وظائف. نزّل أول وظيفة من الفورم اللي فوق.</p>
                    ) : (
                        jobs.map((job) => (
                            <article key={job._id} className="bg-white border border-border rounded-2xl p-5 flex flex-col gap-3">
                                <div className="min-w-0 space-y-2">
                                    <h3 className="text-start font-bold text-text-main [overflow-wrap:anywhere]"><bdi>{job.job_info?.job_titles?.[0]}</bdi></h3>
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-text-muted">
                                        <StatusBadge
                                            status={job.approval_status || "pending"}
                                            plain
                                            job
                                            label={job.approval_status === "suspended" ? "موقوفة من الإدارة" : undefined}
                                        />
                                        {job.job_info?.location && (
                                            <span className="inline-flex min-w-0 items-center gap-1 [overflow-wrap:anywhere]">
                                                <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                                                <bdi>{job.job_info.location}</bdi>
                                            </span>
                                        )}
                                        {job.job_info?.salary && <span className="min-w-0 [overflow-wrap:anywhere]"><bdi>{displayDigits(job.job_info.salary)}</bdi></span>}
                                    </div>
                                    {(job.approval_status === "rejected" || job.approval_status === "suspended") && (job as { approval_reason?: string }).approval_reason && (
                                        <p className="text-xs text-red-700 [overflow-wrap:anywhere]">السبب: {(job as { approval_reason?: string }).approval_reason}</p>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-t border-border-light pt-2">
                                    <button
                                        type="button"
                                        onClick={() => toggleApplicants(job._id)}
                                        aria-expanded={openApplicants === job._id}
                                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-primary hover:bg-primary/5 transition focus-visible:outline-2 focus-visible:outline-offset-2"
                                    >
                                        <Users aria-hidden="true" className="size-4 shrink-0" />
                                        المتقدمين
                                        <ChevronDown aria-hidden="true" className={`size-3.5 shrink-0 transition-transform ${openApplicants === job._id ? "rotate-180" : ""}`} />
                                    </button>
                                    {["approved", "closed", "pending", null, undefined, ""].includes(job.approval_status ?? null) && (
                                        <button
                                            type="button"
                                            onClick={() => (editingJobId === job._id ? setEditingJobId(null) : startEdit(job))}
                                            className="inline-flex items-center gap-1.5 text-primary hover:bg-primary/5 min-h-11 text-xs font-bold px-2.5 rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-2"
                                        >
                                            {editingJobId !== job._id && <Pencil aria-hidden="true" className="size-4 shrink-0" />}
                                            {editingJobId === job._id ? "إلغاء" : "تعديل"}
                                        </button>
                                    )}
                                    {job.approval_status === "approved" && (
                                        <button
                                            type="button"
                                            onClick={() => setConfirmCloseJob(job._id)}
                                            className="inline-flex items-center gap-1.5 text-amber-800 hover:bg-amber-50 min-h-11 text-xs font-bold px-2.5 rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-2"
                                        >
                                            <CircleStop aria-hidden="true" className="size-4 shrink-0" />
                                            إنهاء التقديم
                                        </button>
                                    )}
                                    {job.approval_status === "closed" && (
                                        <button
                                            type="button"
                                            onClick={() => setConfirmReopenJob(job._id)}
                                            className="inline-flex items-center gap-1.5 text-green-700 hover:bg-green-50 min-h-11 text-xs font-bold px-2.5 rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-2"
                                        >
                                            <RotateCcw aria-hidden="true" className="size-4 shrink-0" />
                                            إعادة فتح التقديم
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDeleteJob(job._id)}
                                        className="ms-auto inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-red-700 hover:bg-red-50 transition focus-visible:outline-2 focus-visible:outline-offset-2"
                                        aria-label="حذف الوظيفة"
                                    >
                                        <Trash2 aria-hidden="true" className="size-4 shrink-0" />
                                        حذف
                                    </button>
                                </div>
                                {editingJobId === job._id && (
                                    <form noValidate onSubmit={submitEdit} className="border-t border-border-light pt-3 flex flex-col gap-3">
                                        <p className="text-xs text-text-muted">أي تعديل بيرجع الوظيفة للمراجعة قبل ما تظهر تاني.</p>
                                        <FloatingInput id={`edit-title-${job._id}`} type="text" label="المسمى الوظيفي" value={editTitle} onChange={(e) => { setEditTitle(e.target.value); if (editErrors.title) setEditErrors((p) => ({ ...p, title: "" })); }} error={editErrors.title} required />
                                        <FloatingInput id={`edit-location-${job._id}`} type="text" label="المدينة / الدولة" value={editLocation} onChange={(e) => { setEditLocation(e.target.value); if (editErrors.location) setEditErrors((p) => ({ ...p, location: "" })); }} error={editErrors.location} required />
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <FloatingInput id={`edit-salary-${job._id}`} type="text" label="الراتب (اختياري)" value={editSalary} onChange={(e) => { setEditSalary(e.target.value); if (editErrors.salary) setEditErrors((p) => ({ ...p, salary: "" })); }} error={editErrors.salary} />
                                            <FloatingInput id={`edit-experience-${job._id}`} type="text" label="الخبرة المطلوبة (اختياري)" value={editExperience} onChange={(e) => { setEditExperience(e.target.value); if (editErrors.experience) setEditErrors((p) => ({ ...p, experience: "" })); }} error={editErrors.experience} />
                                        </div>
                                        <textarea
                                            value={editSummary}
                                            onChange={(e) => { setEditSummary(e.target.value); if (editErrors.summary) setEditErrors((p) => ({ ...p, summary: "" })); }}
                                            aria-invalid={!!editErrors.summary}
                                            required
                                            rows={4}
                                            className={`w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none resize-y ${editErrors.summary ? "border-red-500 focus:border-red-500" : "border-border focus:border-primary"}`}
                                        />
                                        {editErrors.summary && <p className="text-red-500 text-sm" role="alert">{editErrors.summary}</p>}
                                        <Button
                                            type="submit"
                                            disabled={savingEdit}
                                            className="font-bold py-2.5 text-sm"
                                        >
                                            {savingEdit ? "جاري الحفظ..." : "احفظ التعديل"}
                                        </Button>
                                    </form>
                                )}
                                {openApplicants === job._id && (
                                    <div className="border-t border-border-light pt-3 flex flex-col gap-2">
                                        {(applicants[job._id] ?? []).length === 0 ? (
                                            <p className="text-text-muted text-sm">لسه مفيش متقدمين على الوظيفة دي.</p>
                                        ) : (
                                            (applicants[job._id] ?? []).map((a) => (
                                                <div key={a._id} className="bg-surface rounded-xl p-3.5 text-sm flex flex-col gap-1">
                                                    <p className="font-bold text-text-main">{a.name} <span className="text-text-muted font-normal" dir="ltr">{displayDigits(a.phone)}</span></p>
                                                    {a.note && <p className="text-text-body">{a.note}</p>}
                                                    <p className="text-text-muted text-xs" dir="ltr">{a.applicantEmail}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}
                            </article>
                        ))
                    )}
                </section>
            </div>
            <ConfirmDialog
                open={confirmCloseJob !== null}
                title="إنهاء التقديم على الوظيفة دي؟ هتفضل ظاهرة عندك هنا بحالة انتهى التقديم ومحدش هيقدر يقدم عليها تاني."
                confirmLabel="إنهاء التقديم"
                onConfirm={() => {
                    if (confirmCloseJob) closeJob(confirmCloseJob);
                    setConfirmCloseJob(null);
                }}
                onCancel={() => setConfirmCloseJob(null)}
            />
            <ConfirmDialog
                open={confirmReopenJob !== null}
                title="إعادة فتح التقديم هترجع الوظيفة للمراجعة عند الإدارة قبل ما تتنشر تاني. متأكد؟"
                confirmLabel="أعد فتح التقديم"
                onConfirm={() => {
                    if (confirmReopenJob) reopenJob(confirmReopenJob);
                    setConfirmReopenJob(null);
                }}
                onCancel={() => setConfirmReopenJob(null)}
            />
            <ConfirmDialog
                open={confirmDeleteJob !== null}
                title="متأكد إنك عايز تمسح الوظيفة دي؟"
                confirmLabel="امسح الوظيفة"
                onConfirm={() => {
                    if (confirmDeleteJob) removeJob(confirmDeleteJob);
                    setConfirmDeleteJob(null);
                }}
                onCancel={() => setConfirmDeleteJob(null)}
            />
        </main>
    );
}
