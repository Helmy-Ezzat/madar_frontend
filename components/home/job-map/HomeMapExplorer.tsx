'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowLeft, LayoutList, Map, MapPin } from 'lucide-react';
import type { SaudiCityCount } from './saudi-map-counts';
import { cityJobsUrl } from './city-jobs-url';
import SaudiJobsMap from './SaudiJobsMap';

const format = new Intl.NumberFormat('en-US');
const baseToggle = 'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary';

function CityLinks({ cities }: { cities: SaudiCityCount[] }) {
    return <ul className="space-y-1">
        {cities.map(city => <li key={city.id}>
            <Link href={cityJobsUrl(city.name)} className="group flex min-h-11 items-center justify-between gap-2 rounded-xl border border-transparent px-3 py-2 text-sm font-semibold text-slate-700 hover:border-blue-100 hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-primary">
                <span className="flex min-w-0 items-center gap-2"><MapPin size={16} className="shrink-0 text-primary" aria-hidden />{city.name}</span>
                <span className="flex shrink-0 items-center gap-2"><bdi className="rounded-full bg-slate-100 px-2.5 py-1 text-xs tabular-nums text-slate-800 group-hover:bg-white">{format.format(city.count)} <span className="sr-only">وظيفة</span></bdi><ArrowLeft size={14} className="shrink-0 text-slate-500" aria-hidden /></span>
            </Link>
        </li>)}
    </ul>;
}

export default function HomeMapExplorer({ cities }: { cities: SaudiCityCount[] }) {
    const [view, setView] = useState<'map' | 'list'>('map');
    const mapId = useId();
    const listId = useId();
    return <>
        <div className="mx-auto mb-4 flex max-w-sm gap-1 rounded-2xl border border-slate-200 bg-white p-1 lg:hidden" role="group" aria-label="طريقة استكشاف المدن">
            <button type="button" className={`${baseToggle} ${view === 'map' ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100'}`} aria-controls={mapId} aria-pressed={view === 'map'} onClick={() => setView('map')}><Map size={17} aria-hidden /> الخريطة</button>
            <button type="button" className={`${baseToggle} ${view === 'list' ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100'}`} aria-controls={listId} aria-pressed={view === 'list'} onClick={() => setView('list')}><LayoutList size={17} aria-hidden /> المدن</button>
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.85fr)_minmax(16rem,1fr)] lg:gap-6">
            <div id={mapId} className={view === 'map' ? '' : 'hidden lg:block'}><SaudiJobsMap cities={cities} /><Link href="/jobs" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-primary lg:hidden">تصفح القائمة الكاملة <ArrowLeft size={16} aria-hidden /></Link></div>
            <div id={listId} aria-label="قائمة المدن والوظائف" className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 ${view === 'list' ? '' : 'hidden lg:block'}`}>
                <div className="mb-3 px-2.5 pt-1.5">
                    <h3 className="text-lg font-bold text-slate-900">المدن الأكثر نشاطًا</h3>
                    <p className="mt-1 text-sm text-slate-600">دوس على المدينة وشوف الوظائف المتاحة.</p>
                </div>
                <CityLinks cities={cities.slice(0, 6)} />
                {cities.length > 6 && <details className="mt-1"><summary className="min-h-10 cursor-pointer rounded-lg px-2.5 py-2 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary">عرض باقي المدن</summary><CityLinks cities={cities.slice(6)} /></details>}
                <div className="mt-3 border-t border-slate-100 px-2.5 pt-3">
                    <Link href="/jobs" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">كل الوظائف <ArrowLeft size={16} aria-hidden /></Link>
                    <p className="text-xs leading-relaxed text-slate-600">الإعلانات اللي فيها أكتر من مدينة بتظهر ضمن كل مدينة. الإعلانات من غير مدينة محددة موجودة في القائمة العامة.</p>
                </div>
            </div>
        </div>
    </>;
}
