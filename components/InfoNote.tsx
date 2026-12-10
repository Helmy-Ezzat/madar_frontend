import { Info } from "lucide-react";
import { ReactNode } from "react";

/** Shared informational note: info icon + light tinted box so explanatory
 *  text reads as a callout, not ordinary body text. `small` matches the
 *  compact helper text inside modals. */
export default function InfoNote({ children, small = false }: { children: ReactNode; small?: boolean }) {
    return (
        <p className={`flex items-start gap-2 rounded-xl bg-primary-tint p-3 text-text-main ${small ? "text-xs" : "text-sm"}`}>
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{children}</span>
        </p>
    );
}
