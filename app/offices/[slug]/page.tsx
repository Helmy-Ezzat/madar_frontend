import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTelegramOffice } from "@/services/officeService";
import { getJobs } from "@/services/jobService";
import { JobProvider } from "@/app/jobs/_context/JobContext";
import JobCard from "@/app/jobs/_components/JobCard";
import UnclaimedOfficeChip from "@/components/UnclaimedOfficeChip";
import { fromNow } from "@/lib/date-utils";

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

    const href = (n: number) => (n > 1 ? `/offices/${slug}?page=${n}` : `/offices/${slug}`);

    return (
        <main className="max-w-6xl mx-auto px-4 py-8 flex flex-col gap-6">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(orgLd) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(breadcrumbLd) }} />
            {jobsLd.map((j, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(j) }} />
            ))}

            <header className="bg-white rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-full bg-primary-tint flex items-center justify-center text-primary text-3xl sm:text-4xl font-bold select-none">
                        {office.name.trim().charAt(0)}
                    </div>
                    <div className="flex flex-col gap-1.5 min-w-0">
                        <h1 className="text-2xl sm:text-3xl font-bold truncate">{office.name}</h1>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[#828A93] text-xs">(ترخيص رقم {office.licenseNumber})</span>
                            {office.claimStatus === "unclaimed" && <UnclaimedOfficeChip />}
                        </div>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm border-t border-slate-100 pt-4">
                    <span className="text-slate-600 font-bold">{office.jobCount} وظيفة منشورة</span>
                    {jobs[0] && (
                        <span className="text-slate-500">
                            آخر نشر: <span className="font-bold text-slate-600">{fromNow(jobs[0].published_at)}</span>
                        </span>
                    )}
                </div>
                {office.description && <p className="text-sm text-slate-600">{office.description}</p>}
                {office.claimStatus === "unclaimed" && (
                    <div className="rounded-xl bg-primary-tint p-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm text-slate-700">الصفحة دي اتعملت من قناة المكتب على تليجرام. ده مكتبك؟</span>
                        <Link href="/register" className="inline-flex items-center py-2 px-3.5 bg-primary text-white rounded-lg text-xs font-semibold">
                            سجل مكتبك
                        </Link>
                    </div>
                )}
            </header>

            <section aria-label={`وظائف ${office.name}`}>
                {jobs.length === 0 ? (
                    <p className="text-center text-slate-500 py-10">مفيش وظائف منشورة لسه</p>
                ) : (
                    <Suspense>
                        <JobProvider>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                {jobs.map((job) => (
                                    <JobCard key={job._id} job={job} compact />
                                ))}
                            </div>
                        </JobProvider>
                    </Suspense>
                )}
            </section>

            {metadata.total_pages > 1 && (
                <nav aria-label="التنقل بين الصفحات" className="flex items-center justify-between gap-3 text-sm">
                    {metadata.has_next_page ? (
                        <Link href={href(page + 1)} className="inline-flex items-center gap-1 text-primary font-semibold">
                            <ChevronRight size={16} /> التالي
                        </Link>
                    ) : <span />}
                    <span className="text-slate-500">صفحة {page} من {metadata.total_pages}</span>
                    {page > 1 ? (
                        <Link href={href(page - 1)} className="inline-flex items-center gap-1 text-primary font-semibold">
                            السابق <ChevronLeft size={16} />
                        </Link>
                    ) : <span />}
                </nav>
            )}
        </main>
    );
}
