"use client";
// Compact job card for the office profile grid: same design tokens and
// building blocks as JobCard, laid out vertically for a narrow column.
import { memo, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MapPin, Wallet } from "lucide-react";
import { Job } from "@/types";
import { fromNow } from "@/lib/date-utils";
import { useJobContext } from "@/app/jobs/_context/JobContext";
import { JobCardTitle } from "@/app/jobs/_components/JobCardTitle";
import SaveJobButton from "@/components/SaveJobButton";

function OfficeJobCard({ job }: { job: Job }) {
    const searchParams = useSearchParams();
    const { activeJobId, setActiveJob } = useJobContext();

    const href = useMemo(() => {
        const query = searchParams.toString();
        return query ? `/jobs/${job._id}?${query}` : `/jobs/${job._id}`;
    }, [job._id, searchParams]);

    const isActive = activeJobId === job._id;
    return (
        <Link href={href} scroll={false} onClick={() => setActiveJob(job)} className="block h-full">
            <article
                className={`
                relative group h-full px-4 py-3 flex flex-col gap-2.5 bg-white
                shadow-sm rounded-2xl transition-all duration-200 cursor-pointer
                hover:shadow-md hover:bg-[#F5F6F7]
                ${isActive ? "bg-[#F5F6F7] shadow-md" : ""}
            `}
            >
                <div className="absolute top-3 end-3 z-20">
                    <SaveJobButton jobId={job._id} />
                </div>
                <div className="flex flex-col gap-2.5 relative z-10 pointer-events-none flex-1">
                    <div className="pe-10">
                        <JobCardTitle titles={job.job_info.job_titles?.map((title: string | { text: string }) =>
                            typeof title === 'object' ? title.text : title
                        )} />
                    </div>
                    <div className="flex items-center gap-1 min-w-0">
                        <Wallet className="w-4 h-4 shrink-0 text-slate-400" />
                        <span className="text-[#828A93] text-xs truncate">{job.job_info.salary}</span>
                    </div>
                    <div className="flex items-center gap-1 min-w-0">
                        <MapPin className="w-4 h-4 shrink-0 text-slate-400" />
                        <span className="text-[#828A93] text-xs truncate">{job.job_info.location}</span>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2">
                        <time dateTime={job.published_at} className="text-xs text-[#27AA40] font-bold">
                            {fromNow(job.published_at)}
                        </time>
                        <span className="inline-flex items-center py-1.5 px-3 bg-primary text-white rounded-lg text-[11px] font-semibold transition-all shadow-sm pointer-events-auto group-hover:bg-primary/90">
                            عرض التفاصيل
                        </span>
                    </div>
                </div>
            </article>
        </Link>
    );
}

export default memo(OfficeJobCard);
