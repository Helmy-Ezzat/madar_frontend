import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTelegramOffice } from "@/services/officeService";
import { getJobs } from "@/services/jobService";
import { JobProvider } from "@/app/jobs/_context/JobContext";
import OfficeJobsGrid from "../_components/OfficeJobsGrid";
import OfficeProfileHeader from "../_components/OfficeProfileHeader";
import UnclaimedOfficeChip from "@/components/UnclaimedOfficeChip";
import BackLink from "@/components/BackLink";
import Pagination from "@/app/jobs/_components/Pagination";

const BASE = "https://madar-jobs.vercel.app";
const PAGE_SIZE = 12;

type Props = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ page?: string }>;
};

const pageOf = (raw?: string) => Math.max(1, Math.floor(Number(raw)) || 1);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
    const { slug } = await params;
    const page = pageOf((await searchParams).page);
    const office = await getTelegramOffice(slug);
    if (!office) return { title: "مكتب غير متاح", robots: { index: false, follow: false } };

    const title = `وظائف ${office.name}`;
    const description = `${office.jobCount} وظيفة منشورة من ${office.name} (ترخيص رقم ${office.licenseNumber}). تصفح أحدث وظائف المكتب وقدّم عليها من مدار.`;
    const url = page > 1 ? `${BASE}/offices/${slug}?page=${page}` : `${BASE}/offices/${slug}`;
    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: { title, description, url, type: "website", locale: "ar_EG", siteName: "مدار" },
        twitter: { card: "summary_large_image", title, description },
    };
}

export default async function OfficePage({ params, searchParams }: Props) {
    const { slug } = await params;
    const page = pageOf((await searchParams).page);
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
            <BackLink href="/jobs" label="رجوع للوظائف" />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(orgLd) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(breadcrumbLd) }} />
            {jobsLd.map((j, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(j) }} />
            ))}

            <OfficeProfileHeader
                name={office.name}
                licenseNumber={office.licenseNumber}
                jobCount={office.jobCount}
                lastPublishedAt={jobs[0]?.published_at}
                description={office.description}
                unclaimedMobile={office.claimStatus === "unclaimed"}
                chips={office.claimStatus === "unclaimed" ? <UnclaimedOfficeChip /> : undefined}
            >
                {office.claimStatus === "unclaimed" && (
                    <div className="rounded-xl bg-primary-tint p-3 flex flex-wrap items-center justify-between gap-2 max-sm:flex-col max-sm:items-start max-sm:justify-start">
                        <span className="text-sm text-slate-700 max-sm:hidden">الصفحة دي اتعملت من قناة المكتب على تليجرام. ده مكتبك؟</span>
                        <span className="text-sm text-slate-700 sm:hidden"><strong>ده مكتبك؟</strong> الصفحة دي اتعملت من قناة المكتب على تليجرام.</span>
                        <Link href="/register" className="hidden sm:inline-flex items-center py-2 px-3.5 bg-primary text-white rounded-lg text-xs font-semibold">
                            سجل مكتبك
                        </Link>
                        <Link href="/register?type=office" className="sm:hidden inline-flex min-h-11 items-center px-3.5 bg-primary text-white rounded-lg text-xs font-semibold">
                            سجل مكتبك
                        </Link>
                    </div>
                )}
            </OfficeProfileHeader>

            <section aria-label={`وظائف ${office.name}`}>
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
