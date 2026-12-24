import { jobOfficeAvatar } from "@/lib/office-avatar";
import { saudiCities } from '@/components/home/job-map/saudi-map-data';
import { cityPreviewLimit, type CityJob } from '@/components/home/job-map/city-preview';
import { trustCardChannelLabel, trustJobDisplayName } from '@/lib/trust-job-display-name';
import type { Job } from '@/types';

const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(request: Request) {
    const input = new URL(request.url).searchParams;
    const city = input.get('city');
    if (!city || input.getAll('city').length !== 1 || !saudiCities.some(item => item.name === city)) return json(null, 400);
    const query = new URLSearchParams({ location: city, limit: String(cityPreviewLimit) });
    try {
        const res = await fetch(`${api}/jobs?${query}`, {
            cache: 'no-store', signal: AbortSignal.any([request.signal, AbortSignal.timeout(12000)]),
            headers: { Accept: 'application/json' },
        });
        if (!res.ok) return json(null, 502);
        const data = await res.json();
        // getJobs' failure fallback uses limit 10; don't mistake that for zero jobs.
        if (!data.success || data.data?.metadata?.limit !== cityPreviewLimit || !Array.isArray(data.data.jobs)) return json(null, 502);
        const jobs = (data.data.jobs as Job[]).slice(0, cityPreviewLimit).map((job): CityJob => ({
            id: job._id, title: job.job_info?.job_titles?.[0] || 'وظيفة شاغرة',
            officeAvatar: jobOfficeAvatar(job), company: job.company_name || '', channel: trustCardChannelLabel(trustJobDisplayName(job)),
        }));
        return json({ jobs });
    } catch {
        return json(null, 502);
    }
}
