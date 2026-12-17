'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, LayoutList, Map, MapPin, X } from 'lucide-react';
import type { SaudiCityCount } from './saudi-map-counts';
import { cityJobsUrl } from './city-jobs-url';
import type { CityJob } from './city-preview';
import SaudiJobsMap from './SaudiJobsMap';

const format = new Intl.NumberFormat('en-US');
const baseToggle = 'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary';
const linkClass = 'inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-primary';

function CityLinks({ cities, selected, previewId, onSelect }: { cities: SaudiCityCount[]; selected?: string; previewId: string; onSelect: (city: SaudiCityCount, button: HTMLButtonElement) => void }) {
    return <ul className="space-y-1">
        {cities.map(city => <li key={city.id}>
            <button type="button" aria-expanded={selected === city.id} aria-controls={selected === city.id ? previewId : undefined} onClick={event => onSelect(city, event.currentTarget)} className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-transparent px-3 py-2 text-start text-sm font-semibold text-slate-700 hover:border-blue-100 hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-primary aria-expanded:bg-blue-50">
                <span className="flex min-w-0 items-center gap-2"><MapPin size={16} className="shrink-0 text-primary" aria-hidden />{city.name}</span>
                <span className="flex shrink-0 items-center gap-2"><bdi className="rounded-full bg-slate-100 px-2.5 py-1 text-xs tabular-nums text-slate-800 group-hover:bg-white">{format.format(city.count)} <span className="sr-only">وظيفة</span></bdi><ArrowLeft size={14} className="shrink-0 text-slate-500" aria-hidden /></span>
            </button>
        </li>)}
    </ul>;
}

type Preview = { city: SaudiCityCount; jobs: CityJob[] | null; failed?: boolean };

