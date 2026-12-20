'use client';

import { useEffect, useEffectEvent, useRef, useState, type RefObject, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

export type MapView = readonly [number, number, number, number];
type Point = { x: number; y: number };
type Gesture = { view: MapView; from: Point; span: number };
const maxZoom = 8;
const zoomStep = 1.3;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));
const center = { x: .5, y: .5 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const local = ({ x, y }: Point, rect: DOMRect) => ({ x: (x - rect.left) / rect.width, y: (y - rect.top) / rect.height });
const point = (e: { clientX: number; clientY: number }) => ({ x: e.clientX, y: e.clientY });

export function useMapCamera(initial: MapView, onMove: () => void, plotRef: RefObject<HTMLDivElement | null>) {
    const [{ view, full, moved, expanded }, render] = useState({ view: initial, full: initial[2], moved: false, expanded: false });
    const current = useRef(initial);
    const extent = useRef(initial);
    const revealed = useRef(false);
    const touchBase = useRef<Gesture | null>(null);
    const drag = useRef<{ id: number; view: MapView; from: Point } | null>(null);
    const dragged = useRef(false);
    const swallowClick = useRef(false);
    const [dragging, setDragging] = useState(false);

    function apply(next: MapView) {
        const width = extent.current[2];
        const scale = width / next[2];
        revealed.current = scale >= (revealed.current ? 1.49 : 1.65);
        current.current = next;
        render({ view: next, full: width, moved: Math.abs(next[0] - extent.current[0]) > .02 || Math.abs(next[1] - extent.current[1]) > .02, expanded: revealed.current });
    }
    function reframe(old: MapView, from: Point, to: Point, scale: number) {
        const [left, top, fullWidth, fullHeight] = extent.current;
        const w = clamp(old[2] / scale, fullWidth / maxZoom, fullWidth);
        const h = fullHeight * (w / fullWidth);
        const marginX = fullWidth * .18;
        const marginY = fullHeight * .18;
        const next: MapView = [
            clamp(old[0] + from.x * old[2] - to.x * w, left - marginX, left + fullWidth - w + marginX),
            clamp(old[1] + from.y * old[3] - to.y * h, top - marginY, top + fullHeight - h + marginY), w, h,
        ];
        if (next.some((n, i) => Math.abs(n - current.current[i]) > .001)) apply(next);
    }
    function zoom(scale: number) {
        onMove();
        reframe(current.current, center, center, scale);
    }
    function reset(next: MapView, overview = next) {
        drag.current = null;
        touchBase.current = null;
        setDragging(false);
        extent.current = overview;
        revealed.current = false;
        onMove();
        apply(next);
    }
    const interruptHover = useEffectEvent(() => onMove());
    const touchReframe = useEffectEvent((base: Gesture, to: Point, span: number) => reframe(base.view, base.from, to, span / base.span));
    useEffect(() => {
        const plot = plotRef.current;
        if (!plot) return;
        let first: Point | null = null;
        let yielded = false;
        const sample = (event: TouchEvent) => {
            const touches = Array.from(event.touches).filter(t => plot.contains(t.target as Node));
            const [a, b] = touches.map(point);
            return { count: touches.length, a, pair: a && b ? { from: local({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, plot.getBoundingClientRect()), span: Math.max(12, distance(a, b)) } : null };
        };
        const start = (event: TouchEvent) => {
            const { count, a, pair } = sample(event);
            if (count === 1) { first = a; yielded = false; swallowClick.current = false; return; }
            if (count !== 2 || !pair || yielded || !event.cancelable) return;
            // Only claim a gesture that starts with two fingers on the map.
            // A one-finger scroll already in progress belongs to the page.
            event.preventDefault();
            swallowClick.current = true;
            touchBase.current = { ...pair, view: current.current };
            interruptHover();
            setDragging(true);
        };
        const move = (event: TouchEvent) => {
            const { count, a, pair } = sample(event);
            if (count === 1 && first && distance(first, a) > 5) yielded = true;
            const base = touchBase.current;
            if (!base || count !== 2 || !pair || !event.cancelable) return;
            event.preventDefault();
            touchReframe(base, pair.from, pair.span);
        };
        const end = (event: TouchEvent) => {
            if (sample(event).count >= 2) return;
            if (touchBase.current) yielded = true;
            touchBase.current = null;
            setDragging(false);
        };
        plot.addEventListener('touchstart', start, { passive: false });
        plot.addEventListener('touchmove', move, { passive: false });
        plot.addEventListener('touchend', end);
        plot.addEventListener('touchcancel', end);
        return () => {
            plot.removeEventListener('touchstart', start);
            plot.removeEventListener('touchmove', move);
            plot.removeEventListener('touchend', end);
            plot.removeEventListener('touchcancel', end);
        };
    }, [plotRef]);

    const zoomed = view[2] < full - .01;
    const maxed = view[2] <= full / maxZoom + .01;
    function down(e: PointerEvent<HTMLDivElement>) {
        if (e.pointerType === 'touch') return;
        swallowClick.current = false;
        if (e.button !== 0 || !(e.target instanceof Element) || e.target.closest('button, a, [data-city-peek]')) return;
        drag.current = { id: e.pointerId, view: current.current, from: point(e) };
        dragged.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent<HTMLDivElement>) {
        const start = drag.current;
        if (!start || start.id !== e.pointerId) return;
        const at = point(e);
        if (!dragged.current) {
            if (distance(start.from, at) < 5) return;
            dragged.current = true;
            swallowClick.current = true;
            setDragging(true);
            onMove();
        }
        const rect = e.currentTarget.getBoundingClientRect();
        reframe(start.view, local(start.from, rect), local(at, rect), 1);
    }
    function end(e: PointerEvent<HTMLDivElement>) {
        if (drag.current?.id !== e.pointerId) return;
        drag.current = null;
        setDragging(false);
    }
    function click(e: MouseEvent<HTMLDivElement>) {
        if (!swallowClick.current || e.detail === 0) return;
        swallowClick.current = false;
        e.stopPropagation();
        e.preventDefault();
    }
    function key(e: KeyboardEvent<HTMLDivElement>) {
        if (e.target !== e.currentTarget || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === '+' || e.key === '=' || e.key === '-') {
            e.preventDefault();
            zoom(e.key === '-' ? 1 / zoomStep : zoomStep);
        } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            onMove();
            reframe(current.current, center, { x: .5 + (e.key === 'ArrowLeft' ? .16 : e.key === 'ArrowRight' ? -.16 : 0), y: .5 + (e.key === 'ArrowUp' ? .16 : e.key === 'ArrowDown' ? -.16 : 0) }, 1);
        }
    }
    return { view, zoomed, maxed, moved, expanded, dragging, reset, zoomIn: () => zoom(zoomStep), zoomOut: () => zoom(1 / zoomStep), plotEvents: { onPointerDown: down, onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end, onClickCapture: click, onKeyDown: key } };
}
