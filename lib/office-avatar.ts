import type { Job, OfficeAvatarIdentity } from '@/types';

export function publicOfficePhotoBase(kind: OfficeAvatarIdentity['kind'], key: string) {
    const collection = kind === 'registered' ? 'registered-offices' : 'offices';
    const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
    return `${api}/jobs/${collection}/${encodeURIComponent(key)}/photos`;
}

export function officeAvatarUrl(identity?: OfficeAvatarIdentity): string | undefined {
    return identity?.key ? `${publicOfficePhotoBase(identity.kind, identity.key)}/avatar` : undefined;
}

export function jobOfficeAvatar(job: Pick<Job, 'officeAvatar' | 'office' | 'posted_by'>): OfficeAvatarIdentity | undefined {
    // Old list responses still have the original slug/posted_by while their cache ages out.
    if (job.officeAvatar) return job.officeAvatar;
    if (job.office?.slug) return { kind: 'telegram', key: job.office.slug };
    if (job.posted_by && job.posted_by !== 'madar') return { kind: 'registered', key: job.posted_by };
}

export const officeInitial = (name?: string): string => Array.from(name?.trim() || '')[0] || '';
