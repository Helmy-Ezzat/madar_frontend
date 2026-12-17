export const TRUST_OFFICE_NAME = 'شركة تراست جروب';
export const TRUST_OFFICE_SLUG = 'office-878';
export const TRUST_OFFICE_LICENSE = '878';

export const TRUST_DISPLAY_TITLES = {
    transfer: 'تراست جروب | نقل خدمات',
    medical: 'تراست جروب | توظيف طبي (جوب واي)',
} as const;

/** Display only. Job and office identity, links, and company search are unchanged. */
export function trustJobDisplayName(job: {
    company_name: string;
    license_number?: string;
    office?: { slug: string } | null;
    channel_username?: string;
    posted_by?: string;
}): string | undefined {
    if (job.posted_by || job.company_name !== TRUST_OFFICE_NAME) return undefined;
    if (job.office ? job.office.slug !== TRUST_OFFICE_SLUG : job.license_number !== TRUST_OFFICE_LICENSE) return undefined;
    return trustTelegramDisplayTitle(job.channel_username);
}

export function trustTelegramDisplayTitle(username?: string | null): string | undefined {
    switch (username?.trim().replace(/^@/, '').toLowerCase()) {
        case 'trustgroupksa': return TRUST_DISPLAY_TITLES.transfer;
        case 'jobwayegypt': return TRUST_DISPLAY_TITLES.medical;
        default: return undefined;
    }
}

/** On cards the company is already on its own line; show only the channel below it. */
export function trustCardChannelLabel(sourceTitle?: string | null): string | undefined {
    switch (sourceTitle) {
        case TRUST_DISPLAY_TITLES.transfer: return 'نقل خدمات';
        case TRUST_DISPLAY_TITLES.medical: return 'توظيف طبي (جوب واي)';
        default: return undefined;
    }
}

// Keep the exact public titles for filters, details, alerts and image exports.
export const TRUST_SOURCE_PARAM = 'trust_source';
export const TRUST_SOURCES = { ...TRUST_DISPLAY_TITLES, general: 'القناة العامة' } as const;
export type TrustSource = keyof typeof TRUST_SOURCES;

export function getTrustSource(company: unknown, source: unknown): TrustSource | undefined {
    if (company !== TRUST_OFFICE_NAME || typeof source !== 'string') return undefined;
    return Object.hasOwn(TRUST_SOURCES, source) ? source as TrustSource : undefined;
}

export function trustSourceFromQuery(query: Pick<URLSearchParams, 'getAll'>): TrustSource | undefined {
    const companies = query.getAll('company');
    const sources = query.getAll(TRUST_SOURCE_PARAM);
    return companies.length === 1 && sources.length === 1 ? getTrustSource(companies[0], sources[0]) : undefined;
}

export function clearInactiveTrustSource(query: URLSearchParams, officeChanged = false) {
    if (officeChanged || !trustSourceFromQuery(query)) query.delete(TRUST_SOURCE_PARAM);
}

/** Count selected filters, not search text, pagination or the default date. */
export function countSelectedJobFilters(query: Pick<URLSearchParams, 'get' | 'getAll'>): number {
    const facets = ['company', 'location', 'specialization'].filter(key => !!query.get(key)).length;
    const date = ['24h', '7d', '30d'].includes(query.get('date_posted') ?? '') ? 1 : 0;
    return facets + date + (trustSourceFromQuery(query) ? 1 : 0);
}
