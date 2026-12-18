'use client';

import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

export type MapView = readonly [number, number, number, number];
type Point = { x: number; y: number };
const maxZoom = 3;
const zoomStep = 1.3;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const center = { x: .5, y: .5 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function useMapCamera(initial: MapView, onMove: () => void) {
    const [{ view, full }, render] = useState({ view: initial, full: initial[2] });
    const current = useRef(initial);
    const extent = useRef(initial);
    const [touchMode, setTouchMode] = useState(false);
    const [dragging, setDragging] = useState(false);
    const points = useRef(new Map<number, Point>());
    const gesture = useRef<{ view: MapView; from: Point; span: number } | null>(null);
    const moved = useRef(false);
    const swallowClick = useRef(false);

    function apply(next: MapView) {
        current.current = next;
        render({ view: next, full: extent.current[2] });
    }
    function reframe(old: MapView, from: Point, to: Point, scale: number) {
        const [left, top, fullWidth, fullHeight] = extent.current;
        const w = clamp(old[2] / scale, fullWidth / maxZoom, fullWidth);
        const h = fullHeight * (w / fullWidth);
        const next: MapView = [
            clamp(old[0] + from.x * old[2] - to.x * w, left, left + fullWidth - w),
            clamp(old[1] + from.y * old[3] - to.y * h, top, top + fullHeight - h), w, h,
        ];
        if (!next.some((n, i) => Math.abs(n - current.current[i]) > .001)) return;
        apply(next);
    }
    function zoom(scale: number) {
        onMove();
        reframe(current.current, center, center, scale);
    }
    function sample(rect: DOMRect) {
        const [a, b] = points.current.values();
        if (!a) return null;
        return {
            from: { x: ((b ? (a.x + b.x) / 2 : a.x) - rect.left) / rect.width, y: ((b ? (a.y + b.y) / 2 : a.y) - rect.top) / rect.height },
            span: b ? Math.max(12, distance(a, b)) : 0,
        };
    }
    function anchor(plot: HTMLElement) {
        const next = sample(plot.getBoundingClientRect());
        gesture.current = next ? { ...next, view: current.current } : null;
    }
    function clear() {
        points.current.clear();
        gesture.current = null;
        moved.current = false;
        setDragging(false);
    }
    function reset(next: MapView) {
        clear();
        setTouchMode(false);
        extent.current = next;
        onMove();
        apply(next);
    }
    function toggleTouch() {
        clear();
        onMove();
        setTouchMode(!touchMode);
    }
    const zoomed = view[2] < full - .01;
    const maxed = view[2] <= full / maxZoom + .01;
    const point = (e: PointerEvent<HTMLElement>) => ({ x: e.clientX, y: e.clientY });

    function down(e: PointerEvent<HTMLDivElement>) {
        if (points.current.size === 0) swallowClick.current = false;
        if (points.current.size >= 2 || !(e.target instanceof Element) || e.target.closest('[data-city-peek]')) return;
        if (e.pointerType === 'touch' ? !touchMode : e.button !== 0 || !zoomed || !!e.target.closest('button, a')) return;
        points.current.set(e.pointerId, point(e));
        anchor(e.currentTarget);
        // Background mouse drags continue even outside the plot. Touch markers
        // keep their normal tap target until a pan or pinch actually begins.
        if (e.pointerType !== 'touch') e.currentTarget.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent<HTMLDivElement>) {
        const start = gesture.current;
        if (!points.current.has(e.pointerId) || !start) return;
        points.current.set(e.pointerId, point(e));
        const rect = e.currentTarget.getBoundingClientRect();
        const next = sample(rect);
        if (!next) return;
        if (!moved.current) {
            const dx = (next.from.x - start.from.x) * rect.width, dy = (next.from.y - start.from.y) * rect.height;
            if (Math.hypot(dx, dy) < 5 && Math.abs(next.span - start.span) < 5) return;
            moved.current = true;
            swallowClick.current = true;
            setDragging(true);
            onMove();
        }
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
        reframe(start.view, start.from, next.from, start.span ? next.span / start.span : 1);
    }
    function end(e: PointerEvent<HTMLDivElement>) {
        if (!points.current.delete(e.pointerId)) return;
        if (!points.current.size) clear();
        else anchor(e.currentTarget);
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
        } else if (zoomed && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            onMove();
            reframe(current.current, center, { x: .5 + (e.key === 'ArrowLeft' ? .16 : e.key === 'ArrowRight' ? -.16 : 0), y: .5 + (e.key === 'ArrowUp' ? .16 : e.key === 'ArrowDown' ? -.16 : 0) }, 1);
        }
    }

    return { view, zoomed, maxed, dragging, touchMode, reset, toggleTouch, zoomIn: () => zoom(zoomStep), zoomOut: () => zoom(1 / zoomStep), plotEvents: { onPointerDown: down, onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: (e: PointerEvent<HTMLDivElement>) => { if (e.target === e.currentTarget) end(e); }, onClickCapture: click, onKeyDown: key } };
}
