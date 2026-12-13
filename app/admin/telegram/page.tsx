"use client";

import { useEffect, useState } from "react";
import { adminGetCounts, type AdminCounts } from "@/services/officeDashboardService";
import AdminSectionLayout from "../_components/AdminSectionLayout";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import ManagedOffices from "./ManagedOffices";

export default function AdminTelegramPage() {
    const { user, dbUser, dbUserError, loading } = useAuth();
    const isAdmin = dbUser?.isAdmin === true;
    const [counts, setCounts] = useState<AdminCounts | null>(null);

    useEffect(() => {
        if (!isAdmin) return;
        let active = true;
        adminGetCounts().then(({ data }) => {
            if (active && data) setCounts(data);
        }).catch(() => { /* Counts are optional; keep the navigation usable. */ });
        return () => { active = false; };
    }, [isAdmin]);

    if (loading) {
        return (
            <main className="min-h-[60vh] flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </main>
        );
    }
    if (user && !dbUser && dbUserError) {
        return (
            <main className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4 text-center">
                <p className="text-text-main font-bold">مقدرناش نتحقق من صلاحياتك دلوقتي.</p>
                <p className="text-text-muted text-sm">السيرفر ممكن يكون لسه صاحي، جرب تاني.</p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="inline-flex items-center py-2 px-5 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-semibold transition"
                >
                    إعادة المحاولة
                </button>
            </main>
        );
    }

    if (!isAdmin) {
        return (
            <main className="min-h-[60vh] flex items-center justify-center px-4">
                <p className="text-text-main font-bold">الصفحة دي للإدارة بس.</p>
            </main>
        );
    }

    return (
        <main className="bg-background min-h-screen pt-10 px-4 pb-10">
            <AdminSectionLayout section="telegram" counts={counts}>
                <ManagedOffices />
            </AdminSectionLayout>
        </main>
    );
}
