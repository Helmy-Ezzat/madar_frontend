'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';
import { ArrowLeft, Building2, X } from 'lucide-react';
import { JobCardTitle } from '@/app/jobs/_components/JobCardTitle';
import MarkerHighlight from '@/components/MarkerHighlight';
import JobCardChannelLabel from '@/app/jobs/_components/JobCardChannelLabel';
import { morphCityPin } from './city-pin-morph';
import { cityJobsUrl } from './city-jobs-url';
import { cityPreviewLimit, type CityJob } from './city-preview';
import type { SaudiCityCount } from './saudi-map-counts';

export type MapOrigin = { x: number; y: number };
export type CityPreview = { city: SaudiCityCount; origin: MapOrigin; marker?: { element: HTMLButtonElement; diameter: number }; jobs: CityJob[] | null; failed?: boolean };
const format = new Intl.NumberFormat('en-US');
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = 'cubic-bezier(.2,.72,.28,1)';

/** Stay close to the final position while moving along the line from the tapped pin. */
function towardOrigin(origin: MapOrigin, target: DOMRect, max: number) {
    const dx = origin.x - target.left - target.width / 2;
    const dy = origin.y - target.top - target.height / 2;
    const weight = Math.min(1, max / (Math.hypot(dx, dy) || 1));
    return `translate3d(${(dx * weight).toFixed(2)}px, ${(dy * weight).toFixed(2)}px, 0)`;
}

