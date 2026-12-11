"use client";

import { useEffect, useRef, useState } from "react";

/** Shared header cell style for the data tables. */
export const TH = "px-3 py-3 text-start text-xs font-bold text-text-muted bg-surface-hover";

/**
 * Frozen first column on the data tables: on horizontal scroll the first
 * cell (name / title / action) sticks to the inline-start edge (the right in
 * RTL) while the other columns slide under it. Pair with an opaque background
 * (bg-white, or the row's state colour) so scrolled content never shows
 * through, and the sticky-cell-edge class on the last frozen cell to mark the boundary.
 */
export const STICKY_CELL = "sticky start-0 z-10";
/** One column in, for tables whose first column is the w-12 checkbox. */
export const STICKY_CELL_OFFSET = "sticky start-12 z-10";
export const STICKY_HEADER = "sticky start-0 z-20";
export const STICKY_HEADER_OFFSET = "sticky start-12 z-20";
export const SELECT_COLUMN = "w-12 min-w-12 max-w-12";
const CELL_PADDING = "px-3 py-2 md:py-3";
export const TD = `${CELL_PADDING} text-start text-sm text-text-body`;
export const TD_META = `${CELL_PADDING} text-sm text-text-muted`;
export const TABLE_ROW = "group align-top hover:bg-surface focus-within:bg-surface";
export const STICKY_BODY = `${CELL_PADDING} text-start text-sm font-bold text-text-main bg-white group-hover:bg-surface group-focus-within:bg-surface`;

export function StickyLabel({ children }: { children: React.ReactNode }) {
    return <span className="sticky-name block min-w-0" dir="auto">{children}</span>;
}

/**
 * Horizontal-scroll wrapper for the data tables. Tracks scrollLeft and sets
 * data-scrolled, which globals.css uses to show the frozen column's edge
 * divider/shadow only after the table has been scrolled sideways.
 */
export function TableScroll({ children, label, inFrame = false }: { children: React.ReactNode; label: string; inFrame?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const [scrolled, setScrolled] = useState(false);
    const [overflow, setOverflow] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const onScroll = () => setScrolled(Math.abs(el.scrollLeft) > 1);
        const onResize = () => { setOverflow(el.scrollWidth > el.clientWidth + 1); onScroll(); };
        const resize = new ResizeObserver(onResize);
        resize.observe(el);
        const table = el.querySelector("table");
        if (table) resize.observe(table);
        onResize();
        el.addEventListener("scroll", onScroll, { passive: true });
        return () => { resize.disconnect(); el.removeEventListener("scroll", onScroll); };
    }, []);
    return (
        <div
            ref={ref}
            role="region"
            aria-label={label}
            tabIndex={overflow ? 0 : undefined}
            data-scrolled={scrolled}
            className={`table-scroll-x bg-white overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary ${inFrame ? "rounded-b-2xl" : "border border-border rounded-2xl"}`}
        >
            {children}
        </div>
    );
}
