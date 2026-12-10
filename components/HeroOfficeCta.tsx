"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";

export default function HeroOfficeCta() {
    const { user, dbUser, loading } = useAuth();

    // While auth state loads, render nothing to avoid flashing the wrong CTA.
    if (loading) return null;

    // Guest: invite offices to register.
    if (!user) {
        return (
            <Link
                href="/register?type=office"
                className="bg-white border-2 border-border text-primary px-8 py-3.5 rounded-2xl font-bold text-base md:text-lg hover:border-primary transition-all inline-flex items-center gap-3"
            >
                <span>للمكاتب: انشر وظايفك مجاناً لفترة محدودة</span>
            </Link>
        );
    }

    // Logged-in office: shortcut to post a job from the dashboard.
    if (dbUser?.role === "office") {
        return (
            <Link
                href="/dashboard"
                className="bg-white border-2 border-border text-primary px-8 py-3.5 rounded-2xl font-bold text-base md:text-lg hover:border-primary transition-all inline-flex items-center gap-3"
            >
                <span>انشر وظيفة دلوقتي</span>
            </Link>
        );
    }

    // Logged-in job seeker: no office CTA.
    return null;
}
