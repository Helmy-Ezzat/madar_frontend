'use client';

import OfficeAvatar from "@/components/OfficeAvatar";
import Link from 'next/link';
import { ArrowLeft, X } from 'lucide-react';
import { cityJobsUrl } from './city-jobs-url';
import type { CityJob } from './city-preview';
import type { SaudiCityCount } from './saudi-map-counts';

export type CityPeek = { city: SaudiCityCount; jobs: CityJob[] | null; failed?: boolean; position: { left: number; top: number; width: number; maxHeight: number } };
const format = new Intl.NumberFormat('en-US');

export default function CityJobsPeek({ value, close, hold, release }: { value: CityPeek; close: () => void; hold: () => void; release: () => void }) {
    const { city, jobs, failed, position } = value;
    return <aside data-city-peek style={position} className="absolute z-30 hidden flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-2.5 text-slate-900 shadow-xl lg:flex" aria-label={`أحدث وظائف ${city.name}`} onPointerEnter={hold} onPointerLeave={release} onFocus={hold} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) release(); }}>
        <header className="mb-1.5 flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 pb-2">
            <div><h3 className="text-base font-bold text-slate-900">أحدث وظائف <span className="text-primary">{city.name}</span></h3><p className="text-xs text-slate-600"><bdi>{format.format(city.count)}</bdi> وظيفة</p></div>
            <button type="button" aria-label="إغلاق معاينة المدينة" className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary" onClick={close}><X size={17} aria-hidden /></button>
        </header>
        <div aria-busy={!failed && !jobs} className="min-h-0 overflow-y-auto overscroll-contain">
            {failed ? <p className="px-1 py-2 text-sm text-slate-700">مقدرناش نحمّل المعاينة.</p> : !jobs ? <p className="px-1 py-2 text-sm text-slate-700">جاري تحميل أحدث الوظائف…</p> : !jobs.length ? <p className="px-1 py-2 text-sm text-slate-700">مفيش وظائف مطابقة دلوقتي.</p> : <ul className="space-y-1">
                {jobs.slice(0, 2).map(job => <li key={job.id}><Link href={`/jobs/${encodeURIComponent(job.id)}`} className="group flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-2.5 py-1.5 hover:border-primary hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-primary">
                    <div className="min-w-0 flex-1"><span className="block wrap-anywhere text-sm font-bold leading-snug text-slate-900">{job.title}</span>{job.company && <span className="flex items-center gap-1.5 text-xs text-slate-600"><OfficeAvatar name={job.company} identity={job.officeAvatar} className="w-5 text-[10px]" /><span className="truncate">{job.company}</span></span>}</div><ArrowLeft size={15} aria-hidden className="shrink-0 text-primary" />
                </Link></li>)}
            </ul>}
        </div>
        <Link href={cityJobsUrl(city.name)} className="mt-1.5 flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-2.5 text-center text-sm font-bold text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">عرض كل وظائف {city.name} <ArrowLeft size={15} aria-hidden className="shrink-0" /></Link>
    </aside>;
}
