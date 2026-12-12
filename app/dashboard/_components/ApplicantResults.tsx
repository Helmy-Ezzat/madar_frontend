"use client";

import { useEffect, useState, useRef } from "react";
import Button from "@/components/Button";
import { displayDigits } from "@/lib/display-digits";
import { getOfficeJobApplicantsPage, type OfficeApplicantPage } from "@/services/officeDashboardService";
import ApplicantsTable from "./ApplicantsTable";

type Data = OfficeApplicantPage & { total: number };
const batch = 25;
export default function ApplicantResults({ jobId, showJob = false }: { jobId: string; showJob?: boolean }) {
    const [retry, setRetry] = useState(0);
    const [result, setResult] = useState<{ key: string; data?: Data; error?: true } | null>(null);
    const [more, setMore] = useState<{ key: string; loading: boolean; error?: true } | null>(null);
    const append = useRef<AbortController | null>(null);
    const key = JSON.stringify([jobId, retry]);
    const data = result?.key === key ? result.data : undefined;
    const failed = result?.key === key && result.error;

    useEffect(() => {
        const controller = new AbortController();
        getOfficeJobApplicantsPage(jobId, { q: "", cv: false, signal: controller.signal })
            .then(page => { if (!controller.signal.aborted) setResult({ key, data: { ...page, total: page.total ?? page.rows.length } }); })
            .catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
        return () => { controller.abort(); append.current?.abort(); append.current = null; };
    }, [jobId, key]);

    async function loadMore() {
        if (!data?.nextCursor || append.current) return;
        const controller = new AbortController();
        append.current = controller;
        setMore({ key, loading: true });
        try {
            const page = await getOfficeJobApplicantsPage(jobId, { q: "", cv: false, cursor: data.nextCursor, signal: controller.signal });
            if (controller.signal.aborted) return;
            setResult(previous => {
                if (previous?.key !== key || !previous.data) return previous;
                const known = new Set(previous.data.rows.map(row => row._id));
                return { key, data: { ...previous.data, rows: [...previous.data.rows, ...page.rows.filter(row => !known.has(row._id))], nextCursor: page.nextCursor } };
            });
            setMore({ key, loading: false });
        } catch {
            if (!controller.signal.aborted) setMore({ key, loading: false, error: true });
        } finally {
            if (append.current === controller) append.current = null;
        }
    }

    const fetchingMore = more?.key === key && more.loading;
    const moreFailed = more?.key === key && more.error;
    return (
        <section className="min-w-0 space-y-3" aria-label="نتائج المتقدمين">
            {showJob && data && <p className="text-sm text-text-muted">{[data.job.title, data.job.location].filter(Boolean).map(displayDigits).join(" · ")}</p>}
            {(!data && !failed) ? <p role="status" className="text-sm text-text-muted">جاري تحميل المتقدمين...</p>
                : failed ? <div className="space-y-2" role="alert"><p className="text-sm text-text-body">معرفناش نحمّل المتقدمين.</p><Button type="button" onClick={() => setRetry(n => n + 1)}>حاول تاني</Button></div>
                : data && !data.rows.length ? <p role="status" className="text-sm text-text-muted">لسه مفيش متقدمين على الوظيفة دي.</p>
                : data && <>
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <p role="status" className="font-bold text-text-main">عرض {data.rows.length} من {Math.max(data.rows.length, data.total)} متقدم</p>
                    </div>
                    <ApplicantsTable jobId={jobId} applicants={data.rows} />
                    {moreFailed && <p role="alert" className="text-sm text-red-700">معرفناش نحمّل باقي النتائج.</p>}
                    {data.nextCursor && <><button type="button" disabled={fetchingMore} onClick={loadMore}
                        className="w-full min-h-11 rounded-lg border border-primary/40 font-bold text-primary hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60">{fetchingMore ? "جاري التحميل..." : moreFailed ? "حاول تاني" : "عرض المزيد"}</button>
                        <p className="text-center text-xs text-text-muted">{batch} متقدم في كل مرة</p></>}
                </>}
        </section>
    );
}
