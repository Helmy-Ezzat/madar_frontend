'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BriefcaseBusiness, MapPin, Minus, Plus, RotateCcw } from 'lucide-react';
import { map as createMap, tileLayer, type Map as LeafletMap } from 'leaflet';
import type { CityRegion } from './saudi-map-data';
import type { SaudiCityCount } from './saudi-map-counts';
import { cityDensityBand } from './map-density';
import { useMapCamera } from './useMapCamera';
import { areas, fitRegion, fitSaudi, placeMarkers, unproject } from './saudi-map-layout';
import 'leaflet/dist/leaflet.css';
import './map-markers.css';

const format = new Intl.NumberFormat('en-US');
const tilesUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const initial = [150, 100, 20, 15] as const;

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
    const camera = useMapCamera(initial, onRegionChange, plotRef);
    const { view, zoomed, maxed, moved, dragging, expanded } = camera;
    const mapLayer = useRef<HTMLDivElement>(null);
    const basemap = useRef<LeafletMap | null>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [tilesUnavailable, setTilesUnavailable] = useState(false);
    const activeRegion = expanded ? region : null;
    const grouped = (Object.keys(areas) as CityRegion[]).map(key => ({ key, members: cities.filter(city => city.region === key) })).filter(group => group.members.length > 1);
    const setZoom = (next: CityRegion | null, width = size.width, height = size.height) => {
        if (!width || !height) return;
        const whole = fitSaudi(width, height);
        const members = next ? cities.filter(city => city.region === next) : [];
        camera.reset(members.length ? fitRegion(members, width, height, whole) : whole, whole);
        setRegion(next);
    };
    const resize = useEffectEvent((width: number, height: number) => {
        setSize({ width, height });
        setZoom(activeRegion, width, height);
    });
    useEffect(() => {
        const layer = mapLayer.current;
        if (!layer) return;
        const map = createMap(layer, {
            attributionControl: false, zoomControl: false, dragging: false, touchZoom: false,
            doubleClickZoom: false, scrollWheelZoom: false, boxZoom: false, keyboard: false,
            zoomSnap: 0, zoomAnimation: false, fadeAnimation: false, trackResize: false,
        });
        basemap.current = map;
        let errors = 0;
        let loaded = false;
        const tiles = tileLayer(tilesUrl, { noWrap: true, keepBuffer: 1, updateWhenIdle: true, referrerPolicy: 'strict-origin-when-cross-origin' });
        tiles.on('loading', () => { errors = 0; loaded = false; });
        tiles.on('tileerror', () => { errors++; });
        tiles.on('tileload', () => { loaded = true; setTilesUnavailable(false); });
        tiles.on('load', () => { if (errors && !loaded && !layer.querySelector('.leaflet-tile-loaded')) setTilesUnavailable(true); });
        tiles.addTo(map);
        const measure = () => {
            const { clientWidth: width, clientHeight: height } = layer;
            if (width && height && (width !== map.getSize().x || height !== map.getSize().y || !map.getPane('tilePane')?.childElementCount)) {
                if (map.getPane('tilePane')?.childElementCount) map.invalidateSize({ pan: false, animate: false });
                resize(width, height);
            }
        };
        const observer = new ResizeObserver(measure);
        observer.observe(layer);
        return () => { observer.disconnect(); map.remove(); basemap.current = null; };
    }, []);
    useLayoutEffect(() => {
        if (!size.width) return;
        const [left, top, width, height] = view;
        basemap.current?.setView(unproject(left + width / 2, top + height / 2), Math.log2(size.width / width), { animate: false });
    }, [view, size]);
    const overlayPoints = [
        ...(!expanded ? grouped.map(group => ({ ...areas[group.key], group })) : []),
        ...cities.filter(city => activeRegion ? city.region === activeRegion : expanded || !grouped.some(group => group.key === city.region)).map(city => ({ ...city, city })),
    ];
    const markers = size.width ? placeMarkers(overlayPoints, view, size.width, size.height) : [];
    const canReset = Boolean(activeRegion || zoomed || moved);
    return (
        <div className="rounded-2xl border border-slate-800 bg-[#081732] text-white shadow-lg" aria-label="خريطة وظائف السعودية" data-map-shell>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-300/15 px-4 py-3 sm:px-5">
                <span className="inline-flex items-center gap-2 text-sm font-semibold"><MapPin size={16} className="text-cyan-300" aria-hidden />{activeRegion ? `مدن ${areas[activeRegion].label}` : 'المملكة العربية السعودية'}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex overflow-hidden rounded-lg border border-white/20" role="group" aria-label="التحكم في زوم الخريطة" dir="ltr">
                        <button type="button" aria-label="تصغير الخريطة" aria-disabled={!zoomed} onClick={() => { if (zoomed) camera.zoomOut(); }} className="grid size-11 place-items-center border-r border-white/20 text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-200 aria-disabled:text-blue-200/60"><Minus size={17} aria-hidden /></button>
                        <button type="button" aria-label="تكبير الخريطة" aria-disabled={maxed} onClick={() => { if (!maxed) camera.zoomIn(); }} className="grid size-11 place-items-center text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-200 aria-disabled:text-blue-200/60"><Plus size={17} aria-hidden /></button>
                    </div>
                    <button data-map-reset type="button" aria-disabled={!canReset} onClick={() => { if (canReset) setZoom(null); }} className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/20 px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-cyan-200 ${canReset ? 'text-white hover:bg-white/10' : 'text-blue-200'}`}><RotateCcw size={14} aria-hidden /> الخريطة الكاملة</button>
                </div>
            </div>
            <div ref={plotRef} data-map-plot role="group" aria-label="منطقة الخريطة. استخدم زائد وناقص للتكبير والتصغير والأسهم للتحريك" tabIndex={0} {...camera.plotEvents} className={`relative isolate aspect-[1.36] select-none overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-200 ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`} style={{ touchAction: 'pan-y', backgroundColor: '#e6ebeb' }}>
                <div ref={mapLayer} className="pointer-events-none absolute inset-0 z-0" aria-hidden="true" data-basemap dir="ltr" />
                {tilesUnavailable && <p role="status" className="pointer-events-none absolute inset-x-0 top-2 mx-auto w-fit rounded-md bg-white px-2 py-1 text-xs text-slate-800 shadow">الخريطة مش متاحة دلوقتي، تقدر تختار مدينة</p>}
                <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] size-full">
                    {markers.map(({ marker, x, y, anchorX, anchorY, visible }) => visible && Math.hypot(x - anchorX, y - anchorY) > 4 && <line key={'city' in marker ? marker.city.id : marker.group.key} x1={anchorX} y1={anchorY} x2={x} y2={y} stroke="#17365f" strokeWidth="1.5" strokeDasharray="3 2" />)}
                </svg>
                {markers.map(({ marker, x, y, visible }) => {
                    if (!visible || !('group' in marker)) return null;
                    const { key, members } = marker.group;
                    const group = areas[key];
                    const count = members.reduce((total, city) => total + city.count, 0);
                    return <button key={key} type="button" data-region-marker aria-label={`تكبير ${group.label}: ${format.format(count)} وظيفة في ${members.length} مدن`} onClick={event => { event.currentTarget.closest('[data-map-shell]')?.querySelector<HTMLElement>('[data-map-reset]')?.focus({ preventScroll: true }); setZoom(key); }} style={{ left: x, top: y }} className="group absolute z-[9] grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-blue-200 bg-[#17396c] text-white shadow-md outline-offset-2 hover:bg-[#24559b] focus-visible:outline-2 focus-visible:outline-[#081732] sm:size-12">
                        <BriefcaseBusiness size={17} aria-hidden /><span data-map-count className="pointer-events-none absolute -end-1 -top-2 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-[#142f57] shadow-sm" dir="ltr">{format.format(count)}</span><span className="pointer-events-none absolute top-full mt-0.5 whitespace-nowrap rounded bg-[#081732]/95 px-1.5 py-0.5 text-[10px] sm:text-xs">{group.label}</span>
                    </button>;
                })}
                {markers.map(({ marker, x, y, visible }, index) => {
                    if (!visible || !('city' in marker)) return null;
                    const { city } = marker;
                    const band = cityDensityBand(city.count);
                    const dot = 36;
                    return <button key={city.id} type="button" data-city-marker onPointerEnter={event => { if (!dragging) onCityEnter(city, event.currentTarget, event.pointerType); }} onPointerLeave={onCityLeave} onClick={event => onSelect(city, event.currentTarget)} aria-haspopup="dialog" aria-expanded={selected === city.id} aria-controls={selected === city.id ? previewId : undefined} aria-label={`${city.name}: ${format.format(city.count)} وظيفة`} style={{ left: x, top: y }} className="group absolute z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-white outline-offset-2 hover:z-20 focus-visible:outline-2 focus-visible:outline-[#081732] aria-expanded:z-20 aria-expanded:outline-2 aria-expanded:outline-cyan-800">
                        {showCityPulse && <span aria-hidden="true" data-city-pulse className="madar-city-pulse pointer-events-none absolute rounded-full" style={{ width: dot, height: dot, animationDelay: `${140 + (index % 5) * 110}ms` }} />}
                        <span data-city-marker-disc className="absolute grid place-items-center rounded-full border-2 bg-[#17396c] shadow-md transition-transform motion-safe:group-hover:scale-110" style={{ width: dot, height: dot, borderColor: band.color }}><BriefcaseBusiness size={15} aria-hidden /></span>
                        <span data-map-count className="pointer-events-none absolute -end-1 -top-0.5 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-[#142f57] shadow-sm" dir="ltr">{format.format(city.count)}</span>
                        <span className="pointer-events-none absolute top-full whitespace-nowrap rounded bg-[#081732]/95 px-1.5 py-0.5 text-[10px] font-semibold sm:text-xs">{city.name}</span>
                    </button>;
                })}
                {!dragging && peekCard}
            </div>
            <p className="hidden border-t border-blue-300/15 px-4 py-1.5 text-[11px] leading-relaxed text-blue-200 [@media(any-pointer:coarse)]:block">حرّك الخريطة وكبّر بإصبعين</p>
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-blue-300/15 px-4 py-1 text-[11px] text-blue-100 sm:px-5">
                <a className="inline-flex min-h-8 items-center underline underline-offset-2 hover:text-white" href="https://www.openstreetmap.org/copyright" dir="ltr" lang="en">© OpenStreetMap contributors</a>
                <a className="inline-flex min-h-8 items-center underline underline-offset-2 hover:text-white" href="https://www.openstreetmap.org/fixthemap">بلّغ عن مشكلة في الخريطة</a>
            </div>
            <details className="border-t border-blue-300/15 px-4 text-xs text-blue-200 sm:px-5">
                <summary className="flex min-h-8 w-fit cursor-pointer list-none items-center rounded-sm underline decoration-blue-300/60 underline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-200 [&::-webkit-details-marker]:hidden">بيانات الخريطة</summary>
                <ul className="space-y-1 pb-3 leading-relaxed">
                    <li>إحداثيات المدن: <a className="underline hover:text-white" href="https://www.geonames.org/export/" lang="en" dir="ltr">GeoNames</a> (<a className="underline hover:text-white" href="https://creativecommons.org/licenses/by/4.0/" lang="en" dir="ltr">CC BY 4.0</a>).</li>
                    <li>الخريطة الأساسية من OpenStreetMap. علامات الوظائف من مدار.</li>
                </ul>
            </details>
        </div>
    );
}
