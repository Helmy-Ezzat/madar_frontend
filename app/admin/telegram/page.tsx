"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import ManagedOffices from "./ManagedOffices";

export default function AdminTelegramPage() {
    const { dbUser, loading } = useAuth();
    const isAdmin = dbUser?.isAdmin === true;

    if (loading) {
        return (
            <main className="min-h-[60vh] flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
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
                    <Link href="/admin/telegram/channels" className="text-primary text-sm font-bold hover:underline">إدارة القنوات</Link>
                    <Link href="/admin" className="text-primary text-sm font-bold hover:underline">رجوع للإدارة</Link>
                </div>
                <ManagedOffices />
            </div>
        </main>
    );
}