export default function HomeMapExplorer({ cities }: { cities: SaudiCityCount[] }) {
    const [view, setView] = useState<'map' | 'list'>('map');
    const [preview, setPreview] = useState<Preview | null>(null);
    const cityRequest = useRef<AbortController | null>(null);
    const cityTrigger = useRef<HTMLButtonElement | null>(null);
    const previewHeading = useRef<HTMLHeadingElement | null>(null);
    const focusedCity = useRef<string | null>(null);
    const mapId = useId(), listId = useId(), previewId = useId();
    const previewCityId = preview?.city.id;
    useEffect(() => () => { cityRequest.current?.abort(); }, []);
    useEffect(() => {
        if (previewCityId && previewCityId !== focusedCity.current) {
            focusedCity.current = previewCityId;
            previewHeading.current?.focus();
        }
    }, [previewCityId]);

    function close(restoreFocus = true) {
        cityRequest.current?.abort();
        focusedCity.current = null;
        setPreview(null);
        if (restoreFocus) cityTrigger.current?.focus();
    }

    async function select(city: SaudiCityCount, button: HTMLButtonElement) {
        if (preview?.city.id === city.id && !preview.failed) { close(); return; }
        cityTrigger.current = button;
        cityRequest.current?.abort();
        const controller = new AbortController();
        cityRequest.current = controller;
        setPreview({ city, jobs: null });
        const query = new URLSearchParams({ city: city.name });
        try {
            const res = await fetch(`/api/jobs/map?${query}`, { signal: controller.signal });
            if (!res.ok) throw Error('city preview unavailable');
            const result: { jobs: CityJob[] } = await res.json();
            if (!Array.isArray(result.jobs)) throw Error('missing jobs');
            if (!controller.signal.aborted) setPreview({ city, jobs: result.jobs });
        } catch { if (!controller.signal.aborted) setPreview({ city, jobs: null, failed: true }); }
    }
    const listProps = { selected: preview?.city.id, previewId, onSelect: select };
    return <>
        <div className="mx-auto mb-4 flex max-w-sm gap-1 rounded-2xl border border-slate-200 bg-white p-1 lg:hidden" role="group" aria-label="طريقة استكشاف المدن">
            <button type="button" className={`${baseToggle} ${view === 'map' ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100'}`} aria-controls={mapId} aria-pressed={view === 'map'} onClick={() => { close(false); setView('map'); }}><Map size={17} aria-hidden /> الخريطة</button>
            <button type="button" className={`${baseToggle} ${view === 'list' ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100'}`} aria-controls={listId} aria-pressed={view === 'list'} onClick={() => { close(false); setView('list'); }}><LayoutList size={17} aria-hidden /> المدن</button>
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.85fr)_minmax(16rem,1fr)] lg:gap-6">
            <div id={mapId} className={view === 'map' ? '' : 'hidden lg:block'}><SaudiJobsMap cities={cities} {...listProps} /><Link href="/jobs" className={`${linkClass} mt-2 lg:hidden`}>تصفح قائمة الوظائف <ArrowLeft size={16} aria-hidden /></Link></div>
            <div className="min-w-0 space-y-4">
                {preview && <section id={previewId} aria-labelledby={`${previewId}-heading`} className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-5" onKeyDown={event => { if (event.key === 'Escape') close(); }}>
                    <div className="flex items-start justify-between gap-2">
                        <div><p className="text-xs font-bold text-primary">أحدث الوظائف</p><h3 ref={previewHeading} tabIndex={-1} id={`${previewId}-heading`} className="scroll-mt-20 rounded text-xl font-black text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-primary">وظائف {preview.city.name}</h3><p className="mt-1 text-xs text-slate-600"><bdi>{format.format(preview.city.count)}</bdi> وظيفة</p></div>
                        <button type="button" onClick={() => close()} aria-label="إغلاق معاينة المدينة" className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-primary"><X size={19} aria-hidden /></button>
                    </div>
                    <div className="mt-3" aria-live="polite" aria-busy={!preview.failed && !preview.jobs}>
                        {preview.failed ? <p className="text-sm text-slate-700">مقدرناش نحمّل المعاينة. ممكن تفتح قائمة وظائف المدينة.</p> : !preview.jobs ? <p className="text-sm text-slate-600">جاري تحميل أحدث الوظائف…</p> : !preview.jobs.length ? <p className="text-sm text-slate-600">مفيش وظائف مطابقة دلوقتي.</p> : <ul className="divide-y divide-slate-100 border-t border-slate-100">
                            {preview.jobs.map(job => <li key={job.id}><Link href={`/jobs/${encodeURIComponent(job.id)}`} className="group flex min-h-11 items-center justify-between gap-2 rounded-lg py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary"><span className="min-w-0"><span className="line-clamp-2 break-words font-bold text-slate-900 group-hover:text-primary">{job.title}</span>{job.company && <span className="mt-0.5 block break-words text-xs text-slate-600">{job.company}{job.channel ? ` · ${job.channel}` : ''}</span>}</span><ArrowLeft size={15} aria-hidden className="shrink-0 text-primary" /></Link></li>)}
                        </ul>}
                    </div>
                    <Link href={cityJobsUrl(preview.city.name)} className={`${linkClass} mt-2`}>عرض كل وظائف {preview.city.name} <ArrowLeft size={16} aria-hidden /></Link>
                </section>}
                <div id={listId} aria-label="قائمة المدن والوظائف" className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 ${view === 'list' ? '' : 'hidden lg:block'}`}>
                    <div className="mb-3 px-2.5 pt-1.5"><h3 className="text-lg font-bold text-slate-900">المدن الأكثر نشاطًا</h3><p className="mt-1 text-sm text-slate-600">اختار مدينة لمعاينة أحدث الوظائف.</p></div>
                    <CityLinks cities={cities.slice(0, 6)} {...listProps} />
                    {cities.length > 6 && <details className="mt-1"><summary className="min-h-10 cursor-pointer rounded-lg px-2.5 py-2 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary">عرض باقي المدن</summary><CityLinks cities={cities.slice(6)} {...listProps} /></details>}
                    <div className="mt-3 border-t border-slate-100 px-2.5 pt-3"><Link href="/jobs" className={linkClass}>كل الوظائف <ArrowLeft size={16} aria-hidden /></Link><p className="text-xs leading-relaxed text-slate-600">الإعلانات اللي فيها أكتر من مدينة بتظهر ضمن كل مدينة. الإعلانات من غير مدينة محددة موجودة في القائمة العامة.</p></div>
                </div>
            </div>
        </div>
    </>;
}
