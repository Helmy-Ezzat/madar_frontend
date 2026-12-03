"use client";

import { useCallback, useEffect, useState } from "react";
import {
    listMyNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    type UserNotificationItem,
} from "@/services/officeDashboardService";

/** Office in-site notifications: shared by the bell, the avatar badge and the menus. */
export function useOfficeNotifications(enabled: boolean) {
    const [items, setItems] = useState<UserNotificationItem[]>([]);
    const [unread, setUnread] = useState(0);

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
        if (!enabled) return;
        const first = setTimeout(load, 0);
        const t = setInterval(load, 60000);
        return () => {
            clearTimeout(first);
            clearInterval(t);
        };
    }, [enabled, load]);

    const markRead = async (item: UserNotificationItem) => {
        if (item.read) return;
        setItems((prev) => prev.map((n) => (n._id === item._id ? { ...n, read: true } : n)));
        setUnread((u) => Math.max(0, u - 1));
        try {
            await markNotificationRead(item._id);
        } catch {
            load();
        }
    };

    const markAllRead = async () => {
        setItems((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnread(0);
        try {
            await markAllNotificationsRead();
        } catch {
            load();
        }
    };

    return { items, unread, markRead, markAllRead };
}

export type OfficeNotifications = ReturnType<typeof useOfficeNotifications>;
