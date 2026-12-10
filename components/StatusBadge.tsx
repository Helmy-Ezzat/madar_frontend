// One source for status colours and labels. "badge" is the bordered admin
// style, "plain" is the borderless dashboard style; both come from this map.
interface StatusStyle {
    label: string;
    badge: string;
    plain: string;
}

const STATUS_STYLE: Record<string, StatusStyle> = {
    pending: { label: "تحت المراجعة", badge: "bg-amber-50 text-amber-700 border-amber-200 text-xs", plain: "bg-amber-50 text-amber-600 text-[11px]" },
    approved: { label: "نشطة", badge: "bg-emerald-50 text-emerald-700 border-emerald-200 text-xs", plain: "bg-green-50 text-green-600 text-[11px]" },
    suspended: { label: "موقوفة", badge: "bg-gray-100 text-gray-600 border-gray-200 text-xs", plain: "bg-slate-100 text-slate-500 text-[11px]" },
    rejected: { label: "مرفوضة", badge: "bg-red-50 text-red-600 border-red-200 text-xs", plain: "bg-red-50 text-red-500 text-[11px]" },
    closed: { label: "انتهى التقديم", badge: "bg-gray-100 text-gray-600 border-gray-200 text-xs", plain: "bg-slate-100 text-slate-500 text-[11px]" },
};

// Jobs read better as "منشورة" than "نشطة".
const JOB_STATUS_LABEL: Record<string, string> = { approved: "منشورة" };

// Offices are masculine (المكتب), so their labels agree: نشط / موقوف / مرفوض.
const OFFICE_STATUS_LABEL: Record<string, string> = { approved: "نشط", suspended: "موقوف", rejected: "مرفوض" };

interface StatusBadgeProps {
    status?: string;
    /** Use the job wording (approved -> منشورة). */
    job?: boolean;
    /** Use the office wording (masculine agreement with المكتب). */
    office?: boolean;
    /** Force a specific label (e.g. موقوفة من الإدارة). */
    label?: string;
    /** Borderless dashboard style instead of the bordered admin badge. */
    plain?: boolean;
}

export default function StatusBadge({ status, job, office, label, plain }: StatusBadgeProps) {
    const key = status && STATUS_STYLE[status] ? status : "pending";
    const style = STATUS_STYLE[key];
    const text = label ?? (job ? JOB_STATUS_LABEL[key] : undefined) ?? (office ? OFFICE_STATUS_LABEL[key] : undefined) ?? style.label;
    return (
        <span className={`self-start inline-flex items-center whitespace-nowrap rounded-full ${plain ? "" : "border"} px-2.5 py-0.5 font-bold ${plain ? style.plain : style.badge}`}>
            {text}
        </span>
    );
}
