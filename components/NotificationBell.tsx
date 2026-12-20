"use client";

import { BUTTON_VARIANTS } from "@/components/Button";
import { useState } from "react";
import BackOriginLink from "@/components/BackOriginLink";
import { Bell, ChevronRight } from "lucide-react";
import { fromNow } from "@/lib/date-utils";
import type { UserNotificationItem } from "@/services/officeDashboardService";
import type { OfficeNotifications } from "@/components/useOfficeNotifications";

const TITLES: Record<UserNotificationItem["type"], string> = {
    job_approved: "تمت الموافقة على الوظيفة",
    job_rejected: "تم رفض الوظيفة",
    job_suspended: "تم إيقاف الوظيفة",
    admin_granted: "اتعينت أدمن على مدار",
    admin_removed: "اتشالت صلاحية الأدمن من حسابك",
    office_approved: "تم اعتماد مكتبك",
    office_rejected: "تم رفض طلب اعتماد مكتبك",
    office_suspended: "تم إيقاف حساب مكتبك",
    office_reactivated: "تم إعادة تفعيل حساب مكتبك",
    office_claim_requested: "طلب ملكية مكتب جديد",
    office_claim_approved: "تم قبول طلب ملكية مكتبك",
    office_claim_rejected: "تم رفض طلب ملكية مكتبك",
    new_application: "تقديم جديد على وظيفة",
};

/** In-site notifications for offices: list, then a detail view, then the job itself. */
export default function NotificationBell({
    blend,
    notif,
    open,
    onOpenChange,
}: {
    blend: boolean;
    notif: OfficeNotifications;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const { items, unread, markRead, markAllRead } = notif;
    const [active, setActive] = useState<UserNotificationItem | null>(null);

    const close = () => {
        onOpenChange(false);
        setActive(null);
    };

    const openItem = (item: UserNotificationItem) => {
        setActive(item);
        markRead(item);
    };
    const readAll = markAllRead;

    const inboxLink = active?.type === "office_claim_requested" ? "/admin?section=office-claims" : null;
    const applicantLink = active?.type === "new_application" && /^[0-9a-f]{24}$/i.test(active.jobId)
        ? `/dashboard?applicants=${encodeURIComponent(active.jobId)}` : null;

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => (open ? close() : onOpenChange(true))}
                className={`relative p-2 rounded-lg transition cursor-pointer ${blend ? "hover:bg-primary/10" : "hover:bg-white/10"}`}
                aria-label="الإشعارات"
            >
                <Bell className="w-5 h-5" />
                {unread > 0 && (
                    <span className="absolute top-0 -start-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {unread}
                    </span>
                )}
            </button>

            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={close} />
                    <div className="dropdown-enter fixed md:absolute inset-x-3 md:inset-x-auto top-16 md:top-full md:end-0 md:mt-2 z-50 md:w-80 bg-white text-text-main rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
                        {active ? (
                            <div className="p-4 flex flex-col gap-3">
                                <button type="button" onClick={() => setActive(null)} className="self-start inline-flex items-center gap-1 text-xs text-text-muted cursor-pointer">
                                    <ChevronRight className="w-4 h-4" />
                                    رجوع
                                </button>
                                <p className="font-bold text-sm">{TITLES[active.type] ?? "إشعار من مدار"}</p>
                                {active.jobTitle && <p className="text-sm text-text-body">{active.jobTitle}</p>}
                                {active.reason && <p className="text-red-500 text-xs">السبب: {active.reason}</p>}
                                <p className="text-text-muted text-xs">{fromNow(active.createdAt)}</p>
                                {active.type === "office_rejected" && (
                                    <p className="text-sm text-text-body">راجع السبب في لوحة التحكم. لو محتاج توضيح، تواصل مع دعم مدار.</p>
                                )}
                                {active.type === "admin_granted" && (
                                    <p className="text-sm text-text-body">تقدر تفتح لوحة الإدارة دلوقتي.</p>
                                )}
                                {active.type !== "admin_removed" && (
                                    <BackOriginLink
                                        href={inboxLink ?? applicantLink ?? (active.type === "job_approved" ? `/jobs/${active.jobId}` : active.type === "admin_granted" ? "/admin" : "/dashboard")}
                                        onClick={close}
                                        className={`${BUTTON_VARIANTS.primary} text-sm font-bold text-center rounded-lg py-2 transition`}
                                    >
                                        {inboxLink ? "افتح طلبات ملكية المكاتب" : applicantLink ? "افتح قائمة المتقدمين" : active.type === "job_approved" ? "افتح الوظيفة" : active.type === "admin_granted" ? "افتح لوحة الإدارة" : "افتح لوحة التحكم"}
                                    </BackOriginLink>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                                    <p className="font-bold text-sm">الإشعارات</p>
                                    {unread > 0 && (
                                        <button type="button" onClick={readAll} className="text-xs text-primary hover:underline cursor-pointer">
                                            تحديد الكل كمقروء
                                        </button>
                                    )}
                                </div>
                                {items.length === 0 ? (
                                    <p className="p-6 text-center text-text-muted text-sm">مفيش إشعارات لسه.</p>
                                ) : (
                                    <ul className="max-h-96 overflow-y-auto">
                                        {items.map((n) => (
                                            <li key={n._id}>
                                                <button
                                                    type="button"
                                                    onClick={() => openItem(n)}
                                                    className="w-full text-start px-4 py-3 hover:bg-surface-hover transition flex items-start gap-2 cursor-pointer"
                                                >
                                                    <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.read ? "bg-transparent" : "bg-primary"}`} />
                                                    <span className="flex flex-col gap-0.5 min-w-0">
                                                        <span className={`text-sm ${n.read ? "" : "font-bold"}`}>{TITLES[n.type] ?? "إشعار من مدار"}</span>
                                                        {n.jobTitle && <span className="text-xs text-text-body truncate">{n.jobTitle}</span>}
                                                        <span className="text-xs text-text-muted">{fromNow(n.createdAt)}</span>
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
