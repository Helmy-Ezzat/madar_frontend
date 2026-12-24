import type { OfficeAvatarIdentity } from "@/types";
export const cityPreviewLimit = 4;
export type CityJob = { id: string; title: string; company: string; channel?: string; officeAvatar?: OfficeAvatarIdentity };

export async function loadCityJobs(city: string, signal: AbortSignal): Promise<CityJob[]> {
    const query = new URLSearchParams({ city });
    const res = await fetch(`/api/jobs/map?${query}`, { signal });
    if (!res.ok) throw Error('city preview unavailable');
    const result: { jobs: CityJob[] } = await res.json();
    if (!Array.isArray(result.jobs)) throw Error('missing jobs');
    return result.jobs;
}
