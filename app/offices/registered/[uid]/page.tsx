import { publicOfficePhotoBase } from "@/lib/office-avatar";
import OfficeFollowButton from "@/app/offices/_components/OfficeFollowButton";
import type { Metadata } from "next";
import { officePageTitle } from "@/lib/office-seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getRegisteredOffice } from "@/services/officeService";
import { getJobs } from "@/services/jobService";
import { JobProvider } from "@/app/jobs/_context/JobContext";
import OfficeJobsGrid from "../../_components/OfficeJobsGrid";
import OfficeProfileHeader from "../../_components/OfficeProfileHeader";
import Pagination from "@/app/jobs/_components/Pagination";
import VerifiedTick from "@/components/VerifiedTick";
import OfficePublicContact from "../../_components/OfficePublicContact";
import BackLink from "@/components/BackLink";

const BASE = "https://madar-jobs.vercel.app";
const PAGE_SIZE = 12;

type Props = {
    params: Promise<{ uid: string }>;
    searchParams: Promise<{ page?: string }>;
};

const pageOf = (raw?: string) => Math.max(1, Math.floor(Number(raw)) || 1);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
    const { uid } = await params;
    const page = pageOf((await searchParams).page);
    const office = await getRegisteredOffice(uid);
    if (!office) return { title: "مكتب غير متاح", robots: { index: false, follow: false } };

    const title = officePageTitle(office.name, office.city);
    const description = `${office.jobCount} وظيفة منشورة من ${office.name}. تصفح أحدث وظائف المكتب وقدّم عليها من مدار.`;
    const url = page > 1 ? `${BASE}/offices/registered/${uid}?page=${page}` : `${BASE}/offices/registered/${uid}`;
    return {
        title: { absolute: title },
        description,
        alternates: { canonical: url },
        openGraph: { title, description, url, type: "website", locale: "ar_EG", siteName: "مدار" },
        twitter: { card: "summary_large_image", title, description },
    };
}

export default async function RegisteredOfficePage({ params, searchParams }: Props) {
    const { uid } = await params;
    const page = pageOf((await searchParams).page);
    const office = await getRegisteredOffice(uid);
    if (!office) notFound();

    const { jobs, metadata } = await getJobs({ postedBy: uid, page, limit: PAGE_SIZE });
    const url = `${BASE}/offices/registered/${uid}`;

    const breadcrumbLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "الرئيسية", item: BASE },
            { "@type": "ListItem", position: 2, name: "الوظائف", item: `${BASE}/jobs` },
            { "@type": "ListItem", position: 3, name: office.name, item: url },
        ],
    };
    const ld = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");

    return (
        <main className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-6">
            <BackLink href="/jobs" />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(breadcrumbLd) }} />

            <OfficeProfileHeader
                publicCover
                photoBase={publicOfficePhotoBase("registered", office.uid)}
                registeredMobile
                name={office.name}
                licenseNumber={office.licenseNumber}
                jobCount={office.jobCount}
                description={office.description}
                city={office.city}
                lastPublishedAt={jobs[0]?.published_at}
                chips={<span className="inline-flex items-center gap-1 rounded-full bg-primary-tint px-2.5 py-0.5 text-xs font-medium text-primary-deep">
                    {office.officeVerified && <VerifiedTick className="size-4" />}
                    {office.officeVerified ? "مكتب موثّق على مدار" : "مكتب مسجّل على مدار"}
                </span>}
            >
                <OfficeFollowButton kind="registered" officeKey={office.uid} />
            </OfficeProfileHeader>
            <OfficePublicContact {...office} />

            <section aria-labelledby="office-jobs-heading">
                <h2 id="office-jobs-heading" className="mb-4 text-xl font-bold text-text-main md:text-2xl">وظائف المكتب</h2>
                {jobs.length === 0 ? (
                    <p className="text-center text-slate-500 py-10">مفيش وظائف منشورة لسه</p>
                ) : (
                    <Suspense>
                        <JobProvider>
                            <OfficeJobsGrid jobs={jobs} />
                        </JobProvider>
                    </Suspense>
                )}
            </section>

            <Suspense>
                <Pagination metadata={metadata} />
            </Suspense>
        </main>
    );
}
