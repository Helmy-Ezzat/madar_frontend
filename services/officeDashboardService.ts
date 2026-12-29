"use client";

import { auth } from "@/lib/firebase";
import { cvDownloadFilename } from "@/lib/cv-download-filename";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

async function getIdToken(): Promise<string> {
  const user = auth?.currentUser;
  if (!user) throw new Error("سجّل دخولك الأول");
  return user.getIdToken();
}

async function authedFetch(path: string, options: RequestInit = {}) {
  const token = await getIdToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || "حدث خطأ، حاول تاني");
  }
  return json;
}

export interface OfficeJobPayload {
  title: string;
  location: string;
  salary?: string;
  experience?: string;
  summary: string;
}

export type EditableOfficeProfile = { description: string; city: string; address: string; mapsUrl: string; website: string; whatsapp: string };

export const updateMyOfficeProfile = (profile: Partial<EditableOfficeProfile>): Promise<{ changed?: boolean; data: EditableOfficeProfile }> =>
  authedFetch('/auth/me/office-profile', { method: 'PATCH', body: JSON.stringify(profile) });

// Office dashboard
export const createOfficeJob = (payload: OfficeJobPayload) =>
  authedFetch("/jobs/mine", { method: "POST", body: JSON.stringify(payload) });

// Edit goes back through admin review (backend sets approval_status=pending)
export const updateOfficeJob = (jobId: string, payload: Partial<OfficeJobPayload>) =>
  authedFetch(`/jobs/mine/${jobId}`, { method: "PATCH", body: JSON.stringify(payload) });

export const getMyOfficeJobs = () => authedFetch("/jobs/mine");

export const deleteOfficeJob = (jobId: string) =>
  authedFetch(`/jobs/mine/${jobId}`, { method: "DELETE" });

export const getOfficeJobApplicants = (jobId: string) =>
  authedFetch(`/jobs/mine/${jobId}/applicants`);

export interface OfficeApplicantPage {
  job: { title: string; location: string };
  rows: { _id: string; name: string; phone: string; whatsappContactDeclared?: boolean; hasCv?: boolean; hasAvatar?: boolean; note: string; applicantEmail: string; createdAt: string }[];
  nextCursor: string | null;
  total?: number;
}

export async function getOfficeJobApplicantsPage(jobId: string, { q, cv, cursor, signal }: { q: string; cv: boolean; cursor?: string; signal?: AbortSignal }): Promise<OfficeApplicantPage> {
  const params = new URLSearchParams({ paged: "1" });
  if (q) params.set("q", q);
  if (cv) params.set("cv", "1");
  if (cursor) params.set("cursor", cursor);
  const result = await authedFetch(`/jobs/mine/${encodeURIComponent(jobId)}/applicants?${params}`, { signal, cache: "no-store" });
  if (!Array.isArray(result?.data?.rows) || !result.data.job) throw new Error("معرفناش نحمّل المتقدمين.");
  return result.data;
}

// Seeker application
export const APPLICATION_CV_MAX_BYTES = 2 * 1024 * 1024;

export const applyToJob = (jobId: string, payload: { name: string; phone: string; whatsappContactDeclared: true; note?: string; cv?: File }) => {
  if (!payload.cv) return authedFetch(`/jobs/${jobId}/apply`, { method: "POST", body: JSON.stringify(payload) });
  const form = new FormData();
  form.set("name", payload.name);
  form.set("phone", payload.phone);
  form.set("whatsappContactDeclared", "true");
  if (payload.note) form.set("note", payload.note);
  form.set("cv", payload.cv);
  return authedFetch(`/jobs/${jobId}/apply`, { method: "POST", body: form }).then(result => {
    if (result?.success !== true || result?.data?.applied !== true || result?.data?.cvAttached !== true) {
      throw new Error("الرد ما أكدش وصول السيرة الذاتية. راجع طلباتي قبل ما تعيد التقديم.");
    }
    return result;
  });
};

