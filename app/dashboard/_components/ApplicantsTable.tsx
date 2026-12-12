"use client";

import { Download, MessageCircle } from "lucide-react";
import { useState } from "react";
import { STICKY_BODY, STICKY_CELL, STICKY_HEADER, StickyLabel, TABLE_ROW, TD, TH, TableScroll } from "@/components/TableScroll";
import { useToast } from "@/components/Toast";
import { displayDigits } from "@/lib/display-digits";
import { downloadOfficeApplicationCv } from "@/services/officeDashboardService";

export interface Applicant {
    _id: string;
    name: string;
    phone: string;
    whatsappContactDeclared?: boolean;
    hasCv?: boolean;
    note: string;
    applicantEmail: string;
    createdAt: string;
}

function ApplicantCvDownload({ jobId, applicant }: { jobId: string; applicant: Applicant }) {
    const [pending, setPending] = useState(false);
    const showToast = useToast();
    return <button type="button" disabled={pending} aria-label={`تحميل السيرة الذاتية: ${applicant.name}`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-2 text-xs font-medium text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
        onClick={async () => {
            setPending(true);
            try {
                const cv = await downloadOfficeApplicationCv(jobId, applicant._id);
                const url = URL.createObjectURL(cv.blob);
                try {
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = cv.filename;
                    link.click();
                } finally {
                    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                }
            } catch (error) {
                showToast(error instanceof Error ? error.message : "معرفناش ننزّل السيرة الذاتية.");
            } finally {
                setPending(false);
            }
        }}><Download size={17} aria-hidden="true" />{pending ? "جاري التحميل…" : "تحميل CV"}</button>;
}

const unavailable = <span className="text-text-muted" aria-label="غير متاح">غير متاح</span>;

export default function ApplicantsTable({ jobId, applicants }: { jobId: string; applicants: Applicant[] }) {
    return (
        <div className="min-w-0 space-y-2">
            <p className="text-xs text-text-muted lg:hidden">مرّر الجدول لعرض باقي الأعمدة والإجراءات.</p>
        <TableScroll label="جدول المتقدمين، مرّر أفقيًا لعرض باقي الأعمدة">
            <table className="w-full min-w-[798px] table-fixed">
                <caption className="sr-only">المتقدمين للوظيفة</caption>
                <thead>
                    <tr className="border-b border-border">
                        <th scope="col" className={`${TH} ${STICKY_HEADER} sticky-cell-edge w-[125px] sm:w-[17%]`}>الاسم</th>
                        <th scope="col" className={`${TH} w-[130px] sm:w-[17%]`}>رقم التواصل</th>
                        <th scope="col" className={`${TH} w-[170px] sm:w-[23%]`}>الإيميل</th>
                        <th scope="col" className={TH}>الملاحظة</th>
                        <th scope="col" className={`${TH} w-[204px] sm:w-[25%]`}>الإجراءات</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {applicants.map((applicant) => {
                        const whatsappHref = applicant.whatsappContactDeclared === true && /^\+[1-9]\d{5,14}$/.test(applicant.phone)
                            ? `https://wa.me/${applicant.phone.slice(1)}` : null;
                        return (
                            <tr key={applicant._id} className={TABLE_ROW}>
                                <th scope="row" className={`${STICKY_BODY} ${STICKY_CELL} sticky-cell-edge`} title={applicant.name}>
                                    <StickyLabel>{applicant.name || unavailable}</StickyLabel>
                                </th>
                                <td className={TD}>{applicant.phone ? <bdi dir="ltr" className="whitespace-nowrap tabular-nums">{displayDigits(applicant.phone)}</bdi> : unavailable}</td>
                                <td className={`${TD} [overflow-wrap:anywhere]`}>{applicant.applicantEmail ? <bdi dir="ltr">{applicant.applicantEmail}</bdi> : unavailable}</td>
                                <td className={`${TD} whitespace-pre-wrap [overflow-wrap:anywhere]`}>{applicant.note ? <bdi>{applicant.note}</bdi> : unavailable}</td>
                                <td className={TD}>
                                    {whatsappHref || applicant.hasCv === true ? (
                                        <div className="flex flex-wrap gap-1.5">
                                            {whatsappHref && (
                                                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" aria-label={`تواصل على واتساب: ${applicant.name}`}
                                                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-700">
                                                    <MessageCircle size={16} aria-hidden="true" />واتساب
                                                </a>
                                            )}
                                            {applicant.hasCv === true && <ApplicantCvDownload jobId={jobId} applicant={applicant} />}
                                        </div>
                                    ) : unavailable}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </TableScroll>
        </div>
    );
}
