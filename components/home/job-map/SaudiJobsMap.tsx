'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { MapPin, Minus, Plus, RotateCcw } from 'lucide-react';
import { neighborOutlines, saudiOutline, type CityRegion } from './saudi-map-data';
import type { SaudiCityCount } from './saudi-map-counts';
import { cityDensityBand, densityBands } from './map-density';
import { useMapCamera } from './useMapCamera';
import './map-markers.css';

const format = new Intl.NumberFormat('en-US');
const overview = [0, 0, 680, 500] as const;
const areas = {
    east: { label: 'الشرق', x: 479, y: 185, view: [374, 115, 210, 154] },
    west: { label: 'الغرب', x: 176, y: 293, view: [63, 211, 228, 168] },
    south: { label: 'الجنوب', x: 279, y: 406, view: [176, 357, 208, 153] },
    north: { label: 'الشمال', x: 206, y: 50, view: [112, 15, 190, 140] },
} as const;
const spread: Record<string, [number, number]> = {
    dammam: [474, 176], khobar: [514, 203], jubail: [432, 147], hofuf: [435, 237],
    jeddah: [125, 326], makkah: [177, 346], taif: [240, 329], medina: [203, 250], yanbu: [109, 253],
    arar: [236, 52], sakaka: [178, 92],
};

type Props = {
    cities: SaudiCityCount[];
    selected?: string;
    previewId: string;
    onSelect: (city: SaudiCityCount, button: HTMLButtonElement) => void;
    onCityEnter: (city: SaudiCityCount, button: HTMLButtonElement, pointer: string) => void;
    onCityLeave: () => void;
    onRegionChange: () => void;
    peekCard?: ReactNode;
};

