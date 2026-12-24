import type { Office, TelegramOfficePublic, RegisteredOfficePublic } from "@/types";
import { registeredOfficeTag, telegramOfficeTag } from "@/lib/public-cache-tags";

export function publicOfficePhotoBase(kind: 'registered' | 'telegram', key: string) {
    const collection = kind === 'registered' ? 'registered-offices' : 'offices';
    return `${process.env.NEXT_PUBLIC_API_URL}/jobs/${collection}/${encodeURIComponent(key)}/photos`;
}

export const getOffices = async (): Promise<Office[]> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout (HF cold start)

    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/jobs/offices`, {
            next: { revalidate: 60 },
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!res.ok) {
            throw new Error(`Failed to fetch offices: ${res.statusText}`);
        }

        const json = await res.json();
        return json.data;
    } catch (error) {
        clearTimeout(timeoutId);
        console.error("Fetch Error (getOffices):", error);
        return [];
    }
};

export const getTelegramOffice = async (slug: string): Promise<TelegramOfficePublic | null> => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/jobs/offices/${encodeURIComponent(slug)}`, {
        next: { revalidate: 60, tags: [telegramOfficeTag(slug)] },
        headers: { Accept: "application/json" },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Failed to fetch office ${slug}: ${res.statusText}`);
    const json = await res.json();
    return json.data;
};

/** Slugs of Telegram offices that have public jobs (for the sitemap). Empty on any failure. */
export const getRegisteredOffice = async (uid: string): Promise<RegisteredOfficePublic | null> => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/jobs/registered-offices/${encodeURIComponent(uid)}`, {
        next: { revalidate: 60, tags: [registeredOfficeTag(uid)] },
        headers: { Accept: "application/json" },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Failed to fetch registered office ${uid}: ${res.statusText}`);
    const json = await res.json();
    return json.data;
};

export const getRegisteredOfficeIds = async (): Promise<string[]> => {
    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/jobs/registered-office-ids`, { next: { revalidate: 3600 } });
        if (!res.ok) return [];
        const json = await res.json();
        return Array.isArray(json.data) ? json.data : [];
    } catch {
        return [];
    }
};

export const getTelegramOfficeSlugs = async (): Promise<string[]> => {
    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/jobs/office-slugs`, { next: { revalidate: 3600 } });
        if (!res.ok) return [];
        const json = await res.json();
        return Array.isArray(json.data) ? json.data : [];
    } catch {
        return [];
    }
};
