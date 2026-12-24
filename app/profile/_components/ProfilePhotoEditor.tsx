"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import Button from '@/components/Button';
import Modal from '@/components/Modal';
import { ALLOWED_PROFILE_PHOTO_TYPES, INITIAL_CROP, decodeProfilePhoto, drawProfileCrop, encodeProfileCrop, type ProfilePhotoKind } from '@/lib/profile-photo';
import { removeProfilePhoto, saveProfilePhoto, type ProfilePhotoTarget } from '@/services/seekerPhotoService';

const clamp = (n: number) => Math.max(0, Math.min(100, n));

type PhotoAction = 'remove' | 'replace';
type EditorProps = {
    kind: ProfilePhotoKind;
    target: ProfilePhotoTarget;
    ownerUid: string;
    hasPhoto: boolean;
    busy: boolean;
    onBusy: (busy: boolean) => void;
    onChange: (removed: boolean) => void;
};

export default function ProfilePhotoDialog({ open, title, onClose, onExitComplete, photo, fallback, beforeEditor }: {
    open: boolean;
    title: string;
    onClose: () => void;
    onExitComplete?: () => void;
    photo?: EditorProps;
    fallback?: ReactNode;
    beforeEditor?: ReactNode;
}) {
    const [pending, setPending] = useState<PhotoAction | null>(null);
    const confirmTitle = pending === 'remove' ? 'تمسح الصورة الحالية؟' : 'تستبدل الصورة الحالية؟';
    return <Modal open={open} title={pending ? confirmTitle : title} onExitComplete={onExitComplete}
        onClose={() => {
            if (photo?.busy) return;
            if (pending) setPending(null);
            else onClose();
        }}>
        {photo ? <>
            {beforeEditor && <div hidden={!!pending} className="mb-3 space-y-3">{beforeEditor}</div>}
            <ProfilePhotoEditor key={photo.kind} {...photo} pending={pending} onPending={setPending} />
        </> : fallback}
    </Modal>;
}

