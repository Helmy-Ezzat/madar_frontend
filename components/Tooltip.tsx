import { ReactNode } from "react";

/** Small styled hover tooltip (CSS-only). Wraps inline elements; the label
 *  appears above on hover/focus instead of the browser's native title. */
export default function Tooltip({ label, children }: { label: string; children: ReactNode }) {
    return (
        <span className="relative inline-flex w-fit group/tip">
            {children}
            <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 hidden group-hover/tip:block group-focus-within/tip:block w-max max-w-[240px] whitespace-normal text-center rounded-lg bg-[#0E1E63] text-white text-xs font-bold px-2.5 py-1.5 shadow-lg"
            >
                {label}
            </span>
        </span>
    );
}
