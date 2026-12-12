"use client";

import { displayDigits } from "@/lib/display-digits";
import Button from "@/components/Button";
import StatusBadge from "@/components/StatusBadge";
import DropdownMenu, { type DropdownItem } from "@/components/DropdownMenu";
import Modal from "@/components/Modal";
import { TableScroll, TH, TD, TD_META, TABLE_ROW, STICKY_BODY, STICKY_CELL, STICKY_HEADER, StickyLabel } from "@/components/TableScroll";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import OfficeProfileEditor from "./_components/OfficeProfileEditor";
import DashboardJobsSkeleton from "./_components/DashboardJobsSkeleton";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/Toast";
import FloatingInput from "@/components/FloatingInput";
import { jobFormSchema, officeRequestSchema, validateFields, type FieldErrors } from "@/lib/validation";
import VerifiedTick from "@/components/VerifiedTick";
import OfficeProfileHeader from "../offices/_components/OfficeProfileHeader";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
    createOfficeJob,
    getMyOfficeJobs,
    deleteOfficeJob,
    closeOfficeJob,
    updateOfficeJob,
    getOfficeJobApplicants,
    downloadOfficeApplicationCv,
    upgradeToOffice,
} from "@/services/officeDashboardService";
import type { Job } from "@/types";
import { Building2, CircleStop, Download, Loader2, LogIn, MessageCircle, Pencil, Plus, RotateCcw, Trash2, UserRound, Users } from "lucide-react";

function ApplicantsFromNotice({ jobs, ready, onOpen }: { jobs: Job[]; ready: boolean; onOpen: (id: string, refresh?: boolean) => void }) {
    const params = useSearchParams();
    const id = params.get("applicants");
    const handled = useRef<string | null>(null);
    useEffect(() => {
        if (!id) { handled.current = null; return; }
        if (!ready || handled.current === id) return;
        handled.current = id;
        if (/^[0-9a-f]{24}$/i.test(id) && jobs.some((job) => job._id === id)) onOpen(id, true);
        const current = new URL(window.location.href);
        current.searchParams.delete("applicants");
        window.history.replaceState(window.history.state, "", current);
    }, [id, jobs, onOpen, ready]);
    return null;
}

interface Applicant {
    _id: string;
    name: string;
    phone: string;
    whatsappContactDeclared?: boolean;
    hasCv?: boolean;
    note: string;
    applicantEmail: string;
    createdAt: string;
}

function ApplicantCvDownload({ jobId, applicant }: { jobId: string; applicant: Applicant }) {
    const [pending, setPending] = useState(false);
    const showToast = useToast();
    return <button type="button" disabled={pending} aria-label={`تحميل السيرة الذاتية: ${applicant.name}`}
        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 font-medium text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
        onClick={async () => {
            setPending(true);
            try {
                const cv = await downloadOfficeApplicationCv(jobId, applicant._id);
                const url = URL.createObjectURL(cv);
                try {
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "CV.pdf";
                    link.click();
                } finally {
                    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                }
            } catch (error) {
                showToast(error instanceof Error ? error.message : "معرفناش ننزّل السيرة الذاتية.");
            } finally {
                setPending(false);
            }
        }}><Download size={17} aria-hidden="true" />{pending ? "جاري التحميل…" : "تحميل السيرة الذاتية"}</button>;
}

