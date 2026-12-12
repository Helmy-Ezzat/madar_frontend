import { ensurePdfPromiseSupport } from './pdf-promise-compat.mjs';
ensurePdfPromiseSupport();
await import('pdfjs-dist/build/pdf.worker.min.mjs');
