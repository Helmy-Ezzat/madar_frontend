// Label for offices that exist only because we read their Telegram channel.
// Deliberately neutral gray: no check mark, nothing that hints at verification.
export default function UnclaimedOfficeChip() {
    return (
        <span className="rounded-full bg-slate-100 text-slate-500 text-[11px] font-bold px-2.5 py-0.5">
            غير مسجل · مصدره تليجرام
        </span>
    );
}
