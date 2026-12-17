"use client";

import { displayDigits } from "@/lib/display-digits";
import { Building2 } from "lucide-react";
import { Job } from "@/types";
import { fromNow } from "@/lib/date-utils";
import JobDetailsCloseButton from "./JobDetailsCloseButton";
import ShareJobButton from "@/components/ShareJobButton";
import JobImageButton from "@/components/JobImageButton";
import { jobImageData } from "@/lib/job-image-data";
import SaveJobButton from "@/components/SaveJobButton";
import VerifiedTick from "@/components/VerifiedTick";
import JobSourceChip from "@/components/JobSourceChip";
import { trustJobDisplayName } from "@/lib/trust-job-display-name";
import UnclaimedOfficeChip from "@/components/UnclaimedOfficeChip";
import BackOriginLink from "@/components/BackOriginLink";
import ApplyButton from "./ApplyButton";
import { useAuth } from "@/contexts/AuthContext";
import { isOwnOfficeJob } from "@/lib/job-application-owner";

/**
 * Presentational header of the job details panel. Shared by the
 * server-rendered JobDetails and the instant JobDetailsOptimistic so
 * the swap between them is visually seamless.
 */
export default function JobDetailsHeader({ job, onClose, statusCheck = "current" }: {
    job: Job;
    onClose?: () => void;
    statusCheck?: "current" | "checking" | "unavailable";
}) {
    const { user, loading } = useAuth();
    const sourceOfficeTitle = trustJobDisplayName(job);
    const officeTitle = displayDigits(sourceOfficeTitle ?? job.office?.name ?? job.company_name);
    const ownJob = isOwnOfficeJob(job.posted_by, user?.uid);
    const waitingForOwner = loading && !user && !!job.posted_by && job.posted_by !== "madar";

    // Many source posts bundle several roles in one ad; the primary role
    // leads (wrapped, never under the close button) and the rest read as
    // chips instead of one chopped line.
    const [primaryTitle, ...otherTitles] = job.job_info.job_titles;

    return (
        <header className="flex flex-col gap-5 border-b border-icon-bg pb-5 p-5">
            <div className="flex justify-between items-start gap-3">
                {/* Job Title */}
                <h2 className="text-lg font-bold line-clamp-2 min-w-0">
                    {displayDigits(primaryTitle || "وظيفة شاغرة")}
                </h2>
                {/* Close Button */}
                <div className="shrink-0">
                    <JobDetailsCloseButton onClose={onClose} />
                </div>
            </div>
            {otherTitles.length > 0 && (
                <ul
                    aria-label="وظائف أخرى ضمن نفس الإعلان"
                    className="flex flex-wrap items-center gap-1.5 -mt-2"
                >
                    <li className="text-xs text-[#828A93]">يشمل الإعلان أيضًا:</li>
                    {otherTitles.map((title) => (
                        <li
                            key={title}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary"
                        >
                            {displayDigits(title)}
                        </li>
                    ))}
                </ul>
            )}
            {/* Channel Info */}

            <div className="flex items-center gap-2.5">
                <div className="w-14 aspect-square shrink-0 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                    <Building2 size={24} strokeWidth={1.5} />
                </div>
                <div className="flex flex-col">
                    <div className="flex flex-row items-center gap-1 sm:flex-row">
                        <strong className={`text-base font-bold ${sourceOfficeTitle ? "min-w-0" : "truncate max-w-[240px] sm:max-w-none"}`}>
                            {job.office ? (
                                <BackOriginLink href={`/offices/${job.office.slug}`} className="hover:text-primary hover:underline">
                                    {officeTitle}
                                </BackOriginLink>
                            ) : (
                                officeTitle
                            )}
                        </strong>
                        {job.office_verified && <VerifiedTick className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />}
                    </div>
                    {job.license_number && (
                        <span className="text-[#828A93] text-xs">(ترخيص رقم {displayDigits(job.license_number)})</span>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <JobSourceChip postedBy={job.posted_by} />
                        {job.office?.claimStatus === "unclaimed" && <UnclaimedOfficeChip />}
                    </div>
                </div>
            </div>
            <div className="flex flex-col gap-2.5">
                <time
                    dateTime={job.published_at}
                    className="text-sm text-[#27AA40] font-bold"
                >
                    {fromNow(job.published_at)}
                </time>
                <div className="flex flex-wrap items-center gap-2 empty:hidden">
                    {job.posted_by && (statusCheck === "current" && job.approval_status === "approved" ? (
                        <ApplyButton jobId={job._id} posterUid={job.posted_by} />
                    ) : (
                        <span className="inline-flex items-center gap-2 py-2 px-3.5 bg-slate-100 text-slate-500 rounded-lg text-xs font-bold">
                            {statusCheck === "checking"
                                ? "جاري التحقق من حالة التقديم…"
                                : statusCheck === "current" && job.approval_status === "closed"
                                    ? "انتهى التقديم على الوظيفة دي"
                                    : "التقديم مش متاح حاليًا"}
                        </span>
                    ))}
                    {job.source_link && (
                    <a
                        href={job.source_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pointer-events-auto inline-flex items-center justify-center gap-2 py-2 px-3.5 bg-primary hover:bg-primary/90 text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
                    >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z" />
                    </svg>
                        التقديم من المصدر
                    </a>
                    )}
                    {!ownJob && !waitingForOwner && <SaveJobButton jobId={job._id} variant="labeled" />}
                    <ShareJobButton jobId={job._id} title={primaryTitle} variant="labeled" />
                    <JobImageButton data={jobImageData(job, primaryTitle)} variant="labeled" />
                </div>
            </div>
        </header>
    );
}
