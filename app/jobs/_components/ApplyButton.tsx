"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getAppliedState } from "@/services/officeDashboardService";
import { isOwnOfficeJob } from "@/lib/job-application-owner";

export default function ApplyButton({ jobId, posterUid }: { jobId: string; posterUid?: string }) {
    const { user, loading } = useAuth();
    const ownJob = isOwnOfficeJob(posterUid, user?.uid);
    const [applied, setApplied] = useState(false);

    useEffect(() => {
        if (!user || ownJob) return;
        getAppliedState(jobId)
            .then((res) => setApplied(!!res.data?.applied))
            .catch(() => {});
    }, [user, jobId, ownJob]);

    if (ownJob) return null;
    if (loading && !user && posterUid && posterUid !== "madar") {
        return <span aria-hidden="true" className="h-8 w-32 rounded-lg bg-icon-bg" />;
    }

    if (applied) {
        return (
            <span className="inline-flex items-center gap-2 py-2 px-3.5 bg-primary-tint text-primary rounded-lg text-xs font-bold">
                قدّمت على الوظيفة دي
            </span>
        );
    }

    return (
        <Link
            href={`/jobs/${jobId}/apply`}
            className="pointer-events-auto inline-flex items-center justify-center gap-2 py-2 px-3.5 bg-primary hover:bg-primary/90 text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
        >
            <FileText aria-hidden="true" className="size-4 shrink-0" />
            قدّم على الوظيفة
        </Link>
    );
}
