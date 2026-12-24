import type { TrustSource } from "@/lib/trust-job-display-name";
export interface JobInfo {
    job_titles: string[];
    location: string;
    salary: string;
    experience?: string;
    summary?: string;
}

export type OfficeAvatarIdentity = { kind: 'registered' | 'telegram'; key: string };

export interface Job {
    _id: string;
    channel_title: string;
    channel_username: string;
    company_name: string;
    /** Optional job-specific label on saved-job responses; company_name is the official identity. */
    officeDisplayName?: string;
    officeAvatar?: OfficeAvatarIdentity;
    license_number: string;
    source_link: string;
    message_id: number;
    job_info: JobInfo;
    is_job: boolean;
    raw_text: string;
    created_at: string;
    published_at: string;
    company_description?: string;
    posted_by?: string;
    office_verified?: boolean;
    approval_status?: string;
    office_revision_rejection?: string;
    office_revision?: { token: string; state: "review" | "draft"; intent?: "edit" | "reopen"; info: JobInfo; rawText: string };
    /** Set when the job belongs to a Telegram-sourced office (unclaimed or claimed). */
    office?: { slug: string; name: string; claimStatus: 'unclaimed' | 'claimed' } | null;
}

export interface PaginationMetadata {
    page: number;
    limit: number;
    total_count: number;
    total_pages: number;
    has_next_page: boolean;
    has_previous_page: boolean;
}

export interface JobsResponse {
    jobs: Job[];
    metadata: PaginationMetadata;
}
export interface GetJobsArgs {
    page?: number;
    limit?: number;
    search?: string;
    location?: string;
    company?: string;
    specialization?: string;
    date_posted?: string;
    trustSource?: TrustSource;
    office?: string;
    postedBy?: string;
}

export interface RegisteredOfficePublic {
    address?: string;
    mapsUrl?: string;
    website?: string;
    whatsapp?: string;
    description?: string;
    city?: string;
    uid: string;
    name: string;
    licenseNumber: string;
    officeVerified: boolean;
    createdAt: string;
    jobCount: number;
}

export interface TelegramOfficePublic {
    ownerUid?: string;
    officeVerified?: boolean;
    address?: string;
    mapsUrl?: string;
    website?: string;
    whatsapp?: string;
    city?: string;
    slug: string;
    name: string;
    aliases: string[];
    licenseNumber: string;
    description: string;
    claimStatus: 'unclaimed' | 'claimed';
    jobCount: number;
}

export interface Office {
    officeAvatar?: OfficeAvatarIdentity;
    name: string;
    jobCount: number;
    description: string;
    license_number: string;
}

export type ActionResponse<T> =
    | { success: true; data: T }
    | { success: false; error: string };