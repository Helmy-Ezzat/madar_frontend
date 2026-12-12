"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Download, X } from "lucide-react";
import { ensurePdfPromiseSupport } from "@/lib/pdf-promise-compat.mjs";
import { downloadOfficeApplicationCv } from "@/services/officeDashboardService";

type FailureStage = 'fetch' | 'import' | 'read' | 'worker' | 'open' | 'open-other' | 'password' | 'invalid' | 'transfer' | 'timeout' | 'page' | 'paint';
const diagnosticVersion = 'CV2';

function openingFailure(error: unknown): FailureStage {
    if (error instanceof Error) {
        switch (error.name) {
            case "PasswordException": return "password";
            case "InvalidPDFException": return "invalid";
            case "DataCloneError": return "transfer";
        }
    }
    return "open-other";
}


export default function CvPreview({ jobId, applicationId, applicantName, onClose }: { jobId: string; applicationId: string; applicantName?: string; onClose: () => void }) {
    const titleId = useId();
    const dialog = useRef<HTMLDialogElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [file, setFile] = useState<{ pdf: PDFDocumentProxy; name: string }>();
    const [page, setPage] = useState(1);
    const [failure, setFailure] = useState<FailureStage>();
    const [copied, setCopied] = useState(false);
    const [retry, setRetry] = useState(0);
    const attachment = useRef<{ blob: Blob; filename: string } | null>(null);
    const [readyPage, setReadyPage] = useState(0);
    const [zoom, setZoom] = useState(false);
    useEffect(() => { dialog.current?.showModal(); }, []);
    useEffect(() => {
        let cancelled = false;
        let loading: { destroy: () => Promise<void> } | undefined;
        let worker: Worker | undefined;
        let startupDeadline: number | undefined;
        const controller = new AbortController();
        let stage: FailureStage = "fetch";
        void (async () => {
            let cv;
            try { cv = await downloadOfficeApplicationCv(jobId, applicationId, controller.signal); }
            catch { if (!cancelled) setFailure("fetch"); return; }
            if (cancelled) return;
            attachment.current = cv;
            stage = "import";
            ensurePdfPromiseSupport();
            const js = await import("pdfjs-dist/legacy/build/pdf.mjs");
            if (cancelled) return;
            stage = "read";
            const data = new Uint8Array(await cv.blob.arrayBuffer());
            if (cancelled) return;
            // Turbopack's worker bootstrap uses importScripts, which requires a classic worker.
            stage = "worker";
            worker = new Worker(new URL("../../../lib/pdf-preview.worker.mjs", import.meta.url));
            const failedStartup = new Promise<{ stage: "worker" | "timeout" }>(resolve => {
                worker?.addEventListener("error", () => resolve({ stage: "worker" }), { once: true });
                startupDeadline = window.setTimeout(() => resolve({ stage: "timeout" }), 12000);
            });
            const pdfWorker = js.PDFWorker.create({ port: worker });
            stage = "open";
            const task = js.getDocument({ data, worker: pdfWorker, enableXfa: false, disableFontFace: true, useSystemFonts: false,
                standardFontDataUrl: "/pdf-preview/standard-fonts/", useWasm: false, stopAtErrors: true, isOffscreenCanvasSupported: false, useWorkerFetch: false });
            loading = task;
            const result = await Promise.race([task.promise.then(pdf => ({ pdf })), failedStartup]);
            if (cancelled) return;
            if ("stage" in result) {
                setFailure(result.stage);
                worker.terminate();
                return;
            }
            setFile({ pdf: result.pdf, name: cv.filename });
        })().catch((error: unknown) => {
            if (!cancelled) setFailure(stage === "open" ? openingFailure(error) : stage);
            worker?.terminate();
        }).finally(() => window.clearTimeout(startupDeadline));
        return () => {
            cancelled = true; controller.abort(); attachment.current = null;
            window.clearTimeout(startupDeadline);
            if (loading) void loading.destroy().catch(() => {}).finally(() => worker?.terminate());
            else worker?.terminate();
        };
    }, [jobId, applicationId, retry]);
    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        let stage: FailureStage = "page";
        let rendering: { cancel: () => void } | undefined;
        void (async () => {
            const pdfPage = await file.pdf.getPage(page);
            if (cancelled || !canvas.current) return;
            const base = pdfPage.getViewport({ scale: 1 });
            const scale = Math.min(2, 1500 / Math.max(base.width, base.height));
            const viewport = pdfPage.getViewport({ scale });
            canvas.current.width = Math.ceil(viewport.width);
            canvas.current.height = Math.ceil(viewport.height);
            stage = "paint";
            const task = pdfPage.render({ canvas: canvas.current, viewport, annotationMode: 0 });
            rendering = task;
            await task.promise;
            if (!cancelled) setReadyPage(page);
        })().catch(() => { if (!cancelled) setFailure(stage); });
        return () => { cancelled = true; rendering?.cancel(); };
    }, [file, page]);
    const failureMessage = failure === "fetch" ? "معرفناش نجيب ملف السيرة الذاتية. جرّب تاني."
        : failure === "password" ? "الملف محمي بكلمة سر. نزّله وافتحه على جهازك لو معاك كلمة السر."
        : failure === "invalid" ? "العارض مش قادر يقرأ الملف كـPDF. تقدر تنزّله وتجرّب تفتحه على جهازك."
        : "معرفناش نعرض الـPDF جوّه مدار. تقدر تنزّله وتفتحه على جهازك.";
    const diagnostic = failure ? `${diagnosticVersion}-${failure.toUpperCase()}` : null;
    async function copyDiagnostic() {
        if (!diagnostic) return;
        try {
            await navigator.clipboard.writeText(diagnostic);
            setCopied(true);
        } catch { setCopied(false); }
    }
    const download = () => {
        const cv = attachment.current;
        if (!cv) return;
        const url = URL.createObjectURL(cv.blob);
        const link = document.createElement("a");
        link.href = url; link.download = cv.filename; link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}
        aria-labelledby={titleId} className="fixed inset-0 m-auto w-[calc(100%-1.25rem)] max-w-3xl rounded-2xl bg-white p-0 text-text-main shadow-xl backdrop:bg-black/55">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="min-w-0"><h2 id={titleId} className="text-base font-bold wrap-anywhere">السيرة الذاتية{applicantName?.trim() ? <>: <bdi>{applicantName.trim()}</bdi></> : null}</h2>{file && <bdi className="block truncate text-xs text-text-muted">{file.name}</bdi>}</div>
            <button type="button" onClick={onClose} aria-label="إغلاق المعاينة" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"><X size={20} /></button>
        </header>
        {failure ? <div role="alert" className="space-y-2 p-5 text-sm text-text-body">
            <p>{failureMessage}</p>
            {failure === "fetch" ? <button type="button" onClick={() => { setFailure(undefined); setCopied(false); setRetry(n => n + 1); }} className="min-h-11 px-2 font-bold text-primary">حاول تاني</button>
                : <button type="button" onClick={download} className="inline-flex min-h-11 items-center gap-2 px-2 font-bold text-primary"><Download size={17} aria-hidden="true" /> تحميل الـCV</button>}
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-text-muted">
                <span>رمز المشكلة:</span> <bdi dir="ltr" className="select-all font-mono">{diagnostic}</bdi>
                <button type="button" className="min-h-11 px-2 font-semibold text-primary" onClick={copyDiagnostic}>نسخ الرمز</button>
                <span role="status">{copied ? "تم النسخ" : ""}</span>
            </div>
        </div> : <div className="max-h-[66dvh] overflow-auto bg-surface p-3">
            {readyPage !== page && <p role="status" className="p-3 text-sm text-text-muted">جاري فتح المعاينة...</p>}
            <canvas ref={canvas} hidden={readyPage !== page} aria-label={`معاينة صفحة ${page}`} className={`mx-auto block h-auto bg-white shadow-sm ${zoom ? "w-[46rem] max-w-none" : "max-w-full"} ${readyPage !== page ? "!hidden" : ""}`} />
        </div>}
        {file && !failure && <footer className="flex items-center justify-between gap-2 border-t border-border px-4 py-2 text-sm">
            <button type="button" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="min-h-11 px-2 text-primary disabled:opacity-40">السابق</button>
            <span aria-live="polite">صفحة {page} من {file.pdf.numPages}</span>
            <button type="button" aria-pressed={zoom} onClick={() => setZoom(value => !value)} className="min-h-11 px-2 text-primary">{zoom ? "ملاءمة" : "تكبير"}</button>
            <button type="button" disabled={page === file.pdf.numPages} onClick={() => setPage(p => p + 1)} className="min-h-11 px-2 text-primary disabled:opacity-40">التالي</button>
        </footer>}
    </dialog>;
}
