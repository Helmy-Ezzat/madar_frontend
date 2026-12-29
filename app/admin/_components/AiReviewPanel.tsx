"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { displayDigits } from "@/lib/display-digits";
import { EmptyState, FOCUS_RING, ListError, TABLE_ROW, TD, TH, formatDate, formatCount } from "./adminShared";
import { adminListAiReview, type AdminAiReviewKind, type AdminAiReviewRow } from "@/services/officeDashboardService";

const KINDS: { kind: AdminAiReviewKind; label: string; help: string }[] = [
    { kind: "failed", label: "فشل التحليل", help: "المحلل الآلي ما قدرش يقرا الإعلان. بيتعاد تلقائيًا كل ساعة، وبعد ٥ محاولات بيستنى هنا لحد ما حد يبص عليه." },
    { kind: "flagged", label: "مخرج مش مطابق", help: "الملخص الآلي فيه رقم أو لينك مش موجود في نص الإعلان الأصلي. راجع النص قبل النشر." },
    { kind: "not_job", label: "مش وظيفة", help: "آخر الإعلانات اللي المحلل شافها مش وظيفة. لو فيه وظيفة حقيقية هنا يبقى التصنيف غلط." },
];

const FLAG_LABELS: Record<string, string> = {
    salary_number_not_in_source: "الراتب مش في النص",
    link_not_in_source: "لينك مش في النص",
    phone_not_in_source: "رقم مش في النص",
};

const ERROR_LABELS: Record<string, string> = {
    request_failed: "طلب الموديل فشل",
    empty_response: "رد فاضي من الموديل",
    not_json: "الرد مش JSON",
    not_an_object: "الرد مش كائن",
    is_job_not_boolean: "حقل is_job مش صح",
    job_titles_not_array: "المسميات مش قائمة",
    job_title_not_string: "مسمى مش نص",
    job_titles_empty: "من غير مسميات",
    job_title_too_long: "مسمى طويل جدًا",
    too_many_job_titles: "مسميات أكتر من الحد",
    location_invalid: "الموقع مش نص",
    salary_invalid: "الراتب مش نص",
    experience_invalid: "الخبرة مش نص",
    summary_invalid: "الملخص مش نص",
};

const reasonOf = (row: AdminAiReviewRow): string => {
    const flags = (row.ai_flags ?? []).map((flag) => FLAG_LABELS[flag] ?? flag);
    if (flags.length > 0) return flags.join(" · ");
    if (row.ai_error) return ERROR_LABELS[row.ai_error] ?? row.ai_error;
    return row.ai_status === "not_job" ? "المحلل صنّفه إنه مش وظيفة" : "—";
};

const sourceOf = (row: AdminAiReviewRow): string => row.channel_title || row.channel_username || row.company_name || "مصدر خارجي";

export default function AiReviewPanel() {
    const [open, setOpen] = useState(false);
    const [kind, setKind] = useState<AdminAiReviewKind>("failed");
    const [rows, setRows] = useState<AdminAiReviewRow[]>([]);
    const [counts, setCounts] = useState<{ failed: number; not_job: number; flagged: number } | null>(null);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async (nextKind: AdminAiReviewKind, nextPage: number) => {
        setLoading(true);
        setError("");
        try {
            const result = await adminListAiReview(nextKind, nextPage);
            setRows((current) => (nextPage === 1 ? result.data : [...current, ...result.data]));
            setCounts(result.meta.counts);
            setTotal(result.meta.total);
            setPage(nextPage);
        } catch {
            setError("معرفناش نحمّل قايمة المحلل الآلي.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (open && rows.length === 0 && !loading && !error) void load(kind, 1);
    }, [open, rows.length, loading, error, kind, load]);

    const pick = (nextKind: AdminAiReviewKind) => {
        setKind(nextKind);
        setRows([]);
        setTotal(0);
        void load(nextKind, 1);
    };

    const active = KINDS.find((entry) => entry.kind === kind) ?? KINDS[0];

    return (
        <section className="bg-white border border-border rounded-2xl">
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className={`flex w-full items-center gap-2 px-4 py-3 text-start rounded-2xl hover:bg-surface-hover ${FOCUS_RING}`}
            >
                <AlertTriangle aria-hidden="true" className="size-4 shrink-0 text-primary" />
                <span className="text-sm font-bold text-text-main">إعلانات وقفت عند المحلل الآلي</span>
                <span className="text-xs text-text-muted">فشل تحليل · مخرج مش مطابق · مش وظيفة</span>
                <span className="ms-auto text-text-muted">
                    {open ? <ChevronUp aria-hidden="true" className="size-4" /> : <ChevronDown aria-hidden="true" className="size-4" />}
                </span>
            </button>
            {open && (
                <div className="border-t border-border p-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {KINDS.map((entry) => (
                            <button
                                key={entry.kind}
                                type="button"
                                onClick={() => pick(entry.kind)}
                                aria-pressed={entry.kind === kind}
                                className={`min-h-9 rounded-full border px-3 text-xs font-bold ${FOCUS_RING} ${entry.kind === kind ? "border-primary bg-primary/10 text-primary" : "border-border text-text-body hover:bg-surface-hover"}`}
                            >
                                {entry.label}
                                {counts && <span className="ms-1 text-text-muted">{formatCount(counts[entry.kind])}</span>}
                            </button>
                        ))}
                    </div>
                    <p className="text-xs leading-relaxed text-text-muted">{active.help}</p>
                    {error ? (
                        <ListError message={error} onRetry={() => { setRows([]); void load(kind, 1); }} />
                    ) : loading && rows.length === 0 ? (
                        <p className="text-sm text-text-muted">بيتحمّل…</p>
                    ) : rows.length === 0 ? (
                        <EmptyState>مفيش إعلانات هنا دلوقتي.</EmptyState>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px]">
                                <caption className="sr-only">إعلانات المحلل الآلي: المصدر والسبب والتاريخ والإعلان الأصلي</caption>
                                <thead>
                                    <tr>
                                        <th scope="col" className={TH}>المصدر</th>
                                        <th scope="col" className={TH}>السبب</th>
                                        <th scope="col" className={TH}>التاريخ</th>
                                        <th scope="col" className={TH}>الإعلان</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row) => (
                                        <tr key={row._id} className={TABLE_ROW}>
                                            <td className={TD}>{displayDigits(sourceOf(row))}</td>
                                            <td className={TD}>{displayDigits(reasonOf(row))}</td>
                                            <td className={TD}>{formatDate(row.published_at || row.created_at)}</td>
                                            <td className={TD}>
                                                {row.source_link
                                                    ? <a href={row.source_link} target="_blank" rel="noopener noreferrer" className={`text-primary text-xs font-bold hover:underline ${FOCUS_RING}`}>افتح الإعلان</a>
                                                    : <span className="text-text-muted">—</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {rows.length < total && (
                                <button
                                    type="button"
                                    onClick={() => void load(kind, page + 1)}
                                    disabled={loading}
                                    className={`mt-3 min-h-9 rounded-md border border-border px-3 text-xs font-bold text-text-body hover:bg-surface-hover disabled:opacity-60 ${FOCUS_RING}`}
                                >
                                    {loading ? "بيتحمّل…" : "اعرض المزيد"}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
