import { ARABIC_LATIN_DIGITS } from "@/lib/display-digits";
import { memo, useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import Button from "@/components/Button";
import DropdownMenu, { type DropdownItem } from "@/components/DropdownMenu";

export type AdminAction = "approve" | "reject" | "suspend" | "unsuspend" | "delete" | "verify" | "unverify";

export const FOCUS_RING =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Shared header cell style for the admin tables. */
export const TH = "px-3 py-3 text-start text-xs font-bold text-text-muted bg-surface-hover";

/**
 * Frozen first column on the admin tables: on horizontal scroll the first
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
 * Horizontal-scroll wrapper for the admin tables. Tracks scrollLeft and sets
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

export { default as StatusBadge } from "@/components/StatusBadge";

type Tone = "primary" | "danger" | "warn" | "info";
export interface ActionDef {
    action: AdminAction;
    label: string;
    tone: Tone;
    icon?: "check" | "x";
    /** "confirm" opens the confirm dialog first; "run" calls the action directly. */
    mode: "run" | "confirm";
}

const PUBLISH: ActionDef = { action: "approve", label: "نشر", tone: "primary", icon: "check", mode: "run" };
const REJECT: ActionDef = { action: "reject", label: "رفض", tone: "danger", icon: "x", mode: "confirm" };
const SUSPEND: ActionDef = { action: "suspend", label: "إيقاف", tone: "warn", mode: "confirm" };
const DELETE: ActionDef = { action: "delete", label: "حذف", tone: "danger", icon: "x", mode: "confirm" };

const JOB_ACTIONS: Record<string, ActionDef[]> = {
    pending: [PUBLISH, REJECT],
    approved: [SUSPEND, DELETE],
    suspended: [{ action: "unsuspend", label: "إعادة نشر", tone: "primary", icon: "check", mode: "run" }, DELETE],
    rejected: [PUBLISH],
};

const OFFICE_APPROVE: ActionDef = { action: "approve", label: "اعتماد", tone: "primary", icon: "check", mode: "run" };
const OFFICE_DELETE: ActionDef = { action: "delete", label: "حذف نهائي", tone: "danger", icon: "x", mode: "confirm" };
const OFFICE_ACTIONS: Record<string, ActionDef[]> = {
    pending: [OFFICE_APPROVE, REJECT],
    approved: [SUSPEND, OFFICE_DELETE],
    suspended: [{ action: "unsuspend", label: "إعادة تفعيل", tone: "primary", icon: "check", mode: "run" }, OFFICE_DELETE],
    rejected: [OFFICE_APPROVE, OFFICE_DELETE],
};
const VERIFY: ActionDef = { action: "verify", label: "توثيق", tone: "info", mode: "run" };
const UNVERIFY: ActionDef = { action: "unverify", label: "إلغاء التوثيق", tone: "info", mode: "run" };

export const jobActions = (status: string): ActionDef[] => JOB_ACTIONS[status] ?? [];
export const officeActions = (status: string, verified?: boolean): ActionDef[] =>
    status === "approved" ? [verified ? UNVERIFY : VERIFY, ...OFFICE_ACTIONS.approved] : (OFFICE_ACTIONS[status] ?? []);

interface ActionButtonsProps {
    id: string;
    subject: string;
    actions: ActionDef[];
    busy: boolean;
    onAction: (id: string, def: ActionDef) => void;
}

const ACTION_ICON = {
    check: <Check className="w-4 h-4 shrink-0" aria-hidden="true" />,
    x: <X className="w-4 h-4 shrink-0" aria-hidden="true" />,
} as const;

export const ActionButtons = memo(function ActionButtons({ id, subject, actions, busy, onAction }: ActionButtonsProps) {
    const items: DropdownItem[] = actions.map((def) => ({
        key: def.action,
        label: def.label,
        tone: def.tone,
        icon: def.icon ? ACTION_ICON[def.icon] : undefined,
        onSelect: () => onAction(id, def),
    }));
    return <DropdownMenu items={items} ariaLabel={`إجراءات: ${subject}`} disabled={busy} />;
});

export function ListError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <div role="alert" className="bg-white border border-red-200 rounded-2xl p-6 flex flex-col items-center gap-3 text-center">
            <p className="text-red-600 text-sm font-bold">{message}</p>
            <Button onClick={onRetry} className={`text-sm font-bold px-4 py-2 ${FOCUS_RING}`}>
                إعادة المحاولة
            </Button>
        </div>
    );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
    return <p className="text-text-muted text-sm bg-white border border-border rounded-2xl p-6 text-center">{children}</p>;
}

const simpleDate = new Intl.DateTimeFormat(ARABIC_LATIN_DIGITS, { dateStyle: "short" });
const dateTime = new Intl.DateTimeFormat(ARABIC_LATIN_DIGITS, { dateStyle: "short", timeStyle: "short" });
const formatTableDate = (formatter: Intl.DateTimeFormat, iso?: string) => {
    const value = iso ? Date.parse(iso) : NaN;
    return Number.isFinite(value) ? formatter.format(value) : "—";
};
export const formatDate = (iso?: string) => formatTableDate(simpleDate, iso);
export const formatDateTime = (iso?: string) => formatTableDate(dateTime, iso);
export const formatCount = (count: number) => Number.isFinite(count) ? count.toLocaleString(ARABIC_LATIN_DIGITS) : "—";
