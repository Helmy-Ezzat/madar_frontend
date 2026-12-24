'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Camera, ImageIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePrivatePhoto } from '@/lib/use-private-photo';
import type { ProfilePhotoKind } from '@/lib/profile-photo';
import { getProfilePhoto, type ProfilePhotoScope } from '@/services/seekerPhotoService';
import ProfilePhotoDialog from '@/app/profile/_components/ProfilePhotoEditor';
import Button from './Button';
import { useToast } from './Toast';

type Slots = { avatar?: ReactNode; banner?: ReactNode; avatarAction: ReactNode; bannerAction: ReactNode };

export function ProfilePhotoImage({ src, className = 'block size-full object-cover' }: { src: string; className?: string }) {
    // Blob URLs are local to this tab. Do not send them to the image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={className} />;
}

export default function ProfilePhotoControls({ scope, uid, children }: {
    scope: ProfilePhotoScope;
    uid: string;
    children: (slots: Slots) => ReactNode;
}) {
    const { avatar, refreshAvatar } = useAuth();
    const [version, setVersion] = useState(0);
    const [editor, setEditor] = useState<ProfilePhotoKind | null>(null);
    const [busy, setBusy] = useState(false);
    const trigger = useRef<HTMLButtonElement | null>(null);
    const toast = useToast();
    const loadCover = useCallback((signal: AbortSignal) => getProfilePhoto(scope, 'cover', uid, signal), [scope, uid]);
    const cover = usePrivatePhoto(`${uid}:${version}`, true, loadCover);
    const avatarTitle = scope === 'office' ? 'تعديل شعار المكتب' : 'تعديل الصورة الشخصية';
    const coverTitle = 'تعديل الغلاف';
    const currentPhoto = editor === 'avatar' ? avatar : cover;
    return <>
        {children({
            avatar: avatar.url ? <ProfilePhotoImage src={avatar.url} /> : undefined,
            banner: cover.url ? <ProfilePhotoImage src={cover.url} /> : undefined,
            avatarAction: <button type="button" aria-haspopup="dialog" aria-label={avatarTitle} title={avatarTitle}
                className="grid size-11 place-items-center rounded-full bg-white text-primary shadow ring-1 ring-border hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-primary"
                onClick={event => { trigger.current = event.currentTarget; setEditor('avatar'); }}><Camera className="size-5" aria-hidden="true" /></button>,
            bannerAction: <button type="button" aria-haspopup="dialog"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-semibold text-primary shadow ring-1 ring-border hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-primary"
                onClick={event => { trigger.current = event.currentTarget; setEditor('cover'); }}><ImageIcon className="size-4" aria-hidden="true" />{coverTitle}</button>,
        })}
        {(avatar.failed || cover.failed) && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-700">
            معرفناش نحمّل كل الصور.
            <Button variant="info" className="min-h-9 px-3" onClick={() => { refreshAvatar(); setVersion(v => v + 1); }}>حاول تاني</Button>
        </div>}
        <ProfilePhotoDialog open={!!editor} title={editor === 'avatar' ? avatarTitle : coverTitle}
            onClose={() => setEditor(null)} onExitComplete={() => trigger.current?.focus({ preventScroll: true })}
            fallback={currentPhoto.loading ? <p role="status" className="text-sm text-text-muted">جاري تحميل الصورة...</p>
                : currentPhoto.failed ? <div role="alert" className="space-y-2 text-sm text-text-body">
                    <p>معرفناش نحمّل الصورة الحالية.</p>
                    <Button variant="info" className="min-h-10 px-3" onClick={() => {
                        if (editor === 'avatar') refreshAvatar();
                        else setVersion(v => v + 1);
                    }}>حاول تاني</Button>
                </div> : null}
            photo={editor && !currentPhoto.loading && !currentPhoto.failed ? {
                kind: editor, target: scope, ownerUid: uid, hasPhoto: !!currentPhoto.url, busy, onBusy: setBusy,
                onChange: removed => {
                    if (editor === 'avatar') refreshAvatar();
                    else setVersion(v => v + 1);
                    setEditor(null);
                    toast(removed ? 'الصورة اتمسحت.' : 'الصورة اتحفظت.');
                },
            } : undefined} />
    </>;
}
