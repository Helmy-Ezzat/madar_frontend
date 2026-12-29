"use client";

import OfficeAvatar from "@/components/OfficeAvatar";
import { displayDigits } from "@/lib/display-digits";
import { memo } from "react";
import Modal from "@/components/Modal";
import VerifiedTick from "@/components/VerifiedTick";
import Checkbox from "@/components/Checkbox";
import type { AdminJob } from "@/services/officeDashboardService";
import AiReviewPanel from "./AiReviewPanel";
import { ActionButtons, EmptyState, FOCUS_RING, StatusBadge, TH, STICKY_CELL, STICKY_CELL_OFFSET, TableScroll, TD, TD_META, TABLE_ROW, STICKY_BODY, STICKY_HEADER, StickyLabel, STICKY_HEADER_OFFSET, SELECT_COLUMN, formatDate, jobActions, type ActionDef } from "./adminShared";

interface RowProps {
    job: AdminJob;
    selected: boolean;
    busy: boolean;
    onSelect: (id: string, checked: boolean) => void;
    onOpen: (id: string) => void;
    onAction: (id: string, def: ActionDef, reviewToken?: string) => void;
}

const reviewInfo = (job: AdminJob) => job.review_revision?.info ?? job.job_info;
const jobTitle = (job: AdminJob) => reviewInfo(job)?.job_titles?.[0] || "وظيفة بدون مسمى";
const sourceLabel = (job: AdminJob) => (job.posted_by ? "مكتب على مدار" : job.channel_title || job.source_platform || "مصدر خارجي");
const dateOf = (job: AdminJob) => formatDate(job.published_at || job.created_at);
const showReason = (job: AdminJob) => !!job.approval_reason && (job.approval_status === "rejected" || job.approval_status === "suspended");

function JobDetails({ job, id }: { job: AdminJob; id: string }) {
    const info = reviewInfo(job);
    const text = job.review_revision?.rawText ?? job.raw_text;
    return (
        <div id={id} className="flex flex-col gap-2 text-xs leading-6 text-text-body">
            {job.review_revision && <p className="font-bold">النسخة المعدّلة للمراجعة</p>}
            {info?.experience && <p><span className="font-bold">الخبرة:</span> {displayDigits(info.experience)}</p>}
            {info?.summary && <p className="whitespace-pre-line">{displayDigits(info.summary)}</p>}
            {job.company_description && <p className="whitespace-pre-line text-text-muted">{displayDigits(job.company_description)}</p>}
            {text && (
                <div className="bg-surface-hover rounded-lg p-3">
                    <p className="font-bold mb-1">النص الأصلي</p>
                    <p className="whitespace-pre-wrap break-words text-text-muted">{displayDigits(text)}</p>
                </div>
            )}
            <p className="flex items-center gap-3 flex-wrap">
                {job.source_link && (
                    <a href={job.source_link} target="_blank" rel="noopener noreferrer" className={`text-primary hover:underline ${FOCUS_RING}`}>المصدر الأصلي</a>
                )}
                {job.approval_status === "approved" && (
                    <a href={`/jobs/${job._id}`} target="_blank" rel="noopener noreferrer" className={`text-primary hover:underline ${FOCUS_RING}`}>شوفها على الموقع</a>
                )}
            </p>
        </div>
    );
}

function DetailsButton({ id, subject, onOpen }: { id: string; subject: string; onOpen: (id: string) => void }) {
    return (
        <button
            type="button"
            aria-label={`عرض التفاصيل: ${subject}`}
            onClick={() => onOpen(id)}
            className={`inline-flex items-center gap-1 text-primary text-xs font-bold hover:underline cursor-pointer rounded ${FOCUS_RING}`}
        >
            تفاصيل
        </button>
    );
}

