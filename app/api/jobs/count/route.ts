import { countListingQuery } from '@/lib/listing-job-query';

const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(request: Request) {
    const query = countListingQuery(new URL(request.url).searchParams);
    if (query.toString().length > 2048) return json({ total: null }, 400);
    try {
        const res = await fetch(`${apiBase}/jobs?${query}`, {
            cache: 'no-store', signal: AbortSignal.any([request.signal, AbortSignal.timeout(25000)]),
            headers: { Accept: 'application/json' },
        });
        if (!res.ok) return json({ total: null }, 502);
        const response = await res.json();
        const meta = response?.data?.metadata;
        // The existing service uses limit 10 for an error fallback; successful
        // metadata (including a genuine zero) echoes the requested limit of 1.
        if (!response?.success || meta?.limit !== 1 || !Number.isSafeInteger(meta.total_count) || meta.total_count < 0) {
            return json({ total: null }, 502);
        }
        return json({ total: meta.total_count });
    } catch {
        return json({ total: null }, 502);
    }
}
