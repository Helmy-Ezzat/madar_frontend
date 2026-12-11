"use client";

import { displayDigits } from "@/lib/display-digits";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import AdminTableFrame from "./_components/AdminTableFrame";
import AdminListSkeleton from "./_components/AdminListSkeleton";
import JobsList from "./_components/JobsList";
import SeekersPanel from "./_components/SeekersPanel";
import OfficesList from "./_components/OfficesList";
import { EmptyState, formatDateTime, ListError, TH, STICKY_CELL, STICKY_CELL_OFFSET, TableScroll, TD, TD_META, TABLE_ROW, STICKY_BODY, STICKY_HEADER, StickyLabel, STICKY_HEADER_OFFSET, SELECT_COLUMN, type ActionDef, type AdminAction } from "./_components/adminShared";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/Toast";
import FloatingInput from "@/components/FloatingInput";
import { adminEmailSchema, jobFormSchema, validateFields, type FieldErrors } from "@/lib/validation";
import Checkbox from "@/components/Checkbox";
import ConfirmDialog from "@/components/ConfirmDialog";
import InfoNote from "@/components/InfoNote";
import Modal from "@/components/Modal";
import Pagination from "@/app/jobs/_components/Pagination";
import { AdminCounts,
    adminGetCounts,
    adminListOffices,
    adminApproveOffice,
    adminRejectOffice,
    adminSuspendOffice,
    adminUnsuspendOffice,
    adminVerifyOffice,
    adminUnverifyOffice, adminDeleteOffice,
    adminListJobs,
    adminApproveJob,
    adminRejectJob,
    adminSuspendJob,
    adminUnsuspendJob,
    adminDeleteJob,
    adminCreateJob,
    adminApproveAllJobs,
    adminListAudit,
    adminListAdmins,
    adminAddAdmin,
    adminRemoveAdmin,
    type AdminUserEntry,
    adminDeleteAudit,
    adminDeleteAuditBulk,
    type AdminOffice,
    type AdminJob,
    type AdminAuditRow,
    type AdminPageMeta,
} from "@/services/officeDashboardService";
import { Loader2, Plus, Trash2 } from "lucide-react";
import Button from "@/components/Button";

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
    "office.delete": "حذف مكتب نهائيا",
    "telegram_channel.add": "إضافة قناة سحب",
    "telegram_channel.enable": "تفعيل قناة سحب",
    "telegram_channel.disable": "إيقاف قناة سحب",
    "telegram_channel.rename_office": "تعديل اسم مكتب تليجرام",
    "telegram_office.suspend": "إيقاف مكتب تليجرام",
    "telegram_office.unsuspend": "إعادة تفعيل مكتب تليجرام",
    "telegram_office.delete": "حذف مكتب تليجرام نهائيا",
    "job.create_platform": "وظيفة باسم مدار",
    "admin.add": "إضافة أدمن",
    "admin.remove": "إزالة أدمن",
};

const PAGE_SIZE = 30;

