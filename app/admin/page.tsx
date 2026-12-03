"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import AdminListSkeleton from "./_components/AdminListSkeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/Toast";
import VerifiedTick from "@/components/VerifiedTick";
import FloatingInput from "@/components/FloatingInput";
import ConfirmDialog from "@/components/ConfirmDialog";
import Pagination from "@/app/jobs/_components/Pagination";
import {
    adminGetCounts,
    adminListOffices,
    adminApproveOffice,
    adminRejectOffice,
    adminSuspendOffice,
    adminUnsuspendOffice,
    adminVerifyOffice,
    adminUnverifyOffice,
    adminListJobs,
    adminApproveJob,
    adminRejectJob,
    adminSuspendJob,
    adminUnsuspendJob,
    adminDeleteJob,
    adminCreateJob,
    adminApproveAllJobs,
    adminListAudit,
    type AdminOffice,
    type AdminJob,
    type AdminAuditRow,
    type AdminPageMeta,
} from "@/services/officeDashboardService";
import { Briefcase, Building2, Check, Loader2, MapPin, Plus, Search, X } from "lucide-react";

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
    pending: { label: "تحت المراجعة", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    approved: { label: "نشطة", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    suspended: { label: "موقوفة", cls: "bg-gray-100 text-gray-600 border-gray-200" },
    rejected: { label: "مرفوضة", cls: "bg-red-50 text-red-600 border-red-200" },
};
const JOB_STATUS_LABEL: Record<string, string> = { approved: "منشورة" };

function StatusBadge({ status, job }: { status?: string; job?: boolean }) {
    const key = status && STATUS_BADGE[status] ? status : "pending";
    const base = STATUS_BADGE[key];
    const label = job && JOB_STATUS_LABEL[key] ? JOB_STATUS_LABEL[key] : base.label;
    return <span className={`self-start inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${base.cls}`}>{label}</span>;
}

const AUDIT_LABELS: Record<string, string> = {
    "office.approve": "اعتماد مكتب",
    "office.reject": "رفض مكتب",
    "office.suspend": "إيقاف مكتب",
    "office.unsuspend": "إعادة تفعيل مكتب",
    "office.verify": "توثيق مكتب",
    "office.unverify": "إلغاء توثيق مكتب",
    "job.approve": "نشر وظيفة",
    "job.approve_bulk": "نشر وظايف دفعة واحدة",
    "job.reject": "رفض وظيفة",
    "job.suspend": "إيقاف وظيفة",
    "job.unsuspend": "إعادة نشر وظيفة",
    "job.delete": "حذف وظيفة",
    "job.create_platform": "وظيفة باسم مدار",
};

const PAGE_SIZE = 30;

export default function AdminPage() {
    const { dbUser, loading } = useAuth();
    const showToast = useToast();
    const [section, setSection] = useState<"offices" | "jobs" | "audit">("offices");
    const status = "all";
    const [offices, setOffices] = useState<AdminOffice[]>([]);
    const [jobs, setJobs] = useState<AdminJob[]>([]);
    const [showPostForm, setShowPostForm] = useState(false);
    const [postTitle, setPostTitle] = useState("");
    const [postLocation, setPostLocation] = useState("");
    const [postSalary, setPostSalary] = useState("");
    const [postSummary, setPostSummary] = useState("");
    const [posting, setPosting] = useState(false);
    const [loadingList, setLoadingList] = useState(false);
    const [query, setQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [loadingMore, setLoadingMore] = useState(false);
    const [selected, setSelected] = useState<string[]>([]);
    const [expanded, setExpanded] = useState<string[]>([]);
    const [audit, setAudit] = useState<AdminAuditRow[]>([]);
    const [acting, setActing] = useState<string | null>(null);
    const [confirm, setConfirm] = useState<{ id: string; action: "reject" | "suspend" | "delete" } | null>(null);
    const [confirmAll, setConfirmAll] = useState(false);
    const [approvingAll, setApprovingAll] = useState(false);
    const [counts, setCounts] = useState<{ pendingOffices: number; pendingJobs: number } | null>(null);

    const refreshCounts = useCallback(async () => {
        try {
            const res = await adminGetCounts();
            if (res.data) setCounts(res.data);
        } catch {
            // badge failure should never block the dashboard
        }
    }, []);


    const isAdmin = dbUser?.isAdmin === true;
    useEffect(() => {
        if (isAdmin) refreshCounts();
    }, [isAdmin, refreshCounts]);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(query.trim()), 350);
        return () => clearTimeout(timer);
    }, [query]);

    // Fetch one page. page 1 replaces the list, later pages are appended.
    const fetchPage = useCallback(async (pageNo: number) => {
        const append = false;
        if (append) setLoadingMore(true);
        else setLoadingList(true);
        try {
            let meta: AdminPageMeta | undefined;
            if (section === "offices") {
                const res = await adminListOffices(status, debouncedQuery, pageNo);
                setOffices((prev) => (append ? [...prev, ...(res.data ?? [])] : (res.data ?? [])));
                meta = res.meta;
            } else if (section === "jobs") {
                const res = await adminListJobs(status, debouncedQuery, pageNo);
                setJobs((prev) => (append ? [...prev, ...(res.data ?? [])] : (res.data ?? [])));
                meta = res.meta;
            } else {
                const res = await adminListAudit(pageNo);
                setAudit((prev) => (append ? [...prev, ...(res.data ?? [])] : (res.data ?? [])));
                meta = res.meta;
            }
            setTotal(meta?.total ?? 0);
            setPage(pageNo);
        } catch (err) {
            if (!append) {
                setOffices([]);
                setJobs([]);
                setAudit([]);
                setTotal(0);
            }
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setLoadingList(false);
            setLoadingMore(false);
        }
    }, [section, status, debouncedQuery, showToast]);

    const load = useCallback(() => {
        setSelected([]);
        return fetchPage(1);
    }, [fetchPage]);

    useEffect(() => {
        if (isAdmin) load();
    }, [isAdmin, load]);

    const approveAll = async () => {
        setApprovingAll(true);
        try {
            const res = await adminApproveAllJobs(selected.length > 0 ? selected : undefined);
            const n = (res.data as { approved?: number } | undefined)?.approved ?? 0;
            showToast(n > 0 ? `اتقبلوا كلهم (${n})` : "مفيش وظايف مستنية موافقة");
            await load();
            refreshCounts();
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setApprovingAll(false);
            setConfirmAll(false);
        }
    };

    const openPostForm = () => setShowPostForm((v) => !v);

    const submitPost = async (e: React.FormEvent) => {
        e.preventDefault();
        setPosting(true);
        try {
            await adminCreateJob({
                title: postTitle.trim(),
                location: postLocation.trim(),
                salary: postSalary.trim() || undefined,
                summary: postSummary.trim(),
            });
            showToast("الوظيفة اتنشرت باسم المكتب");
            setPostTitle("");
            setPostLocation("");
            setPostSalary("");
            setPostSummary("");
            setShowPostForm(false);
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setPosting(false);
        }
    };

    if (loading) {
        return (
            <main className="min-h-[60vh] flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </main>
        );
    }

    if (!isAdmin) {
        return (
            <main className="min-h-[60vh] flex items-center justify-center px-4">
                <p className="text-text-main font-bold">الصفحة دي للإدارة بس.</p>
            </main>
        );
    }

    const act = async (id: string, action: "approve" | "reject" | "suspend" | "unsuspend" | "delete" | "verify" | "unverify", reason?: string) => {
        setActing(id);
        try {
            if (section === "offices") {
                if (action === "approve" || action === "unsuspend") {
                    await (action === "approve" ? adminApproveOffice(id) : adminUnsuspendOffice(id));
                    showToast("المكتب اتفعّل");
                } else if (action === "reject") {
                    await adminRejectOffice(id, reason);
                    showToast("المكتب اترفض");
                } else if (action === "suspend") {
                    await adminSuspendOffice(id, reason);
                    showToast("المكتب اتوقف");
                } else if (action === "verify") {
                    await adminVerifyOffice(id);
                    showToast("المكتب اتوثّق");
                } else if (action === "unverify") {
                    await adminUnverifyOffice(id);
                    showToast("اتشالت علامة التوثيق");
                }
            } else {
                if (action === "approve") {
                    await adminApproveJob(id);
                    showToast("الوظيفة اتنشرت");
                } else if (action === "reject") {
                    await adminRejectJob(id, reason);
                    showToast("الوظيفة اترفضت");
                } else if (action === "suspend") {
                    await adminSuspendJob(id, reason);
                    showToast("الوظيفة اتوقفت");
                } else if (action === "unsuspend") {
                    await adminUnsuspendJob(id);
                    showToast("الوظيفة رجعت منشورة");
                } else if (action === "delete") {
                    await adminDeleteJob(id);
                    showToast("الوظيفة اتحذفت");
                }
            }
            await load();
            refreshCounts();
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setActing(null);
        }
    };

    return (
        <main className="bg-background min-h-screen py-10 px-4">
            <div className="max-w-6xl mx-auto flex flex-col gap-6">
                <h1 className="text-2xl font-bold text-text-main">الإدارة</h1>

                <div className="flex gap-2 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setSection("offices")}
                        className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                            section === "offices"
                                ? "bg-primary-deep text-white"
                                : "bg-white border border-border text-text-body hover:border-primary"
                        }`}
                    >
                        المكاتب
                        {counts && counts.pendingOffices > 0 && (
                            <span className="ms-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-none">
                                {counts.pendingOffices}
                            </span>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => setSection("jobs")}
                        className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                            section === "jobs"
                                ? "bg-primary-deep text-white"
                                : "bg-white border border-border text-text-body hover:border-primary"
                        }`}
                    >
                        الوظائف
                        {counts && counts.pendingJobs > 0 && (
                            <span className="ms-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-none">
                                {counts.pendingJobs}
                            </span>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => setSection("audit")}
                        className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                            section === "audit"
                                ? "bg-primary-deep text-white"
                                : "bg-white border border-border text-text-body hover:border-primary"
                        }`}
                    >
                        السجل
                    </button>
                </div>

                {section !== "audit" && (
                <div className="relative">
                    <Search className="w-4 h-4 text-text-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={section === "offices" ? "ابحث باسم المكتب أو الإيميل أو الترخيص" : "ابحث بالمسمى أو الشركة أو الترخيص"}
                        className="w-full bg-white border border-border rounded-xl py-2.5 ps-9 pe-3 text-sm text-text-main focus:outline-none focus:border-primary"
                    />
                </div>
                )}

                {loadingList ? (
                    <AdminListSkeleton />
                ) : section === "audit" ? (
                    audit.length === 0 ? (
                        <p className="text-text-muted text-sm bg-white border border-border rounded-2xl p-6 text-center">مفيش حاجة في السجل لسه.</p>
                    ) : (
                        audit.map((row) => (
                            <article key={row._id} className="bg-white border border-border rounded-2xl p-4 flex flex-col gap-1">
                                <p className="text-text-main text-sm font-bold">{AUDIT_LABELS[row.action] ?? row.action}{row.targetLabel ? ` · ${row.targetLabel}` : ""}</p>
                                {row.reason && <p className="text-text-body text-xs">السبب: {row.reason}</p>}
                                <p className="text-text-muted text-xs" dir="ltr">{row.adminEmail} · {new Date(row.createdAt).toLocaleString("ar-EG")}</p>
                            </article>
                        ))
                    )
                ) : section === "jobs" ? (
                    <>
                    <button
                        type="button"
                        onClick={openPostForm}
                        className="inline-flex items-center gap-1.5 self-start bg-primary-deep hover:bg-primary text-white text-sm font-bold px-4 py-2 rounded-lg transition"
                    >
                        <Plus className="w-4 h-4" />
                        نزّل وظيفة باسم مدار
                    </button>
                    {showPostForm && (
                        <form onSubmit={submitPost} className="bg-white border border-border rounded-2xl p-5 flex flex-col gap-4">
                            <p className="text-text-muted text-xs">الوظيفة هتظهر باسم مدار نفسها، مش باسم أي مكتب.</p>
                            <FloatingInput id="post-title" type="text" label="المسمى الوظيفي" value={postTitle} onChange={(e) => setPostTitle(e.target.value)} required />
                            <FloatingInput id="post-location" type="text" label="المدينة / الدولة" value={postLocation} onChange={(e) => setPostLocation(e.target.value)} required />
                            <FloatingInput id="post-salary" type="text" label="الراتب (اختياري)" value={postSalary} onChange={(e) => setPostSalary(e.target.value)} />
                            <FloatingInput id="post-summary" type="text" label="تفاصيل الوظيفة" value={postSummary} onChange={(e) => setPostSummary(e.target.value)} required />
                            <button
                                type="submit"
                                disabled={posting}
                                className="bg-primary hover:bg-primary-hover text-white rounded-lg py-2.5 text-sm font-bold transition disabled:opacity-60"
                            >
                                {posting ? "جاري النشر..." : "انشر الوظيفة"}
                            </button>
                        </form>
                    )}
                    {(selected.length > 0 || (counts?.pendingJobs ?? 0) > 0) && (
                        <button
                            type="button"
                            disabled={approvingAll}
                            onClick={() => setConfirmAll(true)}
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2.5 rounded-xl transition text-sm disabled:opacity-60"
                        >
                            {approvingAll ? "جاري الموافقة..." : selected.length > 0 ? `موافقة على المحدد (${selected.length})` : `موافقة على كل المعلّق (${counts?.pendingJobs ?? 0})`}
                        </button>
                    )}
                    {jobs.length === 0 ? (
                        <p className="text-text-muted text-sm bg-white border border-border rounded-2xl p-6 text-center">
                            مفيش وظائف في القائمة دي دلوقتي.
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {jobs.map((job) => (
                            <article key={job._id} className="bg-white border border-border rounded-2xl p-5 flex flex-col justify-between gap-4">
                                <StatusBadge status={job.approval_status} job />
                                <div className="flex items-start gap-3">
                                    {job.approval_status === "pending" && (
                                        <input
                                            type="checkbox"
                                            aria-label="تحديد الوظيفة"
                                            checked={selected.includes(job._id)}
                                            onChange={(e) => setSelected((prev) => (e.target.checked ? [...prev, job._id] : prev.filter((x) => x !== job._id)))}
                                            className="mt-3 w-4 h-4 shrink-0 accent-primary"
                                        />
                                    )}
                                    <div className="w-11 h-11 rounded-full bg-primary-tint text-primary flex items-center justify-center shrink-0">
                                        <Briefcase className="w-5 h-5" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <p className="font-bold text-text-main">{job.job_info?.job_titles?.[0]}</p>
                                        <p className="text-text-body text-sm flex items-center gap-2 flex-wrap">
                                            {job.company_name}
                                            {job.office_verified === true && <VerifiedTick />}
                                        </p>
                                        <p className="text-text-muted text-xs">
                                            {job.posted_by ? "مكتب على مدار" : job.channel_title || job.source_platform || "مصدر خارجي"}
                                            {job.license_number ? ` · ترخيص ${job.license_number}` : ""}
                                            {(job.published_at || job.created_at) ? ` · ${new Date((job.published_at || job.created_at) as string).toLocaleDateString("ar-EG")}` : ""}
                                        </p>
                                        <p className="text-xs flex items-center gap-3 flex-wrap">
                                            {job.source_link && (
                                                <a href={job.source_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">المصدر الأصلي</a>
                                            )}
                                            {job.approval_status === "approved" && (
                                                <a href={`/jobs/${job._id}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">شوفها على الموقع</a>
                                            )}
                                        </p>
                                        {job.approval_reason && (job.approval_status === "rejected" || job.approval_status === "suspended") && (
                                            <p className="text-red-500 text-xs">السبب: {job.approval_reason}</p>
                                        )}
                                        <p className="text-text-muted text-xs flex items-center gap-1">
                                            <MapPin className="w-3.5 h-3.5" />
                                            {job.job_info?.location} · {job.job_info?.salary}
                                        </p>
                                        {expanded.includes(job._id) ? (
                                            <div className="flex flex-col gap-2 text-xs leading-6 text-text-body">
                                                {job.job_info?.experience && <p><span className="font-bold">الخبرة:</span> {job.job_info.experience}</p>}
                                                {job.job_info?.summary && <p className="whitespace-pre-line">{job.job_info.summary}</p>}
                                                {job.company_description && <p className="whitespace-pre-line text-text-muted">{job.company_description}</p>}
                                                {job.raw_text && (
                                                    <div className="bg-surface-hover rounded-lg p-3">
                                                        <p className="font-bold mb-1">النص الأصلي</p>
                                                        <p className="whitespace-pre-wrap break-words text-text-muted">{job.raw_text}</p>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            job.job_info?.summary && <p className="text-text-muted text-xs leading-6 line-clamp-3">{job.job_info.summary}</p>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setExpanded((prev) => (prev.includes(job._id) ? prev.filter((x) => x !== job._id) : [...prev, job._id]))}
                                            className="self-start text-primary text-xs font-bold hover:underline cursor-pointer"
                                        >
                                            {expanded.includes(job._id) ? "إخفاء التفاصيل" : "عرض التفاصيل كاملة"}
                                        </button>
                                    </div>
                                </div>
                                {job.approval_status === "approved" && (
                                    <div className="flex gap-2 flex-wrap">
                                        <button
                                            type="button"
                                            disabled={acting === job._id}
                                            onClick={() => setConfirm({ id: job._id, action: "suspend" })}
                                            className="inline-flex items-center gap-1.5 border border-amber-200 text-amber-600 hover:bg-amber-50 text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                        >
                                            إيقاف
                                        </button>
                                        <button
                                            type="button"
                                            disabled={acting === job._id}
                                            onClick={() => setConfirm({ id: job._id, action: "delete" })}
                                            className="inline-flex items-center gap-1.5 border border-red-200 text-red-500 hover:bg-red-50 text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                        >
                                            <X className="w-4 h-4" />
                                            حذف
                                        </button>
                                    </div>
                                )}
                                {job.approval_status === "suspended" && (
                                    <div className="flex gap-2 flex-wrap">
                                        <button
                                            type="button"
                                            disabled={acting === job._id}
                                            onClick={() => act(job._id, "unsuspend")}
                                            className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                        >
                                            <Check className="w-4 h-4" />
                                            إعادة نشر
                                        </button>
                                        <button
                                            type="button"
                                            disabled={acting === job._id}
                                            onClick={() => setConfirm({ id: job._id, action: "delete" })}
                                            className="inline-flex items-center gap-1.5 border border-red-200 text-red-500 hover:bg-red-50 text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                        >
                                            <X className="w-4 h-4" />
                                            حذف
                                        </button>
                                    </div>
                                )}
                                {job.approval_status === "rejected" && (
                                    <div className="flex gap-2 flex-wrap">
                                        <button
                                            type="button"
                                            disabled={acting === job._id}
                                            onClick={() => act(job._id, "approve")}
                                            className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                        >
                                            <Check className="w-4 h-4" />
                                            نشر
                                        </button>
                                    </div>
                                )}
                                {job.approval_status === "pending" && (
                                    <div className="flex gap-2 flex-wrap">
                                        <button
                                            type="button"
                                            disabled={acting === job._id}
                                            onClick={() => act(job._id, "approve")}
                                            className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                        >
                                            <Check className="w-4 h-4" />
                                            نشر
                                        </button>
                                        <button
                                            type="button"
                                            disabled={acting === job._id}
                                            onClick={() => setConfirm({ id: job._id, action: "reject" })}
                                            className="inline-flex items-center gap-1.5 border border-red-200 text-red-500 hover:bg-red-50 text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                        >
                                            <X className="w-4 h-4" />
                                            رفض
                                        </button>
                                    </div>
                                )}
                            </article>
                        ))}
                        </div>
                    )}
                    </>
                ) : offices.length === 0 ? (
                    <p className="text-text-muted text-sm bg-white border border-border rounded-2xl p-6 text-center">
                        مفيش مكاتب في القائمة دي دلوقتي.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {offices.map((office) => (
                        <article key={office._id} className="bg-white border border-border rounded-2xl p-5 flex flex-col justify-between gap-4">
                            <StatusBadge status={office.officeStatus} />
                            <div className="flex items-start gap-3">
                                <div className="w-11 h-11 rounded-full bg-primary-tint text-primary flex items-center justify-center shrink-0">
                                    <Building2 className="w-5 h-5" />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <p className="font-bold text-text-main flex items-center gap-2 flex-wrap">
                                        {office.officeName || office.displayName}
                                        {office.officeVerified === true && <VerifiedTick />}
                                    </p>
                                    <p className="text-text-muted text-xs" dir="ltr">{office.email}</p>
                                    {office.licenseNumber && (
                                        <p className="text-text-muted text-xs">ترخيص رقم {office.licenseNumber}</p>
                                    )}
                                    <p className="text-text-muted text-xs">المسؤول: {office.displayName}</p>
                                    {office.officeStatusReason && (office.officeStatus === "rejected" || office.officeStatus === "suspended") && (
                                        <p className="text-red-500 text-xs">السبب: {office.officeStatusReason}</p>
                                    )}
                                </div>
                            </div>
                            {office.officeStatus === "approved" && (
                                <div className="flex gap-2 flex-wrap">
                                    <button
                                        type="button"
                                        disabled={acting === office._id}
                                        onClick={() => act(office._id, office.officeVerified ? "unverify" : "verify")}
                                        className="inline-flex items-center gap-1.5 border border-blue-200 text-blue-600 hover:bg-blue-50 text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-60"
                                    >
                                        {office.officeVerified ? "إلغاء التوثيق" : "توثيق"}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={acting === office._id}
                                        onClick={() => setConfirm({ id: office._id, action: "suspend" })}
                                        className="inline-flex items-center gap-1.5 border border-amber-200 text-amber-600 hover:bg-amber-50 text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                    >
                                        إيقاف
                                    </button>
                                </div>
                            )}
                            {office.officeStatus === "suspended" && (
                                <div className="flex gap-2 flex-wrap">
                                    <button
                                        type="button"
                                        disabled={acting === office._id}
                                        onClick={() => act(office._id, "unsuspend")}
                                        className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                    >
                                        <Check className="w-4 h-4" />
                                        إعادة تفعيل
                                    </button>
                                </div>
                            )}
                            {office.officeStatus === "rejected" && (
                                <div className="flex gap-2 flex-wrap">
                                    <button
                                        type="button"
                                        disabled={acting === office._id}
                                        onClick={() => act(office._id, "approve")}
                                        className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                    >
                                        <Check className="w-4 h-4" />
                                        اعتماد
                                    </button>
                                </div>
                            )}
                            {office.officeStatus === "pending" && (
                                <div className="flex gap-2 flex-wrap">
                                    <button
                                        type="button"
                                        disabled={acting === office._id}
                                        onClick={() => act(office._id, "approve")}
                                        className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                    >
                                        <Check className="w-4 h-4" />
                                        اعتماد
                                    </button>
                                    <button
                                        type="button"
                                        disabled={acting === office._id}
                                        onClick={() => setConfirm({ id: office._id, action: "reject" })}
                                        className="inline-flex items-center gap-1.5 border border-red-200 text-red-500 hover:bg-red-50 text-sm font-bold px-4 py-2 rounded-lg transition disabled:opacity-60"
                                    >
                                        <X className="w-4 h-4" />
                                        رفض
                                    </button>
                                </div>
                            )}
                        </article>
                    ))}
                    </div>
                )}
                {!loadingList && total > PAGE_SIZE && section !== "audit" && (
                    <Suspense fallback={null}>
                        <Pagination
                            metadata={{ page, limit: PAGE_SIZE, total_count: total, total_pages: Math.ceil(total / PAGE_SIZE) }}
                            onPageChange={(n) => fetchPage(n)}
                            itemLabel={section === "offices" ? "مكتب" : "وظيفة"}
                        />
                    </Suspense>
                )}
            </div>
            <ConfirmDialog
                open={confirm !== null}
                title={
                    confirm?.action === "delete"
                        ? "متأكد إنك عايز تحذف الوظيفة؟ هتتحذف هي وكل التقديمات عليها، ومفيش تراجع."
                        : confirm?.action === "suspend"
                          ? section === "offices"
                              ? "متأكد إنك عايز توقف المكتب؟ مش هيقدر ينزل وظايف لحد ما يتفعل تاني."
                              : "متأكد إنك عايز توقف الوظيفة؟ هتختفي من الموقع لحد ما ترجعها."
                          : "متأكد إنك عايز ترفض؟ مفيش تراجع بعدها."
                }
                confirmLabel={confirm?.action === "delete" ? "حذف" : confirm?.action === "suspend" ? "إيقاف" : "رفض"}
                reasonLabel={confirm && (confirm.action === "reject" || confirm.action === "suspend") ? "السبب (اختياري، هيظهر للمكتب)" : undefined}
                onConfirm={(reason) => {
                    if (confirm) act(confirm.id, confirm.action, reason);
                    setConfirm(null);
                }}
                onCancel={() => setConfirm(null)}
            />
            <ConfirmDialog
                open={confirmAll}
                title={selected.length > 0 ? `هتوافق على ${selected.length} وظيفة محددة. متأكد؟` : "هتوافق على كل الوظايف المستنية دفعة واحدة، حتى اللي مش ظاهرة في الصفحة. متأكد؟"}
                confirmLabel="موافقة على الكل"
                onConfirm={approveAll}
                onCancel={() => setConfirmAll(false)}
            />
        </main>
    );
}
