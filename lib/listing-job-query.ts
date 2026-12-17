import type { GetJobsArgs } from '../types';
import { getTrustSource, TRUST_SOURCE_PARAM } from './trust-job-display-name.ts';

/** Narrow allowlist from the listing URL. Reuse the same mapping as the job list. */
export type ListingJobFilters = {
    q?: string;
    search?: string;
    location?: string;
    company?: string;
    specialization?: string;
    date_posted?: string;
    trust_source?: string | string[];
};

export function listingJobArgs(query: ListingJobFilters): GetJobsArgs {
    return {
        search: query.q || query.search,
        location: query.location,
        company: query.company,
        specialization: query.specialization,
        date_posted: query.date_posted,
        trustSource: getTrustSource(query.company, query.trust_source),
    };
}

export function jobApiQuery(args: GetJobsArgs): URLSearchParams {
    const params = new URLSearchParams();
    if (args.page) params.set('page', String(args.page));
    if (args.limit) params.set('limit', String(args.limit));
    if (args.search) params.set('search', args.search);
    if (args.location) params.set('location', args.location);
    if (args.company) params.set('company', args.company);
    if (args.specialization) params.set('specialization', args.specialization);
    if (args.date_posted) params.set('date_posted', args.date_posted);
    if (args.trustSource) params.set(TRUST_SOURCE_PARAM, args.trustSource);
    if (args.office) params.set('office', args.office);
    if (args.postedBy) params.set('posted_by', args.postedBy);
    return params;
}

export function countListingQuery(query: URLSearchParams): URLSearchParams {
    const read = (key: string) => {
        const values = query.getAll(key);
        // Next listing props use the submitted value, or array-to-string for repeated values.
        return values.length ? values.join(',') : undefined;
    };
    const source = query.getAll(TRUST_SOURCE_PARAM);
    const args = listingJobArgs({
        q: read('q'), search: read('search'), location: read('location'), company: read('company'),
        specialization: read('specialization'), date_posted: read('date_posted'),
        trust_source: source.length === 1 ? source[0] : undefined,
    });
    return jobApiQuery({ ...args, page: 1, limit: 1 });
}
