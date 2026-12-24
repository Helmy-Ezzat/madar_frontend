"use client";

import { Download, Eye, MessageCircle } from "lucide-react";
import DropdownMenu, { type DropdownItem } from "@/components/DropdownMenu";
import CvPreview from "./CvPreview";
import ApplicantAvatar from "./ApplicantAvatar";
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
    hasAvatar?: boolean;
    note: string;
    applicantEmail: string;
    createdAt: string;
}

function ApplicantActions({ jobId, applicant, whatsappHref }: { jobId: string; applicant: Applicant; whatsappHref: string | null }) {
    const [preview, setPreview] = useState(false);
    const [pending, setPending] = useState(false);
    const toast = useToast();
    const items: DropdownItem[] = [];
    if (applicant.hasCv === true) items.push(
        { key: 'view', label: 'عرض الـCV', icon: <Eye size={17} aria-hidden="true" />, onSelect: () => setPreview(true) },
        { key: 'download', label: 'تحميل الـCV', icon: <Download size={17} aria-hidden="true" />, onSelect: () => {
            if (pending) return;
            setPending(true);
            void downloadOfficeApplicationCv(jobId, applicant._id).then(cv => {
                const url = URL.createObjectURL(cv.blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = cv.filename;
                link.click();
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            }).catch(error => toast(error instanceof Error ? error.message : 'معرفناش ننزّل السيرة الذاتية.')).finally(() => setPending(false));
        } },
    );
    if (whatsappHref) items.push({ key: 'whatsapp', label: 'واتساب', icon: <MessageCircle size={17} aria-hidden="true" />, onSelect: () => { window.open(whatsappHref, '_blank', 'noopener,noreferrer'); } });
    return items.length ? <>
        <DropdownMenu items={items} disabled={pending} portal ariaLabel={`إجراءات: ${applicant.name}`} />
        {preview && <CvPreview jobId={jobId} applicationId={applicant._id} applicantName={applicant.name} onClose={() => setPreview(false)} />}
    </> : unavailable;
}

const unavailable = <span className="text-text-muted" aria-label="غير متاح">غير متاح</span>;

export default function ApplicantsTable({ jobId, applicants, showScrollHint }: { jobId: string; applicants: Applicant[]; showScrollHint?: boolean }) {
    return (
        <div className="min-w-0 space-y-2">
            {showScrollHint && <p className="text-xs text-text-muted lg:hidden">مرّر الجدول لعرض باقي الأعمدة والإجراءات.</p>}
        <TableScroll label="جدول المتقدمين، مرّر أفقيًا لعرض باقي الأعمدة">
            <table className="w-full min-w-[700px] table-fixed">
                <caption className="sr-only">المتقدمين للوظيفة</caption>
                <thead>
                    <tr className="border-b border-border">
                        <th scope="col" className={`${TH} ${STICKY_HEADER} sticky-cell-edge w-[125px] sm:w-[17%]`}>الاسم</th>
                        <th scope="col" className={`${TH} w-[130px] sm:w-[17%]`}>رقم التواصل</th>
                        <th scope="col" className={`${TH} w-[170px] sm:w-[23%]`}>الإيميل</th>
                        <th scope="col" className={TH}>الملاحظة</th>
                        <th scope="col" className={`${TH} w-[95px] sm:w-[14%]`}>الإجراءات</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {applicants.map((applicant) => {
                        const whatsappHref = applicant.whatsappContactDeclared === true && /^\+[1-9]\d{5,14}$/.test(applicant.phone)
                            ? `https://wa.me/${applicant.phone.slice(1)}` : null;
                        return (
                            <tr key={applicant._id} className={TABLE_ROW}>
                                <th scope="row" className={`${STICKY_BODY} ${STICKY_CELL} sticky-cell-edge`} title={applicant.name}>
                                    <div className="flex min-w-0 items-center gap-2">
                                        <ApplicantAvatar jobId={jobId} applicationId={applicant._id} hasAvatar={applicant.hasAvatar} />
                                        <StickyLabel>{applicant.name || unavailable}</StickyLabel>
                                    </div>
                                </th>
                                <td className={TD}>{applicant.phone ? <bdi dir="ltr" className="whitespace-nowrap tabular-nums">{displayDigits(applicant.phone)}</bdi> : unavailable}</td>
                                <td className={`${TD} [overflow-wrap:anywhere]`}>{applicant.applicantEmail ? <bdi dir="ltr">{applicant.applicantEmail}</bdi> : unavailable}</td>
                                <td className={`${TD} whitespace-pre-wrap [overflow-wrap:anywhere]`}>{applicant.note ? <bdi>{applicant.note}</bdi> : unavailable}</td>
                                <td className={TD}>
                                    <ApplicantActions jobId={jobId} applicant={applicant} whatsappHref={whatsappHref} />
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
