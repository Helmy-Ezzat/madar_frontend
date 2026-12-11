"use client";

import { useEffect, useState } from "react";
import { Job } from "@/types";
import { getJobById } from "@/services/jobService";
import { useJobContext } from "@/app/jobs/_context/JobContext";
import JobDetailsOptimistic from "@/app/jobs/_components/JobDetailsOptimistic";

/** Desktop-only details modal for the office page: same JobDetails content
 *  (header + text) as /jobs, opened over the page instead of navigating.
 *  The card's list payload can lack raw_text, so the full job is fetched
 *  on every open so a card snapshot cannot decide application availability. */
export default function OfficeJobModal() {
    const { activeJob, setActiveJob } = useJobContext();
    if (!activeJob) return null;
    return <OpenOfficeJobModal key={activeJob._id} activeJob={activeJob} onClose={() => setActiveJob(null)} />;
}

function OpenOfficeJobModal({ activeJob, onClose }: { activeJob: Job; onClose: () => void }) {
    const [detail, setDetail] = useState<{ snapshot: Job; job: Job | null } | null>(null);

    useEffect(() => {
        let cancelled = false;
        const snapshot = activeJob;
        const receive = (job: Job | null) => { if (!cancelled) setDetail({ snapshot, job }); };
        getJobById(snapshot._id).then(receive).catch(() => receive(null));
        return () => { cancelled = true; };
    }, [activeJob]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const current = detail?.snapshot === activeJob ? detail : null;
    return (
        <div
            className="fixed inset-0 z-50 hidden lg:flex items-center justify-center bg-black/40 p-6"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="تفاصيل الوظيفة"
        >
            <div
                className="bg-white w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-xl flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <JobDetailsOptimistic
                    job={current?.job ?? activeJob}
                    onClose={onClose}
                    statusCheck={current?.job ? "current" : current ? "unavailable" : "checking"}
                />
            </div>
        </div>
    );
}
