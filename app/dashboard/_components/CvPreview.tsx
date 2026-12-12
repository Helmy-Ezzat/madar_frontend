"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { X } from "lucide-react";
import { downloadOfficeApplicationCv } from "@/services/officeDashboardService";

export default function CvPreview({ jobId, applicationId, onClose }: { jobId: string; applicationId: string; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [file, setFile] = useState<{ pdf: PDFDocumentProxy; name: string }>();
    const [page, setPage] = useState(1);
    const [failure, setFailure] = useState(false);
    const [readyPage, setReadyPage] = useState(0);
    const [zoom, setZoom] = useState(false);
    useEffect(() => { dialog.current?.showModal(); }, []);
    useEffect(() => {
        let cancelled = false;
        let loading: { destroy: () => Promise<void> } | undefined;
        const controller = new AbortController();
        void (async () => {
            const [js, cv] = await Promise.all([import("pdfjs-dist"), downloadOfficeApplicationCv(jobId, applicationId, controller.signal)]);
            if (cancelled) return;
            js.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
            const task = js.getDocument({ data: new Uint8Array(await cv.blob.arrayBuffer()), enableXfa: false, disableFontFace: true, useSystemFonts: false, standardFontDataUrl: "/pdf-preview/standard-fonts/", useWasm: false, stopAtErrors: true, isOffscreenCanvasSupported: false, useWorkerFetch: false });
            loading = task;
            const pdf = await task.promise;
            if (!cancelled) setFile({ pdf, name: cv.filename });
        })().catch(() => { if (!cancelled) setFailure(true); });
        return () => { cancelled = true; controller.abort(); if (loading) void loading.destroy().catch(() => {}); };
    }, [jobId, applicationId]);
    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        let rendering: { cancel: () => void } | undefined;
        void (async () => {
            const pdfPage = await file.pdf.getPage(page);
            if (cancelled || !canvas.current) return;
            const base = pdfPage.getViewport({ scale: 1 });
            const scale = Math.min(2, 1500 / Math.max(base.width, base.height));
            const viewport = pdfPage.getViewport({ scale });
            canvas.current.width = Math.ceil(viewport.width);
            canvas.current.height = Math.ceil(viewport.height);
            const task = pdfPage.render({ canvas: canvas.current, viewport, annotationMode: 0 });
            rendering = task;
            await task.promise;
            if (!cancelled) setReadyPage(page);
        })().catch(() => { if (!cancelled) setFailure(true); });
        return () => { cancelled = true; rendering?.cancel(); };
    }, [file, page]);
    return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}
        aria-label="عرض السيرة الذاتية" className="fixed inset-0 m-auto w-[calc(100%-1.25rem)] max-w-3xl rounded-2xl bg-white p-0 text-text-main shadow-xl backdrop:bg-black/55">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="min-w-0"><h2 className="text-base font-bold">السيرة الذاتية</h2>{file && <bdi className="block truncate text-xs text-text-muted">{file.name}</bdi>}</div>
            <button type="button" onClick={onClose} aria-label="إغلاق المعاينة" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"><X size={20} /></button>
        </header>
        {failure ? <p role="alert" className="p-5 text-sm text-text-body">معرفناش نعرض الملف هنا. تقدر تنزّله من قائمة الإجراءات.</p> : <div className="max-h-[66dvh] overflow-auto bg-surface p-3">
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
