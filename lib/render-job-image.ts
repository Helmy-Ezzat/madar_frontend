import { create } from "qrcode";
import type { JobImageData } from "@/lib/job-image-data";
import { publicJobUrl } from "@/lib/job-share";

const WIDTH = 1080;
const EDGE = 66;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, limit: number): string[] {
    const segmenter = new Intl.Segmenter("ar", { granularity: "grapheme" });
    const words = text.split(" ").flatMap((word) => {
        if (ctx.measureText(word).width <= width) return word;
        const parts: string[] = [];
        let part = "";
        for (const { segment } of segmenter.segment(word)) {
            if (part && ctx.measureText(part + segment).width > width) {
                parts.push(part);
                part = "";
            }
            part += segment;
        }
        parts.push(part);
        return parts;
    });
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > width) {
            lines.push(line);
            line = word;
        } else {
            line = next;
        }
    }
    if (line) lines.push(line);
    if (lines.length <= limit) return lines;
    let last = lines[limit - 1];
    const graphemes = Array.from(segmenter.segment(last), ({ segment }) => segment);
    while (graphemes.length && ctx.measureText(last + "…").width > width) {
        graphemes.pop();
        last = graphemes.join("").trimEnd();
    }
    return [...lines.slice(0, limit - 1), `${last}…`];
}

export async function renderJobImage(data: JobImageData): Promise<File> {
    const style = getComputedStyle(document.body);
    const family = style.fontFamily;
    const navy = style.getPropertyValue("--color-primary-deep").trim() || "#0E1E63";
    const accent = style.getPropertyValue("--color-primary").trim() || "#2352FF";
    const tint = style.getPropertyValue("--color-primary-tint").trim() || "#EDF2FF";
    const font = (weight: number, size: number) => `${weight} ${size}px ${family}`;
    const sample = `مدار إعلان وظيفة المكتب الموقع الراتب رابط ${data.title} ${data.office} ${data.location} ${data.salary} 0123456789`;
    // A missing web font should not stop the export; Canvas still has the site's CSS fallbacks.
    await Promise.allSettled([document.fonts.load(font(600, 32), sample), document.fonts.load(font(700, 66), sample)]);

    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable");
    const columns = [
        ["المكتب", data.office],
        ["الموقع", data.location],
        ["الراتب", data.salary],
    ];
    const right = WIDTH - EDGE;
    const ins = 34;
    const inner = WIDTH - EDGE * 2 - ins * 2;
    ctx.font = font(700, 66);
    const titles = wrap(ctx, data.title, inner, 4);
    ctx.font = font(600, 36);
    const rows = columns.map(([label, value]) => ({ label, lines: wrap(ctx, value || "غير مذكور", inner, 3) }));
    const titleBox = 126 + titles.length * 82;
    const rowsHeight = rows.reduce((sum, row) => sum + 69 + row.lines.length * 49, 0);
    canvas.height = 168 + titleBox + 32 + rowsHeight + 30 + 246 + EDGE;

    function rect(x: number, y: number, w: number, h: number, radius: number, color: string) {
        ctx!.fillStyle = color;
        ctx!.beginPath();
        ctx!.roundRect(x, y, w, h, radius);
        ctx!.fill();
    }
    function rtl(text: string, x: number, y: number, size: number, weight: number, color: string) {
        ctx!.direction = "rtl";
        ctx!.textAlign = "right";
        ctx!.textBaseline = "alphabetic";
        ctx!.font = font(weight, size);
        ctx!.fillStyle = color;
        ctx!.fillText(text, x, y);
    }

    ctx.fillStyle = "#F4F7FC";
    ctx.fillRect(0, 0, WIDTH, canvas.height);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, WIDTH, 12);
    rtl("مدار", right, 118, 56, 700, navy);
    rtl("وظائف الخارج", EDGE + 187, 112, 32, 600, "#475569");
    rect(EDGE, 168, WIDTH - EDGE * 2, titleBox, 35, navy);
    rtl(data.closed ? "انتهى التقديم" : "إعلان وظيفة", right - ins, 229, 31, 600, "#C8D4FF");
    titles.forEach((line, i) => rtl(line, right - ins, 312 + i * 82, 66, 700, "#FFFFFF"));

    let y = 168 + titleBox + 32;
    rect(EDGE, y, WIDTH - EDGE * 2, rowsHeight, 30, "#FFFFFF");
    for (const [i, row] of rows.entries()) {
        rtl(row.label, right - ins, y + 43, 28, 700, accent);
        row.lines.forEach((line, j) => rtl(line, right - ins, y + 90 + j * 49, 36, 600, "#172554"));
        y += 69 + row.lines.length * 49;
        if (i < rows.length - 1) {
            ctx.fillStyle = "#E2E8F0";
            ctx.fillRect(EDGE + ins, y, inner, 2);
        }
    }

    y += 30;
    rect(EDGE, y, WIDTH - EDGE * 2, 246, 30, tint);
    const url = publicJobUrl(data.id);
    const matrix = create(url, { errorCorrectionLevel: "M" }).modules;
    const dot = Math.floor(206 / (matrix.size + 8));
    const size = dot * (matrix.size + 8);
    const qx = EDGE + 27;
    const qy = y + Math.round((246 - size) / 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(qx, qy, size, size);
    ctx.fillStyle = navy;
    for (let row = 0; row < matrix.size; row++) {
        for (let col = 0; col < matrix.size; col++) {
            if (matrix.get(row, col)) ctx.fillRect(qx + (col + 4) * dot, qy + (row + 4) * dot, dot, dot);
        }
    }
    rtl(data.closed ? "عرض تفاصيل الوظيفة" : "التفاصيل وطريقة التقديم", right - ins, y + 86, 39, 700, navy);
    rtl("امسح الرمز أو افتح الرابط", right - ins, y + 137, 28, 600, "#475569");
    ctx.direction = "ltr";
    ctx.textAlign = "right";
    ctx.font = font(600, 26);
    ctx.fillText(url.replace("https://", ""), right - ins, y + 183, right - ins - (qx + size + 28));

    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((value) => value ? resolve(value) : reject(new Error("PNG encoding failed")), "image/png");
    });
    return new File([blob], `madar-job-${encodeURIComponent(data.id)}.png`, { type: "image/png" });
}
