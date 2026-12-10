"use client";

import { memo } from "react";
import { Briefcase, ChevronDown, MapPin } from "lucide-react";
import VerifiedTick from "@/components/VerifiedTick";
import Checkbox from "@/components/Checkbox";
import type { AdminJob } from "@/services/officeDashboardService";
import { ActionButtons, FOCUS_RING, StatusBadge, formatDate, jobActions, type ActionDef } from "./adminShared";

interface RowProps {
    job: AdminJob;
    selected: boolean;
    expanded: boolean;
    busy: boolean;
    onSelect: (id: string, checked: boolean) => void;
    onToggle: (id: string) => void;
    onAction: (id: string, def: ActionDef) => void;
}

const jobTitle = (job: AdminJob) => job.job_info?.job_titles?.[0] || "وظيفة بدون مسمى";
const sourceLabel = (job: AdminJob) => (job.posted_by ? "مكتب على مدار" : job.channel_title || job.source_platform || "مصدر خارجي");
const dateOf = (job: AdminJob) => formatDate(job.published_at || job.created_at);
const showReason = (job: AdminJob) => !!job.approval_reason && (job.approval_status === "rejected" || job.approval_status === "suspended");

function JobDetails({ job, id }: { job: AdminJob; id: string }) {
    const info = job.job_info;
    return (
        <div id={id} className="flex flex-col gap-2 text-xs leading-6 text-text-body">
            {info?.experience && <p><span className="font-bold">الخبرة:</span> {info.experience}</p>}
            {info?.summary && <p className="whitespace-pre-line">{info.summary}</p>}
            {job.company_description && <p className="whitespace-pre-line text-text-muted">{job.company_description}</p>}
            {job.raw_text && (
                <div className="bg-surface-hover rounded-lg p-3">
                    <p className="font-bold mb-1">النص الأصلي</p>
                    <p className="whitespace-pre-wrap break-words text-text-muted">{job.raw_text}</p>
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

function ToggleButton({ id, controls, expanded, subject, onToggle }: { id: string; controls: string; expanded: boolean; subject: string; onToggle: (id: string) => void }) {
    return (
        <button
            type="button"
            aria-expanded={expanded}
            aria-controls={controls}
            aria-label={`${expanded ? "إخفاء" : "عرض"} التفاصيل: ${subject}`}
            onClick={() => onToggle(id)}
            className={`inline-flex items-center gap-1 text-primary text-xs font-bold hover:underline cursor-pointer rounded ${FOCUS_RING}`}
        >
            {expanded ? "إخفاء" : "تفاصيل"}
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
    );
}

const JobRow = memo(function JobRow({ job, selected, expanded, busy, onSelect, onToggle, onAction }: RowProps) {
    const id = job._id;
    const title = jobTitle(job);
    const pending = job.approval_status === "pending";
    const detailsId = `job-details-${id}`;
    return (
        <>
            <tr className={`border-t border-border align-top ${expanded ? "bg-primary-tint/50" : "hover:bg-surface"}`}>
                <td className="px-3 py-3 w-12">
                    {pending && (
                        <Checkbox checked={selected} onChange={(e) => onSelect(id, e.target.checked)} aria-label={`تحديد: ${title}`} />
                    )}
                </td>
                <th scope="row" className="px-3 py-3 text-start font-bold text-text-main text-sm">{title}</th>
                <td className="px-3 py-3 text-sm text-text-body">
                    <span className="inline-flex items-center gap-2 flex-wrap">
                        {job.company_name}
                        {job.office_verified === true && <VerifiedTick />}
                    </span>
                    {job.license_number && <span className="block text-text-muted text-xs">ترخيص {job.license_number}</span>}
                </td>
                <td className="px-3 py-3 text-sm text-text-body">{job.job_info?.location}</td>
                <td className="px-3 py-3 text-sm text-text-body whitespace-nowrap">{job.job_info?.salary}</td>
                <td className="px-3 py-3 text-xs text-text-muted">{sourceLabel(job)}</td>
                <td className="px-3 py-3 text-xs text-text-muted whitespace-nowrap">{dateOf(job)}</td>
                <td className="px-3 py-3">
                    <div className="flex flex-col gap-1">
                        <StatusBadge status={job.approval_status} job />
                        {showReason(job) && <span className="text-red-500 text-xs">السبب: {job.approval_reason}</span>}
                    </div>
                </td>
                <td className="px-3 py-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        <ActionButtons id={id} subject={title} actions={jobActions(job.approval_status)} busy={busy} onAction={onAction} />
                        <ToggleButton id={id} controls={detailsId} expanded={expanded} subject={title} onToggle={onToggle} />
                    </div>
                </td>
            </tr>
            {expanded && (
                <tr className="bg-primary-tint/50">
                    <td />
                    <td colSpan={8} className="px-3 pb-4 pt-1">
                        <JobDetails job={job} id={detailsId} />
                    </td>
                </tr>
            )}
        </>
    );
});

const JobCard = memo(function JobCard({ job, selected, expanded, busy, onSelect, onToggle, onAction }: RowProps) {
    const id = job._id;
    const title = jobTitle(job);
    const pending = job.approval_status === "pending";
    const detailsId = `job-card-details-${id}`;
    const chips = [job.job_info?.location, job.job_info?.salary, sourceLabel(job), dateOf(job)].filter(Boolean) as string[];
    return (
        <li className="bg-white border border-border rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start gap-3">
                {pending ? (
                    <div className="mt-2.5">
                        <Checkbox checked={selected} onChange={(e) => onSelect(id, e.target.checked)} aria-label={`تحديد: ${title}`} />
                    </div>
                ) : null}
                <div className="w-10 h-10 rounded-full bg-primary-tint text-primary flex items-center justify-center shrink-0">
                    <Briefcase className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <h3 className="font-bold text-text-main text-sm">{title}</h3>
                    <p className="text-text-body text-xs flex items-center gap-2 flex-wrap">
                        {job.company_name}
                        {job.office_verified === true && <VerifiedTick />}
                        {job.license_number ? <span className="text-text-muted">· ترخيص {job.license_number}</span> : null}
                    </p>
                </div>
                <StatusBadge status={job.approval_status} job />
            </div>
            <ul className="flex flex-wrap gap-1.5">
                {chips.map((c, i) => (
                    <li key={i} className="inline-flex items-center gap-1 bg-primary-tint text-primary rounded-full px-2.5 py-0.5 text-xs">
                        {i === 0 && <MapPin className="w-3 h-3" aria-hidden="true" />}
                        {c}
                    </li>
                ))}
            </ul>
            {showReason(job) && <p className="text-red-500 text-xs">السبب: {job.approval_reason}</p>}
            {expanded ? (
                <JobDetails job={job} id={detailsId} />
            ) : (
                job.job_info?.summary && <p className="text-text-muted text-xs leading-6 line-clamp-2">{job.job_info.summary}</p>
            )}
            <div className="flex items-center gap-2 flex-wrap">
                <ActionButtons id={id} subject={title} actions={jobActions(job.approval_status)} busy={busy} onAction={onAction} />
                <span className="ms-auto">
                    <ToggleButton id={id} controls={detailsId} expanded={expanded} subject={title} onToggle={onToggle} />
                </span>
            </div>
        </li>
    );
});

interface ListProps {
    jobs: AdminJob[];
    emptyMessage: string;
    selectedIds: ReadonlySet<string>;
    expandedIds: ReadonlySet<string>;
    actingId: string | null;
    onSelect: (id: string, checked: boolean) => void;
    onSelectAll: (checked: boolean) => void;
    onToggle: (id: string) => void;
    onAction: (id: string, def: ActionDef) => void;
}

const TH = "px-3 py-3 text-start text-xs font-bold text-text-muted bg-surface-hover sticky top-0 z-10";

export default function JobsList({ jobs, emptyMessage, selectedIds, expandedIds, actingId, onSelect, onSelectAll, onToggle, onAction }: ListProps) {
    const pendingIds = jobs.filter((j) => j.approval_status === "pending").map((j) => j._id);
    const selectedPending = pendingIds.filter((id) => selectedIds.has(id)).length;
    const allChecked: boolean | "indeterminate" =
        pendingIds.length > 0 && selectedPending === pendingIds.length ? true : selectedPending > 0 ? "indeterminate" : false;
    const rowProps = (job: AdminJob) => ({
        job,
        selected: selectedIds.has(job._id),
        expanded: expandedIds.has(job._id),
        busy: actingId === job._id,
        onSelect,
        onToggle,
        onAction,
    });
    return (
        <>
            <div className="hidden md:block border border-border rounded-2xl bg-white max-h-[75vh] overflow-auto">
                <table className="w-full min-w-[960px] border-collapse">
                    <caption className="sr-only">جدول الوظائف: المسمى والشركة والمدينة والراتب والمصدر والتاريخ والحالة والإجراءات</caption>
                    <thead>
                        <tr>
                            <th scope="col" className={`${TH} w-12`}>
                                {pendingIds.length > 0 && (
                                    <Checkbox
                                        checked={allChecked}
                                        onChange={(e) => onSelectAll(e.target.checked)}
                                        aria-label="تحديد كل الوظائف المعلّقة في الصفحة"
                                    />
                                )}
                            </th>
                            <th scope="col" className={TH}>المسمى</th>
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
                        {jobs.length === 0 && (
                            <tr>
                                <td colSpan={9} className="px-3 py-8 text-center text-text-muted text-sm">{emptyMessage}</td>
                            </tr>
                        )}
                        {jobs.map((job) => (
                            <JobRow key={job._id} {...rowProps(job)} />
                        ))}
                    </tbody>
                </table>
            </div>
            <ul className="md:hidden flex flex-col gap-3" aria-label="قائمة الوظائف">
                {jobs.length === 0 && (
                    <li className="bg-white border border-border rounded-2xl p-6 text-center text-text-muted text-sm">{emptyMessage}</li>
                )}
                {jobs.map((job) => (
                    <JobCard key={job._id} {...rowProps(job)} />
                ))}
            </ul>
        </>
    );
}
