"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, ChevronRight } from "lucide-react";
import { fromNow } from "@/lib/date-utils";
import {
    listMyNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    type UserNotificationItem,
} from "@/services/officeDashboardService";

const TITLES: Record<UserNotificationItem["type"], string> = {
    job_approved: "تمت الموافقة على الوظيفة",
    job_rejected: "تم رفض الوظيفة",
    job_suspended: "تم إيقاف الوظيفة",
};

/** In-site notifications for offices: list, then a detail view, then the job itself. */
export default function NotificationBell({ blend }: { blend: boolean }) {
    const [items, setItems] = useState<UserNotificationItem[]>([]);
    const [unread, setUnread] = useState(0);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState<UserNotificationItem | null>(null);

    const load = useCallback(async () => {
        try {
            const res = await listMyNotifications();
            setItems(res.data ?? []);
            setUnread(res.meta?.unread ?? 0);
        } catch {
            // a failed refresh must never break the navbar
        }
    }, []);

    useEffect(() => {
        const first = setTimeout(load, 0);
        const t = setInterval(load, 60000);
        return () => {
            clearTimeout(first);
            clearInterval(t);
        };
    }, [load]);

    const close = () => {
        setOpen(false);
        setActive(null);
    };

    const openItem = async (item: UserNotificationItem) => {
        setActive(item);
        if (item.read) return;
        setItems((prev) => prev.map((n) => (n._id === item._id ? { ...n, read: true } : n)));
        setUnread((u) => Math.max(0, u - 1));
        try {
            await markNotificationRead(item._id);
        } catch {
            load();
        }
    };

    const readAll = async () => {
        setItems((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnread(0);
        try {
            await markAllNotificationsRead();
        } catch {
            load();
        }
    };

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => (open ? close() : setOpen(true))}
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
                    <div className="fixed md:absolute inset-x-3 md:inset-x-auto top-16 md:top-full md:end-0 md:mt-2 z-50 md:w-80 bg-white text-text-main rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
                        {active ? (
                            <div className="p-4 flex flex-col gap-3">
                                <button type="button" onClick={() => setActive(null)} className="self-start inline-flex items-center gap-1 text-xs text-text-muted cursor-pointer">
                                    <ChevronRight className="w-4 h-4" />
                                    رجوع
                                </button>
                                <p className="font-bold text-sm">{TITLES[active.type]}</p>
                                {active.jobTitle && <p className="text-sm text-text-body">{active.jobTitle}</p>}
                                {active.reason && <p className="text-red-500 text-xs">السبب: {active.reason}</p>}
                                <p className="text-text-muted text-xs">{fromNow(active.createdAt)}</p>
                                <Link
                                    href={active.type === "job_approved" ? `/jobs/${active.jobId}` : "/dashboard"}
                                    onClick={close}
                                    className="bg-primary hover:bg-primary-hover text-white text-sm font-bold text-center rounded-lg py-2 transition"
                                >
                                    {active.type === "job_approved" ? "افتح الوظيفة" : "افتح لوحة التحكم"}
                                </Link>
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
                                                        <span className={`text-sm ${n.read ? "" : "font-bold"}`}>{TITLES[n.type]}</span>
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
