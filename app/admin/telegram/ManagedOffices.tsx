"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
    adminDeleteTelegramOffice,
    adminListTelegramOffices,
    adminSuspendTelegramOffice,
    adminUnsuspendTelegramOffice,
    type AdminTelegramOffice,
} from "@/services/officeDashboardService";
import { ListError, TH, TableScroll } from "../_components/adminShared";

type Pending = { office: AdminTelegramOffice; kind: "suspend" | "delete" } | null;

/** Offices created from Telegram channels (no login, unclaimed). Same actions as registered offices. */
export default function ManagedOffices() {
    const [offices, setOffices] = useState<AdminTelegramOffice[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [pending, setPending] = useState<Pending>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            setOffices(await adminListTelegramOffices());
        } catch (err) {
            setError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    const run = async (fn: () => Promise<unknown>, id: string) => {
        setBusyId(id);
        try { await fn(); await load(); }
        catch (err) { setError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني"); }
        finally { setBusyId(null); }
    };

    const confirm = (reason?: string) => {
        if (!pending) return;
        const { office, kind } = pending;
        setPending(null);
        run(() => (kind === "delete" ? adminDeleteTelegramOffice(office._id) : adminSuspendTelegramOffice(office._id, reason)), office._id);
    };

    return (
        <section className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-text-main">المكاتب المسجلة من تليجرام</h2>
            {error ? (
                <ListError message={error} onRetry={load} />
            ) : !offices ? (
                <div className="py-6 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : offices.length === 0 ? (
                <p className="text-text-muted text-sm">لسه مفيش مكاتب اتعملت.</p>
            ) : (
                <TableScroll>
                    <table className="w-full min-w-[760px] border-collapse">
                        <caption className="sr-only">مكاتب تليجرام: الاسم والترخيص والوظايف والحالة والإجراءات</caption>
                        <thead>
                            <tr>
                                <th scope="col" className={TH}>المكتب</th>
                                <th scope="col" className={TH}>الترخيص</th>
                                <th scope="col" className={TH}>القنوات</th>
                                <th scope="col" className={TH}>الوظايف</th>
                                <th scope="col" className={TH}>الحالة</th>
                                <th scope="col" className={TH}>إجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {offices.map((o) => (
                                <tr key={o._id} className="align-top hover:bg-surface">
                                    <th scope="row" className="px-3 py-3 text-start font-bold text-text-main text-sm">
                                        <Link href={`/offices/${o.slug}`} className="hover:text-primary hover:underline">{o.name}</Link>
                                        <span className="mt-1 block w-fit rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-text-muted">غير مسجل · مصدره تليجرام</span>
                                    </th>
                                    <td className="px-3 py-3 text-sm text-text-body">{o.licenseNumber}</td>
                                    <td className="px-3 py-3 text-xs text-text-muted" dir="ltr">
                                        {o.channels.map((c) => (
                                            <span key={c.username} className="block text-right">{c.username}{c.enabled ? "" : " (موقوفة)"}</span>
                                        ))}
                                    </td>
                                    <td className="px-3 py-3 text-sm text-text-body">{o.jobCount}</td>
                                    <td className="px-3 py-3 text-sm">
                                        {o.status === "suspended"
                                            ? <span className="text-red-500 font-bold">موقوف{o.statusReason ? ` (${o.statusReason})` : ""}</span>
                                            : <span className="text-green-600 font-bold">شغال</span>}
                                    </td>
                                    <td className="px-3 py-3">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            {o.status === "suspended" ? (
                                                <button type="button" disabled={busyId === o._id} onClick={() => run(() => adminUnsuspendTelegramOffice(o._id), o._id)}
                                                    className="text-xs font-bold text-primary border border-primary/30 rounded-lg px-3 py-1.5 hover:bg-primary-tint disabled:opacity-50 cursor-pointer">
                                                    إعادة تفعيل
                                                </button>
                                            ) : (
                                                <button type="button" disabled={busyId === o._id} onClick={() => setPending({ office: o, kind: "suspend" })}
                                                    className="text-xs font-bold text-amber-600 border border-amber-300 rounded-lg px-3 py-1.5 hover:bg-amber-50 disabled:opacity-50 cursor-pointer">
                                                    إيقاف
                                                </button>
                                            )}
                                            <button type="button" disabled={busyId === o._id} onClick={() => setPending({ office: o, kind: "delete" })}
                                                className="inline-flex items-center gap-1 text-xs font-bold text-red-600 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50 disabled:opacity-50 cursor-pointer">
                                                <Trash2 size={14} /> حذف نهائي
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </TableScroll>
            )}
            <ConfirmDialog
                open={!!pending}
                title={pending?.kind === "delete"
                    ? `حذف "${pending.office.name}" نهائيا؟ هيتمسح معاه ${pending.office.jobCount} وظيفة وقنواته، والسحب من قنواته هيقف.`
                    : `إيقاف "${pending?.office.name}"؟ صفحته ووظايفه هيختفوا من الموقع.`}
                confirmLabel={pending?.kind === "delete" ? "حذف نهائي" : "إيقاف"}
                reasonLabel={pending?.kind === "suspend" ? "السبب (اختياري)" : undefined}
                onConfirm={confirm}
                onCancel={() => setPending(null)}
            />
        </section>
    );
}
