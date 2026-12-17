"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMadarBack } from "@/lib/use-madar-back";

/** Site back action, with a real link for direct arrivals and modified clicks. */
export default function BackLink({ href }: { href: string }) {
    const goBack = useMadarBack();
    return (
        <Link href={href} onNavigate={goBack} className="inline-flex w-fit items-center gap-1 text-primary text-sm font-bold hover:underline">
            <ArrowRight aria-hidden="true" className="w-4 h-4 shrink-0" />
            رجوع
        </Link>
    );
}
