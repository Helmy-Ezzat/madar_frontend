"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import { bottomSheetMotion } from "./bottomSheetMotion";

// Same breakpoint as Tailwind's sm: below it the modal is a bottom sheet,
// from sm up it is a centered dialog.
const MOBILE_QUERY = "(max-width: 639px)";

function useIsMobile() {
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia(MOBILE_QUERY);
        const update = () => setIsMobile(mq.matches);
        update();
        mq.addEventListener("change", update);
        return () => mq.removeEventListener("change", update);
    }, []);
    return isMobile;
}

/**
 * Shared responsive modal. On phones it follows the jobs filter-drawer
 * pattern: a bottom sheet that slides up, with a drag handle and swipe-down
 * to dismiss. From sm up it is a plain centered dialog. Closes on backdrop
 * click and Escape, and locks page scroll while open (the html
 * scrollbar-gutter in globals.css keeps that from shifting the layout).
 * Parent controls visibility via `open`; the form/content goes in `children`.
 */
export default function Modal({
    open,
    title,
    onClose,
    onExitComplete,
    children,
    size = "md",
}: {
    open: boolean;
    title: string;
    onClose: () => void;
    onExitComplete?: () => void;
    children: React.ReactNode;
    /** "md" (default) is the narrow form dialog. "wide" grows on tablets/desktop for content-heavy dialogs; phones keep the bottom sheet. */
    size?: "md" | "wide";
}) {
    const isMobile = useIsMobile();
    const reduceMotion = useReducedMotion();
    const dragControls = useDragControls();

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKey);
            document.body.style.overflow = "";
        };
    }, [open, onClose]);

    return (
        <AnimatePresence onExitComplete={onExitComplete}>
            {open && (
                <div
                    className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label={title}
                >
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/40"
                    />
                    <motion.div
                        {...(isMobile ? bottomSheetMotion(reduceMotion) : {
                            initial: { opacity: 0 },
                            animate: { opacity: 1 },
                            exit: { opacity: 0 },
                            transition: { duration: 0.15 },
                        })}
                        className={`relative w-full ${size === "wide" ? "sm:max-w-2xl lg:max-w-4xl" : "sm:max-w-md"}`}
                    >
                        <motion.div
                            drag={isMobile ? "y" : false}
                            dragControls={dragControls}
                            dragListener={false}
                            dragConstraints={{ top: 0, bottom: 1000 }}
                            dragElastic={{ top: 0, bottom: 0.5 }}
                            dragMomentum={false}
                            onDragEnd={(_, info) => {
                                if (info.offset.y > 10) onClose();
                            }}
                            className="bg-white w-full rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[85vh] flex flex-col overflow-hidden"
                        >
                            {/* Drag handle, phones only (same as the filter drawer). */}
                            <div
                                onPointerDown={(e) => dragControls.start(e)}
                                className="sm:hidden flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing touch-none select-none"
                            >
                                <div className="w-10 h-1 rounded-full bg-gray-300" />
                            </div>
                            <div
                                className="flex items-center justify-between px-5 pt-2 sm:pt-5 pb-1"
                                onPointerDown={isMobile ? (e) => dragControls.start(e) : undefined}
                            >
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
                            <div className="p-5 overflow-y-auto overscroll-contain flex-1">{children}</div>
                        </motion.div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
