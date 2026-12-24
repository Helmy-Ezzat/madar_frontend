import { jobOfficeAvatar, officeAvatarUrl, officeInitial } from "@/lib/office-avatar";
import type { Job } from "@/types";
import { displayDigits } from "@/lib/display-digits";
import { trustJobDisplayName } from "@/lib/trust-job-display-name";

export type JobImageData = {
    id: string;
    title: string;
    office: string;
    officeLogo?: string;
    officeInitial: string;
    location: string;
    salary: string;
    closed: boolean;
};

export function jobImageData(job: Job, title?: string): JobImageData {
    const display = (value?: string) => displayDigits(value).replace(/\s+/gu, " ").trim();
    return {
        id: job._id,
        title: display(title) || "وظيفة شاغرة",
        office: display(trustJobDisplayName(job) ?? job.office?.name ?? job.company_name),
        officeLogo: officeAvatarUrl(jobOfficeAvatar(job)),
        officeInitial: officeInitial(job.office?.name ?? job.company_name),
        location: display(job.job_info.location),
        salary: display(job.job_info.salary),
        closed: job.approval_status === "closed",
    };
}
