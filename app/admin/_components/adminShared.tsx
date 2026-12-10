import { memo, useEffect, useRef, useState } from "react";
import { Check, MoreVertical, X } from "lucide-react";

export type AdminAction = "approve" | "reject" | "suspend" | "unsuspend" | "delete" | "verify" | "unverify";

export const FOCUS_RING =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
    pending: { label: "تحت المراجعة", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    approved: { label: "نشطة", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    suspended: { label: "موقوفة", cls: "bg-gray-100 text-gray-600 border-gray-200" },
    rejected: { label: "مرفوضة", cls: "bg-red-50 text-red-600 border-red-200" },
};
const JOB_STATUS_LABEL: Record<string, string> = { approved: "منشورة" };

export const StatusBadge = memo(function StatusBadge({ status, job }: { status?: string; job?: boolean }) {
    const key = status && STATUS_BADGE[status] ? status : "pending";
    const base = STATUS_BADGE[key];
    const label = job && JOB_STATUS_LABEL[key] ? JOB_STATUS_LABEL[key] : base.label;
    return (
        <span className={`self-start inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold ${base.cls}`}>
            {label}
        </span>
    );
});

type Tone = "primary" | "danger" | "warn" | "info";
export interface ActionDef {
    action: AdminAction;
    label: string;
    tone: Tone;
    icon?: "check" | "x";
    /** "confirm" opens the confirm dialog first; "run" calls the action directly. */
    mode: "run" | "confirm";
}

const MENU_TONE: Record<Tone, string> = {
    primary: "text-text-main hover:bg-surface-hover font-bold",
    danger: "text-red-500 hover:bg-red-50 font-bold",
    warn: "text-amber-600 hover:bg-amber-50 font-bold",
    info: "text-blue-600 hover:bg-blue-50 font-medium",
};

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
const OFFICE_ACTIONS: Record<string, ActionDef[]> = {
    pending: [OFFICE_APPROVE, REJECT],
    approved: [SUSPEND],
    suspended: [{ action: "unsuspend", label: "إعادة تفعيل", tone: "primary", icon: "check", mode: "run" }],
    rejected: [OFFICE_APPROVE],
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

const MENU_WIDTH = 176; // w-44

export const ActionButtons = memo(function ActionButtons({ id, subject, actions, busy, onAction }: ActionButtonsProps) {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
    const btnRef = useRef<HTMLButtonElement>(null);

    // The table scrolls (overflow-auto), so the menu is fixed-positioned from
    // the trigger's rect, its end edge aligned with the trigger's end edge.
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
                disabled={busy}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={`إجراءات: ${subject}`}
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
                        className="fixed z-50 w-44 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden"
                        style={{ top: pos.top, left: pos.left }}
                    >
                        {actions.map((def) => (
                            <button
                                key={def.action}
                                role="menuitem"
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                    setOpen(false);
                                    onAction(id, def);
                                }}
                                className={`w-full flex items-center gap-2.5 py-2.5 px-4 text-sm transition cursor-pointer text-start disabled:opacity-60 ${MENU_TONE[def.tone]} ${FOCUS_RING}`}
                            >
                                {def.icon === "check" && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                                {def.icon === "x" && <X className="w-4 h-4 shrink-0" aria-hidden="true" />}
                                {def.label}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </>
    );
});

export function ListError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <div role="alert" className="bg-white border border-red-200 rounded-2xl p-6 flex flex-col items-center gap-3 text-center">
            <p className="text-red-600 text-sm font-bold">{message}</p>
            <button
                type="button"
                onClick={onRetry}
                className={`bg-primary hover:bg-primary-hover text-white text-sm font-bold px-4 py-2 rounded-lg transition cursor-pointer ${FOCUS_RING}`}
            >
                إعادة المحاولة
            </button>
        </div>
    );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
    return <p className="text-text-muted text-sm bg-white border border-border rounded-2xl p-6 text-center">{children}</p>;
}

export const formatDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("ar-EG") : "");