const JobRow = memo(function JobRow({ job, selected, busy, onSelect, onOpen, onAction }: RowProps) {
    const id = job._id;
    const title = jobTitle(job);
    const pending = !job.review_revision && (!job.approval_status || job.approval_status === "pending");
    return (
        <tr className={TABLE_ROW}>
            <td className={`px-3 py-2 md:py-3 ${SELECT_COLUMN} ${STICKY_CELL} bg-white group-hover:bg-surface`}>
                {pending && (
                    <Checkbox checked={selected} onChange={(e) => onSelect(id, e.target.checked)} aria-label={`تحديد: ${title}`} />
                )}
            </td>
            <th scope="row" title={title} className={`${STICKY_BODY} ${STICKY_CELL_OFFSET} sticky-cell-edge`}><StickyLabel>{displayDigits(title)}</StickyLabel></th>
            <td className={TD}>
                <span className="inline-flex items-center gap-2 flex-nowrap md:flex-wrap whitespace-nowrap">
                    <OfficeAvatar name={job.company_name} identity={job.officeAvatar} className="w-6 text-xs" />
                    {displayDigits(job.officeDisplayName ?? job.company_name)}
                    {job.office_verified === true && <VerifiedTick />}
                </span>
                {job.license_number && <span className="block text-text-muted text-xs">ترخيص {displayDigits(job.license_number)}</span>}
            </td>
            <td className={TD}>{reviewInfo(job)?.location || "—"}</td>
            <td className={`${TD} whitespace-nowrap`}><bdi>{displayDigits(reviewInfo(job)?.salary || "—")}</bdi></td>
            <td className={TD_META}>{sourceLabel(job)}</td>
            <td className={`${TD_META} whitespace-nowrap`}>{dateOf(job)}</td>
            <td className={TD}>
                <div className="flex flex-col gap-1">
                    <StatusBadge status={job.review_revision ? "pending" : job.approval_status} job label={job.review_revision ? (job.review_revision.intent === "reopen" ? "إعادة فتح تحت المراجعة" : "تعديل تحت المراجعة") : undefined} />
                    {showReason(job) && <span className="text-red-500 text-xs">السبب: {job.approval_reason}</span>}
                </div>
            </td>
            <td className={TD}>
                <div className="flex items-center gap-2 flex-nowrap md:flex-wrap">
                    <ActionButtons id={id} subject={title} actions={jobActions(job.review_revision ? "pending" : job.approval_status || "pending").map((def) => job.review_revision && def.action === "approve" ? { ...def, label: job.review_revision.intent === "reopen" ? "اعتماد إعادة الفتح" : "اعتماد التعديل" } : def)} busy={busy} onAction={(jobId, def) => onAction(jobId, def, job.review_revision?.token)} />
                    <DetailsButton id={id} subject={title} onOpen={onOpen} />
                </div>
            </td>
        </tr>
    );
});


interface ListProps {
    inFrame?: boolean;
    jobs: AdminJob[];
    emptyMessage: string;
    selectedIds: ReadonlySet<string>;
    detailsId: string | null;
    actingId: string | null;
    onSelect: (id: string, checked: boolean) => void;
    onSelectAll: (checked: boolean) => void;
    onOpenDetails: (id: string) => void;
    onCloseDetails: () => void;
    onAction: (id: string, def: ActionDef, reviewToken?: string) => void;
}

export default function JobsList({ inFrame, jobs, emptyMessage, selectedIds, detailsId, actingId, onSelect, onSelectAll, onOpenDetails, onCloseDetails, onAction }: ListProps) {
    const pendingIds = jobs.filter((j) => !j.review_revision && (!j.approval_status || j.approval_status === "pending")).map((j) => j._id);
    const selectedPending = pendingIds.filter((id) => selectedIds.has(id)).length;
    const allChecked: boolean | "indeterminate" =
        pendingIds.length > 0 && selectedPending === pendingIds.length ? true : selectedPending > 0 ? "indeterminate" : false;
    const rowProps = (job: AdminJob) => ({
        job,
        selected: selectedIds.has(job._id),
        busy: actingId === job._id,
        onSelect,
        onOpen: onOpenDetails,
        onAction,
    });
    const openJob = jobs.find((j) => j._id === detailsId) ?? null;
    if (jobs.length === 0) {
        return (
            <div className="flex flex-col gap-4">
                <EmptyState>{emptyMessage}</EmptyState>
                <AiReviewPanel />
            </div>
        );
    }
    return (
        <>
        <TableScroll inFrame={inFrame} label="جدول الوظائف">
                <table className="w-full min-w-[960px]">
                    <caption className="sr-only">جدول الوظائف: المسمى والشركة والمدينة والراتب والمصدر والتاريخ والحالة والإجراءات</caption>
                    <thead>
                        <tr>
                            <th scope="col" className={`${TH} ${SELECT_COLUMN} ${STICKY_HEADER}`}>
                                {pendingIds.length > 0 && (
                                    <Checkbox
                                        checked={allChecked}
                                        onChange={(e) => onSelectAll(e.target.checked)}
                                        aria-label="تحديد كل الوظائف المعلّقة في الصفحة"
                                    />
                                )}
                            </th>
                            <th scope="col" className={`${TH} ${STICKY_HEADER_OFFSET} sticky-cell-edge`}>المسمى</th>
                            <th scope="col" className={TH}>الشركة / المكتب</th>
                            <th scope="col" className={TH}>المدينة</th>
                            <th scope="col" className={TH}>الراتب</th>
                            <th scope="col" className={TH}>المصدر</th>
                            <th scope="col" className={TH}>التاريخ</th>
                            <th scope="col" className={TH}>الحالة</th>
                            <th scope="col" className={TH}>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        {jobs.map((job) => (
                            <JobRow key={job._id} {...rowProps(job)} />
                        ))}
                    </tbody>
                </table>
            <Modal open={openJob !== null} title={openJob ? jobTitle(openJob) : ""} onClose={onCloseDetails} size="wide">
                {openJob && <JobDetails job={openJob} id={`job-details-${openJob._id}`} />}
            </Modal>
        </TableScroll>
        <div className="mt-4"><AiReviewPanel /></div>
        </>
    );
}
