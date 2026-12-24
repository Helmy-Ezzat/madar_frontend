import { z } from 'zod';
import { cropSize } from './profile-image-size';

export const PHOTO_SIZES = { avatar: [320, 320], cover: [1024, 384] } as const;
export type ProfilePhotoKind = keyof typeof PHOTO_SIZES;
export type CropPosition = { x: number; y: number; zoom: number };
export const INITIAL_CROP: CropPosition = { x: 50, y: 50, zoom: 1 };
const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const MAX_ENCODED_BYTES = 512 * 1024;
export const ALLOWED_PROFILE_PHOTO_TYPES = SUPPORTED_TYPES.join(',');

const imageFile = z.file()
    .max(MAX_SOURCE_BYTES, 'حجم الصورة لازم يكون 12 ميجابايت أو أقل.')
    .mime(SUPPORTED_TYPES, 'اختار صورة JPG أو PNG أو WebP.');

export async function decodeProfilePhoto(file: File): Promise<HTMLImageElement> {
    const parsed = imageFile.safeParse(file);
    if (!parsed.success) throw new Error(parsed.error.issues[0].message);
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 32_000_000) {
            throw new Error('اختار صورة بأبعاد أصغر.');
        }
        return image;
    } catch (error) {
        URL.revokeObjectURL(url);
        throw error instanceof Error && error.name === 'Error' ? error : new Error('معرفناش نفتح الصورة دي. جرّب صورة تانية.');
    }
}

export function drawProfileCrop(canvas: HTMLCanvasElement, image: HTMLImageElement, kind: ProfilePhotoKind, crop: CropPosition) {
    const [width, height] = PHOTO_SIZES[kind];
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const base = cropSize(image.naturalWidth, image.naturalHeight, width / height);
    const sw = base.width / crop.zoom;
    const sh = base.height / crop.zoom;
    const sx = (image.naturalWidth - sw) * crop.x / 100;
    const sy = (image.naturalHeight - sh) * crop.y / 100;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
    return true;
}

export async function encodeProfileCrop(image: HTMLImageElement, kind: ProfilePhotoKind, crop: CropPosition): Promise<Blob> {
    const canvas = document.createElement('canvas');
    if (!drawProfileCrop(canvas, image, kind, crop)) throw new Error('معرفناش نقص الصورة على المتصفح ده.');
    for (const quality of [0.88, 0.72, 0.56, 0.42]) {
        const result = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (result && result.size <= MAX_ENCODED_BYTES) return result;
    }
    throw new Error('حجم الصورة لسه كبير. جرّب صورة تانية.');
}
