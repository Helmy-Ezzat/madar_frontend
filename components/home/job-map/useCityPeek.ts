'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CityPeek } from './CityJobsPeek';
import { loadCityJobs } from './city-preview';
import type { SaudiCityCount } from './saudi-map-counts';

const cardGap = 9;

function nearMarker(button: HTMLButtonElement) {
    const plot = button.closest('[data-map-plot]');
    if (!plot) return;
    const bounds = plot.getBoundingClientRect();
    const pin = button.getBoundingClientRect();
    const edge = 8;
    const width = Math.min(244, bounds.width - 2 * edge);
    const maxHeight = Math.min(247, bounds.height - 2 * edge);
    if (width < 182 || maxHeight < 160) return;
    const topLimit = Math.max(edge, Math.min(80 - bounds.top, bounds.height - maxHeight - edge));
    const bottomLimit = Math.max(topLimit + maxHeight, Math.min(bounds.height - edge, innerHeight - bounds.top - edge));
    const top = Math.max(topLimit, Math.min(pin.top - bounds.top - 22, bottomLimit - maxHeight));
    const choices = [pin.right - bounds.left + cardGap, pin.left - bounds.left - cardGap - width]
        .filter(left => left >= edge && left + width <= bounds.width - edge);
    // Prefer the nearest placement that leaves the other map controls exposed.
    const controls = Array.from(plot.querySelectorAll('button'), node => {
        const rect = node.getBoundingClientRect();
        const label = node.lastElementChild?.getBoundingClientRect() ?? rect;
        return { left: Math.min(rect.left, label.left), right: Math.max(rect.right, label.right), top: rect.top, bottom: Math.max(rect.bottom, label.bottom) };
    });
    const score = (left: number, candidateTop: number) => controls.filter(rect =>
        rect.left < bounds.left + left + width && rect.right > bounds.left + left &&
        rect.top < bounds.top + candidateTop + maxHeight && rect.bottom > bounds.top + candidateTop).length * 100 + Math.abs(candidateTop - top);
    const slots = choices.flatMap(left => [top, top + 24, top - 24, top + 48, top - 48, top + 64].map(candidateTop => {
        const y = Math.max(topLimit, Math.min(candidateTop, bottomLimit - maxHeight));
        return { left, top: y, width, maxHeight, impact: score(left, y) };
    }));
    if (slots.length) {
        const { left, top } = slots.sort((a, b) => a.impact - b.impact)[0];
        return { left, top, width, maxHeight };
    }
    // No horizontal fit beside a central pin on a small desktop window.
    const left = Math.max(edge, Math.min((pin.left + pin.right) / 2 - bounds.left - width / 2, bounds.width - width - edge));
    const below = pin.bottom - bounds.top + cardGap;
    const above = pin.top - bounds.top - cardGap;
    if (bottomLimit - below >= 160 && bottomLimit - below >= above - topLimit) return { left, top: below, width, maxHeight: Math.min(maxHeight, bottomLimit - below) };
    if (above - topLimit >= 160) return { left, top: Math.max(topLimit, above - maxHeight), width, maxHeight: Math.min(maxHeight, above - topLimit) };
}

const desktopMouse = '(min-width: 1024px) and (any-hover: hover) and (any-pointer: fine)';

export function useCityPeek() {
    const [value, setValue] = useState<CityPeek | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const request = useRef<AbortController | null>(null);
    const anchor = useRef<HTMLButtonElement | null>(null);
    const cancelPending = useCallback(() => clearTimeout(timer.current), []);
    const hold = useCallback(() => {
        cancelPending();
        clearTimeout(leaveTimer.current);
    }, [cancelPending]);
    const close = useCallback(() => {
        hold();
        request.current?.abort();
        if (document.activeElement?.closest('[data-city-peek]')) anchor.current?.focus({ preventScroll: true });
        anchor.current = null;
        setValue(null);
    }, [hold]);
    function release() {
        hold();
        leaveTimer.current = setTimeout(() => { if (!document.activeElement?.closest('[data-city-peek]')) close(); }, 330);
    }
    function enter(city: SaudiCityCount, button: HTMLButtonElement, pointer: string) {
        if (pointer !== 'mouse' || !matchMedia(desktopMouse).matches) return;
        hold();
        if (anchor.current === button || document.activeElement?.closest('[data-city-peek]')) return;
        timer.current = setTimeout(async () => {
            if (!button.isConnected || !matchMedia(desktopMouse).matches) return;
            const position = nearMarker(button);
            if (!position) { close(); return; }
            request.current?.abort();
            const controller = new AbortController();
            request.current = controller;
            anchor.current = button;
            const next = { city, jobs: null, position };
            setValue(next);
            try {
                const jobs = await loadCityJobs(city.name, controller.signal);
                if (!controller.signal.aborted) setValue({ ...next, jobs });
            } catch {
                if (!controller.signal.aborted) setValue({ ...next, failed: true });
            }
        }, 180);
    }
    useEffect(() => {
        const media = matchMedia(desktopMouse);
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && anchor.current) close(); };
        const onPress = (event: PointerEvent) => {
            if (event.target instanceof Element && !event.target.closest('[data-city-peek]')) close();
        };
        media.addEventListener('change', close);
        window.addEventListener('keydown', onKey);
        window.addEventListener('pointerdown', onPress);
        window.addEventListener('resize', close);
        return () => {
            media.removeEventListener('change', close);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('pointerdown', onPress);
            window.removeEventListener('resize', close);
            hold();
            request.current?.abort();
        };
    }, [hold, close]);
    return { value, enter, hold, release, close };
}
