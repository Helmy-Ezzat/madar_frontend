"use client";

import { Job } from "@/types";
import JobAdBody from "./JobAdBody";
import JobDetailsHeader from "./JobDetailsHeader";

/**
 * Instant details content rendered from the clicked card's data while the
 * server-rendered JobDetails streams in. Renders inside JobDetailsFrame,
 * which stays mounted through the swap, so the panel opens with real
 * content and never flashes or re-animates.
 */
export default function JobDetailsOptimistic({ job, onClose }: { job: Job; onClose?: () => void }) {
    return (
        <>
            <JobDetailsHeader job={job} onClose={onClose} />
            <JobAdBody text={job.raw_text} loading={!job.raw_text} />
        </>
    );
}
