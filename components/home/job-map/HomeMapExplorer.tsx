'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, LayoutList, Map, MapPin } from 'lucide-react';
import type { SaudiCityCount } from './saudi-map-counts';
import { loadCityJobs } from './city-preview';
import CityJobsPeek from './CityJobsPeek';
import { useCityPeek } from './useCityPeek';
import CityJobsDialog, { type CityPreview } from './CityJobsDialog';
const SaudiJobsMap = dynamic(() => import('./SaudiJobsMap'), { ssr: false, loading: MapPlaceholder });

function MapPlaceholder() {
    return <div aria-hidden="true" className="rounded-2xl border border-slate-800 bg-[#081732]"><div className="h-[99px] min-[460px]:h-[69px]" /><div className="aspect-[1.36] bg-slate-100" /><div className="hidden h-[30px] [@media(any-pointer:coarse)]:block" /><div className="h-[73px] max-[342px]:h-[105px]" /></div>;
}

const format = new Intl.NumberFormat('en-US');
const baseToggle = 'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary';
const linkStyle = 'min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-primary';
const linkClass = `inline-flex ${linkStyle}`;

function CityLinks({ cities, selected, previewId, onSelect }: { cities: SaudiCityCount[]; selected?: string; previewId: string; onSelect: (city: SaudiCityCount, button: HTMLButtonElement) => void }) {
    return <ul className="space-y-1">
        {cities.map(city => <li key={city.id}>
            <button type="button" aria-haspopup="dialog" aria-expanded={selected === city.id} aria-controls={selected === city.id ? previewId : undefined} onClick={event => onSelect(city, event.currentTarget)} className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-transparent px-3 py-2 text-start text-sm font-semibold text-slate-700 hover:border-blue-100 hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-primary aria-expanded:bg-blue-50">
                <span className="flex min-w-0 items-center gap-2"><MapPin size={16} className="shrink-0 text-primary" aria-hidden />{city.name}</span>
                <span className="flex shrink-0 items-center gap-2"><bdi className="rounded-full bg-slate-100 px-2.5 py-1 text-xs tabular-nums text-slate-800 group-hover:bg-white">{format.format(city.count)} <span className="sr-only">وظيفة</span></bdi><ArrowLeft size={14} className="shrink-0 text-slate-500" aria-hidden /></span>
            </button>
        </li>)}
    </ul>;
}

export default function HomeMapExplorer({ cities }: { cities: SaudiCityCount[] }) {
    const [view, setView] = useState<'map' | 'list'>('map');
    const [mapNearViewport, setMapNearViewport] = useState(false);
    const mapHost = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const host = mapHost.current;
        if (!host) return;
        const observer = new IntersectionObserver(entries => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            setMapNearViewport(true);
            observer.disconnect();
        }, { rootMargin: '120px' });
        observer.observe(host);
        return () => observer.disconnect();
    }, []);
    const [preview, setPreview] = useState<CityPreview | null>(null);
    const peek = useCityPeek();
    const cityRequest = useRef<AbortController | null>(null);
    const cityTrigger = useRef<HTMLButtonElement | null>(null);
    const mapId = useId(), listId = useId(), previewId = useId();
    useEffect(() => () => { cityRequest.current?.abort(); }, []);

    function close() {
        cityRequest.current?.abort();
        setPreview(null);
        cityTrigger.current?.focus({ preventScroll: true });
    }

    async function select(city: SaudiCityCount, button: HTMLButtonElement) {
        peek.close();
        const bounds = button.getBoundingClientRect();
        const origin = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
        const disc = button.querySelector<HTMLElement>('[data-city-marker-disc]');
        const diameter = disc?.getBoundingClientRect().width;
        const marker = diameter ? { element: button, diameter } : undefined;
        cityTrigger.current = button;
        cityRequest.current?.abort();
        const controller = new AbortController();
        cityRequest.current = controller;
        setPreview({ city, origin, marker, jobs: null });
        try {
            const jobs = await loadCityJobs(city.name, controller.signal);
            if (!controller.signal.aborted) setPreview({ city, origin, marker, jobs });
        } catch { if (!controller.signal.aborted) setPreview({ city, origin, marker, jobs: null, failed: true }); }
    }
    const listProps = { selected: preview?.city.id, previewId, onSelect: select };
    return <>
        <div className="mx-auto mb-4 flex max-w-sm gap-1 rounded-2xl border border-slate-200 bg-white p-1 lg:hidden" role="group" aria-label="طريقة استكشاف المدن">
            <button type="button" className={`${baseToggle} ${view === 'map' ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100'}`} aria-controls={mapId} aria-pressed={view === 'map'} onClick={() => setView('map')}><Map size={17} aria-hidden /> الخريطة</button>
            <button type="button" className={`${baseToggle} ${view === 'list' ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100'}`} aria-controls={view === 'list' ? listId : undefined} aria-pressed={view === 'list'} onClick={() => setView('list')}><LayoutList size={17} aria-hidden /> المدن</button>
        </div>
        <div className="mx-auto grid gap-3 lg:w-[calc((100%_-_1.5rem)*0.64912)]">
            <div ref={mapHost} id={mapId} className={view === 'map' ? '' : 'hidden lg:block'}>{mapNearViewport ? <SaudiJobsMap cities={cities} {...listProps} onCityEnter={(city, button, pointer) => { if (!preview) peek.enter(city, button, pointer); }} onCityLeave={peek.release} onRegionChange={peek.close} peekCard={peek.value && !preview ? <CityJobsPeek value={peek.value} close={peek.close} hold={peek.hold} release={peek.release} /> : null} /> : <MapPlaceholder />}<Link href="/jobs" className={`${linkClass} mt-2 lg:hidden`}>تصفح قائمة الوظائف <ArrowLeft size={16} aria-hidden /></Link></div>
            <div className={`min-w-0 space-y-4 ${view === 'list' ? '' : 'hidden lg:block'}`}>
                <button type="button" aria-expanded={view === 'list'} aria-controls={view === 'list' ? listId : undefined} onClick={() => { peek.close(); setView(view === 'list' ? 'map' : 'list'); }} className={`hidden lg:inline-flex ${linkStyle}`}><LayoutList size={16} aria-hidden /> {view === 'list' ? 'إخفاء قائمة المدن' : 'عرض كل المدن'}</button>
                {view === 'list' && <div id={listId} aria-labelledby={`${listId}-heading`} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                    <div className="mb-3 px-2.5 pt-1.5"><h3 id={`${listId}-heading`} className="text-lg font-bold text-slate-900">كل المدن</h3><p className="mt-1 text-sm text-slate-600">اختار مدينة لمعاينة أحدث الوظائف.</p></div>
                    <div className="lg:max-h-72 lg:overflow-y-auto lg:p-0.5"><CityLinks cities={[...cities].sort((a, b) => a.name.localeCompare(b.name, 'ar'))} {...listProps} /></div>
                    <div className="mt-3 border-t border-slate-100 px-2.5 pt-3"><Link href="/jobs" className={linkClass}>كل الوظائف <ArrowLeft size={16} aria-hidden /></Link><p className="text-xs leading-relaxed text-slate-600">الإعلانات اللي فيها أكتر من مدينة بتظهر ضمن كل مدينة. الإعلانات من غير مدينة محددة موجودة في القائمة العامة.</p></div>
                </div>}
            </div>
        </div>
        {preview && <CityJobsDialog id={previewId} preview={preview} onDismiss={close} />}
    </>;
}
