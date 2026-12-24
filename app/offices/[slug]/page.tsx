import { publicOfficePhotoBase } from "@/lib/office-avatar";
import OfficeFollowButton from "@/app/offices/_components/OfficeFollowButton";
import type { Metadata } from "next";
import { officePageTitle } from "@/lib/office-seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTelegramOffice } from "@/services/officeService";
import { getJobs } from "@/services/jobService";
import { JobProvider } from "@/app/jobs/_context/JobContext";
import OfficeJobsGrid from "../_components/OfficeJobsGrid";
import OfficeClaimButton from "../_components/OfficeClaimButton";
import Button from "@/components/Button";
import { officeClaimsEnabled, officeClaimsDisabledMessage } from "@/lib/office-claims-enabled";
import OfficePublicContact from "../_components/OfficePublicContact";
import OfficeProfileHeader from "../_components/OfficeProfileHeader";
import UnclaimedOfficeChip from "@/components/UnclaimedOfficeChip";
import BackLink from "@/components/BackLink";
import { TRUST_DISPLAY_TITLES, TRUST_OFFICE_LICENSE, TRUST_OFFICE_SLUG } from "@/lib/trust-job-display-name";
import Pagination from "@/app/jobs/_components/Pagination";

const BASE = "https://madar-jobs.vercel.app";
const PAGE_SIZE = 12;

type Props = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ page?: string; claim?: string }>;
};

const pageOf = (raw?: string) => Math.max(1, Math.floor(Number(raw)) || 1);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
    const { slug } = await params;
    const page = pageOf((await searchParams).page);
    const office = await getTelegramOffice(slug);
    if (!office) return { title: "مكتب غير متاح", robots: { index: false, follow: false } };

    const title = officePageTitle(office.name, office.city);
    const description = `${office.jobCount} وظيفة منشورة من ${office.name} (ترخيص رقم ${office.licenseNumber}). تصفح أحدث وظائف المكتب وقدّم عليها من مدار.`;
    const url = page > 1 ? `${BASE}/offices/${slug}?page=${page}` : `${BASE}/offices/${slug}`;
    return {
        title: { absolute: title },
        description,
        alternates: { canonical: url },
        openGraph: { title, description, url, type: "website", locale: "ar_EG", siteName: "مدار" },
        twitter: { card: "summary_large_image", title, description },
    };
}

export default async function OfficePage({ params, searchParams }: Props) {
    const { slug } = await params;
    const query = await searchParams;
    const page = pageOf(query.page);
    const office = await getTelegramOffice(slug);
    if (!office) notFound();

    const { jobs, metadata } = await getJobs({ office: slug, page, limit: PAGE_SIZE });
    const url = `${BASE}/offices/${slug}`;

    const orgLd = {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: office.name,
        url,
        ...(office.description ? { description: office.description } : {}),
        ...(office.aliases.length ? { alternateName: office.aliases } : {}),
        identifier: office.licenseNumber,
    };
    const breadcrumbLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "الرئيسية", item: BASE },
            { "@type": "ListItem", position: 2, name: "الوظائف", item: `${BASE}/jobs` },
            { "@type": "ListItem", position: 3, name: office.name, item: url },
        ],
    };
    const jobsLd = jobs
        .filter((j) => j.approval_status !== "closed")
        .map((job) => {
            const published = new Date(job.published_at);
            const validThrough = new Date(published);
            validThrough.setMonth(validThrough.getMonth() + 2);
            return {
                "@context": "https://schema.org",
                "@type": "JobPosting",
                title: job.job_info.job_titles?.[0] || "وظيفة شاغرة",
                description: job.raw_text || job.job_info.summary || job.job_info.job_titles?.[0] || "",
                datePosted: published.toISOString(),
                validThrough: validThrough.toISOString(),
                url: `${BASE}/jobs/${job._id}`,
                hiringOrganization: { "@type": "Organization", name: office.name, url },
                jobLocation: {
                    "@type": "Place",
                    address: { "@type": "PostalAddress", addressLocality: job.job_info.location || "السعودية", addressCountry: "SA" },
                },
            };
        });
    const ld = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");

    return (
        <main className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-6">
            <BackLink href="/jobs" />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(orgLd) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(breadcrumbLd) }} />
            {jobsLd.map((j, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(j) }} />
            ))}

            <OfficeProfileHeader
                publicCover
                photoBase={publicOfficePhotoBase("telegram", office.slug)}
                name={office.name}
                subtitle={office.slug === TRUST_OFFICE_SLUG && office.licenseNumber === TRUST_OFFICE_LICENSE ? (
                    <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs leading-relaxed text-slate-600" aria-label="القنوات المتخصصة">
                        <bdi>{TRUST_DISPLAY_TITLES.transfer}</bdi>
                        <bdi>{TRUST_DISPLAY_TITLES.medical}</bdi>
                    </p>
                ) : undefined}
                licenseNumber={office.licenseNumber}
                jobCount={office.jobCount}
                lastPublishedAt={jobs[0]?.published_at}
                description={office.description}
                city={office.city}
                unclaimedMobile={office.claimStatus === "unclaimed"}
                chips={office.claimStatus === "unclaimed" ? <UnclaimedOfficeChip /> : office.ownerUid ? <span className="rounded-full bg-primary-tint px-2.5 py-0.5 text-xs font-medium text-primary-deep">مكتب مسجّل على مدار</span> : undefined}
            >
                <div className="flex flex-wrap items-center gap-2 empty:hidden">
                    <OfficeFollowButton kind="telegram" officeKey={office.slug} />
                    {office.claimStatus === 'unclaimed' && (officeClaimsEnabled ? <OfficeClaimButton slug={office.slug} officeName={office.name} autoOpen={query.claim === '1'} /> : <>
                        <Button disabled variant="info" aria-describedby="office-claims-disabled" className="min-h-11 rounded-full px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:hover:bg-transparent">ده مكتبك؟</Button>
                        <p id="office-claims-disabled" className="text-xs text-text-muted">{officeClaimsDisabledMessage}</p>
                    </>)}
                </div>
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
