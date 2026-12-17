import Link from 'next/link';
import { ArrowLeft, MapPin } from 'lucide-react';
import { getJobsMapLocations } from '@/services/jobService';
import { mapSaudiCityCounts } from './job-map/saudi-map-counts';
import HomeMapExplorer from './job-map/HomeMapExplorer';

function Shell({ children }: { children: React.ReactNode }) {
    return <section className="border-y border-blue-100 bg-gradient-to-b from-[#eaf3ff] via-[#f4f8ff] to-white px-4 py-12 sm:py-16" aria-labelledby="home-job-map-heading">
        <div className="mx-auto max-w-6xl">
            <header className="mb-6 flex flex-col items-start gap-2 sm:mb-8">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-bold text-primary"><MapPin size={14} aria-hidden /> استكشف حسب المدينة</span>
                <h2 id="home-job-map-heading" className="text-2xl font-black text-slate-900 sm:text-4xl">خريطة وظائف السعودية</h2>
                <p className="max-w-xl text-sm leading-relaxed text-slate-700 sm:text-base">شوف الوظائف في المدن السعودية بنظرة واحدة، واختار مكانك عشان تبدأ البحث.</p>
            </header>
            {children}
        </div>
    </section>;
}

export default async function JobsMapSection() {
    const rows = await getJobsMapLocations();
    const cities = rows ? mapSaudiCityCounts(rows) : [];
    return <Shell>{cities.length ? <HomeMapExplorer cities={cities} /> : <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-700">
        <p className="font-bold">{rows === null ? 'الخريطة مش متاحة دلوقتي' : 'مفيش وظائف على الخريطة دلوقتي'}</p>
        <Link href="/jobs" className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline">تصفح قائمة الوظائف <ArrowLeft size={16} aria-hidden /></Link>
    </div>}</Shell>;
}

export function JobsMapSkeleton() {
    return <Shell><div aria-hidden className="aspect-[1.36] max-w-3xl rounded-2xl bg-blue-100 motion-safe:animate-pulse" /></Shell>;
}