function ProfilePhotoEditor({ kind, target, ownerUid, hasPhoto, busy, onBusy, onChange, pending, onPending }: EditorProps & {
    pending: PhotoAction | null;
    onPending: (action: PhotoAction | null) => void;
}) {
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [fileName, setFileName] = useState('');
    const [crop, setCrop] = useState(INITIAL_CROP);
    const [decoding, setDecoding] = useState(false);
    const [error, setError] = useState('');
    const preview = useRef<HTMLCanvasElement>(null);
    const selection = useRef(0);
    const inFlight = useRef(false);
    const lastAction = useRef<HTMLButtonElement | null>(null);
    const drag = useRef<{ id: number; x: number; y: number; startX: number; startY: number }>(null);

    useEffect(() => () => { selection.current += 1; }, []);
    useEffect(() => {
        if (!image) return;
        return () => URL.revokeObjectURL(image.src);
    }, [image]);
    useEffect(() => {
        if (image && preview.current) drawProfileCrop(preview.current, image, kind, crop);
    }, [image, crop, kind]);

    useEffect(() => {
        if (!pending && lastAction.current) {
            lastAction.current.focus({ preventScroll: true });
            lastAction.current = null;
        }
    }, [pending]);

    function ask(action: PhotoAction, trigger: HTMLButtonElement | null) {
        lastAction.current = trigger;
        onPending(action);
    }

    async function selectPhoto(file: File | undefined) {
        if (!file) return;
        const attempt = ++selection.current;
        setDecoding(true);
        setImage(null);
        setFileName('');
        setError('');
        try {
            const next = await decodeProfilePhoto(file);
            if (attempt === selection.current) {
                setCrop(INITIAL_CROP);
                setImage(next);
                setFileName(file.name);
            }
            else URL.revokeObjectURL(next.src);
        } catch (err) {
            if (attempt === selection.current) setError(err instanceof Error ? err.message : 'معرفناش نفتح الصورة.');
        } finally {
            if (attempt === selection.current) setDecoding(false);
        }
    }

    async function commit(remove: boolean) {
        if (busy || inFlight.current || decoding || (remove ? !hasPhoto : !image)) return;
        inFlight.current = true;
        lastAction.current = null;
        onPending(null);
        onBusy(true);
        setError('');
        try {
            if (remove) await removeProfilePhoto(target, kind, ownerUid);
            else if (image) await saveProfilePhoto(target, kind, await encodeProfileCrop(image, kind, crop), ownerUid);
            onChange(remove);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'جرّب تاني.');
        } finally {
            inFlight.current = false;
            onBusy(false);
        }
    }

    function pointerDown(event: PointerEvent<HTMLCanvasElement>) {
        if (busy || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: crop.x, startY: crop.y };
    }
    function pointerMove(event: PointerEvent<HTMLCanvasElement>) {
        const start = drag.current;
        if (!start || start.id !== event.pointerId) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        setCrop(prev => ({ ...prev, x: clamp(start.startX - (event.clientX - start.x) * 100 / bounds.width), y: clamp(start.startY - (event.clientY - start.y) * 100 / bounds.height) }));
    }

    return (
        <>
            <form hidden={!!pending} className={pending ? "hidden" : "flex flex-col gap-4"} onSubmit={event => {
                event.preventDefault();
                if (!image || busy || decoding || pending || inFlight.current) return;
                if (hasPhoto) {
                    const submitter = (event.nativeEvent as SubmitEvent).submitter;
                    ask('replace', submitter instanceof HTMLButtonElement ? submitter : null);
                } else void commit(false);
            }} aria-busy={busy || decoding} noValidate>
                <p className="text-sm leading-relaxed text-text-body">{target !== 'seeker' ? 'الصورة هتظهر على صفحة المكتب العامة. استخدم صورة المكتب، مش صورة شخصية.' : kind === 'avatar'
                    ? 'لو ضفت صورة، هتظهر جنب اسمك للمكاتب اللي قدمت عندها. تقدر تمسحها في أي وقت.' : 'الغلاف بيظهر لك أنت بس.'}</p>
                <div className="space-y-1">
                    <div className="flex min-w-0 items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm">
                        <label htmlFor="select-profile-photo" className="relative shrink-0 rounded-md bg-primary-tint px-3 py-2 font-semibold text-primary focus-within:outline-2 focus-within:outline-primary">
                            اختار صورة
                            <input id="select-profile-photo" type="file" accept={ALLOWED_PROFILE_PHOTO_TYPES} disabled={busy}
                                aria-describedby={error ? 'profile-photo-error' : 'profile-photo-formats'}
                                onChange={event => { void selectPhoto(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }}
                                className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />
                        </label>
                        <bdi className="min-w-0 truncate text-text-body" aria-live="polite">{fileName || 'مفيش صورة مختارة'}</bdi>
                    </div>
                    <p id="profile-photo-formats" className="text-xs text-text-muted" dir="auto">JPG، PNG أو WebP، لحد 12 ميجابايت.</p>
                    {error && <p id="profile-photo-error" className="text-sm text-red-700" role="alert">{error}</p>}
                </div>
                {decoding && <p role="status" className="text-sm text-text-muted">جاري فتح الصورة...</p>}
                {image && <div className="space-y-3 rounded-xl bg-surface-hover p-3">
                    <p className="text-sm font-semibold text-text-main">معاينة القص</p>
                    <canvas ref={preview} aria-label="معاينة الجزء المختار من الصورة" onPointerDown={pointerDown} onPointerMove={pointerMove} onLostPointerCapture={() => { drag.current = null; }}
                        className={`mx-auto block touch-none cursor-move object-cover ${kind === 'avatar' ? 'aspect-square w-32 rounded-full' : 'aspect-[8/3] w-full rounded-md'}`} />
                    <div className="grid gap-x-3 gap-y-2 sm:grid-cols-3">
                        <label className="flex flex-col gap-1 text-xs text-text-body">
                            تكبير <input type="range" dir="ltr" min="1" max="3" step="0.05" value={crop.zoom} disabled={busy} onChange={ev => setCrop({ ...crop, zoom: Number(ev.target.value) })} className="w-full accent-primary" />
                        </label>
                        <label className="flex flex-col gap-1 text-xs text-text-body">
                            يمين وشمال <input type="range" dir="ltr" min="0" max="100" step="1" value={crop.x} disabled={busy} onChange={ev => setCrop({ ...crop, x: Number(ev.target.value) })} className="w-full accent-primary" />
                        </label>
                        <label className="flex flex-col gap-1 text-xs text-text-body">
                            فوق وتحت <input type="range" dir="ltr" min="0" max="100" step="1" value={crop.y} disabled={busy} onChange={ev => setCrop({ ...crop, y: Number(ev.target.value) })} className="w-full accent-primary" />
                        </label>
                    </div>
                </div>}
                <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={!image || busy || decoding} className="min-h-11 px-4 text-sm font-semibold">{busy ? 'جاري التعديل...' : 'حفظ الصورة'}</Button>
                    {hasPhoto && <Button type="button" variant="danger" disabled={busy || decoding} onClick={event => ask('remove', event.currentTarget)} className="min-h-11 px-3 text-sm">مسح الصورة الحالية</Button>}
                </div>
            </form>
            {pending && <div className="space-y-4">
                <p className="text-sm text-text-body">{pending === 'remove'
                    ? 'الصورة الحالية هتتمسح. مفيش تراجع بعد التأكيد.'
                    : 'الصورة الجديدة هتاخد مكان الصورة الحالية.'}</p>
                <div className="flex flex-wrap gap-2">
                    <Button autoFocus variant="info" onClick={() => onPending(null)} className="min-h-11 px-4 text-sm">إلغاء</Button>
                    <Button variant={pending === 'remove' ? 'danger' : 'primary'} onClick={() => { void commit(pending === 'remove'); }} className="min-h-11 px-4 text-sm font-semibold">
                        {pending === 'remove' ? 'امسح الصورة' : 'استبدل الصورة'}
                    </Button>
                </div>
            </div>}
        </>
    );
}
