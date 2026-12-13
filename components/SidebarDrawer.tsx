"use client";

import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";

type Props = {
    id: string;
    label: string;
    open: boolean;
    onClose: () => void;
    triggerRef: RefObject<HTMLButtonElement | null>;
    children: ReactNode;
    className?: string;
    focusPaused?: boolean;
};

export default function SidebarDrawer({ id, label, open, onClose, triggerRef, children, className = "", focusPaused = false }: Props) {
    const panelRef = useRef<HTMLElement>(null);

    useEffect(() => {
        if (!open || focusPaused) return;
        const panel = panelRef.current;
        if (!panel) return;
        const focusEntry = () => (panel.querySelector<HTMLElement>("[data-sidebar-autofocus]") ?? panel).focus({ preventScroll: true });
        focusEntry();
        const keepFocus = (event: FocusEvent) => {
            if (event.target instanceof Node && !panel.contains(event.target)) focusEntry();
        };
        document.addEventListener("focusin", keepFocus);
        return () => document.removeEventListener("focusin", keepFocus);
    }, [open, focusPaused]);

    useLayoutEffect(() => {
        if (!open) return;
        const trigger = triggerRef.current;
        const y = window.scrollY;
        const body = document.body;
        const oldTop = body.style.top;
        body.style.top = `-${y}px`;
        body.dataset.sidebarLocked = "true";
        return () => {
            delete body.dataset.sidebarLocked;
            body.style.top = oldTop;
            window.scrollTo(0, y);
            if (trigger?.getClientRects().length) trigger.focus({ preventScroll: true });
        };
    }, [open, triggerRef]);

    function onKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (focusPaused) return;
        if (event.key === "Escape") {
            event.preventDefault();
            onClose();
        }
        if (event.key !== "Tab") return;
        const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
            "button, a[href], input, select, textarea, [tabindex]",
        )).filter((el) => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length > 0);
        const first = stops[0];
        const last = stops.at(-1);
        const active = document.activeElement;
        if (!first || !last) event.preventDefault();
        else if (active === event.currentTarget || (event.shiftKey ? active === first : active === last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
        }
    }

    return (
        <div
            data-state={open ? "open" : "closed"}
            data-modal="sidebar-drawer"
            className={`invisible fixed inset-0 z-50 transition-[visibility] duration-200 motion-reduce:transition-none data-[state=open]:visible ${className}`}
            inert={!open}
        >
            <div
                data-state={open ? "open" : "closed"}
                className="absolute inset-0 bg-black/60 opacity-0 transition-opacity duration-200 motion-reduce:transition-none data-[state=open]:opacity-100"
                aria-hidden="true"
                onClick={onClose}
            />
            <aside
                ref={panelRef}
                id={id}
                role="dialog"
                aria-modal={open && !focusPaused ? true : undefined}
                aria-label={label}
                tabIndex={-1}
                data-state={open ? "open" : "closed"}
                onKeyDown={onKeyDown}
                className="fixed top-0 right-0 h-[100dvh] w-[300px] max-w-[85vw] bg-white shadow-2xl flex flex-col translate-x-full data-[state=open]:translate-x-0 duration-200 transition-transform motion-reduce:transition-none overflow-y-auto overscroll-contain outline-none"
            >
                {children}
            </aside>
        </div>
    );
}
