"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Share2 } from "lucide-react";
import { useToast } from "@/components/Toast";
import Modal from "@/components/Modal";
import { publicJobUrl, shareJob } from "@/lib/job-share";

export default function ShareJobButton({ jobId, title, variant = "icon" }: {
    jobId: string;
    title?: string;
    variant?: "icon" | "labeled";
}) {
    const toast = useToast();
    const buttonRef = useRef<HTMLButtonElement>(null);
    const busy = useRef(false);
    const [showLink, setShowLink] = useState(false);
    const closeLink = useCallback(() => {
        setShowLink(false);
        buttonRef.current?.focus();
    }, []);
    const url = publicJobUrl(jobId);
    const label = "مشاركة الوظيفة";

    async function handleClick() {
        if (busy.current) return;
        busy.current = true;
        try {
            const result = await shareJob(navigator, { title: title || "وظيفة على مدار", url }, window.matchMedia("(pointer: coarse)").matches);
            if (result === "copied") toast("تم نسخ رابط الوظيفة");
            if (result === "manual") setShowLink(true);
        } finally {
            busy.current = false;
        }
    }

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                onClick={handleClick}
                aria-label={label}
                title={label}
                className={`pointer-events-auto inline-flex items-center justify-center bg-white border border-slate-200 text-slate-500 shadow-sm transition-colors cursor-pointer hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    variant === "labeled"
                        ? "min-h-11 gap-2 px-3.5 rounded-lg text-xs font-semibold"
                        : "size-11 rounded-full"
                }`}
            >
                <Share2 className="size-4 shrink-0" aria-hidden="true" />
                {variant === "labeled" && <span>مشاركة</span>}
            </button>
            {showLink && createPortal(
                <Modal open title="رابط الوظيفة" onClose={closeLink}>
                    <label className="block text-sm text-text-muted">
                        انسخ الرابط يدويًا:
                        <input
                            type="text"
                            dir="ltr"
                            readOnly
                            value={url}
                            ref={(input) => { if (input) { input.focus(); input.select(); } }}
                            onFocus={(event) => event.currentTarget.select()}
                            className="mt-2 w-full rounded-lg border border-border p-2 text-sm text-text-main"
                        />
                    </label>
                </Modal>,
                document.body,
            )}
        </>
    );
}
