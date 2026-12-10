"use client";

import { useEffect, useRef, useState } from "react";
import { ARABIC_LATIN_DIGITS } from "@/lib/display-digits";

const formatNumber = new Intl.NumberFormat(ARABIC_LATIN_DIGITS);
const DURATION_MS = 2000;

export default function CountUpStat({ count, finalText }: { count: number; finalText: string }) {
    const anchor = useRef<HTMLSpanElement>(null);
    const [animatedCount, setAnimatedCount] = useState<number | null>(null);
    const finalNumber = formatNumber.format(count);
    const canAnimate = count > 0 && finalText.startsWith(`${finalNumber} `);
    const suffix = finalText.slice(finalNumber.length);

    useEffect(() => {
        const el = anchor.current;
        if (!el || !canAnimate || typeof IntersectionObserver === "undefined") return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        if (motion.matches) return;

        let frame = 0;
        let start: number | undefined;
        let last = 0;
        const tick = (now: number) => {
            start ??= now;
            const progress = Math.min((now - start) / DURATION_MS, 1);
            if (progress === 1) {
                setAnimatedCount(null);
                return;
            }
            const next = Math.min(count - 1, Math.floor(count * (1 - (1 - progress) ** 3)));
            if (next !== last) {
                last = next;
                setAnimatedCount(next);
            }
            frame = requestAnimationFrame(tick);
        };
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            setAnimatedCount(0);
            frame = requestAnimationFrame(tick);
        }, { threshold: 0.25 });
        const onMotionChange = () => {
            if (!motion.matches) return;
            observer.disconnect();
            cancelAnimationFrame(frame);
            setAnimatedCount(null);
        };
        motion.addEventListener("change", onMotionChange);
        observer.observe(el);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
            motion.removeEventListener("change", onMotionChange);
        };
    }, [canAnimate, count]);

    return (
        <span ref={anchor} className="inline-grid max-w-full tabular-nums" data-count-up="">
            <span className="sr-only">{finalText}</span>
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">{finalText}</span>
            <span aria-hidden="true" className="col-start-1 row-start-1" data-count-up-value="">
                {animatedCount === null ? finalText : `${formatNumber.format(animatedCount)}${suffix}`}
            </span>
        </span>
    );
}