export default function SaudiJobsMap({ cities, selected, onSelect, previewId, onCityEnter, onCityLeave, onRegionChange, peekCard }: Props) {
    const [region, setRegion] = useState<CityRegion | null>(null);
    const plotRef = useRef<HTMLDivElement>(null);
    const [showCityPulse, setShowCityPulse] = useState(false);
    useEffect(() => {
        const plot = plotRef.current;
        if (!plot || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(entries => {
            const entry = entries[entries.length - 1];
            setShowCityPulse(entry.isIntersecting && entry.intersectionRatio >= .35);
        }, { threshold: .35 });
        observer.observe(plot);
        return () => observer.disconnect();
    }, []);
    const camera = useMapCamera(overview, onRegionChange, plotRef);
    const { view, zoomed, maxed, dragging, expanded } = camera;
    const [left, top, width, height] = view;
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const position = (x: number, y: number) => ({ left: `${(x - left) / width * 100}%`, top: `${(y - top) / height * 100}%` });
    const offscreen = (x: number, y: number) => zoomed && (x < left || y < top || x > left + width || y > top + height);
    const setZoom = (next: CityRegion | null) => {
        camera.reset(next ? areas[next].view : overview);
        setRegion(next);
    };
    const markers = region
        ? cities.filter(city => city.region === region)
        : cities.filter(city => expanded || !city.region || cities.filter(other => other.region === city.region).length === 1);
    const clusters = (Object.keys(areas) as CityRegion[]).filter(area => cities.filter(city => city.region === area).length > 1);
    return (
        <div className="rounded-2xl border border-slate-800 bg-[#081732] text-white shadow-lg" aria-label="خريطة وظائف السعودية" data-map-shell>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-300/15 px-4 py-3 sm:px-5">
                <span className="inline-flex items-center gap-2 text-sm font-semibold"><MapPin size={16} className="text-cyan-300" aria-hidden />{region ? `مدن ${areas[region].label}` : 'المملكة العربية السعودية'}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex overflow-hidden rounded-lg border border-white/20" role="group" aria-label="التحكم في زوم الخريطة" dir="ltr">
                        <button type="button" aria-label="تصغير الخريطة" aria-disabled={!zoomed} onClick={() => { if (zoomed) camera.zoomOut(); }} className="grid size-11 place-items-center border-r border-white/20 text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-200 aria-disabled:text-blue-200/60"><Minus size={17} aria-hidden /></button>
                        <button type="button" aria-label="تكبير الخريطة" aria-disabled={maxed} onClick={() => { if (!maxed) camera.zoomIn(); }} className="grid size-11 place-items-center text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-200 aria-disabled:text-blue-200/60"><Plus size={17} aria-hidden /></button>
                    </div>
                    <button data-map-reset type="button" aria-disabled={!region && !zoomed} onClick={() => { if (region || zoomed) setZoom(null); }} className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/20 px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-cyan-200 ${region || zoomed ? 'text-white hover:bg-white/10' : 'text-blue-200'}`}><RotateCcw size={14} aria-hidden /> الخريطة الكاملة</button>
                </div>
            </div>
            <div ref={plotRef} data-map-plot role="group" aria-label="منطقة الخريطة. استخدم زائد وناقص للتكبير والتصغير والأسهم للتحريك بعد التكبير" tabIndex={0} {...camera.plotEvents} className={`relative isolate aspect-[1.36] select-none overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-200 ${dragging ? 'cursor-grabbing' : zoomed ? 'cursor-grab' : ''}`} style={{ touchAction: 'pan-y', backgroundImage: 'radial-gradient(ellipse at 52% 50%, #183d75 0%, #10254b 43%, #081732 80%)' }}>
                <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" viewBox={view.join(' ')} preserveAspectRatio="none">
                    <defs>
                        <pattern id={`${id}-grid`} width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#74adf3" strokeOpacity=".13" strokeWidth=".7" /></pattern>
                        <clipPath id={`${id}-land-clip`}><path d={saudiOutline} /></clipPath>
                        {densityBands.map(band => <radialGradient key={band.minimum} id={`${id}-heat-${band.minimum}`}><stop stopColor={band.color} stopOpacity={band.opacity} /><stop offset=".52" stopColor={band.color} stopOpacity={band.opacity * .55} /><stop offset="1" stopColor={band.color} stopOpacity="0" /></radialGradient>)}
                        <linearGradient id={`${id}-land`} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#305c9a" /><stop offset="1" stopColor="#153764" /></linearGradient>
                    </defs>
                    <rect x={left} y={top} width={width} height={height} fill={`url(#${id}-grid)`} />
                    {neighborOutlines.map((path, index) => <path key={index} d={path} fill="#102642" fillOpacity=".85" stroke="#264467" strokeWidth=".85" />)}
                    <path d={saudiOutline} fill={`url(#${id}-land)`} stroke="#80d5f5" strokeOpacity=".82" strokeWidth={region ? 1 : 1.6} />
                    <g clipPath={`url(#${id}-land-clip)`} data-city-density>
                        {(region ? markers : [...cities].reverse()).map(city => {
                            const band = cityDensityBand(city.count);
                            return <circle key={city.id} cx={city.x} cy={city.y} r={region ? band.radius * .56 : band.radius} fill={`url(#${id}-heat-${band.minimum})`} data-density-band={band.minimum} />;
                        })}
                    </g>
                    {(region || expanded) && markers.map(city => spread[city.id] && <path key={city.id} d={`M${city.x},${city.y}L${spread[city.id].join(',')}`} fill="none" stroke="#b7e8ff" strokeDasharray="2 2" strokeWidth=".7" />)}
                </svg>
                {!region && !expanded && clusters.map(area => {
                    const group = areas[area];
                    const count = cities.filter(city => city.region === area).length;
                    return <button key={area} type="button" aria-label={`تكبير ${group.label}: ${count} مدن`} onClick={(event) => { event.currentTarget.closest("[data-map-shell]")?.querySelector<HTMLElement>("[data-map-reset]")?.focus({ preventScroll: true }); setZoom(area); }} disabled={offscreen(group.x, group.y)} style={{ ...position(group.x, group.y), visibility: offscreen(group.x, group.y) ? 'hidden' : undefined }} className="group absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-xs font-bold outline-offset-4 transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-white sm:size-12 border-blue-200 bg-[#214d98] shadow-[0_0_18px_#4c98ff99]">
                        <span dir="ltr">{count}</span><span className="absolute top-full mt-0.5 whitespace-nowrap rounded bg-[#081732]/90 px-1.5 py-0.5 text-[10px] sm:text-xs">{group.label}</span>
                    </button>;
                })}
                {markers.map((city, index) => {
                    const [x, y] = (region || expanded) && spread[city.id] ? spread[city.id] : [city.x, city.y];
                    const band = cityDensityBand(city.count);
                    const dot = Math.min(56, Math.max(19, 15 + Math.sqrt(city.count) * 1.2));
                    return <button key={city.id} type="button" data-city-marker onPointerEnter={event => { if (!dragging) onCityEnter(city, event.currentTarget, event.pointerType); }} onPointerLeave={onCityLeave} onClick={event => onSelect(city, event.currentTarget)} aria-haspopup="dialog" aria-expanded={selected === city.id} aria-controls={selected === city.id ? previewId : undefined} aria-label={`${city.name}: ${format.format(city.count)} وظيفة`} disabled={offscreen(x, y)} style={{ ...position(x, y), visibility: offscreen(x, y) ? 'hidden' : undefined }} className={`group absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-white outline-offset-3 focus-visible:outline-2 focus-visible:outline-white z-10 hover:z-20 aria-expanded:z-20 aria-expanded:outline-2 aria-expanded:outline-cyan-200 ${!region && expanded && city.region && clusters.includes(city.region) ? 'motion-safe:animate-[madar-map-marker-in_140ms_ease-out]' : ''}`}>
                        {showCityPulse && <span aria-hidden="true" data-city-pulse className="madar-city-pulse pointer-events-none absolute rounded-full" style={{ width: dot, height: dot, animationDelay: `${140 + (index % 5) * 110}ms` }} />}
                        <span data-city-marker-disc className="absolute rounded-full border transition-transform motion-safe:group-hover:scale-110 bg-[#104576]" style={{ width: dot, height: dot, borderColor: band.color, boxShadow: `0 0 14px ${band.color}9c` }} />
                        <span className="relative font-bold tabular-nums text-[10px] sm:text-xs" dir="ltr">{format.format(city.count)}</span>
                        <span className="absolute top-full mt-0.5 whitespace-nowrap rounded bg-[#081732]/90 px-1.5 py-0.5 text-[10px] font-semibold sm:text-xs">{city.name}</span>
                    </button>;
                })}
                {!dragging && peekCard}
                {!region && <span aria-hidden="true" className="pointer-events-none absolute bottom-3 start-3 text-[10px] tracking-[.18em] text-blue-200/60" dir="ltr">MADAR / KSA</span>}
            </div>
            <p className="hidden border-t border-blue-300/15 px-4 py-1.5 text-[11px] leading-relaxed text-blue-200 [@media(any-pointer:coarse)]:block">حرّك الخريطة وكبّر بإصبعين</p>
            <details className="border-t border-blue-300/15 px-4 text-xs text-blue-200 sm:px-5">
                <summary className="flex min-h-8 w-fit cursor-pointer list-none items-center rounded-sm underline decoration-blue-300/60 underline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-200 [&::-webkit-details-marker]:hidden">بيانات الخريطة</summary>
                <ul className="space-y-1 pb-3 leading-relaxed">
                    <li>إحداثيات المدن: <a className="underline hover:text-white" href="https://www.geonames.org/export/" lang="en" dir="ltr">GeoNames</a> (<a className="underline hover:text-white" href="https://creativecommons.org/licenses/by/4.0/" lang="en" dir="ltr">CC BY 4.0</a>).</li>
                    <li>حدود الدول: <a className="underline hover:text-white" href="https://www.naturalearthdata.com/about/terms-of-use/" lang="en" dir="ltr">Natural Earth</a> (ملك عام).</li>
                    <li>بُسّطت الحدود واتحوّلت الإحداثيات لطريقة العرض في الخريطة.</li>
                </ul>
            </details>
        </div>
    );
}
