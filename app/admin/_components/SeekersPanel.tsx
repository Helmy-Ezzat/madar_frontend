"use client";

import { Suspense, useEffect, useState } from "react";
import Pagination from "@/app/jobs/_components/Pagination";
import { displayDigits } from "@/lib/display-digits";
import { adminListSeekers, type AdminPageMeta, type AdminSeeker } from "@/services/officeDashboardService";
import AdminTableFrame from "./AdminTableFrame";
import AdminListSkeleton from "./AdminListSkeleton";
import { EmptyState, formatCount, formatDate, ListError, STICKY_BODY, STICKY_CELL, STICKY_HEADER, StickyLabel, TABLE_ROW, TableScroll, TD_META, TH } from "./adminShared";

export default function SeekersPanel() {
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [attempt, setAttempt] = useState(0);
    const [result, setResult] = useState<{ key: string; rows: AdminSeeker[]; meta: AdminPageMeta } | { key: string; error: string }>();
    const term = query.trim();
    const key = JSON.stringify([term, page, attempt]);

    useEffect(() => {
        const request = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const { data: rows, meta } = await adminListSeekers(term, page, request.signal);
                if (!request.signal.aborted) setResult({ key, rows, meta });
            } catch (err) {
                if (!request.signal.aborted) setResult({ key, error: err instanceof Error ? err.message : "حصل خطأ، حاول تاني" });
            }
        }, term ? 300 : 0);
        return () => { clearTimeout(timer); request.abort(); };
    }, [term, page, key]);

    const current = result?.key === key ? result : undefined;
    const complete = current && "rows" in current ? current : undefined;
    return <>
        <AdminTableFrame title="الباحثين عن عمل" placeholder="ابحث بالاسم أو الإيميل" query={query}
            onQueryChange={(value) => { setQuery(value.slice(0, 80)); setPage(1); }}>
            {!current ? <AdminListSkeleton /> : "error" in current ? (
                <ListError message={current.error} onRetry={() => setAttempt((n) => n + 1)} />
            ) : current.rows.length === 0 ? (
                <EmptyState>{term ? "مفيش حسابات مطابقة للبحث ده." : "مفيش حسابات باحثين عن عمل مسجّلة لسه."}</EmptyState>
            ) : (
                <TableScroll inFrame label="جدول الباحثين عن عمل">
                    <table className="w-full min-w-[284px] table-fixed">
                        <caption className="sr-only">حسابات الباحثين عن عمل: الاسم والإيميل وتاريخ التسجيل</caption>
                        <thead><tr>
                            <th scope="col" className={`${TH} ${STICKY_HEADER} sticky-cell-edge w-[30%]`}>الاسم</th>
                            <th scope="col" className={`${TH} max-md:px-1.5`}>الإيميل</th>
                            <th scope="col" className={`${TH} w-[27%] max-md:px-1.5 md:w-[20%]`}>تاريخ التسجيل</th>
                        </tr></thead>
                        <tbody>{current.rows.map((seeker) => <tr className={TABLE_ROW} key={seeker._id}>
                            <th scope="row" className={`${STICKY_BODY} ${STICKY_CELL} sticky-cell-edge`} title={seeker.displayName}>
                                <StickyLabel>{displayDigits(seeker.displayName ?? "") || "بدون اسم"}</StickyLabel>
                            </th>
                            <td className={`${TD_META} text-right wrap-anywhere max-md:px-1.5 max-md:text-xs`} dir="ltr">{seeker.email || "غير مسجّل"}</td>
                            <td className={`${TD_META} whitespace-nowrap max-md:px-1.5 max-md:text-[11px]`}>{formatDate(seeker.createdAt)}</td>
                        </tr>)}</tbody>
                    </table>
                </TableScroll>
            )}
            {complete && <p role="status" className="border-t border-border px-3 py-2 text-xs text-text-muted">عدد النتائج: {formatCount(complete.meta.total)}</p>}
        </AdminTableFrame>
        {complete && complete.meta.total > complete.meta.limit && <Suspense fallback={null}>
            <Pagination metadata={{ page: complete.meta.page, limit: complete.meta.limit, total_count: complete.meta.total, total_pages: Math.ceil(complete.meta.total / complete.meta.limit) }}
                onPageChange={setPage} itemLabel="حساب" ariaLabel="التنقل بين صفحات الباحثين عن عمل" />
        </Suspense>}
    </>;
}
