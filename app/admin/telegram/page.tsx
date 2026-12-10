"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { adminTelegramPreview, type TelegramPlan } from "@/services/officeDashboardService";
import { ListError, TH, STICKY_CELL, TableScroll } from "../_components/adminShared";
import ManagedOffices from "./ManagedOffices";

export default function AdminTelegramPage() {
    const { dbUser, loading } = useAuth();
    const isAdmin = dbUser?.isAdmin === true;
    const [plan, setPlan] = useState<TelegramPlan | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            setPlan(await adminTelegramPreview());
        } catch (err) {
            setError(err instanceof Error ? err.message : "حصل خطأ، حاول تاني");
        }
    }, []);

    useEffect(() => {
        if (isAdmin) load();
    }, [isAdmin, load]);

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

    return (
        <main className="bg-background min-h-screen pt-10 px-4 pb-10">
            <div className="max-w-6xl mx-auto flex flex-col gap-6">
                <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-2xl font-bold text-text-main me-auto">مكاتب تليجرام</h1>
                    <Link href="/admin/telegram/channels" className="text-primary text-sm font-bold hover:underline">إدارة القنوات</Link>
                    <Link href="/admin" className="text-primary text-sm font-bold hover:underline">رجوع للإدارة</Link>
                </div>
                <ManagedOffices />
                <h2 className="text-lg font-bold text-text-main">المعاينة (خطة السحب)</h2>
                <p className="text-text-muted text-sm">معاينة للقراءة بس: دي المكاتب اللي هتتعمل من القنوات الموجودة. مفيش حاجة اتكتبت.</p>

                {error ? (
                    <ListError message={error} onRetry={load} />
                ) : !plan ? (
                    <div className="py-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {[
                                ["مكاتب", plan.summary.offices],
                                ["قنوات", plan.summary.channels],
                                ["وظايف مشمولة", plan.summary.jobsCovered],
                                ["حالات للمراجعة", plan.summary.conflicts],
                            ].map(([label, value]) => (
                                <div key={label as string} className="bg-white border border-border rounded-2xl p-4">
                                    <p className="text-text-muted text-xs">{label}</p>
                                    <p className="text-text-main text-2xl font-bold">{value}</p>
                                </div>
                            ))}
                        </div>

                        <TableScroll>
                            <table className="w-full min-w-[720px] table-fixed border-collapse">
                                <caption className="sr-only">المكاتب اللي هتتعمل من قنوات تليجرام</caption>
                                <thead>
                                    <tr>
                                        <th scope="col" className={`${TH} w-[130px] md:w-[26%] sticky start-0 z-20 sticky-cell-edge`}>المكتب</th>
                                        <th scope="col" className={TH}>الترخيص</th>
                                        <th scope="col" className={TH}>القنوات</th>
                                        <th scope="col" className={TH}>الوظايف</th>
                                        <th scope="col" className={TH}>هتتغير تسميتها</th>
                                        <th scope="col" className={TH}>موجود</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {plan.offices.map((o) => (
                                        <tr key={o.licenseNumber} className="group align-top hover:bg-surface">
                                            <th scope="row" title={o.name} className={`px-3 py-2 md:py-3 text-start font-bold text-text-main text-sm ${STICKY_CELL} sticky-cell-edge bg-white group-hover:bg-surface`}>
                                                <span className="sticky-name block min-w-0">{o.name}</span>
                                                <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-text-muted">غير مسجل · مصدره تليجرام</span>
                                                {o.aliases.length > 0 && <span className="block text-text-muted text-xs font-normal">يشمل: {o.aliases.join("، ")}</span>}
                                            </th>
                                            <td className="px-3 py-2 md:py-3 text-sm text-text-body">{o.licenseNumber}</td>
                                            <td className="px-3 py-2 md:py-3 text-xs text-text-muted" dir="ltr">
                                                {o.channels.map((c) => (
                                                    <span key={c.username} className="block text-right">{c.username} ({c.jobs})</span>
                                                ))}
                                            </td>
                                            <td className="px-3 py-2 md:py-3 text-sm text-text-body">{o.totalJobs}</td>
                                            <td className="px-3 py-2 md:py-3 text-sm text-text-body">{o.jobsToRename}</td>
                                            <td className="px-3 py-2 md:py-3 text-sm text-text-body">{o.existsInDb ? "أيوه" : "لا"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </TableScroll>

                        {plan.conflicts.length > 0 && (
                            <section className="bg-white border border-red-200 rounded-2xl p-4 flex flex-col gap-2">
                                <h2 className="font-bold text-text-main">حالات محتاجة مراجعة (مفيش ربط تلقائي)</h2>
                                {plan.conflicts.map((c, i) => (
                                    <p key={i} className="text-sm text-text-body">{c.licenseNumber && `ترخيص ${c.licenseNumber}: `}{c.detail}</p>
                                ))}
                            </section>
                        )}
                        {plan.orphanChannelsInJobs.length > 0 && (
                            <section className="bg-white border border-border rounded-2xl p-4 flex flex-col gap-2">
                                <h2 className="font-bold text-text-main">قنوات ليها وظايف بس مش في القايمة</h2>
                                {plan.orphanChannelsInJobs.map((c) => (
                                    <p key={c.channel} className="text-sm text-text-body" dir="ltr">@{c.channel} ({c.jobs})</p>
                                ))}
                            </section>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
