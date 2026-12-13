"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { displayDigits } from "@/lib/display-digits";

export const drawerListClass = "flex flex-col gap-1 p-4";
export const drawerRowClass = "flex w-full min-h-11 items-center gap-3 rounded-xl px-4 py-3 text-start text-base font-normal leading-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const drawerIdleRowClass = "text-text-main hover:bg-surface-hover";
export const drawerIconClass = "size-5 shrink-0 text-slate-400";

export function DrawerHeader({ children, onClose, closeLabel, dark = true }: { children: ReactNode; onClose: () => void; closeLabel: string; dark?: boolean }) {
    return (
        <div data-sidebar-header className={`flex min-h-[88px] shrink-0 items-center justify-between gap-3 p-5 ${dark ? "bg-primary-deep text-white" : "border-b border-slate-100"}`}>
            {children}
            <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                data-sidebar-autofocus
                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${dark ? "text-white hover:bg-white/10 focus-visible:outline-white" : "text-slate-500 hover:bg-slate-100 focus-visible:outline-primary"}`}
            >
                <X className="size-5" aria-hidden="true" />
            </button>
        </div>
    );
}

export function DrawerBadge({ count, label }: { count: number; label?: string }) {
    return (
        <span className="ms-auto inline-flex min-h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold leading-none tabular-nums text-white">
            {label && <span className="sr-only">{label}: </span>}{displayDigits(String(count))}
        </span>
    );
}
