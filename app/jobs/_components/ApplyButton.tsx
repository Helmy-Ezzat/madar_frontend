"use client";

import { useEffect, useState } from "react";
import BackOriginLink from "@/components/BackOriginLink";
import { FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getAppliedState } from "@/services/officeDashboardService";
import { isOwnOfficeJob } from "@/lib/job-application-owner";
import { getApplicationAccountAccess } from "@/lib/job-application-role";

export default function ApplyButton({ jobId, posterUid }: { jobId: string; posterUid?: string }) {
    const { user, dbUser, loading } = useAuth();
    const accountAccess = getApplicationAccountAccess(user?.uid, dbUser);
    const ownJob = isOwnOfficeJob(posterUid, user?.uid);
    const applicationKey = user ? `${user.uid}:${jobId}` : null;
    const [appliedKey, setAppliedKey] = useState<string | null>(null);

    useEffect(() => {
        if (!applicationKey || ownJob) return;
        let current = true;
        getAppliedState(jobId)
            .then((res) => {
                if (current) setAppliedKey(res.data?.applied ? applicationKey : null);
            })
            .catch(() => {});
        return () => { current = false; };
    }, [applicationKey, jobId, ownJob]);

    if (ownJob) return null;
    if (loading) {
        return <span aria-hidden="true" className="h-8 w-32 rounded-lg bg-icon-bg" />;
    }

    if (applicationKey && appliedKey === applicationKey) {
        return (
            <span className="inline-flex items-center gap-2 py-2 px-3.5 bg-primary-tint text-primary rounded-lg text-xs font-bold">
                قدّمت على الوظيفة دي
            </span>
        );
    }

    if (accountAccess !== "jobseeker" && accountAccess !== "guest") return null;

    return (
        <BackOriginLink
            href={`/jobs/${jobId}/apply`}
            className="pointer-events-auto inline-flex items-center justify-center gap-2 py-2 px-3.5 bg-primary hover:bg-primary/90 text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
        >
            <FileText aria-hidden="true" className="size-4 shrink-0" />
            قدّم على الوظيفة
        </BackOriginLink>
    );
}
