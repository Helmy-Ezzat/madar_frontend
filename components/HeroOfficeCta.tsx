"use client";

import Link from "next/link";
import BackOriginLink from "@/components/BackOriginLink";
import { Building2, Plus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

// The button's height is reserved from the very first paint so it appearing
// after the auth check never shifts the content below it (CLS).
const SLOT = "min-h-[60px] flex items-center justify-center";
const CTA = "inline-flex max-w-full min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-border bg-white px-3 py-2 text-center text-base font-bold leading-[18px] text-primary transition-colors hover:border-primary sm:px-8 sm:py-3.5 md:text-lg md:leading-7";

export default function HeroOfficeCta() {
    const { user, dbUser, loading } = useAuth();

    // While auth state loads, render the reserved empty slot only.
    if (loading) return <div className={SLOT} aria-hidden="true" />;

    // Guest: invite offices to register.
    if (!user) {
        return (
            <div className={SLOT}>
                <BackOriginLink
                    href="/register?type=office"
                    className={CTA}
                >
                    <Building2 aria-hidden="true" className="size-4 shrink-0" />
                    <span>للمكاتب: انشر وظايفك مجاناً لفترة محدودة</span>
                </BackOriginLink>
            </div>
        );
    }

    // Logged-in office: shortcut to post a job from the dashboard.
    if (dbUser?.role === "office") {
        return (
            <div className={SLOT}>
                <Link
                    href="/dashboard"
                    className={CTA}
                >
                    <Plus aria-hidden="true" className="size-4 shrink-0" />
                    <span>انشر وظيفة دلوقتي</span>
                </Link>
            </div>
        );
    }

    // Logged-in job seeker: no office CTA, but keep the reserved slot so the
    // layout matches what guests see (no shift if auth state changes).
    return <div className={SLOT} aria-hidden="true" />;
}
