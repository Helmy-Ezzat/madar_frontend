"use client";

import { useParams } from "next/navigation";
import BackOriginLink from "@/components/BackOriginLink";
import BackLink from "@/components/BackLink";
import { useAuth } from "@/contexts/AuthContext";
import ApplicantResults from "../../_components/ApplicantResults";

export default function OfficeApplicantsPage() {
    const params = useParams<{ jobId: string }>();
    const { user, dbUser, loading, dbUserError } = useAuth();
    const valid = /^[a-f0-9]{24}$/i.test(params.jobId);
    const approved = dbUser?.role === "office" && dbUser.officeStatus === "approved";
    return (
        <main className="mx-auto min-h-[60vh] max-w-4xl space-y-3 px-4 py-5 sm:py-8">
            <BackLink href="/dashboard" />
            <h1 className="text-2xl font-bold text-text-main">المتقدمين للوظيفة</h1>
            {loading ? <p role="status" className="text-sm text-text-muted">جاري التحقق من الحساب...</p>
                : !user ? <p className="text-sm text-text-body"><BackOriginLink href="/login" className="font-bold text-primary">سجّل دخولك</BackOriginLink> بحساب المكتب عشان تشوف المتقدمين.</p>
                : dbUserError ? <p role="alert" className="text-sm text-text-muted">معرفناش نتحقق من الحساب. حدّث الصفحة وحاول تاني.</p>
                : !approved ? <p className="text-sm text-text-muted">القائمة متاحة للمكتب المعتمد صاحب الوظيفة.</p>
                : !valid ? <p className="text-sm text-text-muted">الوظيفة مش متاحة.</p>
                : <ApplicantResults key={`${user.uid}:${params.jobId}`} jobId={params.jobId} showJob />}
        </main>
    );
}
