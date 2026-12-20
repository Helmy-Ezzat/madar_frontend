import { createHmac, timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { publicJobsTag, registeredOfficeJobsTag, registeredOfficeTag, telegramOfficeTag } from '@/lib/public-cache-tags';

export const runtime = 'nodejs';
const safeUid = /^[A-Za-z0-9_-]{1,128}$/;
const signatureFormat = /^[a-f0-9]{64}$/;
const invalid = (status: number) => new Response(null, { status });
export async function POST(request: Request) {
    const secret = process.env.MADAR_CACHE_SIGNAL_SECRET;
    if (!secret || secret.length < 32) return invalid(503);
    const timestamp = request.headers.get('x-madar-timestamp') ?? '';
    const signature = request.headers.get('x-madar-signature') ?? '';
    if (!/^\d{10}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 30 || !signatureFormat.test(signature)) return invalid(401);
    if (!request.body || !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) return invalid(415);
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 1024) { void reader.cancel(); return invalid(413); }
        chunks.push(value);
    }
    const body = Buffer.concat(chunks);
    const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(body).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return invalid(401);
    let event: unknown;
    try { event = JSON.parse(body.toString('utf8')); } catch { return invalid(400); }
    if (!event || typeof event !== 'object' || Array.isArray(event) || !('type' in event) || !Object.keys(event).every(key => key === 'type' || key === 'officeUid' || key === 'officeSlug')) return invalid(400);
    const uid = 'officeUid' in event ? event.officeUid : undefined;
    if (uid !== undefined && (typeof uid !== 'string' || !safeUid.test(uid))) return invalid(400);
    const slug = 'officeSlug' in event ? event.officeSlug : undefined;
    if (slug !== undefined && (event.type !== 'office-profile' || typeof slug !== 'string' || !safeUid.test(slug))) return invalid(400);
    const expire = (tag: string) => revalidateTag(tag, { expire: 0 });
    if (event.type === 'office-profile' && typeof uid === 'string') {
        expire(registeredOfficeTag(uid));
        if (typeof slug === 'string') expire(telegramOfficeTag(slug));
    }
    else if (event.type === 'published-job') {
        expire(publicJobsTag);
        if (typeof uid === 'string') {
            expire(registeredOfficeJobsTag(uid));
            expire(registeredOfficeTag(uid));
        }
    } else return invalid(400);
    return new Response(null, { status: 204 });
}
