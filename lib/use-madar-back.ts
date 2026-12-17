"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { canReturnToMadarPage, rememberBackArrival } from "@/lib/madar-back";

export function useMadarBack() {
    const pathname = usePathname();
    useEffect(() => {
        rememberBackArrival();
    }, [pathname]);

    return (event: { preventDefault: () => void }) => {
        if (!canReturnToMadarPage()) return;
        event.preventDefault();
        window.history.back();
    };
}
