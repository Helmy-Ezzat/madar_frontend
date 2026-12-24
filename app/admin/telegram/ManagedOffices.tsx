"use client";

import OfficeAvatar from "@/components/OfficeAvatar";
import { displayDigits } from "@/lib/display-digits";
import { trustTelegramDisplayTitle, TRUST_OFFICE_SLUG } from "@/lib/trust-job-display-name";
import { useCallback, useEffect, useState } from "react";
import BackOriginLink from "@/components/BackOriginLink";
import { Loader2, Pause, Play, Plus } from "lucide-react";
import type { ProfilePhotoKind } from "@/lib/profile-photo";
import TelegramOfficePhotoDialog from "./TelegramOfficePhotoDialog";
import DropdownMenu from "@/components/DropdownMenu";
import StatusBadge from "@/components/StatusBadge";
import ConfirmDialog from "@/components/ConfirmDialog";
import Modal from "@/components/Modal";
import Button from "@/components/Button";
import FloatingInput from "@/components/FloatingInput";
import { telegramChannelSchema, renameOfficeSchema, validateFields, type FieldErrors } from "@/lib/validation";
import Tooltip from "@/components/Tooltip";
import InfoNote from "@/components/InfoNote";
import {
    adminAddChannel,
    adminDeleteTelegramOffice,
    adminListChannels,
    adminListTelegramOffices,
    adminSuspendTelegramOffice,
    adminUnsuspendTelegramOffice,
    adminUpdateChannel,
    type AdminTelegramChannel,
    type AdminTelegramOffice,
} from "@/services/officeDashboardService";
import { EmptyState, formatCount, ListError, TH, STICKY_CELL, TableScroll, TD, TD_META, TABLE_ROW, STICKY_BODY, STICKY_HEADER, StickyLabel } from "../_components/adminShared";

type Pending = { office: AdminTelegramOffice; kind: "suspend" | "delete" } | null;

/** Merged view: one row per Telegram office, its scrape channels as chips with
 *  their own pause/resume, and the office actions (hide from site, rename, delete). */
