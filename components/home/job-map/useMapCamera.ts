'use client';

import { useEffect, useEffectEvent, useRef, useState, type RefObject, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

export type MapView = readonly [number, number, number, number];
type Point = { x: number; y: number };
type TouchSample = { at: Point; from: Point; span: number; fingers: 1 | 2 };
type Gesture = TouchSample & { view: MapView; anchor?: Point };
const overviewZoomLimit = 8;
const regionalZoomRoom = 3;
const zoomStep = 1.3;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));
const center = { x: .5, y: .5 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const local = ({ x, y }: Point, rect: DOMRect) => ({ x: (x - rect.left) / rect.width, y: (y - rect.top) / rect.height });
const point = (e: { clientX: number; clientY: number }) => ({ x: e.clientX, y: e.clientY });

function citiesRevealed(view: MapView, overview: MapView, previous: boolean) {
    return overview[2] / view[2] >= (previous ? 1.49 : 1.65);
}

export function useMapCamera(initial: MapView, onMove: () => void, plotRef: RefObject<HTMLDivElement | null>, keepPinVisible: (view: MapView, expanded: boolean, anchor?: Point) => { view: MapView; anchor?: Point }) {
    const [{ view, full, minimum, moved, expanded }, render] = useState({ view: initial, full: initial[2], minimum: initial[2] / overviewZoomLimit, moved: false, expanded: false });
    const current = useRef(initial);
    const extent = useRef(initial);
    const minimumWidth = useRef(initial[2] / overviewZoomLimit);
    const revealed = useRef(false);
    const touchBase = useRef<Gesture | null>(null);
    const drag = useRef<{ id: number; view: MapView; from: Point } | null>(null);
    const dragged = useRef(false);
    const swallowClick = useRef(false);
    const [dragging, setDragging] = useState(false);

    function apply(next: MapView) {
        const width = extent.current[2];
        revealed.current = citiesRevealed(next, extent.current, revealed.current);
        current.current = next;
        render({ view: next, full: width, minimum: minimumWidth.current, moved: Math.abs(next[0] - extent.current[0]) > .02 || Math.abs(next[1] - extent.current[1]) > .02, expanded: revealed.current });
    }
    function reframe(old: MapView, from: Point, to: Point, scale: number, zooming = false, gesture?: Gesture) {
        const [left, top, fullWidth, fullHeight] = extent.current;
        const w = clamp(old[2] / scale, minimumWidth.current, fullWidth);
        const h = fullHeight * (w / fullWidth);
        const marginX = fullWidth * .18;
        const marginY = fullHeight * .18;
        let next: MapView = [
            clamp(old[0] + from.x * old[2] - to.x * w, left - marginX, left + fullWidth - w + marginX),
            clamp(old[1] + from.y * old[3] - to.y * h, top - marginY, top + fullHeight - h + marginY), w, h,
        ];
        if (zooming && Math.abs(next[2] - current.current[2]) > .001) {
            const result = keepPinVisible(next, citiesRevealed(next, extent.current, revealed.current), gesture?.anchor);
            next = [clamp(result.view[0], left - marginX, left + fullWidth - w + marginX), clamp(result.view[1], top - marginY, top + fullHeight - h + marginY), w, h];
            if (gesture) gesture.anchor = result.anchor;
        }
        if (next.some((n, i) => Math.abs(n - current.current[i]) > .001)) apply(next);
    }
    function zoom(scale: number) {
        onMove();
        reframe(current.current, center, center, scale, true);
    }
    function reset(next: MapView, overview = next) {
        drag.current = null;
        touchBase.current = null;
        setDragging(false);
        extent.current = overview;
        // Opening a compact region should still leave the same 3x local zoom room as the original map.
        minimumWidth.current = Math.min(overview[2] / overviewZoomLimit, next[2] / regionalZoomRoom);
        revealed.current = false;
        onMove();
        apply(next);
    }
    const interruptHover = useEffectEvent(() => onMove());
    const touchReframe = useEffectEvent((base: Gesture, to: Point, span: number) => reframe(base.view, base.from, to, span / base.span, base.fingers === 2 && Math.abs(span - base.span) > 3, base));
    useEffect(() => {
        const plot = plotRef.current;
        if (!plot) return;
        const sample = (event: TouchEvent): TouchSample | null => {
            const touches = Array.from(event.touches).filter(t => plot.contains(t.target as Node));
            const [a, b] = touches.map(point);
            if (!a) return null;
            const at = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
            return { at, from: local(at, plot.getBoundingClientRect()), span: b ? Math.max(12, distance(a, b)) : 1, fingers: b ? 2 : 1 };
        };
        const claim = (event: TouchEvent) => {
            if (event.cancelable) event.preventDefault();
            if (swallowClick.current) return;
            swallowClick.current = true;
            interruptHover();
            setDragging(true);
        };
        const start = (event: TouchEvent) => {
            const next = sample(event);
            if (!next) return;
            if (!touchBase.current) swallowClick.current = false;
            touchBase.current = { ...next, view: current.current };
            // Leave a single press alone until it moves so the pin is still tappable.
            if (next.fingers === 2) claim(event);
        };
        const move = (event: TouchEvent) => {
            const base = touchBase.current, next = sample(event);
            if (!base || !next || base.fingers !== next.fingers) return;
            if (!swallowClick.current && distance(base.at, next.at) < 5) return;
            claim(event);
            touchReframe(base, next.from, next.span);
        };
        const end = (event: TouchEvent) => {
            const next = event.type === 'touchcancel' ? null : sample(event);
            // Rebase when a finger leaves so pinch-to-drag doesn't jump.
            touchBase.current = next ? { ...next, view: current.current } : null;
            if (!next) setDragging(false);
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
    const maxed = view[2] <= minimum + .001;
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