export default function CityJobsDialog({ preview, id, onDismiss }: { preview: CityPreview; id: string; onDismiss: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const header = useRef<HTMLHeadingElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const originSignal = useRef<HTMLSpanElement>(null);
    const contourRef = useRef<SVGPathElement>(null);
    const morph = useRef<ReturnType<typeof morphCityPin> | null>(null);
    const closing = useRef(false);
    const { origin, marker, city, jobs, failed } = preview;

    useLayoutEffect(() => {
        const element = dialog.current;
        if (!element) return;
        const root = document.documentElement;
        const oldOverflow = root.style.overflow;
        const oldGutter = root.style.scrollbarGutter;
        root.style.scrollbarGutter = 'stable';
        root.style.overflow = 'hidden';
        if (!element.open) element.showModal();
        header.current?.focus({ preventScroll: true });
        return () => {
            if (element.open) element.close();
            root.style.overflow = oldOverflow;
            root.style.scrollbarGutter = oldGutter;
        };
    }, []);

    useLayoutEffect(() => {
        const surface = panel.current;
        const pin = originSignal.current;
        if (!surface || !pin || reduceMotion()) return;
        const shape = contourRef.current;
        if (marker && shape && window.matchMedia('(max-width: 1023px)').matches) {
            const controller = morphCityPin(shape, surface, marker.element, origin, marker.diameter);
            morph.current = controller;
            return () => { morph.current = null; controller.cleanup(); };
        }
        const offset = towardOrigin(origin, surface.getBoundingClientRect(), 12);
        const shell = surface.animate([
            { opacity: .78, transform: offset },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ], { duration: 160, easing: ease });
        const pulse = pin.animate([
            { opacity: .85, transform: 'translate3d(-50%, -50%, 0) scale(.8)' },
            { opacity: 0, transform: 'translate3d(-50%, -50%, 0) scale(1.65)' },
        ], { duration: 190, easing: ease });
        return () => { shell.cancel(); pulse.cancel(); };
    }, [origin, marker]);

    useLayoutEffect(() => {
        const rows = list.current;
        if (!jobs?.length || !rows || reduceMotion()) return;
        // Animate the actual rows, not copies. Gather all bounds before starting any animations.
        const items = Array.from(rows.children, row => ({ row, offset: towardOrigin(origin, row.getBoundingClientRect(), 20) }));
        const animations = items.map(({ row, offset }, i) => row.animate([
            { opacity: .24, transform: offset },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ], { duration: 185, delay: i * 26, fill: 'backwards', easing: ease }));
        return () => animations.forEach(animation => animation.cancel());
    }, [jobs, origin]);

    const dismiss = () => {
        if (closing.current) return;
        closing.current = true;
        const done = () => { dialog.current?.close(); onDismiss(); };
        if (morph.current && !reduceMotion() && window.matchMedia('(max-width: 1023px)').matches) morph.current.reverse(done);
        else done();
    };
    return <dialog ref={dialog} id={id} aria-labelledby={`${id}-heading`} dir="rtl"
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-visible border-0 bg-transparent p-0 text-text-main backdrop:bg-black/40"
        onCancel={event => { event.preventDefault(); dismiss(); }}
        onClickCapture={event => { if (closing.current) { event.preventDefault(); event.stopPropagation(); } }}>
        <div className="flex h-full w-full items-center justify-center px-3 py-4 sm:p-8" onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
            <div ref={panel} data-city-dialog-panel className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-md min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-xl sm:max-h-[calc(100dvh-4rem)]">
                <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
                    <div><h3 ref={header} tabIndex={-1} id={`${id}-heading`} className="rounded text-lg font-bold text-text-main focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">أحدث وظائف <MarkerHighlight>{city.name}</MarkerHighlight></h3><p className="mt-1 text-sm text-text-body"><bdi>{format.format(city.count)}</bdi> وظيفة</p></div>
                    <button type="button" onClick={dismiss} aria-label="إغلاق معاينة المدينة" className="grid size-11 shrink-0 place-items-center rounded-lg text-text-muted hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"><X size={20} aria-hidden /></button>
                </header>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-surface px-3 py-3 sm:px-4" aria-live="polite" aria-busy={!failed && !jobs}>
                    {failed ? <p className="px-2 py-4 text-sm text-text-body">مقدرناش نحمّل المعاينة. ممكن تفتح قائمة وظائف المدينة.</p> : !jobs ? <><p className="sr-only">جاري تحميل أحدث الوظائف…</p><div aria-hidden="true" className="space-y-2">{Array.from({ length: Math.min(cityPreviewLimit, city.count) }, (_, i) => <div key={i} className="flex h-[4.25rem] items-center gap-3 rounded-2xl border border-border bg-background px-3"><span className="size-6 rounded-md bg-border" /><span className="h-2 w-28 rounded bg-border" /></div>)}</div></> : !jobs.length ? <p className="px-2 py-4 text-sm text-text-muted">مفيش وظائف مطابقة دلوقتي.</p> : <ul ref={list} className="space-y-2">
                        {jobs.map(job => <li key={job.id} data-city-job-row>
                            <Link href={`/jobs/${encodeURIComponent(job.id)}`} className="group flex min-h-[4.25rem] items-center gap-2 rounded-2xl border border-border bg-background px-3 py-2.5 shadow-sm transition-colors hover:border-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary">
                                <div className="min-w-0 flex-1">
                                    <JobCardTitle titles={[job.title]} as="h4" />
                                    {job.company && <div className="mt-0.5 flex items-start gap-1.5"><Building2 size={15} aria-hidden className="mt-0.5 shrink-0 text-text-light" /><div className="min-w-0"><span className="block wrap-anywhere text-sm font-semibold text-text-main">{job.company}</span>{job.channel && <JobCardChannelLabel>{job.channel}</JobCardChannelLabel>}</div></div>}
                                </div>
                                <ArrowLeft size={16} aria-hidden className="shrink-0 text-text-light group-hover:text-primary" />
                            </Link>
                        </li>)}
                    </ul>}
                </div>
                <footer className="shrink-0 border-t border-border bg-background px-3 py-3 sm:px-4"><Link href={cityJobsUrl(city.name)} className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-primary px-3 text-sm font-bold text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">عرض كل وظائف {city.name} <ArrowLeft size={16} aria-hidden /></Link></footer>
            </div>
        </div>
        <svg aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 size-full overflow-visible">
            <path ref={contourRef} data-city-shape fill="none" stroke="var(--color-primary-tint)" />
        </svg>
        <span ref={originSignal} aria-hidden="true" data-city-origin className="pointer-events-none fixed z-10 size-6 rounded-full border-2 border-primary opacity-0" style={{ left: origin.x, top: origin.y }} />
    </dialog>;
}
