import OfficeAvatar from "@/components/OfficeAvatar";
import { jobOfficeAvatar } from "@/lib/office-avatar";
import { displayDigits } from "@/lib/display-digits";
import ShareJobButton from "@/components/ShareJobButton";
import JobImageButton from "@/components/JobImageButton";
import { jobImageData } from "@/lib/job-image-data";
import VerifiedTick from "@/components/VerifiedTick";
import Link from "next/link";
import BackOriginLink from "@/components/BackOriginLink";
import { getJobs } from "@/services/jobService";
import { fromNow } from "@/lib/date-utils";
import { MapPin, Wallet } from "lucide-react";
import type { Job } from "@/types";
import { JobCardTitle } from "@/app/jobs/_components/JobCardTitle";
import MarkerHighlight from "../MarkerHighlight";
import JobCardChannelLabel from "@/app/jobs/_components/JobCardChannelLabel";
import { trustCardChannelLabel, trustJobDisplayName } from "@/lib/trust-job-display-name";

function jobTitles(job: Job): string[] {
    return (job.job_info?.job_titles ?? []).map((title: string | { text: string }) =>
        typeof title === "object" ? title.text : title
    );
}

export default async function LatestJobs() {
    const { jobs } = await getJobs({ limit: 3 });
    if (!jobs.length) return null;

    return (
        <section className="py-16 px-4 bg-background" aria-labelledby="latest-jobs-heading">
            <div className="max-w-6xl mx-auto">
                <div className="text-center mb-12">
                    <h2 id="latest-jobs-heading" className="text-2xl md:text-4xl font-bold text-text-main mb-4">
                        أحدث الوظائف على <MarkerHighlight>مدار</MarkerHighlight>
                    </h2>
                    <p className="text-text-body text-lg max-w-2xl mx-auto">
                        وظائف جديدة بتتضاف كل يوم من مكاتب الإلحاق المرخصة
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
                    {jobs.map((job) => {
                        const channelLabel = trustCardChannelLabel(trustJobDisplayName(job));
                        const titles = jobTitles(job);
                        return (
                            <article
                                key={job._id}
                                className="relative bg-surface border border-border rounded-2xl p-5 flex flex-col gap-3 shadow-sm hover:shadow-md hover:border-primary transition-all duration-200"
                            >
                                <BackOriginLink
                                    href={`/jobs/${job._id}`}
                                    aria-label={titles[0] ? `عرض تفاصيل ${titles[0]}` : "عرض تفاصيل الوظيفة"}
                                    className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-primary"
                                />
                                <div className="absolute top-3 end-3 z-10 flex items-center gap-1">
                                    <ShareJobButton jobId={job._id} title={titles[0]} />
                                    <JobImageButton data={jobImageData(job, titles[0])} />
                                </div>
                                <div className="pe-24 min-h-9">
                                    <JobCardTitle titles={titles} />
                                </div>

                                <div className="flex items-start gap-2">
                                    <OfficeAvatar name={job.office?.name ?? job.company_name} identity={jobOfficeAvatar(job)} className="w-6 text-xs" />
                                    <div className="flex min-w-0 flex-col">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span className="truncate text-sm font-semibold text-text-main">{job.company_name}</span>
                                            {job.office_verified && <VerifiedTick className="w-4 h-4 shrink-0" />}
                                        </div>
                                        {channelLabel && <JobCardChannelLabel>{channelLabel}</JobCardChannelLabel>}
                                    </div>
                                </div>

                                <div className="flex flex-col gap-1.5 text-sm text-text-muted">
                                    {job.job_info?.location && (
                                        <span className="flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-text-light shrink-0" />
                                            <span className="truncate">{job.job_info.location}</span>
                                        </span>
                                    )}
                                    {job.job_info?.salary && (
                                        <span className="flex items-center gap-2">
                                            <Wallet className="w-4 h-4 text-text-light shrink-0" />
                                            <span className="truncate">{displayDigits(job.job_info.salary)}</span>
                                        </span>
                                    )}
                                </div>

                                <time dateTime={job.published_at} className="text-xs text-[#18752C] font-bold mt-auto">
                                    {fromNow(job.published_at)}
                                </time>
                            </article>
                        );
                    })}
                </div>

                <div className="text-center">
                    <Link
                        href="/jobs"
                        className="inline-flex items-center gap-2 bg-primary text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-primary/90 transition-all hover:shadow-xl"
                    >
                        تصفح كل الوظائف
                        <span aria-hidden="true">←</span>
                    </Link>
                </div>
            </div>
        </section>
    );
}
