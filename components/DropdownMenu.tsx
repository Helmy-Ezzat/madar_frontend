"use client";

import { useEffect, useRef, useState } from "react";
import { MoreVertical } from "lucide-react";

const FOCUS_RING =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export type DropdownTone = "primary" | "danger" | "warn" | "info";

const MENU_TONE: Record<DropdownTone, string> = {
    primary: "border-border text-text-main hover:bg-surface-hover active:bg-surface-hover font-bold",
    danger: "border-red-200 text-red-700 hover:bg-red-50 active:bg-red-100 font-bold",
    warn: "border-border text-amber-800 hover:bg-amber-50 active:bg-amber-100 font-bold",
    info: "border-border text-blue-700 hover:bg-blue-50 active:bg-blue-100 font-medium",
};

export interface DropdownItem {
    key: string;
    label: string;
    tone?: DropdownTone;
    icon?: React.ReactNode;
    onSelect: () => void;
}

const MENU_WIDTH = 176; // w-44

/**
 * Kebab-trigger dropdown menu. Fixed-positioned from the trigger's rect (end
 * edges aligned) so it works inside scrolling containers. Closes on backdrop
 * click and on any scroll. Items close the menu, then run their onSelect.
 */
export default function DropdownMenu({
    items,
    ariaLabel,
    disabled = false,
}: {
    items: DropdownItem[];
    ariaLabel: string;
    disabled?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
    const btnRef = useRef<HTMLButtonElement>(null);

    const toggle = () => {
        if (!open) {
            const rect = btnRef.current?.getBoundingClientRect();
            if (rect) setPos({ top: rect.bottom + 4, left: Math.max(8, rect.right - MENU_WIDTH) });
        }
        setOpen((v) => !v);
    };

    useEffect(() => {
        if (!open) return;
        const close = () => setOpen(false);
        window.addEventListener("scroll", close, true);
        return () => window.removeEventListener("scroll", close, true);
    }, [open]);

    return (
        <>
            <button
                ref={btnRef}
                type="button"
                disabled={disabled}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={ariaLabel}
                onClick={toggle}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border text-text-body hover:bg-surface-hover transition disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
            >
                <MoreVertical className="w-5 h-5" aria-hidden="true" />
            </button>
            {open && pos && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                    <div
                        role="menu"
                        className="fixed z-50 w-44 bg-white rounded-xl shadow-xl border border-slate-100 grid gap-2 p-2"
                        style={{ top: pos.top, left: pos.left }}
                    >
                        {items.map((item) => (
                            <button
                                key={item.key}
                                role="menuitem"
                                type="button"
                                disabled={disabled}
                                onClick={() => {
                                    setOpen(false);
                                    item.onSelect();
                                }}
                                className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg border bg-white px-3 py-2 text-start text-sm transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${MENU_TONE[item.tone ?? "primary"]} ${FOCUS_RING}`}
                            >
                                {item.icon}
                                {item.label}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </>
    );
}