export default function AdminPage() {
    const { user, dbUser, dbUserError, loading } = useAuth();
    const showToast = useToast();
    const [section, setSection] = useState<"offices" | "jobs" | "audit" | "admins" | "seekers">("offices");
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
    const [listError, setListError] = useState<string | null>(null);
    const [selected, setSelected] = useState<string[]>([]);
    const selectedIds = useMemo(() => new Set(selected), [selected]);
    const [detailsId, setDetailsId] = useState<string | null>(null);
    const [audit, setAudit] = useState<AdminAuditRow[]>([]);
    const [acting, setActing] = useState<string | null>(null);
    const [confirm, setConfirm] = useState<{ id: string; action: "reject" | "suspend" | "delete"; reviewToken?: string } | null>(null);
    const [confirmAuditId, setConfirmAuditId] = useState<string | null>(null);
    const [deletingAuditId, setDeletingAuditId] = useState<string | null>(null);
    const [selectedAudit, setSelectedAudit] = useState<string[]>([]);
    const selectedAuditIds = useMemo(() => new Set(selectedAudit), [selectedAudit]);
    const [confirmAuditBulk, setConfirmAuditBulk] = useState(false);
    const [deletingAuditBulk, setDeletingAuditBulk] = useState(false);
    const [confirmAll, setConfirmAll] = useState(false);
    const [approvingAll, setApprovingAll] = useState(false);
    const [counts, setCounts] = useState<AdminCounts | null>(null);
    const [admins, setAdmins] = useState<AdminUserEntry[]>([]);
    const [currentUid, setCurrentUid] = useState("");
    const [adminEmail, setAdminEmail] = useState("");
    const [adminEmailError, setAdminEmailError] = useState("");
    const [showAddAdmin, setShowAddAdmin] = useState(false);
    const [postErrors, setPostErrors] = useState<FieldErrors>({});
    const [addingAdmin, setAddingAdmin] = useState(false);
    const [confirmRemoveAdmin, setConfirmRemoveAdmin] = useState<AdminUserEntry | null>(null);
    const [removingAdmin, setRemovingAdmin] = useState(false);

    const filteredAdmins = useMemo(() => {
        const q = debouncedQuery.trim().toLowerCase();
        if (!q) return admins;
        return admins.filter((a) => (a.displayName ?? "").toLowerCase().includes(q) || a.email.toLowerCase().includes(q));
    }, [admins, debouncedQuery]);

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
        setLoadingList(true);
        setListError(null);
        try {
            let meta: AdminPageMeta | undefined;
            if (section === "offices") {
                const res = await adminListOffices(status, debouncedQuery, pageNo);
                setOffices(() => res.data ?? []);
                meta = res.meta;
            } else if (section === "jobs") {
                // Review screen: pending jobs only. Approved/rejected/suspended
                // jobs leave the list; per-job actions return when we need them.
                const res = await adminListJobs("pending", debouncedQuery, pageNo);
                setJobs(() => res.data ?? []);
                meta = res.meta;
            } else if (section === "admins") {
                const res = await adminListAdmins();
                setAdmins(res.data ?? []);
                setCurrentUid(res.meta?.currentUid ?? "");
            } else {
                const res = await adminListAudit(pageNo);
                setAudit(() => res.data ?? []);
                meta = res.meta;
            }
            setTotal(meta?.total ?? 0);
            setPage(pageNo);
        } catch (err) {
            setOffices([]);
            setJobs([]);
            setAudit([]);
            setAdmins([]);
            setTotal(0);
            setListError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setLoadingList(false);
        }
    }, [section, status, debouncedQuery]);

    const load = useCallback(() => {
        setSelected([]);
        setSelectedAudit([]);
        return fetchPage(1);
    }, [fetchPage]);

    useEffect(() => {
        if (isAdmin && section !== "seekers") load();
    }, [isAdmin, load, section]);

    const submitAddAdmin = async (e: React.FormEvent) => {
        e.preventDefault();
        const v = validateFields(adminEmailSchema, { email: adminEmail });
        if (!v.ok) {
            setAdminEmailError(v.errors.email ?? "");
            return;
        }
        setAdminEmailError("");
        setAddingAdmin(true);
        try {
            await adminAddAdmin(adminEmail.trim());
            setAdminEmail("");
            setShowAddAdmin(false);
            showToast("اتضاف كأدمن");
            fetchPage(1);
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setAddingAdmin(false);
        }
    };

    const doRemoveAdmin = async () => {
        if (!confirmRemoveAdmin) return;
        setRemovingAdmin(true);
        try {
            await adminRemoveAdmin(confirmRemoveAdmin._id);
            showToast("اتشال من الأدمن");
            setConfirmRemoveAdmin(null);
            fetchPage(1);
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setRemovingAdmin(false);
        }
    };

    const approveAll = async () => {
        if (selected.length === 0) return;
        setApprovingAll(true);
        try {
            const res = await adminApproveAllJobs(selected);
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

    const act = useCallback(async (id: string, action: AdminAction, reason?: string, reviewToken?: string) => {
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
                } else if (action === "delete") {
                    await adminDeleteOffice(id);
                    showToast("المكتب اتحذف نهائيا");
                }
            } else {
                if (action === "approve") {
                    await adminApproveJob(id, reviewToken);
                    showToast(reviewToken ? "التعديل اتعتمد" : "الوظيفة اتنشرت");
                } else if (action === "reject") {
                    await adminRejectJob(id, reason, reviewToken);
                    showToast(reviewToken ? "التعديل اترفض" : "الوظيفة اترفضت");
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
    }, [section, load, refreshCounts, showToast]);

    const handleAction = useCallback((id: string, def: ActionDef, reviewToken?: string) => {
        if (def.mode === "confirm") setConfirm({ id, action: def.action as "reject" | "suspend" | "delete", reviewToken });
        else act(id, def.action, undefined, reviewToken);
    }, [act]);

    const toggleSelect = useCallback((id: string, checked: boolean) => {
        setSelected((prev) => (checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)));
    }, []);

    const openDetails = useCallback((id: string) => setDetailsId(id), []);
    const closeDetails = useCallback(() => setDetailsId(null), []);

    const selectAllPending = useCallback((checked: boolean) => {
        const ids = jobs.filter((j) => !j.review_revision && (!j.approval_status || j.approval_status === "pending")).map((j) => j._id);
        setSelected((prev) => (checked ? [...new Set([...prev, ...ids])] : prev.filter((x) => !ids.includes(x))));
    }, [jobs]);

    const changePage = useCallback((n: number) => {
        setSelected([]);
        setSelectedAudit([]);
        fetchPage(n);
    }, [fetchPage]);

    const openPostForm = () => setShowPostForm((v) => !v);

    const deleteAudit = async (id: string) => {
        setDeletingAuditId(id);
        try {
            await adminDeleteAudit(id);
            showToast("السطر اتمسح من السجل");
            await load();
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setDeletingAuditId(null);
            setConfirmAuditId(null);
        }
    };

    const toggleAuditSelect = (id: string, checked: boolean) => {
        setSelectedAudit((prev) => (checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)));
    };

    const deleteAuditBulk = async () => {
        if (selectedAudit.length === 0) return;
        const n = selectedAudit.length;
        setDeletingAuditBulk(true);
        try {
            await adminDeleteAuditBulk(selectedAudit);
            showToast(`اتمسحوا من السجل (${n})`);
            await load();
        } catch (err) {
            showToast(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally {
            setDeletingAuditBulk(false);
            setConfirmAuditBulk(false);
        }
    };

    const submitPost = async (e: React.FormEvent) => {
        e.preventDefault();
        const v = validateFields(jobFormSchema, { title: postTitle, location: postLocation, summary: postSummary, salary: postSalary.trim() || undefined });
        if (!v.ok) {
            setPostErrors(v.errors);
            return;
        }
        setPostErrors({});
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

    if (user && !dbUser && dbUserError) {
        return (
            <main className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4 text-center">
                <p className="text-text-main font-bold">مقدرناش نتحقق من صلاحياتك دلوقتي.</p>
                <p className="text-text-muted text-sm">السيرفر ممكن يكون لسه صاحي، جرب تاني.</p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="inline-flex items-center py-2 px-5 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-semibold transition"
                >
                    إعادة المحاولة
                </button>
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

    const showBulkBar = section === "jobs" && selected.length > 0;

    return (
        <main className={`bg-background min-h-screen pt-10 px-4 ${showBulkBar ? "pb-28" : "pb-10"}`}>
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
                        المكاتب المسجلة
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
                    <button
                        type="button"
                        onClick={() => setSection("admins")}
                        className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                            section === "admins"
                                ? "bg-primary-deep text-white"
                                : "bg-white border border-border text-text-body hover:border-primary"
                        }`}
                    >
                        الأدمن
                    </button>
                    <button
                        type="button"
                        onClick={() => setSection("seekers")}
                        aria-pressed={section === "seekers"}
                        className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                            section === "seekers"
                                ? "bg-primary-deep text-white"
                                : "bg-white border border-border text-text-body hover:border-primary"
                        }`}
                    >
                        الباحثين عن عمل
                    </button>
                    <Link href="/admin/telegram" className="rounded-full px-4 py-1.5 text-sm font-bold transition bg-white border border-border text-text-body hover:border-primary">
                        مكاتب تليجرام
                    </Link>
                </div>

                {section === "admins" && (
                    <InfoNote small>الأدمن بيقدر يدير المكاتب والوظايف والسجل من اللوحة دي. الإضافة بإيميل حساب مسجل على مدار، ومينفعش تشيل نفسك أو آخر أدمن.</InfoNote>
                )}
                {section === "seekers" ? <SeekersPanel key={user?.uid} /> : <>
                <AdminTableFrame
                        standalone={section === "audit"}
                        title={section === "offices" ? "المكاتب المسجلة" : section === "admins" ? "الأدمن" : "الوظائف"}
                        placeholder={section === "offices" ? "ابحث باسم المكتب أو الإيميل أو الترخيص" : section === "admins" ? "ابحث بالاسم أو الإيميل" : "ابحث بالمسمى أو الشركة أو الترخيص"}
                        query={query}
                        onQueryChange={setQuery}
                        action={section === "jobs" ? (
                        <button
                            type="button"
                            onClick={openPostForm}
                            className="inline-flex shrink-0 items-center gap-1.5 bg-primary-deep hover:bg-primary text-white text-sm font-bold px-4 py-2 rounded-lg transition"
                        >
                            <Plus className="w-4 h-4" />
                            نزّل وظيفة باسم مدار
                        </button>
                        ) : section === "admins" ? (
                        <button
                            type="button"
                            onClick={() => { setAdminEmailError(""); setShowAddAdmin(true); }}
                            className="inline-flex shrink-0 items-center gap-1.5 bg-primary-deep hover:bg-primary text-white text-sm font-bold px-4 py-2 rounded-lg transition"
                        >
                            <Plus className="w-4 h-4" />
                            إضافة أدمن
                        </button>
                        ) : undefined}
                    >
                {loadingList ? (
                    <AdminListSkeleton />
                ) : listError ? (
                    <ListError message={listError} onRetry={load} />
                ) : section === "admins" ? (
                    <div className="flex flex-col gap-4">
                        <Modal open={showAddAdmin} title="إضافة أدمن" onClose={() => setShowAddAdmin(false)}>
                            <form noValidate onSubmit={submitAddAdmin} className="flex flex-col gap-4">
                                <InfoNote small>الشخص لازم يكون مسجل حساب على مدار بنفس الإيميل، وهيوصله إشعار إنه اتعيّن أدمن.</InfoNote>
                                <FloatingInput id="admin-email" type="email" label="إيميل الأدمن الجديد" dir="ltr" value={adminEmail} onChange={(e) => { setAdminEmail(e.target.value); if (adminEmailError) setAdminEmailError(""); }} error={adminEmailError} required />
                                <Button type="submit" disabled={addingAdmin} className="py-2.5 text-sm font-bold">
                                    {addingAdmin ? "جاري الإضافة..." : "إضافة أدمن"}
                                </Button>
                            </form>
                        </Modal>
                        {filteredAdmins.length === 0 ? <EmptyState>مفيش نتايج للبحث ده.</EmptyState> : (
                        <TableScroll inFrame label="قائمة الأدمن">
                            <table className="w-full min-w-[480px]">
                                <caption className="sr-only">قائمة الأدمن الحاليين: الاسم والإيميل والإزالة</caption>
                                <thead>
                                    <tr>
                                        <th scope="col" className={`${TH} ${STICKY_HEADER} sticky-cell-edge`}>الاسم</th>
                                        <th scope="col" className={TH}>الإيميل</th>
                                        <th scope="col" className={TH}>إزالة</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredAdmins.map((a) => (
                                        <tr key={a._id} className={TABLE_ROW}>
                                            <th scope="row" className={`${STICKY_BODY} ${STICKY_CELL} sticky-cell-edge`}>
                                                <StickyLabel>{displayDigits(a.displayName) || "—"}</StickyLabel>
                                                {a.firebaseUid === currentUid && (
                                                    <span className="ms-2 text-xs text-text-muted font-normal">(انت)</span>
                                                )}
                                            </th>
                                            <td className={`${TD_META} text-right overflow-hidden`} dir="ltr"><span className="block whitespace-nowrap" title={a.email}>{a.email}</span></td>
                                            <td className={TD}>
                                                {a.firebaseUid !== currentUid && (
                                                    <Button
                                                        variant="danger"
                                                        disabled={removingAdmin}
                                                        onClick={() => setConfirmRemoveAdmin(a)}
                                                        aria-label={`إزالة الأدمن: ${a.email}`}
                                                        className="shrink-0 font-bold text-xs px-3 py-1"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                        إزالة
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </TableScroll>
                        )}
                    </div>
                ) : section === "audit" ? (
                    audit.length === 0 ? (
                        <EmptyState>مفيش حاجة في السجل لسه.</EmptyState>
                    ) : (
                        <>
                        <div className="flex items-center gap-3">
                            <Checkbox
                                checked={selectedAudit.length > 0 && selectedAudit.length === audit.length ? true : selectedAudit.length > 0 ? "indeterminate" : false}
                                onChange={(e) => setSelectedAudit(e.target.checked ? audit.map((r) => r._id) : [])}
                                id="audit-select-all"
                                aria-label="تحديد كل سطور السجل"
                            />
                            <label htmlFor="audit-select-all" className="text-text-muted text-xs font-bold cursor-pointer">تحديد الكل</label>
                            {selectedAudit.length > 0 && (
                                <Button
                                    variant="danger"
                                    disabled={deletingAuditBulk}
                                    onClick={() => setConfirmAuditBulk(true)}
                                    className="ms-auto font-bold text-xs px-3 py-1.5"
                                >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    {deletingAuditBulk ? "جاري الحذف..." : `حذف المحدد (${selectedAudit.length})`}
                                </Button>
                            )}
                        </div>
                        <TableScroll label="سجل إجراءات الإدارة">
                            <table className="w-full min-w-[640px]">
                                <caption className="sr-only">سجل إجراءات الإدارة: الإجراء والهدف والسبب والإدمن والتاريخ والحذف</caption>
                                <thead>
                                    <tr>
                                        <th scope="col" className={`${TH} ${SELECT_COLUMN} ${STICKY_HEADER}`}>
                                            <span className="sr-only">تحديد</span>
                                        </th>
                                        <th scope="col" className={`${TH} min-w-[145px] ${STICKY_HEADER_OFFSET} sticky-cell-edge`}>الإجراء</th>
                                        <th scope="col" className={TH}>السبب</th>
                                        <th scope="col" className={TH}>الإدمن · التاريخ</th>
                                        <th scope="col" className={TH}>حذف</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {audit.map((row) => (
                                        <tr key={row._id} className={TABLE_ROW}>
                                            <td className={`px-3 py-2 md:py-3 ${SELECT_COLUMN} ${STICKY_CELL} bg-white group-hover:bg-surface`}>
                                                <Checkbox
                                                    checked={selectedAuditIds.has(row._id)}
                                                    onChange={(e) => toggleAuditSelect(row._id, e.target.checked)}
                                                    aria-label={`تحديد: ${AUDIT_LABELS[row.action] ?? row.action}`}
                                                />
                                            </td>
                                            <th scope="row" className={`${STICKY_BODY} min-w-[145px] ${STICKY_CELL_OFFSET} sticky-cell-edge`}>
                                                <StickyLabel>{AUDIT_LABELS[row.action] ?? row.action}{row.targetLabel ? ` · ${displayDigits(row.targetLabel)}` : ""}</StickyLabel>
                                            </th>
                                            <td className="px-3 py-2 md:py-3 text-text-body text-xs break-words">{row.reason || "—"}</td>
                                            <td className={`${TD_META} whitespace-nowrap text-right`} dir="ltr">
                                                <bdi dir="ltr">{row.adminEmail || "—"}</bdi> · <bdi>{formatDateTime(row.createdAt)}</bdi>
                                            </td>
                                            <td className={TD}>
                                                <Button
                                                    variant="danger"
                                                    disabled={deletingAuditId === row._id}
                                                    onClick={() => setConfirmAuditId(row._id)}
                                                    aria-label={`حذف من السجل: ${AUDIT_LABELS[row.action] ?? row.action}`}
                                                    className="shrink-0 font-bold text-xs px-3 py-1"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                    حذف
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </TableScroll>
                        </>
                    )
                ) : section === "jobs" ? (
                    <>
                    <Modal open={showPostForm} title="نزّل وظيفة باسم مدار" onClose={() => setShowPostForm(false)}>
                        <form noValidate onSubmit={submitPost} className="flex flex-col gap-4">
                            <InfoNote small>الوظيفة هتظهر باسم مدار نفسها، مش باسم أي مكتب.</InfoNote>
                            <FloatingInput id="post-title" type="text" label="المسمى الوظيفي" value={postTitle} onChange={(e) => { setPostTitle(e.target.value); if (postErrors.title) setPostErrors((p) => ({ ...p, title: "" })); }} error={postErrors.title} required />
                            <FloatingInput id="post-location" type="text" label="المدينة / الدولة" value={postLocation} onChange={(e) => { setPostLocation(e.target.value); if (postErrors.location) setPostErrors((p) => ({ ...p, location: "" })); }} error={postErrors.location} required />
                            <FloatingInput id="post-salary" type="text" label="الراتب (اختياري)" value={postSalary} onChange={(e) => { setPostSalary(e.target.value); if (postErrors.salary) setPostErrors((p) => ({ ...p, salary: "" })); }} error={postErrors.salary} />
                            <FloatingInput id="post-summary" type="text" label="تفاصيل الوظيفة" value={postSummary} onChange={(e) => { setPostSummary(e.target.value); if (postErrors.summary) setPostErrors((p) => ({ ...p, summary: "" })); }} error={postErrors.summary} required />
                            <Button
                                type="submit"
                                disabled={posting}
                                className="py-2.5 text-sm font-bold"
                            >
                                {posting ? "جاري النشر..." : "انشر الوظيفة"}
                            </Button>
                        </form>
                    </Modal>
                    {listError ? (
                        <ListError message={listError} onRetry={load} />
                    ) : (
                        <JobsList
                            inFrame
                            jobs={jobs}
                            emptyMessage="مفيش وظايف مستنية مراجعة دلوقتي."
                            selectedIds={selectedIds}
                            detailsId={detailsId}
                            actingId={acting}
                            onSelect={toggleSelect}
                            onSelectAll={selectAllPending}
                            onOpenDetails={openDetails}
                            onCloseDetails={closeDetails}
                            onAction={handleAction}
                        />
                    )}
                    </>
                ) : listError ? (
                    <ListError message={listError} onRetry={load} />
                ) : offices.length === 0 ? (
                    <EmptyState>مفيش مكاتب في القائمة دي دلوقتي.</EmptyState>
                ) : (
                    <OfficesList inFrame offices={offices} actingId={acting} onAction={handleAction} />
                )}
                    </AdminTableFrame>
                {!loadingList && !listError && total > PAGE_SIZE && (
                    <Suspense fallback={null}>
                        <Pagination
                            metadata={{ page, limit: PAGE_SIZE, total_count: total, total_pages: Math.ceil(total / PAGE_SIZE) }}
                            onPageChange={changePage}
                            itemLabel={section === "offices" ? "مكتب" : section === "jobs" ? "وظيفة" : "سطر"}
                        />
                    </Suspense>
                )}
                </>}
            </div>
            {showBulkBar && (
                <div className="fixed inset-x-0 bottom-0 z-30 bg-white border-t border-border shadow-[0_-4px_16px_rgba(15,23,42,0.08)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <div className="max-w-6xl mx-auto flex items-center gap-3">
                        <p role="status" aria-live="polite" className="text-text-main text-sm font-bold">
                            {selected.length} محدد
                        </p>
                        <button
                            type="button"
                            onClick={() => setSelected([])}
                            className="text-text-body hover:text-text-main text-xs font-bold underline cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                            إلغاء التحديد
                        </button>
                        <Button
                            disabled={approvingAll}
                            onClick={() => setConfirmAll(true)}
                            className="ms-auto font-bold px-5 py-2.5 rounded-xl text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                            {approvingAll ? "جاري الموافقة..." : `موافقة على المحدد (${selected.length})`}
                        </Button>
                    </div>
                </div>
            )}
            <ConfirmDialog
                open={confirmRemoveAdmin !== null}
                title={`متأكد إنك عايز تشيل ${confirmRemoveAdmin?.email ?? ""} من الأدمن؟ مش هيقدر يفتح اللوحة دي تاني.`}
                confirmLabel="إزالة من الأدمن"
                onConfirm={doRemoveAdmin}
                onCancel={() => setConfirmRemoveAdmin(null)}
            />
            <ConfirmDialog
                open={confirm !== null}
                title={
                    confirm?.action === "delete"
                        ? section === "offices"
                            ? "متأكد إنك عايز تحذف المكتب نهائيا؟ هيتحذف هو وكل وظايفه وكل التقديمات عليها، ومفيش تراجع."
                            : "متأكد إنك عايز تحذف الوظيفة؟ هتتحذف هي وكل التقديمات عليها، ومفيش تراجع."
                        : confirm?.action === "suspend"
                          ? section === "offices"
                              ? "متأكد إنك عايز توقف المكتب؟ مش هيقدر ينزل وظايف لحد ما يتفعل تاني."
                              : "متأكد إنك عايز توقف الوظيفة؟ هتختفي من الموقع لحد ما ترجعها."
                          : confirm?.reviewToken
                            ? "ترفض التعديل؟ النسخة المنشورة مش هتتغير."
                            : "متأكد إنك عايز ترفض؟ مفيش تراجع بعدها."
                }
                confirmLabel={confirm?.action === "delete" ? "حذف" : confirm?.action === "suspend" ? "إيقاف" : "رفض"}
                reasonLabel={confirm && (confirm.action === "reject" || confirm.action === "suspend") ? "السبب (اختياري، هيظهر للمكتب)" : undefined}
                onConfirm={(reason) => {
                    if (confirm) act(confirm.id, confirm.action, reason, confirm.reviewToken);
                    setConfirm(null);
                }}
                onCancel={() => setConfirm(null)}
            />
            <ConfirmDialog
                open={confirmAll}
                title={`هتوافق على ${selected.length} وظيفة محددة. متأكد؟`}
                confirmLabel="موافقة على المحدد"
                onConfirm={approveAll}
                onCancel={() => setConfirmAll(false)}
            />
            <ConfirmDialog
                open={confirmAuditId !== null}
                title="متأكد إنك عايز تمسح السطر ده من السجل؟ مفيش تراجع."
                confirmLabel="حذف"
                onConfirm={() => {
                    if (confirmAuditId) deleteAudit(confirmAuditId);
                }}
                onCancel={() => setConfirmAuditId(null)}
            />
            <ConfirmDialog
                open={confirmAuditBulk}
                title={`هتمسح ${selectedAudit.length} سطر من السجل. مفيش تراجع. متأكد؟`}
                confirmLabel="حذف المحدد"
                onConfirm={deleteAuditBulk}
                onCancel={() => setConfirmAuditBulk(false)}
            />
        </main>
    );
}
