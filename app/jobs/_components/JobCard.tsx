"use client";
import { displayDigits } from "@/lib/display-digits";
import { memo, useMemo } from "react";
import BackOriginLink from "@/components/BackOriginLink";
import { fromNow } from "@/lib/date-utils";
import { Job } from "@/types";
import { useSearchParams } from "next/navigation";
import { Building2, MapPin, Wallet } from "lucide-react";
import { useJobContext } from "../_context/JobContext";
import JobCardChannelLabel from "./JobCardChannelLabel";
import { JobCardTitle } from "./JobCardTitle";
import SaveJobButton from "@/components/SaveJobButton";
import ShareJobButton from "@/components/ShareJobButton";
import JobImageButton from "@/components/JobImageButton";
import { jobImageData } from "@/lib/job-image-data";
import VerifiedTick from "@/components/VerifiedTick";
import JobSourceChip from "@/components/JobSourceChip";
import { trustCardChannelLabel, trustJobDisplayName } from "@/lib/trust-job-display-name";

function JobCard({ job, compact = false }: { job: Job; compact?: boolean }) {
  const searchParams = useSearchParams();
  const { activeJobId, setActiveJob } = useJobContext();

  // Real crawlable link to the job's URL; active filters are carried
  // along so the close button can restore them.
  const href = useMemo(() => {
    const query = searchParams.toString();
    return query ? `/jobs/${job._id}?${query}` : `/jobs/${job._id}`;
  }, [job._id, searchParams]);

  const channelLabel = trustCardChannelLabel(trustJobDisplayName(job));
  const officeTitleClass = channelLabel ? "min-w-0 wrap-anywhere" : "truncate max-w-[240px] sm:max-w-none";
  const isActive = activeJobId === job._id;
  const officeHref = job.office?.slug
    ? `/offices/${job.office.slug}`
    : job.posted_by && job.posted_by !== "madar"
      ? `/offices/registered/${job.posted_by}`
      : null;
  const titles = job.job_info.job_titles?.map((title: string | { text: string }) =>
    typeof title === "object" ? title.text : title
  ) ?? [];
  return (
    <article
      className={`
        relative group ${compact ? "px-4 py-3 h-full" : "px-5 py-2.5"} flex flex-col gap-2.5 bg-white
        shadow-sm rounded-2xl transition-all duration-200 cursor-pointer
        hover:shadow-md hover:bg-[#F5F6F7]
        ${isActive ? "lg:border-r-4 lg:border-r-primary bg-[#F5F6F7] shadow-md" : ""}
      `}
    >
      <BackOriginLink
        href={href}
        scroll={false}
        onClick={() => setActiveJob(job)}
        aria-label={titles[0] ? `عرض تفاصيل ${titles[0]}` : "عرض تفاصيل الوظيفة"}
        className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-primary"
      />
      <div className="absolute top-3 end-3 z-20 flex items-center gap-1">
        <ShareJobButton jobId={job._id} title={titles[0]} />
        <JobImageButton data={jobImageData(job, titles[0])} />
        <SaveJobButton jobId={job._id} />
      </div>
      <div className={`flex flex-col gap-2.5 relative z-10 pointer-events-none ${compact ? "flex-1" : ""}`}>
        <div className="pe-36 min-h-11">
          <JobCardTitle titles={titles} />
        </div>
        <div className="flex items-center gap-1">
          {officeHref ? (
            <BackOriginLink href={officeHref} onClick={(e) => e.stopPropagation()} className="pointer-events-auto shrink-0" aria-label={`صفحة ${job.company_name}`}>
              <div className={`${compact ? "w-10" : "w-14"} aspect-square rounded-full bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100 hover:text-primary hover:border-primary transition-colors`}>
                <Building2 size={compact ? 20 : 24} strokeWidth={1.5} />
              </div>
            </BackOriginLink>
          ) : (
            <div className={`${compact ? "w-10" : "w-14"} aspect-square shrink-0 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100`}>
              <Building2 size={compact ? 20 : 24} strokeWidth={1.5} />
            </div>
          )}
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-row items-center gap-1 sm:flex-row">
              {officeHref ? (
                <BackOriginLink
                  href={officeHref}
                  onClick={(e) => e.stopPropagation()}
                  className={`pointer-events-auto hover:text-primary transition-colors ${officeTitleClass}`}
                >
                  <strong className="text-base font-bold">
                    {job.company_name}
                  </strong>
                </BackOriginLink>
              ) : (
                <strong className={`text-base font-bold ${officeTitleClass}`}>
                  {job.company_name}
                </strong>
              )}
              {job.office_verified && <VerifiedTick className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />}
            </div>
            {channelLabel && <JobCardChannelLabel>{channelLabel}</JobCardChannelLabel>}
            {!compact && job.license_number && (
              <span className="text-[#828A93] text-xs">(ترخيص رقم {job.license_number})</span>
            )}
            {job.posted_by && (
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <JobSourceChip postedBy={job.posted_by} />
              </div>
            )}
          </div>
        </div>
        {!compact && job.job_info.summary && (
          <p className="text-sm text-slate-600 line-clamp-3">
            {displayDigits(typeof job.job_info.summary === 'object'
              ? (job.job_info.summary as unknown as { text: string }).text
              : job.job_info.summary)}
          </p>
        )}
        <div className="flex items-center gap-1">
          <Wallet className="w-4 h-4 text-slate-400" />
          <p className="text-sm text-slate-600 font-bold">الراتب: </p>
          <span className="text-[#828A93] text-xs">{displayDigits(job.job_info.salary)}</span>
        </div>
        <div className="flex items-center gap-1">
          <MapPin className="w-4 h-4 text-slate-400" />
          <p className="text-sm text-slate-600 font-bold">الموقع: </p>
          <span className="text-[#828A93] text-xs">{job.job_info.location}</span>
        </div>
        <div className={`flex items-center justify-between ${compact ? "mt-auto" : ""}`}>
          <time
            dateTime={job.published_at}
            className="text-sm text-[#27AA40] font-bold"
          >
            {fromNow(job.published_at)}
          </time>
          <span
            className="inline-flex items-center gap-2 py-2 px-3.5 bg-primary text-white rounded-lg text-xs font-semibold transition-all shadow-sm group-hover:bg-primary/90"
          >
            <span>عرض التفاصيل</span>
          </span>
        </div>
      </div>
    </article>
  );
};

export default memo(JobCard);