export const downloadOfficeApplicationCv = async (jobId: string, applicationId: string, signal?: AbortSignal) => {
  const token = await getIdToken();
  const res = await fetch(`${API_BASE_URL}/jobs/mine/${encodeURIComponent(jobId)}/applicants/${encodeURIComponent(applicationId)}/cv`, {
    cache: "no-store",
    signal,
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("معرفناش ننزّل السيرة الذاتية. حاول تاني.");
  return { blob: await res.blob(), filename: cvDownloadFilename(res.headers.get("Content-Disposition")) };
};

export const getAppliedState = (jobId: string) =>
  authedFetch(`/jobs/${jobId}/applied`);

// Admin
export interface AdminOffice {
  officeAvatar?: import("@/types").OfficeAvatarIdentity;
  _id: string;
  email: string;
  displayName: string;
  officeName: string;
  licenseNumber: string;
  officeStatus: "pending" | "approved" | "rejected" | "suspended";
  officeVerified?: boolean;
  officeStatusReason?: string;
  createdAt: string;
}

export interface AdminPageMeta {
  total: number;
  page: number;
  limit: number;
}

export interface AdminAuditRow {
  _id: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetLabel: string;
  reason: string;
  createdAt: string;
}


export interface AdminCounts {
  pendingOffices: number;
  pendingJobs: number;
  newApplications: number;
  pendingOfficeClaims?: number;
}

export const adminGetCounts = (): Promise<{ data?: AdminCounts }> =>
  authedFetch("/admin/counts");

const listQuery = (status: string, q: string, page: number) =>
  `status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}&page=${page}`;

export const adminListOffices = (status: string = "pending", q: string = "", page: number = 1) =>
  authedFetch(`/admin/offices?${listQuery(status, q, page)}`);

export interface AdminSeeker {
    _id: string;
    displayName: string;
    email: string;
    createdAt?: string;
    registrationMethod?: "google" | "password" | "unknown";
}

export const adminListSeekers = (query: string, page: number, signal: AbortSignal): Promise<{ data: AdminSeeker[]; meta: AdminPageMeta }> => {
    const params = new URLSearchParams({ q: query, page: String(page) });
    return authedFetch(`/admin/seekers?${params}`, { signal, cache: "no-store" });
};

export interface AdminUserEntry {
    _id: string;
    email: string;
    displayName: string;
    firebaseUid: string;
    createdAt: string;
}

export const adminListAdmins = (): Promise<{ data?: AdminUserEntry[]; meta?: { currentUid: string } }> =>
  authedFetch("/admin/admins");

export const adminAddAdmin = (email: string) =>
  authedFetch(`/admin/admins`, { method: "POST", body: JSON.stringify({ email }) });

export const adminRemoveAdmin = (id: string) =>
  authedFetch(`/admin/admins/${id}`, { method: "DELETE" });

export const adminListAudit = (page: number = 1) =>
  authedFetch(`/admin/audit?page=${page}`);

export const adminDeleteAudit = (id: string) =>
  authedFetch(`/admin/audit/${id}`, { method: "DELETE" });

export const adminDeleteAuditBulk = (ids: string[]) =>
  authedFetch(`/admin/audit/delete`, { method: "POST", body: JSON.stringify({ ids }) });

export const adminApproveOffice = (id: string) =>
  authedFetch(`/admin/offices/${id}/approve`, { method: "POST" });

export const adminVerifyOffice = (id: string) =>
  authedFetch(`/admin/offices/${id}/verify`, { method: "POST" });

export const adminUnverifyOffice = (id: string) =>
  authedFetch(`/admin/offices/${id}/unverify`, { method: "POST" });

export const adminRejectOffice = (id: string, reason?: string) =>
  authedFetch(`/admin/offices/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) });

export interface AdminJob {
    officeAvatar?: import("@/types").OfficeAvatarIdentity;
    _id: string;
    company_name: string;
    officeDisplayName?: string;
    license_number?: string;
    approval_status: string;
    review_revision?: NonNullable<import("@/types").Job["office_revision"]>;
    approval_reason?: string;
    office_verified?: boolean;
    posted_by?: string;
    published_at?: string;
    created_at?: string;
    source_platform?: string;
    raw_text?: string;
    company_description?: string;
    source_link?: string;
    channel_title?: string;
    job_info?: {
        job_titles?: string[];
        location?: string;
        salary?: string;
        experience?: string;
        summary?: string;
    };
}

export const adminListJobs = (status: string = "pending", q: string = "", page: number = 1) =>
    authedFetch(`/admin/jobs?${listQuery(status, q, page)}`);

// The AI step: what it could not parse, what it decided is not a job, and what it wrote
// that does not match the original post. Read-only, for the admin to see it going wrong.
export type AdminAiReviewKind = "failed" | "not_job" | "flagged";

export interface AdminAiReviewRow {
    _id: string;
    message_id: number;
    channel_username?: string;
    channel_title?: string;
    company_name?: string;
    source_link?: string;
    raw_text?: string;
    job_info?: { job_titles?: string[]; location?: string; salary?: string; experience?: string; summary?: string } | null;
    ai_status?: "job" | "not_job" | "failed";
    ai_error?: string;
    ai_flags?: string[];
    ai_attempts?: number;
    created_at?: string;
    published_at?: string;
}

export interface AdminAiReviewPage {
    data: AdminAiReviewRow[];
    meta: { total: number; page: number; limit: number; counts: { failed: number; not_job: number; flagged: number } };
}

export const adminListAiReview = (kind: AdminAiReviewKind, page: number = 1): Promise<AdminAiReviewPage> =>
    authedFetch(`/admin/jobs/ai-review?kind=${kind}&page=${page}`);

export const adminApproveJob = (id: string, reviewToken?: string) =>
    authedFetch(`/admin/jobs/${id}/approve`, { method: "POST", body: JSON.stringify({ reviewToken }) });

export const adminApproveAllJobs = (ids?: string[]) =>
    authedFetch(`/admin/jobs/approve-all`, { method: "POST", body: JSON.stringify(ids ? { ids } : {}) });

export const adminRejectJob = (id: string, reason?: string, reviewToken?: string) =>
    authedFetch(`/admin/jobs/${id}/reject`, { method: "POST", body: JSON.stringify({ reason, reviewToken }) });

export const adminCreateJob = (payload: {
    title: string;
    location: string;
    salary?: string;
    experience?: string;
    summary: string;
}) =>
    authedFetch("/admin/jobs", { method: "POST", body: JSON.stringify(payload) });

// Convert the logged-in seeker account into a pending labor-recruitment office account
export const upgradeToOffice = (payload: { officeName: string; licenseNumber?: string }) =>
    authedFetch("/auth/sync", { method: "POST", body: JSON.stringify({ role: "office", ...payload }) });

export const adminSuspendOffice = (id: string, reason?: string) =>
  authedFetch(`/admin/offices/${id}/suspend`, { method: "POST", body: JSON.stringify({ reason }) });

export const adminUnsuspendOffice = (id: string) =>
  authedFetch(`/admin/offices/${id}/unsuspend`, { method: "POST" });

export const adminSuspendJob = (id: string, reason?: string) =>
  authedFetch(`/admin/jobs/${id}/suspend`, { method: "POST", body: JSON.stringify({ reason }) });

export const adminUnsuspendJob = (id: string) =>
  authedFetch(`/admin/jobs/${id}/unsuspend`, { method: "POST" });

export const adminDeleteJob = (id: string) =>
  authedFetch(`/admin/jobs/${id}`, { method: "DELETE" });

export const adminDeleteOffice = (id: string) =>
  authedFetch(`/admin/offices/${id}`, { method: "DELETE" });

export const closeOfficeJob = (id: string, closed: boolean = true) =>
  authedFetch(`/jobs/mine/${id}/close`, { method: "PATCH", body: JSON.stringify({ closed }) });

// In-site notifications (bell)
export interface UserNotificationItem {
  _id: string;
  type: "job_approved" | "job_rejected" | "job_suspended" | "admin_granted" | "admin_removed" | "office_approved" | "office_rejected" | "office_suspended" | "office_reactivated" | "new_application" | "office_claim_requested" | "office_claim_approved" | "office_claim_rejected";
  jobId: string; // '' for account-level notifications (admin_granted/admin_removed)
  jobTitle: string;
  reason: string;
  read: boolean;
  createdAt: string;
}

export const listMyNotifications = () => authedFetch("/notifications");

export const markNotificationRead = (id: string) =>
  authedFetch(`/notifications/${id}/read`, { method: "POST" });

export const markAllNotificationsRead = () =>
  authedFetch("/notifications/read-all", { method: "POST" });

// Telegram offices: read-only dry run of the seed/backfill
export interface TelegramPlanChannel { username: string; registryName: string; jobs: number; jobsWithOtherName: number }
export interface TelegramPlanOffice {
  licenseNumber: string;
  name: string;
  aliases: string[];
  channels: TelegramPlanChannel[];
  totalJobs: number;
  jobsToRename: number;
  existsInDb: boolean;
}
export interface TelegramPlan {
  dryRun: boolean;
  summary: { offices: number; channels: number; jobsCovered: number; jobsToRename: number; conflicts: number };
  offices: TelegramPlanOffice[];
  conflicts: { kind: string; licenseNumber: string; detail: string }[];
  orphanChannelsInJobs: { channel: string; jobs: number }[];
}

export const adminTelegramPreview = async (): Promise<TelegramPlan> => {
  const res = await authedFetch("/admin/telegram-offices/preview");
  return res.data;
};

export interface AdminTelegramOffice {
  _id: string;
  slug: string;
  name: string;
  aliases: string[];
  licenseNumber: string;
  claimStatus: "unclaimed" | "claimed";
  status: "approved" | "suspended";
  statusReason: string;
  createdAt: string;
  jobCount: number;
  channels: { username: string; enabled: boolean }[];
}

export const adminListTelegramOffices = async (): Promise<AdminTelegramOffice[]> => {
  const res = await authedFetch("/admin/telegram-offices");
  return res.data;
};
export const adminSuspendTelegramOffice = (id: string, reason?: string) =>
  authedFetch(`/admin/telegram-offices/${id}/suspend`, { method: "POST", body: JSON.stringify({ reason }) });
export const adminUnsuspendTelegramOffice = (id: string) =>
  authedFetch(`/admin/telegram-offices/${id}/unsuspend`, { method: "POST" });
export const adminDeleteTelegramOffice = (id: string) =>
  authedFetch(`/admin/telegram-offices/${id}`, { method: "DELETE" });

export interface AdminTelegramChannel {
  _id: string;
  username: string;
  enabled: boolean;
  jobCount: number;
  office: { _id: string; name: string; licenseNumber: string; slug: string; status: string } | null;
}
export const adminListChannels = async (): Promise<AdminTelegramChannel[]> => (await authedFetch("/admin/telegram-channels")).data;
export const adminAddChannel = (body: { link: string; officeName: string; licenseNumber: string }) =>
  authedFetch("/admin/telegram-channels", { method: "POST", body: JSON.stringify(body) });
export const adminUpdateChannel = (id: string, body: { enabled?: boolean; officeName?: string }) =>
  authedFetch(`/admin/telegram-channels/${id}`, { method: "PATCH", body: JSON.stringify(body) });

export type OfficeClaimStatus = { status: 'pending' | 'approved' | 'rejected'; reason: string; createdAt?: string; decidedAt?: string };
export type AdminOfficeClaim = OfficeClaimStatus & { _id: string; officeSlug: string; officeName: string; licenseNumber: string; claimantName: string; claimantEmail: string };
export const myOfficeClaim = (slug: string): Promise<{ data: OfficeClaimStatus | null }> => authedFetch(`/auth/me/office-claims/${encodeURIComponent(slug)}`);
export const submitOfficeClaim = (slug: string, licenseNumber: string): Promise<{ data: OfficeClaimStatus }> => authedFetch(`/auth/me/office-claims/${encodeURIComponent(slug)}`, { method: 'POST', body: JSON.stringify({ licenseNumber }) });
export const adminOfficeClaims = (status: OfficeClaimStatus['status'], page: number): Promise<{ data: AdminOfficeClaim[]; total: number }> => authedFetch(`/admin/office-claims?${new URLSearchParams({ status, page: String(page) })}`);
export const adminDecideOfficeClaim = (id: string, decision: 'approved' | 'rejected', reason: string, ownershipVerified: boolean) => authedFetch(`/admin/office-claims/${encodeURIComponent(id)}/decide`, { method: 'POST', body: JSON.stringify({ decision, reason, ownershipVerified }) });
