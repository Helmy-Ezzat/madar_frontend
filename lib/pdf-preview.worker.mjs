import { ensurePdfPromiseSupport } from './pdf-promise-compat.mjs';
ensurePdfPromiseSupport();
await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs');
