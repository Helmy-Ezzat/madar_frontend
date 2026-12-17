'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CityPeek } from './CityJobsPeek';
import { loadCityJobs } from './city-preview';
import type { SaudiCityCount } from './saudi-map-counts';

const desktopMouse = '(min-width: 1024px) and (any-hover: hover) and (any-pointer: fine)';

export function useCityPeek() {
    const [value, setValue] = useState<CityPeek | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const request = useRef<AbortController | null>(null);
    const anchor = useRef<HTMLButtonElement | null>(null);
    const cancelPending = useCallback(() => clearTimeout(timer.current), []);
    const close = useCallback(() => {
        cancelPending();
        request.current?.abort();
        if (document.activeElement?.closest('[data-city-peek]')) anchor.current?.focus({ preventScroll: true });
        anchor.current = null;
        setValue(null);
    }, [cancelPending]);
    function enter(city: SaudiCityCount, button: HTMLButtonElement, pointer: string) {
        if (pointer !== 'mouse' || !matchMedia(desktopMouse).matches) return;
        cancelPending();
        if (anchor.current === button || document.activeElement?.closest('[data-city-peek]')) return;
        timer.current = setTimeout(async () => {
            if (!button.isConnected || !matchMedia(desktopMouse).matches) return;
            request.current?.abort();
            const controller = new AbortController();
            request.current = controller;
            anchor.current = button;
            const next = { city, button, jobs: null };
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
        return () => {
            media.removeEventListener('change', close);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('pointerdown', onPress);
            cancelPending();
            request.current?.abort();
        };
    }, [cancelPending, close]);
    return { value, enter, cancelPending, close };
}
