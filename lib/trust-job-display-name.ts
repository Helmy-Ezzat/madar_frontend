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
    switch (job.channel_username?.trim().replace(/^@/, '').toLowerCase()) {
        case 'trustgroupksa': return TRUST_DISPLAY_TITLES.transfer;
        case 'jobwayegypt': return TRUST_DISPLAY_TITLES.medical;
        default: return undefined;
    }
}
