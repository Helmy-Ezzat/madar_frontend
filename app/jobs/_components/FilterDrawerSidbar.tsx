'use client';
import { motion, AnimatePresence, useDragControls, useReducedMotion } from "framer-motion";
import { useState, useEffect, useRef, useId } from "react";
import { ArrowBigRight, FilterIcon, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import ActiveFilters from "./ActiveFilters";
import { FilterCheckboxStatus } from "./FilterCheckboxNavigation";

export default function FilterDrawerSidbar({ children }: { children: React.ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const dragControls = useDragControls();
    const reduceMotion = useReducedMotion();
    const searchParams = useSearchParams();
    const triggerRef = useRef<HTMLButtonElement>(null);
    const sheetRef = useRef<HTMLElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();
    const sheetId = useId();

    useEffect(() => {
        if (!isOpen) return;
        const sheet = sheetRef.current;
        const trigger = triggerRef.current;
        if (!sheet) return;
        closeRef.current?.focus({ preventScroll: true });

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                setIsOpen(false);
            }
            if (event.key !== "Tab") return;
            const stops = Array.from(sheet.querySelectorAll<HTMLElement>(
                'button, a[href], input, select, textarea, [tabindex]'
            )).filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length > 0);
            const first = stops[0];
            const last = stops.at(-1);
            const active = document.activeElement;
            if (!first || !last) {
                event.preventDefault();
            } else if (!sheet.contains(active) || (event.shiftKey ? active === first : active === last)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            }
        };
        const onFocusIn = (event: FocusEvent) => {
            if (event.target instanceof Node && !sheet.contains(event.target)) closeRef.current?.focus({ preventScroll: true });
        };
        const desktop = window.matchMedia('(min-width: 1024px)');
        const onResize = () => { if (desktop.matches) setIsOpen(false); };
        desktop.addEventListener('change', onResize);
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('focusin', onFocusIn);
        return () => {
            desktop.removeEventListener('change', onResize);
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('focusin', onFocusIn);
            if (trigger?.getClientRects().length) trigger.focus({ preventScroll: true });
        };
    }, [isOpen]);

    // Close drawer when filters change (URL updates)
    useEffect(() => {
        setIsOpen(false);
    }, [searchParams]);

    // The drawer locks body scroll with position:fixed (globals.css).
    // Offset the body by the scroll position so the page behind does not
    // snap to the top, and restore the position on close.
    useEffect(() => {
        if (!isOpen) return;
        const y = window.scrollY;
        document.body.style.top = `-${y}px`;
        return () => {
            document.body.style.top = "";
            window.scrollTo(0, y);
        };
    }, [isOpen]);

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex flex-col sticky top-24 h-[724px] bg-white border-t-4 border-primary rounded-xl shadow-xl divide-y divide-icon-bg">
                <div className="p-5 sticky top-0 flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold">فلترة الوظائف</h3>
                    <FilterCheckboxStatus />
                </div>
                <div className="overflow-y-auto overscroll-contain flex-1">
                    {children}
                </div>
            </aside>
            {/* Mobile Filter Rail */}
            <div className="lg:hidden bg-white z-40 border-b border-gray-100 shadow-sm overflow-hidden">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-4 py-3">
                    <button
                        ref={triggerRef}
                        type="button"
                        aria-haspopup="dialog"
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? sheetId : undefined}
                        onClick={() => setIsOpen(true)}
                        className="flex shrink-0 items-center gap-2 bg-transparent text-slate-800 border border-slate-200 px-4 py-2 rounded-full text-sm font-semibold transition-transform active:scale-95"
                    >
                        <FilterIcon className="w-4 h-4" />
                        <span>الفلاتر</span>
                    </button>
                    <div className="w-px h-6 bg-gray-200 shrink-0 mx-1" />
                    {['location', 'company', 'specialization', 'date_posted'].some(k => searchParams.get(k)) ? (
                        <ActiveFilters minimal={true} />
                    ) : (
                        <div className="flex items-center gap-2">
                            <ArrowBigRight className="w-4 h-4 text-slate-400" />
                            <span className="text-lg text-slate-400 whitespace-nowrap">قم بفلترة الوظائف </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Mobile Drawer */}
            <AnimatePresence>
                {isOpen && [
                        <motion.div
                            key="backdrop"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsOpen(false)}
                            className="fixed inset-0 bg-black/50 z-90 lg:hidden"
                        />,

                        // Keep the compositor-friendly entrance separate from the drag transform.
                        <motion.div
                            key="drawer"
                            initial={reduceMotion ? false : { transform: "translateY(100%)" }}
                            animate={{ transform: "translateY(0%)" }}
                            exit={{
                                transform: reduceMotion ? "translateY(0%)" : "translateY(100%)",
                                transition: { type: "tween", duration: reduceMotion ? 0 : 0.18, ease: "easeIn" }
                            }}
                            transition={{ type: "tween", duration: reduceMotion ? 0 : 0.25, ease: [0.22, 0.61, 0.36, 1] }}
                            className="fixed bottom-0 left-0 right-0 h-[75vh] z-100 lg:hidden"
                        >
                            <motion.aside
                                ref={sheetRef}
                                id={sheetId}
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby={titleId}
                                drag="y"
                                dragControls={dragControls}
                                dragListener={false}
                                dragConstraints={{ top: 0, bottom: 1000 }}
                                dragElastic={{ top: 0, bottom: 0.5 }}
                                dragMomentum={false}
                                onDragEnd={(_, info) => {
                                    if (info.offset.y >= 72 || (info.offset.y >= 28 && info.velocity.y >= 650)) {
                                        setIsOpen(false);
                                    }
                                }}
                                className="h-full rounded-t-2xl bg-white flex flex-col overflow-hidden"
                                data-modal="filters-drawer"
                                data-state="open"
                            >
                                {/* Drag Handle */}
                                <div
                                    aria-hidden="true"
                                    onPointerDown={(e) => dragControls.start(e)}
                                    className="flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing touch-none select-none"
                                >
                                    <div className="w-10 h-1 rounded-full bg-gray-300" />
                                </div>

                                <div className="flex items-center justify-between gap-3 px-5 border-b border-icon-bg">
                                    <h3 id={titleId} className="text-lg font-bold">فلترة الوظائف</h3>
                                    <FilterCheckboxStatus />
                                    <button
                                        ref={closeRef}
                                        type="button"
                                        aria-label="إغلاق الفلاتر"
                                        onClick={() => setIsOpen(false)}
                                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"
                                    >
                                        <X className="size-5" aria-hidden="true" />
                                    </button>
                                </div>

                                <div className="overflow-y-auto overscroll-contain flex-1">
                                    {children}
                                </div>
                            </motion.aside>
                        </motion.div>
                ]}
            </AnimatePresence>


        </>
    );
}