"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus } from "lucide-react";
import DropdownMenu from "@/components/DropdownMenu";
import StatusBadge from "@/components/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import Modal from "@/components/Modal";
import Button from "@/components/Button";
import FloatingInput from "@/components/FloatingInput";
import { adminAddChannel, adminListChannels, adminUpdateChannel, type AdminTelegramChannel } from "@/services/officeDashboardService";
import { ListError, TH, STICKY_CELL, TableScroll } from "../../_components/adminShared";

export default function AdminChannelsPage() {
    const { dbUser, loading } = useAuth();
    const isAdmin = dbUser?.isAdmin === true;
    const [channels, setChannels] = useState<AdminTelegramChannel[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const [addOpen, setAddOpen] = useState(false);
    const [link, setLink] = useState("");
    const [officeName, setOfficeName] = useState("");
    const [license, setLicense] = useState("");
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    const [edit, setEdit] = useState<AdminTelegramChannel | null>(null);
    const [editName, setEditName] = useState("");

    const load = useCallback(async () => {
        setError(null);
        try { setChannels(await adminListChannels()); }
        catch (err) { setError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني"); }
    }, []);
    useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

    if (loading) {
        return <main className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></main>;
    }
    if (!isAdmin) {
        return <main className="min-h-[60vh] flex items-center justify-center px-4"><p className="text-text-main font-bold">الصفحة دي للإدارة بس.</p></main>;
    }

    const toggle = async (c: AdminTelegramChannel) => {
        setBusyId(c._id);
        try { await adminUpdateChannel(c._id, { enabled: !c.enabled }); await load(); }
        catch (err) { setError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني"); }
        finally { setBusyId(null); }
    };

    const submitAdd = async (e: React.FormEvent) => {
        e.preventDefault();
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
        setSaving(true);
        setFormError(null);
        try { await adminUpdateChannel(edit._id, { officeName: editName }); setEdit(null); await load(); }
        catch (err) { setFormError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني"); }
        finally { setSaving(false); }
    };

    return (
        <main className="bg-background min-h-screen pt-10 px-4 pb-10">
            <div className="max-w-5xl mx-auto flex flex-col gap-5">
                <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-2xl font-bold text-text-main me-auto">قنوات السحب</h1>
                    <Link href="/admin/telegram" className="text-primary text-sm font-bold hover:underline">رجوع</Link>
                    <Button onClick={() => { setFormError(null); setAddOpen(true); }} className="bg-primary text-white text-sm font-bold px-4 py-2">
                        <Plus size={16} /> إضافة قناة
                    </Button>
                </div>
                <p className="text-text-muted text-sm">القنوات العامة بس (رابط t.me/اسم). القنوات الخاصة مش مدعومة. الإيقاف بيوقف السحب من القناة وبيحتفظ بوظايفها.</p>
                {notice && <p className="rounded-xl bg-primary-tint text-sm text-text-main p-3" role="status">{notice}</p>}

                {error ? (
                    <ListError message={error} onRetry={load} />
                ) : !channels ? (
                    <div className="py-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : (
                    <TableScroll>
                        <table className="w-full min-w-[680px] table-fixed border-collapse">
                            <caption className="sr-only">قنوات تليجرام: القناة والمكتب والترخيص والوظايف والحالة والإجراءات</caption>
                            <thead>
                                <tr>
                                    <th scope="col" className={`${TH} w-[150px] md:w-[22%] sticky start-0 z-20 sticky-cell-edge`}>القناة</th>
                                    <th scope="col" className={`${TH} w-[170px] md:w-[30%]`}>المكتب</th>
                                    <th scope="col" className={`${TH} w-[90px] md:w-[12%]`}>الترخيص</th>
                                    <th scope="col" className={`${TH} w-[80px] md:w-[10%]`}>الوظايف</th>
                                    <th scope="col" className={`${TH} w-[100px] md:w-[13%]`}>الحالة</th>
                                    <th scope="col" className={`${TH} w-[90px] md:w-[13%]`}>الإجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {channels.map((c) => (
                                    <tr key={c._id} className="group align-top hover:bg-surface">
                                        <th scope="row" title={c.username} className={`px-3 py-2 md:py-3 text-start font-bold text-text-main text-sm ${STICKY_CELL} sticky-cell-edge bg-white group-hover:bg-surface`}>
                                            <span dir="ltr" className="sticky-name block truncate text-right">{c.username}</span>
                                        </th>
                                        <td className="px-3 py-2 md:py-3 text-sm text-text-body break-words">{c.office?.name ?? "—"}</td>
                                        <td className="px-3 py-2 md:py-3 text-sm text-text-body break-words">{c.office?.licenseNumber ?? "—"}</td>
                                        <td className="px-3 py-2 md:py-3 text-sm text-text-body">{c.jobCount}</td>
                                        <td className="px-3 py-2 md:py-3"><StatusBadge status={c.enabled ? "approved" : "suspended"} label={c.enabled ? "شغالة" : "موقوفة"} /></td>
                                        <td className="px-3 py-2 md:py-3">
                                            <DropdownMenu
                                                ariaLabel={`إجراءات: ${c.username}`}
                                                disabled={busyId === c._id}
                                                items={[
                                                    c.enabled
                                                        ? { key: "disable", label: "إيقاف", tone: "warn", onSelect: () => toggle(c) }
                                                        : { key: "enable", label: "تفعيل", tone: "primary", onSelect: () => toggle(c) },
                                                    { key: "rename", label: "تعديل اسم المكتب", tone: "info", onSelect: () => { setFormError(null); setEdit(c); setEditName(c.office?.name ?? ""); } },
                                                ]}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </TableScroll>
                )}
            </div>

            <Modal open={addOpen} title="إضافة قناة سحب" onClose={() => setAddOpen(false)}>
                <form onSubmit={submitAdd} className="flex flex-col gap-4">
                    <FloatingInput id="ch-link" label="رابط القناة (t.me/...)" dir="ltr" value={link} onChange={(e) => setLink(e.target.value)} required />
                    <FloatingInput id="ch-name" label="اسم المكتب" value={officeName} onChange={(e) => setOfficeName(e.target.value)} required />
                    <FloatingInput id="ch-lic" label="رقم الترخيص" inputMode="numeric" value={license} onChange={(e) => setLicense(e.target.value)} required />
                    <p className="text-xs text-text-muted">لو الترخيص ده ليه مكتب موجود، القناة بتتربط بيه بدل ما يتعمل مكتب جديد.</p>
                    {formError && <p className="text-sm text-red-500" role="alert">{formError}</p>}
                    <Button type="submit" disabled={saving} className="bg-primary text-white font-bold py-3">{saving ? "جاري الإضافة..." : "إضافة"}</Button>
                </form>
            </Modal>

            <Modal open={!!edit} title="تعديل اسم المكتب" onClose={() => setEdit(null)}>
                <form onSubmit={submitEdit} className="flex flex-col gap-4">
                    <FloatingInput id="ch-edit" label="اسم المكتب" value={editName} onChange={(e) => setEditName(e.target.value)} required />
                    <p className="text-xs text-text-muted">الاسم القديم بيتحفظ كاسم تاني، وبيتغير على كل وظايف المكتب.</p>
                    {formError && <p className="text-sm text-red-500" role="alert">{formError}</p>}
                    <Button type="submit" disabled={saving} className="bg-primary text-white font-bold py-3">{saving ? "جاري الحفظ..." : "حفظ"}</Button>
                </form>
            </Modal>
        </main>
    );
}
