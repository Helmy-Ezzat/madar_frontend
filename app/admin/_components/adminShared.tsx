import { ARABIC_LATIN_DIGITS } from "@/lib/display-digits";
import { memo } from "react";
import { Check, X } from "lucide-react";
import Button from "@/components/Button";
import DropdownMenu, { type DropdownItem } from "@/components/DropdownMenu";

export type AdminAction = "approve" | "reject" | "suspend" | "unsuspend" | "delete" | "verify" | "unverify";

export const FOCUS_RING =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export {
    TableScroll, TH, STICKY_CELL, STICKY_CELL_OFFSET, STICKY_HEADER, STICKY_HEADER_OFFSET,
    SELECT_COLUMN, TD, TD_META, TABLE_ROW, STICKY_BODY, StickyLabel,
} from "@/components/TableScroll";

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