export default function ManagedOffices() {
    const [offices, setOffices] = useState<AdminTelegramOffice[] | null>(null);
    const [channels, setChannels] = useState<AdminTelegramChannel[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [photoRevision, setPhotoRevision] = useState<Record<string, number>>({});
    const [photoEdit, setPhotoEdit] = useState<{ office: AdminTelegramOffice; kind: ProfilePhotoKind } | null>(null);
    const [pending, setPending] = useState<Pending>(null);

    const [addOpen, setAddOpen] = useState(false);
    const [link, setLink] = useState("");
    const [officeName, setOfficeName] = useState("");
    const [license, setLicense] = useState("");
    const [formError, setFormError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    const [edit, setEdit] = useState<AdminTelegramOffice | null>(null);
    const [editName, setEditName] = useState("");

    const load = useCallback(async () => {
        setError(null);
        try {
            const [o, c] = await Promise.all([adminListTelegramOffices(), adminListChannels()]);
            setOffices(o);
            setChannels(c);
        } catch (err) {
            setError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    const channelByUsername = (username: string) =>
        channels.find((c) => c.username.toLowerCase() === username.toLowerCase());

    const run = async (fn: () => Promise<unknown>, id: string) => {
        setBusyId(id);
        try { await fn(); await load(); }
        catch (err) { setError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني"); }
        finally { setBusyId(null); }
    };

    const toggleChannel = (username: string, enabled: boolean) => {
        const ch = channelByUsername(username);
        if (!ch) { setError("القناة مش ظاهرة في القايمة، حدّث الصفحة."); return; }
        run(() => adminUpdateChannel(ch._id, { enabled: !enabled }), ch._id);
    };

    const confirm = (reason?: string) => {
        if (!pending) return;
        const { office, kind } = pending;
        setPending(null);
        run(() => (kind === "delete" ? adminDeleteTelegramOffice(office._id) : adminSuspendTelegramOffice(office._id, reason)), office._id);
    };

    const submitAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        const v = validateFields(telegramChannelSchema, { link, officeName, license });
        if (!v.ok) {
            setFieldErrors(v.errors);
            return;
        }
        setFieldErrors({});
        setSaving(true);
        setFormError(null);
        try {
            const res = await adminAddChannel({ link, officeName, licenseNumber: license });
            setNotice(res.data?.linkedExisting ? "القناة اتضافت واتربطت بمكتب موجود بنفس الترخيص." : "القناة والمكتب اتضافوا. الوظايف بتتسحب في الدورة الجاية.");
            setAddOpen(false); setLink(""); setOfficeName(""); setLicense("");
            await load();
        } catch (err) {
            setFormError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        } finally { setSaving(false); }
    };

    const submitEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!edit) return;
        const ch = edit.channels.map((c) => channelByUsername(c.username)).find(Boolean);
        if (!ch) { setFormError("مفيش قناة مرتبطة بالمكتب ده."); return; }
        const v = validateFields(renameOfficeSchema, { name: editName });
        if (!v.ok) {
            setFieldErrors(v.errors);
            return;
        }
        setFieldErrors({});
        setSaving(true);
        setFormError(null);
        try { await adminUpdateChannel(ch._id, { officeName: editName }); setEdit(null); await load(); }
        catch (err) { setFormError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني"); }
        finally { setSaving(false); }
    };

    return (
        <section className="flex flex-col gap-3">
            <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-lg font-bold text-text-main me-auto">المكاتب المسجلة من تليجرام</h2>
                <Button onClick={() => { setFormError(null); setAddOpen(true); }} className="bg-primary text-white text-sm font-bold px-4 py-2">
                    <Plus size={16} /> إضافة قناة
                </Button>
            </div>
            <InfoNote>"إيقاف السحب" بيوقف قراءة القناة بس. "إخفاء من الموقع" بيخفي المكتب وكل وظايفه من الموقع والسحب يفضل شغال.</InfoNote>
            {notice && <p className="rounded-xl bg-primary-tint text-sm text-text-main p-3" role="status">{notice}</p>}
            {error ? (
                <ListError message={error} onRetry={load} />
            ) : !offices ? (
                <div className="py-6 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : offices.length === 0 ? (
                <EmptyState>لسه مفيش مكاتب اتعملت.</EmptyState>
            ) : (
                <TableScroll label="مكاتب تليجرام">
                    <table className="w-full min-w-[860px] table-fixed">
                        <caption className="sr-only">مكاتب تليجرام: الاسم والترخيص والقنوات والوظايف والحالة والإجراءات</caption>
                        <thead>
                            <tr>
                                <th scope="col" className={`${TH} w-[140px] md:w-[24%] ${STICKY_HEADER} sticky-cell-edge`}>المكتب</th>
                                <th scope="col" className={`${TH} w-[80px] md:w-[9%]`}>الترخيص</th>
                                <th scope="col" className={`${TH} w-[210px] md:w-[28%]`}>قناة التليجرام</th>
                                <th scope="col" className={`${TH} w-[70px] md:w-[8%]`}>الوظايف</th>
                                <th scope="col" className={`${TH} w-[110px] md:w-[15%]`}>الحالة</th>
                                <th scope="col" className={`${TH} w-[90px] md:w-[16%]`}>الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {offices.map((o) => (
                                <tr key={o._id} className={TABLE_ROW}>
                                    <th scope="row" title={o.name} className={`${STICKY_BODY} ${STICKY_CELL} sticky-cell-edge`}>
                                        <BackOriginLink href={`/offices/${o.slug}`} className="flex min-w-0 items-center gap-1.5 hover:text-primary hover:underline"><OfficeAvatar key={photoRevision[o.slug] ?? 0} name={o.name} identity={o.status === "approved" ? { kind: "telegram", key: o.slug } : undefined} className="w-6 text-xs" /><StickyLabel>{displayDigits(o.name)}</StickyLabel></BackOriginLink>
                                        <span className="mt-1 block w-fit rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-text-muted">غير مسجل · مصدره تليجرام</span>
                                    </th>
                                    <td className={`${TD} break-words`}><bdi dir="ltr">{displayDigits(o.licenseNumber || "—")}</bdi></td>
                                    <td className={TD}>
                                        <div className="flex flex-wrap gap-1.5">
                                            {o.channels.map((c) => {
                                                const ch = channelByUsername(c.username);
                                                const busy = ch ? busyId === ch._id : false;
                                                const label = o.slug === TRUST_OFFICE_SLUG ? trustTelegramDisplayTitle(c.username) : undefined;
                                                return (
                                                    <span key={c.username} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${c.enabled ? "border-border text-text-body" : "border-red-200 bg-red-50 text-red-500"}`}>
                                                        {label && <span>{label}</span>}
                                                        <span dir="ltr">{c.username}</span>
                                                        <Tooltip label={c.enabled ? "إيقاف السحب من القناة دي" : "تفعيل السحب من القناة دي"}>
                                                            <button
                                                                type="button"
                                                                disabled={busy}
                                                                aria-label={`${c.enabled ? "إيقاف" : "تفعيل"} السحب من ${c.username}`}
                                                                onClick={() => toggleChannel(c.username, c.enabled)}
                                                                className={`rounded-full p-0.5 transition hover:bg-slate-200 disabled:opacity-40 ${c.enabled ? "text-text-muted" : "text-primary"}`}
                                                            >
                                                                {c.enabled ? <Pause size={11} /> : <Play size={11} />}
                                                            </button>
                                                        </Tooltip>
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    </td>
                                    <td className={`${TD} tabular-nums`}>{formatCount(o.jobCount)}</td>
                                    <td className={TD}>
                                        <div className="flex flex-col gap-1">
                                            {o.status === "suspended" ? (
                                                <Tooltip label={o.statusReason?.trim() || "من غير سبب مسجل"}>
                                                    <StatusBadge status={o.status} office />
                                                </Tooltip>
                                            ) : (
                                                <StatusBadge status={o.status} office />
                                            )}
                                        </div>
                                    </td>
                                    <td className={TD}>
                                        <DropdownMenu
                                            ariaLabel={`إجراءات: ${o.name}`}
                                            disabled={busyId === o._id}
                                            items={[
                                                o.status === "suspended"
                                                    ? { key: "unsuspend", label: "إظهار على الموقع", tone: "primary", onSelect: () => run(() => adminUnsuspendTelegramOffice(o._id), o._id) }
                                                    : { key: "suspend", label: "إخفاء من الموقع", tone: "warn", onSelect: () => setPending({ office: o, kind: "suspend" }) },
                                                { key: "logo", label: "تعديل الشعار", tone: "info", onSelect: () => setPhotoEdit({ office: o, kind: "avatar" }) },
                                                { key: "cover", label: "تعديل الغلاف", tone: "info", onSelect: () => setPhotoEdit({ office: o, kind: "cover" }) },
                                                { key: "rename", label: "تعديل الاسم", tone: "info", onSelect: () => { setFormError(null); setEdit(o); setEditName(o.name); } },
                                                { key: "delete", label: "حذف نهائي", tone: "danger", onSelect: () => setPending({ office: o, kind: "delete" }) },
                                            ]}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </TableScroll>
            )}
            {photoEdit && <TelegramOfficePhotoDialog slug={photoEdit.office.slug} name={photoEdit.office.name} kind={photoEdit.kind} onClose={() => setPhotoEdit(null)} onChange={() => {
                const slug = photoEdit.office.slug;
                setPhotoRevision(current => ({ ...current, [slug]: (current[slug] ?? 0) + 1 }));
            }} />}
            <ConfirmDialog
                open={!!pending}
                title={pending?.kind === "delete"
                    ? `حذف "${pending.office.name}" نهائيا؟ هيتمسح معاه ${pending.office.jobCount} وظيفة وقنواته، والسحب من قنواته هيقف.`
                    : `إخفاء "${pending?.office.name}" من الموقع؟ صفحته ووظايفه هيختفوا، والسحب من قنواته هيفضل شغال.`}
                confirmLabel={pending?.kind === "delete" ? "حذف نهائي" : "إخفاء من الموقع"}
                reasonLabel={pending?.kind === "suspend" ? "السبب (اختياري)" : undefined}
                onConfirm={confirm}
                onCancel={() => setPending(null)}
            />
            <Modal open={addOpen} title="إضافة قناة سحب" onClose={() => setAddOpen(false)}>
                <form noValidate onSubmit={submitAdd} className="flex flex-col gap-4">
                    <FloatingInput id="ch-link" label="رابط القناة (t.me/...)" dir="ltr" value={link} onChange={(e) => { setLink(e.target.value); if (fieldErrors.link) setFieldErrors((p) => ({ ...p, link: "" })); }} error={fieldErrors.link} required />
                    <FloatingInput id="ch-name" label="اسم المكتب" value={officeName} onChange={(e) => { setOfficeName(e.target.value); if (fieldErrors.officeName) setFieldErrors((p) => ({ ...p, officeName: "" })); }} error={fieldErrors.officeName} required />
                    <FloatingInput id="ch-lic" label="رقم الترخيص" inputMode="numeric" value={license} onChange={(e) => { setLicense(e.target.value); if (fieldErrors.license) setFieldErrors((p) => ({ ...p, license: "" })); }} error={fieldErrors.license} required />
                    <InfoNote small>القنوات العامة بس (رابط t.me/اسم). لو الترخيص ده ليه مكتب موجود، القناة بتتربط بيه بدل ما يتعمل مكتب جديد.</InfoNote>
                    {formError && <p className="text-sm text-red-500" role="alert">{formError}</p>}
                    <Button type="submit" disabled={saving} className="bg-primary text-white font-bold py-3">{saving ? "جاري الإضافة..." : "إضافة"}</Button>
                </form>
            </Modal>
            <Modal open={!!edit} title="تعديل اسم المكتب" onClose={() => setEdit(null)}>
                <form noValidate onSubmit={submitEdit} className="flex flex-col gap-4">
                    <FloatingInput id="ch-edit" label="اسم المكتب" value={editName} onChange={(e) => { setEditName(e.target.value); if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: "" })); }} error={fieldErrors.name} required />
                    <InfoNote small>الاسم القديم بيتحفظ كاسم تاني، وبيتغير على كل وظايف المكتب.</InfoNote>
                    {formError && <p className="text-sm text-red-500" role="alert">{formError}</p>}
                    <Button type="submit" disabled={saving} className="bg-primary text-white font-bold py-3">{saving ? "جاري الحفظ..." : "حفظ"}</Button>
                </form>
            </Modal>
        </section>
    );
}
