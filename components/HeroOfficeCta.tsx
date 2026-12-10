"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";

// The button's height is reserved from the very first paint so it appearing
// after the auth check never shifts the content below it (CLS).
const SLOT = "min-h-[60px] flex items-center justify-center";

export default function HeroOfficeCta() {
    const { user, dbUser, loading } = useAuth();

    // While auth state loads, render the reserved empty slot only.
    if (loading) return <div className={SLOT} aria-hidden="true" />;

    // Guest: invite offices to register.
    if (!user) {
        return (
            <div className={SLOT}>
                <Link
                    href="/register?type=office"
                    className="bg-white border-2 border-border text-primary px-8 py-3.5 rounded-2xl font-bold text-base md:text-lg hover:border-primary transition-all inline-flex items-center gap-3"
                >
                    <span>للمكاتب: انشر وظايفك مجاناً لفترة محدودة</span>
                </Link>
            </div>
        );
    }

    // Logged-in office: shortcut to post a job from the dashboard.
    if (dbUser?.role === "office") {
        return (
            <div className={SLOT}>
                <Link
                    href="/dashboard"
                    className="bg-white border-2 border-border text-primary px-8 py-3.5 rounded-2xl font-bold text-base md:text-lg hover:border-primary transition-all inline-flex items-center gap-3"
                >
                    <span>انشر وظيفة دلوقتي</span>
                </Link>
            </div>
        );
    }

    // Logged-in job seeker: no office CTA, but keep the reserved slot so the
    // layout matches what guests see (no shift if auth state changes).
    return <div className={SLOT} aria-hidden="true" />;
}
