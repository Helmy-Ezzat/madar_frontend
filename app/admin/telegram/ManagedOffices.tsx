"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import DropdownMenu from "@/components/DropdownMenu";
import StatusBadge from "@/components/StatusBadge";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
    adminDeleteTelegramOffice,
    adminListTelegramOffices,
    adminSuspendTelegramOffice,
    adminUnsuspendTelegramOffice,
    type AdminTelegramOffice,
} from "@/services/officeDashboardService";
import { ListError, TH, STICKY_CELL, TableScroll } from "../_components/adminShared";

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
                    <table className="w-full min-w-[760px] table-fixed border-collapse">
                        <caption className="sr-only">مكاتب تليجرام: الاسم والترخيص والقنوات والوظايف والحالة والإجراءات</caption>
                        <thead>
                            <tr>
                                <th scope="col" className={`${TH} w-[130px] md:w-[26%] sticky start-0 z-20 sticky-cell-edge`}>المكتب</th>
                                <th scope="col" className={`${TH} w-[90px] md:w-[10%]`}>الترخيص</th>
                                <th scope="col" className={`${TH} w-[170px] md:w-[24%]`}>القنوات</th>
                                <th scope="col" className={`${TH} w-[80px] md:w-[10%]`}>الوظايف</th>
                                <th scope="col" className={`${TH} w-[110px] md:w-[16%]`}>الحالة</th>
                                <th scope="col" className={`${TH} w-[90px] md:w-[14%]`}>الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {offices.map((o) => (
                                <tr key={o._id} className="group align-top hover:bg-surface">
                                    <th scope="row" title={o.name} className={`px-3 py-2 md:py-3 text-start font-bold text-text-main text-sm ${STICKY_CELL} sticky-cell-edge bg-white group-hover:bg-surface`}>
                                        <Link href={`/offices/${o.slug}`} className="sticky-name block min-w-0 hover:text-primary hover:underline">{o.name}</Link>
                                        <span className="mt-1 block w-fit rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-text-muted">غير مسجل · مصدره تليجرام</span>
                                    </th>
                                    <td className="px-3 py-2 md:py-3 text-sm text-text-body break-words">{o.licenseNumber}</td>
                                    <td className="px-3 py-2 md:py-3 text-xs text-text-muted" dir="ltr">
                                        {o.channels.map((c) => (
                                            <span key={c.username} className="block text-right truncate" title={c.username}>{c.username}{c.enabled ? "" : " (موقوفة)"}</span>
                                        ))}
                                    </td>
                                    <td className="px-3 py-2 md:py-3 text-sm text-text-body">{o.jobCount}</td>
                                    <td className="px-3 py-2 md:py-3">
                                        <div className="flex flex-col gap-1">
                                            <StatusBadge status={o.status} office />
                                            {o.status === "suspended" && o.statusReason && <span className="text-red-500 text-xs">السبب: {o.statusReason}</span>}
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 md:py-3">
                                        <DropdownMenu
                                            ariaLabel={`إجراءات: ${o.name}`}
                                            disabled={busyId === o._id}
                                            items={[
                                                o.status === "suspended"
                                                    ? { key: "unsuspend", label: "إعادة تفعيل", tone: "primary", onSelect: () => run(() => adminUnsuspendTelegramOffice(o._id), o._id) }
                                                    : { key: "suspend", label: "إيقاف", tone: "warn", onSelect: () => setPending({ office: o, kind: "suspend" }) },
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
