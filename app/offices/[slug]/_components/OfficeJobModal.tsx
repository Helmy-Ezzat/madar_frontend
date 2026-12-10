"use client";

import { useEffect } from "react";
import { useJobContext } from "@/app/jobs/_context/JobContext";
import JobDetailsOptimistic from "@/app/jobs/_components/JobDetailsOptimistic";

/** Desktop-only details modal for the office page: same JobDetails content
 *  (header + text) as /jobs, opened over the page instead of navigating. */
export default function OfficeJobModal() {
    const { activeJob, setActiveJob } = useJobContext();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setActiveJob(null); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [setActiveJob]);

    if (!activeJob) return null;
    return (
        <div
            className="fixed inset-0 z-50 hidden lg:flex items-center justify-center bg-black/40 p-6"
            onClick={() => setActiveJob(null)}
            role="dialog"
            aria-modal="true"
            aria-label="تفاصيل الوظيفة"
        >
            <div
                className="bg-white w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-xl flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <JobDetailsOptimistic job={activeJob} onClose={() => setActiveJob(null)} />
            </div>
        </div>
    );
}
