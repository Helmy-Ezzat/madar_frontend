"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Download, Loader2, Share2 } from "lucide-react";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import type { JobImageData } from "@/lib/job-image-data";
import { publicJobUrl } from "@/lib/job-share";

type GeneratedImage = { file: File; preview: string };

function ImagePreview({ file, preview, data }: GeneratedImage & { data: JobImageData }) {
    const [shareFailed, setShareFailed] = useState(false);
    const busy = useRef(false);
    const shareData = { files: [file] };
    const canShare = typeof navigator.share === "function" && navigator.canShare?.(shareData);

    async function shareImage() {
        if (busy.current || !canShare) return;
        busy.current = true;
        setShareFailed(false);
        try {
            await navigator.share(shareData);
        } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) setShareFailed(true);
        } finally {
            busy.current = false;
        }
    }

    return (
        <div className="space-y-4">
            {/* A local blob URL is not a remote image to optimize. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt={`بطاقة ${data.title}`} className="mx-auto max-h-[49dvh] max-w-full rounded-xl object-contain" />
            <div className="flex flex-wrap items-center gap-2">
                <a href={preview} download={file.name} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
                    <Download aria-hidden="true" className="size-4" /> تنزيل الصورة
                </a>
                {canShare && <Button variant="info" className="min-h-11 px-4 text-sm font-semibold" onClick={shareImage}>
                    <Share2 aria-hidden="true" className="size-4" /> مشاركة الصورة
                </Button>}
                <a href={publicJobUrl(data.id)} target="_blank" rel="noopener noreferrer" className="px-2 py-2 text-sm font-semibold text-primary underline underline-offset-4">
                    رابط الوظيفة
                </a>
            </div>
            {shareFailed && <p role="status" className="text-sm text-text-muted">المشاركة مش متاحة حاليًا. تقدر تنزّل الصورة وتشاركها.</p>}
        </div>
    );
}

export default function JobImageButton({ data, variant = "icon" }: { data: JobImageData; variant?: "icon" | "labeled" }) {
    const button = useRef<HTMLButtonElement>(null);
    const busy = useRef(false);
    const [pending, setPending] = useState(false);
    const [result, setResult] = useState<GeneratedImage | "error" | null>(null);
    const close = useCallback(() => {
        setResult(null);
        button.current?.focus();
    }, []);

    useEffect(() => {
        if (!result || result === "error") return;
        return () => URL.revokeObjectURL(result.preview);
    }, [result]);

    async function openImage() {
        if (busy.current) return;
        busy.current = true;
        setPending(true);
        try {
            const { renderJobImage } = await import("@/lib/render-job-image");
            const file = await renderJobImage(data);
            setResult({ file, preview: URL.createObjectURL(file) });
        } catch {
            setResult("error");
        } finally {
            busy.current = false;
            setPending(false);
        }
    }

    return (
        <>
            <button
                ref={button}
                type="button"
                aria-label="صورة الوظيفة"
                title="صورة الوظيفة"
                aria-busy={pending}
                onClick={openImage}
                className={`pointer-events-auto inline-flex items-center justify-center border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors cursor-pointer hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${variant === "labeled" ? "min-h-11 gap-2 rounded-lg px-3.5 text-xs font-semibold" : "size-11 rounded-full"}`}
            >
                {pending ? <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin" /> : <Camera aria-hidden="true" className="size-4 shrink-0" />}
                {variant === "labeled" && <span>صورة الوظيفة</span>}
            </button>
            {result && createPortal(
                <Modal open title="صورة الوظيفة" onClose={close}>
                    {result === "error"
                        ? <p role="alert" className="text-sm text-text-muted">ما قدرناش نجهّز الصورة. جرّب تاني أو شارك رابط الوظيفة.</p>
                        : <ImagePreview {...result} data={data} />}
                </Modal>, document.body,
            )}
        </>
    );
}
