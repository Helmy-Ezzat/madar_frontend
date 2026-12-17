// @/services/jobService.ts
import { Job, JobsResponse, GetJobsArgs } from "@/types";
import { jobApiQuery } from "@/lib/listing-job-query";
import { publicJobsTag, registeredOfficeJobsTag } from "@/lib/public-cache-tags";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export const getJobs = async (args: GetJobsArgs): Promise<JobsResponse> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout (HF cold start)

    try {
        const params = jobApiQuery(args);

        const res = await fetch(`${API_BASE_URL}/jobs?${params.toString()}`, {
            next: { revalidate: 15, tags: args.postedBy ? [registeredOfficeJobsTag(args.postedBy)] : args.office ? [] : [publicJobsTag] }, // Revalidate every 15 seconds
            signal: controller.signal,
            headers: {
                "Accept": "application/json",
            }
        });

        clearTimeout(timeoutId);

        if (!res.ok) {
            throw new Error(`Failed to fetch jobs: ${res.statusText}`);
        }

        const json = await res.json();
        return json.data;
    } catch (error) {
        clearTimeout(timeoutId);
        console.error("Fetch Error (getJobs):", error);
        return {
            jobs: [],
            metadata: {
                page: 1,
                limit: 10,
                total_count: 0,
                total_pages: 0,
                has_next_page: false,
                has_previous_page: false,
            }
        };
    }
};

export const getJobById = async (jobId: string): Promise<Job | null> => {
    try {
        const res = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
            cache: "no-store",
            headers: {
                "Accept": "application/json",
            }
        });

        if (!res.ok) {
            if (res.status === 404) return null;
            throw new Error(`Failed to fetch job ${jobId}: ${res.statusText}`);
        }

        const json = await res.json();
        return json.data;
    } catch (error) {
        // Network/backend failures are not 404s: rethrow so the route's
        // error boundary handles them instead of rendering not-found.
        console.error("Fetch Error (getJobById):", error);
        throw error;
    }
};

export async function getJobsMapLocations(): Promise<{ name: string; count: number }[] | null> {
    try {
        const res = await fetch(`${API_BASE_URL}/jobs/map-locations`, {
            signal: AbortSignal.timeout(12000), next: { revalidate: 15, tags: [publicJobsTag] },
            headers: { Accept: 'application/json' },
        });
        if (!res.ok) return null;
        const result = await res.json();
        if (!result.success || !Array.isArray(result.data)) return null;
        return result.data.filter((row: { name: unknown; count: unknown }) => typeof row.name === 'string' && typeof row.count === 'number' && Number.isSafeInteger(row.count) && row.count > 0);
    } catch { return null; }
}
