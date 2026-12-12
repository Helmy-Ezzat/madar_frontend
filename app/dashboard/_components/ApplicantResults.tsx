"use client";

import { useEffect, useState, useRef } from "react";
import { Search } from "lucide-react";
import Button from "@/components/Button";
import { displayDigits } from "@/lib/display-digits";
import { getOfficeJobApplicantsPage, type OfficeApplicantPage } from "@/services/officeDashboardService";
import ApplicantsTable from "./ApplicantsTable";

type Data = OfficeApplicantPage & { total: number };
const batch = 25;
const chip = "min-h-11 rounded-lg border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary";

export default function ApplicantResults({ jobId, showJob = false }: { jobId: string; showJob?: boolean }) {
    const [input, setInput] = useState("");
    const [search, setSearch] = useState("");
    const [cv, setCv] = useState(false);
    const [retry, setRetry] = useState(0);
    const [result, setResult] = useState<{ key: string; data?: Data; error?: true } | null>(null);
    const [more, setMore] = useState<{ key: string; loading: boolean; error?: true } | null>(null);
    const append = useRef<AbortController | null>(null);
    const key = JSON.stringify([jobId, search, cv, retry]);
    const data = result?.key === key ? result.data : undefined;
    const failed = result?.key === key && result.error;
    const waitingForSearch = input.trim() !== search;

    useEffect(() => {
        const id = window.setTimeout(() => setSearch(input.trim()), 300);
        return () => window.clearTimeout(id);
    }, [input]);

    useEffect(() => {
        const controller = new AbortController();
        getOfficeJobApplicantsPage(jobId, { q: search, cv, signal: controller.signal })
            .then(page => { if (!controller.signal.aborted) setResult({ key, data: { ...page, total: page.total ?? page.rows.length } }); })
            .catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
        return () => { controller.abort(); append.current?.abort(); append.current = null; };
    }, [jobId, search, cv, key]);

    async function loadMore() {
        if (!data?.nextCursor || append.current || waitingForSearch) return;
        const controller = new AbortController();
        append.current = controller;
        setMore({ key, loading: true });
        try {
            const page = await getOfficeJobApplicantsPage(jobId, { q: search, cv, cursor: data.nextCursor, signal: controller.signal });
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
            <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-text-muted focus-within:outline-2 focus-within:outline-primary">
                <Search aria-hidden="true" size={18} />
                <input type="search" maxLength={100} placeholder="ابحث باسم المتقدم" aria-label="ابحث باسم المتقدم" value={input}
                    onChange={event => setInput(event.target.value)} className="w-full min-w-0 py-2 text-sm text-text-main outline-none" />
            </label>
            <div className="flex gap-2" role="group" aria-label="فلتر السيرة الذاتية">
                <button type="button" aria-pressed={!cv} onClick={() => setCv(false)} className={`${chip} ${!cv ? "border-primary/30 bg-primary-tint text-primary" : "border-border text-text-body"}`}>الكل</button>
                <button type="button" aria-pressed={cv} onClick={() => setCv(true)} className={`${chip} ${cv ? "border-primary/30 bg-primary-tint text-primary" : "border-border text-text-body"}`}>معاه CV</button>
            </div>
            {waitingForSearch || (!data && !failed) ? <p role="status" className="text-sm text-text-muted">جاري تحميل المتقدمين...</p>
                : failed ? <div className="space-y-2" role="alert"><p className="text-sm text-text-body">معرفناش نحمّل المتقدمين.</p><Button type="button" onClick={() => setRetry(n => n + 1)}>حاول تاني</Button></div>
                : data && !data.rows.length ? <p role="status" className="text-sm text-text-muted">{search || cv ? "مفيش نتائج مطابقة للبحث أو الفلتر." : "لسه مفيش متقدمين على الوظيفة دي."}</p>
                : data && <>
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <p role="status" className="font-bold text-text-main">عرض {data.rows.length} من {Math.max(data.rows.length, data.total)} {search || cv ? "نتيجة" : "متقدم"}</p>
                        <span className="text-text-muted">الأحدث الأول</span>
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