export default function OfficeDashboardPage() {
    const { user, dbUser, loading } = useAuth();
    const showToast = useToast();

    const [jobs, setJobs] = useState<Job[]>([]);
    const [loadingJobs, setLoadingJobs] = useState(false);
    const [jobsLoaded, setJobsLoaded] = useState(false);
    const [posting, setPosting] = useState(false);
    const [postOpen, setPostOpen] = useState(false);
    const [postFailure, setPostFailure] = useState("");
    const postForm = useRef<HTMLFormElement>(null);
    const postFormTitle = "نزّل وظيفة جديدة";
    const [title, setTitle] = useState("");
    const [location, setLocation] = useState("");
    const [salary, setSalary] = useState("");
    const [experience, setExperience] = useState("");
    const [summary, setSummary] = useState("");
    const [detailsJobId, setDetailsJobId] = useState<string | null>(null);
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
    const [applicants, setApplicants] = useState<Partial<Record<string, Applicant[] | "loading" | "error">>>({});

    const dismissPost = useCallback(() => {
        setPostOpen(false);
        requestAnimationFrame(() => document.getElementById("office-new-job-trigger")?.focus({ preventScroll: true }));
    }, []);
    const closePost = useCallback(() => {
        if (!posting) dismissPost();
    }, [dismissPost, posting]);
    useEffect(() => {
        if (postOpen) postForm.current?.focus({ preventScroll: true });
    }, [postOpen]);
    const closeDetails = useCallback(() => setDetailsJobId(null), []);
    const closeApplicants = useCallback(() => setOpenApplicants(null), []);
    const closeEdit = useCallback(() => setEditingJobId(null), []);
    const detailsJob = jobs.find((job) => job._id === detailsJobId);
    const applicantsJob = jobs.find((job) => job._id === openApplicants);
    const applicantList = applicantsJob ? applicants[applicantsJob._id] : undefined;
    const editingJob = jobs.find((job) => job._id === editingJobId);
    const jobTitle = (job: Job) => displayDigits(job.job_info?.job_titles?.[0] || "وظيفة بدون عنوان");

    const isOffice = dbUser?.role === "office";
    const approved = !!user && isOffice && dbUser?.officeStatus === "approved";

    const loadJobs = useCallback(async () => {
        setLoadingJobs(true);
        try {
            const res = await getMyOfficeJobs();
            setJobs(res.data ?? []);
            setJobsLoaded(true);
        } catch {
            setJobs([]);
            setJobsLoaded(false);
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

    if (!approved) {
        return (
            <main className="min-h-[60vh] flex items-center justify-center px-4 text-center">
                <p className="text-text-main font-bold">لوحة المكتب مش متاحة قبل تفعيل الحساب.</p>
            </main>
        );
    }

    const submitJob = async (e: React.FormEvent) => {
        e.preventDefault();
        if (posting) return;
        setPostFailure("");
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
            dismissPost();
            await loadJobs();
        } catch (err) {
            setPostFailure(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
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
            const res = await closeOfficeJob(jobId, true);
            setJobs((prev) => prev.map((j) => j._id === jobId ? res.data : j));
            showToast("اتقفل التقديم على الوظيفة");
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        }
    };

    // Reopen and edit both send the posting back through admin review.
    const reopenJob = async (jobId: string) => {
        try {
            const res = await closeOfficeJob(jobId, false);
            setJobs((prev) => prev.map((j) => j._id === jobId ? res.data : j));
            showToast("الوظيفة رجعت للمراجعة وهتتنشر بعد موافقة الإدارة");
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        }
    };

    const startEdit = (job: Job) => {
        setEditErrors({});
        setEditingJobId(job._id);
        const info = job.office_revision?.info ?? job.job_info;
        setEditTitle(info?.job_titles?.[0] ?? "");
        setEditLocation(info?.location ?? "");
        setEditSalary(info?.salary ?? "");
        setEditExperience(info?.experience ?? "");
        setEditSummary(info?.summary ?? "");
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
            const res = await updateOfficeJob(editingJobId, {
                title: editTitle,
                location: editLocation,
                summary: editSummary,
                salary: editSalary || undefined,
                experience: editExperience || undefined,
            });
            setJobs((prev) => prev.map((j) => j._id === editingJobId ? res.data : j));
            setEditingJobId(null);
            showToast(res.data?.office_revision?.state === "draft" ? "التعديل اتحفظ كمسودة" : "التعديل اتبعت للمراجعة وهيظهر بعد موافقة الإدارة");
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setSavingEdit(false);
        }
    };

    const openJobApplicants = async (jobId: string, refresh = false) => {
        setOpenApplicants(jobId);
        if (refresh || applicants[jobId] === undefined || applicants[jobId] === "error") {
            setApplicants((prev) => ({ ...prev, [jobId]: "loading" }));
            try {
                const res = await getOfficeJobApplicants(jobId);
                setApplicants((prev) => ({ ...prev, [jobId]: res.data ?? [] }));
            } catch {
                setApplicants((prev) => ({ ...prev, [jobId]: "error" }));
            }
        }
    };

    return (
        <main className="bg-background min-h-screen py-10 px-4">
            <Suspense fallback={null}><ApplicantsFromNotice jobs={jobs} ready={jobsLoaded} onOpen={openJobApplicants} /></Suspense>
            <div className="max-w-3xl mx-auto flex flex-col gap-8">
                <OfficeProfileHeader
                    name={dbUser?.officeName?.trim() || "لوحة المكتب"}
                    licenseNumber={dbUser?.licenseNumber ?? ""}
                    jobCount={jobsLoaded ? jobs.filter((job) => job.approval_status === "approved").length : null}
                    chips={dbUser?.officeVerified === true ? <VerifiedTick className="w-6 h-6" /> : undefined}
                    ownerView
                    registeredMobile
                />

                {dbUser && <OfficeProfileEditor key={dbUser.firebaseUid} initial={{ description: dbUser.officeDescription ?? "", city: dbUser.officeCity ?? "" }} />}

                <Button id="office-new-job-trigger" type="button" onClick={() => setPostOpen(true)} aria-haspopup="dialog"
                    className="min-h-11 self-stretch px-5 py-3 text-sm font-bold sm:self-start">
                    <Plus aria-hidden="true" className="size-4 shrink-0" />
                    {postFormTitle}
                </Button>

                {/* My postings */}
                <section className="flex min-w-0 flex-col gap-3">
                    <h2 className="text-lg font-bold text-text-main">وظائفي ({jobs.length})</h2>
                    {loadingJobs ? (
                        <DashboardJobsSkeleton />
                    ) : jobs.length === 0 ? (
                        <p className="text-text-muted text-sm bg-white border border-border rounded-2xl p-6 text-center">لسه منزلتش وظائف. ابدأ من زر «نزّل وظيفة جديدة».</p>
                    ) : (
                        <TableScroll label="وظائفي">
                            <table className="w-full min-w-[626px] table-fixed">
                                <caption className="sr-only">الوظائف اللي نزلها المكتب</caption>
                                <thead>
                                    <tr>
                                        <th scope="col" className={`${TH} ${STICKY_HEADER} sticky-cell-edge w-[128px] sm:w-[26%]`}>الوظيفة</th>
                                        <th scope="col" className={`${TH} w-[103px] sm:w-[17%]`}>الحالة</th>
                                        <th scope="col" className={`${TH} w-[96px] sm:w-[16%]`}>المتقدمين</th>
                                        <th scope="col" className={TH}>المدينة</th>
                                        <th scope="col" className={TH}>الراتب</th>
                                        <th scope="col" className={`${TH} w-[76px]`}>الإجراءات</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {jobs.map((job) => {
                                        const status = job.approval_status || "pending";
                                        const title = jobTitle(job);
                                        const items: DropdownItem[] = [];
                                        if (["approved", "closed", "pending"].includes(status)) items.push({
                                            key: "edit", label: "تعديل", icon: <Pencil aria-hidden="true" className="size-4 shrink-0" />,
                                            onSelect: () => startEdit(job),
                                        });
                                        if (status === "approved") items.push({
                                            key: "close", label: "إنهاء التقديم", tone: "warn", icon: <CircleStop aria-hidden="true" className="size-4 shrink-0" />,
                                            onSelect: () => setConfirmCloseJob(job._id),
                                        });
                                        if (status === "closed" && job.office_revision?.intent !== "reopen") items.push({
                                            key: "reopen", label: "إعادة فتح التقديم", tone: "info", icon: <RotateCcw aria-hidden="true" className="size-4 shrink-0" />,
                                            onSelect: () => setConfirmReopenJob(job._id),
                                        });
                                        items.push({
                                            key: "delete", label: "حذف", tone: "danger", icon: <Trash2 aria-hidden="true" className="size-4 shrink-0" />,
                                            onSelect: () => setConfirmDeleteJob(job._id),
                                        });
                                        return (
                                            <tr key={job._id} className={TABLE_ROW}>
                                                <th scope="row" className={`${STICKY_BODY} ${STICKY_CELL} sticky-cell-edge`}>
                                                    <button type="button" onClick={() => setDetailsJobId(job._id)} aria-haspopup="dialog"
                                                        className="block w-full text-start text-primary hover:underline rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                                                        <StickyLabel>{title}</StickyLabel>
                                                    </button>
                                                </th>
                                                <td className={TD}>
                                                    <StatusBadge status={status} job />
                                                    {job.office_revision && <span className="mt-1 block text-[11px] text-text-muted">{job.office_revision.state === "draft" ? "مسودة تعديل" : job.office_revision.intent === "reopen" ? "إعادة الفتح تحت المراجعة" : "تعديل تحت المراجعة"}</span>}
                                                </td>
                                                <td className={TD}>
                                                    <button type="button" onClick={() => openJobApplicants(job._id)} aria-haspopup="dialog" aria-label={`المتقدمين: ${title}`}
                                                        className="inline-flex min-h-9 items-center gap-1 rounded-lg text-xs font-bold text-primary hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                                                        <Users aria-hidden="true" className="size-3.5 shrink-0" /> عرض
                                                    </button>
                                                </td>
                                                <td className={`${TD_META} [overflow-wrap:anywhere]`}><bdi>{displayDigits(job.job_info?.location || "–")}</bdi></td>
                                                <td className={`${TD_META} [overflow-wrap:anywhere]`}><bdi>{displayDigits(job.job_info?.salary || "–")}</bdi></td>
                                                <td className={TD}><DropdownMenu items={items} ariaLabel={`إجراءات: ${title}`} /></td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </TableScroll>
                    )}
                </section>
            </div>
            <Modal open={postOpen} title={postFormTitle} onClose={closePost}>
                <form ref={postForm} tabIndex={-1} noValidate onSubmit={submitJob} aria-busy={posting} className="flex flex-col gap-4 outline-none">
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
                    {postFailure && <p role="alert" className="text-sm text-red-700">{postFailure}</p>}
                    <Button
                        type="submit"
                        disabled={posting}
                        className="font-bold py-3"
                    >
                        {!posting && <Plus aria-hidden="true" className="size-4 shrink-0" />}
                        {posting ? "جاري النشر..." : "انشر الوظيفة"}
                    </Button>
                </form>
            </Modal>
            <Modal open={!!detailsJob} title={detailsJob ? jobTitle(detailsJob) : "تفاصيل الوظيفة"} onClose={closeDetails} size="wide">
                {detailsJob && (
                    <div className="flex flex-col gap-4 text-sm text-text-body [overflow-wrap:anywhere]">
                        <div><StatusBadge status={detailsJob.approval_status || "pending"} job label={detailsJob.approval_status === "suspended" ? "موقوفة من الإدارة" : undefined} /></div>
                        <dl className="grid grid-cols-2 gap-3">
                            {[["المدينة", detailsJob.job_info?.location], ["الراتب", detailsJob.job_info?.salary], ["الخبرة المطلوبة", detailsJob.job_info?.experience]].map(([label, value]) => (
                                <div key={label} className="min-w-0 rounded-xl bg-surface p-3">
                                    <dt className="text-xs text-text-muted">{label}</dt>
                                    <dd className="mt-1 font-bold text-text-main"><bdi>{displayDigits(value || "غير محدد")}</bdi></dd>
                                </div>
                            ))}
                        </dl>
                        {detailsJob.job_info?.summary && <div><h3 className="mb-1 font-bold text-text-main">تفاصيل الوظيفة</h3><p className="whitespace-pre-wrap" dir="auto">{displayDigits(detailsJob.job_info.summary)}</p></div>}
                        {detailsJob.office_revision_rejection && <p className="text-sm text-red-700">التعديل اترفض. السبب: {detailsJob.office_revision_rejection}</p>}
                        {["rejected", "suspended"].includes(detailsJob.approval_status || "") && (detailsJob as { approval_reason?: string }).approval_reason && (
                            <p className="text-red-700">السبب: {displayDigits((detailsJob as Job & { approval_reason?: string }).approval_reason || "")}</p>
                        )}
                    </div>
                )}
            </Modal>
            <Modal open={!!applicantsJob} title={applicantsJob ? `المتقدمين: ${jobTitle(applicantsJob)}` : "المتقدمين"} onClose={closeApplicants} size="wide">
                {applicantsJob && (applicantList === undefined || applicantList === "loading" ? (
                    <p role="status" className="text-text-muted text-sm">جاري تحميل المتقدمين...</p>
                ) : applicantList === "error" ? (
                    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-text-body">
                        معرفناش نحمّل المتقدمين.
                        <Button type="button" onClick={() => openJobApplicants(applicantsJob._id)}>حاول تاني</Button>
                    </div>
                ) : applicantList.length === 0 ? (
                    <p className="text-text-muted text-sm">لسه مفيش متقدمين على الوظيفة دي.</p>
                ) : (
                    <ul className="flex flex-col gap-3">
                        {applicantList.map((a) => {
                            const whatsappHref = a.whatsappContactDeclared === true && /^\+[1-9]\d{5,14}$/.test(a.phone)
                                ? `https://wa.me/${a.phone.slice(1)}` : null;
                            return (
                                <li key={a._id} className="rounded-xl border border-border bg-surface p-3.5 text-start text-sm [overflow-wrap:anywhere] sm:p-4">
                                    <div className="flex items-center gap-3">
                                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary" aria-hidden="true">
                                            <UserRound size={20} />
                                        </span>
                                        <p className="min-w-0 font-bold leading-snug text-text-main" dir="auto">{a.name}</p>
                                    </div>
                                    <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5">
                                        <dt className="text-xs text-text-muted">{whatsappHref ? "واتساب" : "الموبايل"}</dt>
                                        <dd className="min-w-0 text-text-body"><bdi dir="ltr">{displayDigits(a.phone)}</bdi></dd>
                                        <dt className="text-xs text-text-muted">الإيميل</dt>
                                        <dd className="min-w-0 text-text-body"><bdi dir="ltr">{a.applicantEmail}</bdi></dd>
                                    </dl>
                                    {a.note && (
                                        <div className="mt-3 border-t border-border pt-3">
                                            <p className="text-xs font-medium text-text-muted">ملاحظة</p>
                                            <p className="mt-1 whitespace-pre-wrap leading-relaxed text-text-body" dir="auto">{a.note}</p>
                                        </div>
                                    )}
                                    {whatsappHref && (
                                        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 font-medium text-emerald-700 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-700">
                                            <MessageCircle size={17} aria-hidden="true" />
                                            تواصل على واتساب
                                        </a>
                                    )}
                                    {a.hasCv === true && <ApplicantCvDownload jobId={applicantsJob._id} applicant={a} />}
                                </li>
                            );
                        })}
                    </ul>
                ))}
            </Modal>
            <Modal open={!!editingJob} title="تعديل الوظيفة" onClose={closeEdit}>
                {editingJob && (
                    <form noValidate onSubmit={submitEdit} className="flex flex-col gap-3">
                        <p className="text-xs text-text-muted">أي تعديل بيرجع الوظيفة للمراجعة قبل ما تظهر تاني.</p>
                        <FloatingInput id={`edit-title-${editingJob._id}`} type="text" label="المسمى الوظيفي" value={editTitle} onChange={(e) => { setEditTitle(e.target.value); if (editErrors.title) setEditErrors((p) => ({ ...p, title: "" })); }} error={editErrors.title} required />
                        <FloatingInput id={`edit-location-${editingJob._id}`} type="text" label="المدينة / الدولة" value={editLocation} onChange={(e) => { setEditLocation(e.target.value); if (editErrors.location) setEditErrors((p) => ({ ...p, location: "" })); }} error={editErrors.location} required />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <FloatingInput id={`edit-salary-${editingJob._id}`} type="text" label="الراتب (اختياري)" value={editSalary} onChange={(e) => { setEditSalary(e.target.value); if (editErrors.salary) setEditErrors((p) => ({ ...p, salary: "" })); }} error={editErrors.salary} />
                            <FloatingInput id={`edit-experience-${editingJob._id}`} type="text" label="الخبرة المطلوبة (اختياري)" value={editExperience} onChange={(e) => { setEditExperience(e.target.value); if (editErrors.experience) setEditErrors((p) => ({ ...p, experience: "" })); }} error={editErrors.experience} />
                        </div>
                        <textarea
                            aria-label="تفاصيل الوظيفة"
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
            </Modal>
            <ConfirmDialog
                open={confirmCloseJob !== null}
                title="إنهاء التقديم على الوظيفة دي؟ هتتشال من الفرص المفتوحة، وتفضل في سجل اللي حفظها أو قدّم عليها."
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
