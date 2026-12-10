"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import ManagedOffices from "./ManagedOffices";

export default function AdminTelegramPage() {
    const { user, dbUser, dbUserError, loading } = useAuth();
    const isAdmin = dbUser?.isAdmin === true;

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
            <div className="max-w-6xl mx-auto flex flex-col gap-6">
                <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-2xl font-bold text-text-main me-auto">مكاتب تليجرام</h1>
                    <Link href="/admin" className="text-primary text-sm font-bold hover:underline">رجوع للإدارة</Link>
                </div>
                <ManagedOffices />
            </div>
        </main>
    );
}
