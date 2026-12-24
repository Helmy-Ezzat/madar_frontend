import { auth } from '@/lib/firebase';
import type { ProfilePhotoKind } from '@/lib/profile-photo';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
export type ProfilePhotoScope = 'seeker' | 'office';
export type ProfilePhotoTarget = ProfilePhotoScope | { telegramSlug: string };

function photoPath(target: ProfilePhotoTarget, kind: ProfilePhotoKind) {
    return typeof target === 'string'
        ? `/auth/me/${target}-photos/${kind}`
        : `/admin/telegram-offices/${encodeURIComponent(target.telegramSlug)}/photos/${kind}`;
}

async function authorizedPhotoFetch(path: string, init: RequestInit = {}, expectedUid?: string) {
    const user = auth?.currentUser;
    if (!user || (expectedUid && user.uid !== expectedUid)) throw new Error('سجّل دخولك الأول.');
    const token = await user.getIdToken();
    return fetch(`${API}${path}`, {
        ...init,
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
    });
}

async function readPhoto(path: string, signal?: AbortSignal, expectedUid?: string) {
    const res = await authorizedPhotoFetch(path, { signal }, expectedUid);
    if (res.status === 404) return null;
    if (!res.ok || res.headers.get('Content-Type')?.split(';', 1)[0] !== 'image/webp') throw new Error('معرفناش نحمّل الصورة.');
    return res.blob();
}

async function mutatePhoto(target: ProfilePhotoTarget, kind: ProfilePhotoKind, init: RequestInit, ownerUid: string) {
    const res = await authorizedPhotoFetch(photoPath(target, kind), init, ownerUid);
    const body = await res.json().catch(() => null);
    if (!res.ok || body?.success !== true) {
        const fallback = init.method === 'DELETE' ? 'معرفناش نمسح الصورة. جرّب تاني.' : 'معرفناش نحفظ الصورة. جرّب تاني.';
        throw new Error(res.status === 400 || res.status === 413 || res.status === 429 ? body?.error || fallback : fallback);
    }
}

export const getProfilePhoto = (target: ProfilePhotoTarget, kind: ProfilePhotoKind, ownerUid: string, signal?: AbortSignal) =>
    readPhoto(photoPath(target, kind), signal, ownerUid);
export const getApplicantPhoto = (job: string, application: string, signal?: AbortSignal) =>
    readPhoto(`/jobs/mine/${encodeURIComponent(job)}/applicants/${encodeURIComponent(application)}/avatar`, signal);

export function saveProfilePhoto(target: ProfilePhotoTarget, kind: ProfilePhotoKind, cropped: Blob, ownerUid: string) {
    const form = new FormData();
    form.set('image', cropped, 'photo.jpg');
    return mutatePhoto(target, kind, { method: 'PUT', body: form }, ownerUid);
}

export const removeProfilePhoto = (target: ProfilePhotoTarget, kind: ProfilePhotoKind, ownerUid: string) => mutatePhoto(target, kind, { method: 'DELETE' }, ownerUid);
