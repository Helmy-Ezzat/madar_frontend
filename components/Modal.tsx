"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

/**
 * Shared responsive modal: a centered panel on desktop that turns into a
 * near-full-screen sheet on small phones. Closes on backdrop click and
 * Escape, and locks page scroll while open. Parent controls visibility via
 * `open`; the form/content goes in `children`.
 */
export default function Modal({
    open,
    title,
    onClose,
    children,
}: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: React.ReactNode;
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        // Lock page scroll. Hiding the scrollbar widens the page by its width
        // and the layout visibly jumps, so compensate with the same amount of
        // padding on the scrollbar's side (inline-end handles RTL for us).
        const body = document.body;
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        const prevOverflow = body.style.overflow;
        const prevPadding = body.style.paddingInlineEnd;
        body.style.overflow = "hidden";
        if (scrollbarWidth > 0) body.style.paddingInlineEnd = `${scrollbarWidth}px`;
        return () => {
            window.removeEventListener("keydown", onKey);
            body.style.overflow = prevOverflow;
            body.style.paddingInlineEnd = prevPadding;
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={onClose}
        >
            <div
                className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-5 pt-5 pb-1">
                    <h2 className="text-lg font-bold text-text-heading">{title}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="إغلاق"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-text-muted hover:bg-surface-hover transition cursor-pointer"
                    >
                        <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>
                <div className="p-5">{children}</div>
            </div>
        </div>
    );
}
