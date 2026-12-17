"use client";

import { Job } from "@/types";
import JobCard from "@/app/jobs/_components/JobCard";
import OfficeJobModal from "./OfficeJobModal";

/** Office jobs grid. On desktop (lg+), clicking a card opens the shared
 *  job-details modal over the page (preventDefault stops the Link's
 *  navigation; the card still registers the job in context). On mobile the
 *  normal navigation to /jobs/[id] happens, where the detail can return here. */
export default function OfficeJobsGrid({ jobs }: { jobs: Job[] }) {
    const onCapture = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!window.matchMedia("(min-width: 1024px)").matches) return;
        if ((e.target as HTMLElement).closest("a[href^='/jobs/']")) e.preventDefault();
    };
    return (
        <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3" onClickCapture={onCapture}>
                {jobs.map((job) => (
                    <JobCard key={job._id} job={job} compact />
                ))}
            </div>
            <OfficeJobModal />
        </>
    );
}
