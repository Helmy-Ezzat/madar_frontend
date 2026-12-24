"use client";

import { useCallback, useState } from 'react';
import { Camera, ImageIcon, LogIn } from 'lucide-react';
import BackOriginLink from '@/components/BackOriginLink';
import Button from '@/components/Button';
import Modal from '@/components/Modal';
import ProfileCoverHeader from '@/components/ProfileCoverHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/Toast';
import type { ProfilePhotoKind } from '@/lib/profile-photo';
import { usePrivatePhoto } from '@/lib/use-private-photo';
import { getMyProfilePhoto } from '@/services/seekerPhotoService';
import ProfilePhotoEditor from './ProfilePhotoEditor';

const actions = {
    avatar: { title: 'تعديل الصورة الشخصية', icon: Camera },
    cover: { title: 'تعديل الغلاف', icon: ImageIcon },
};
const loadAvatar = (signal: AbortSignal) => getMyProfilePhoto('avatar', signal);
const loadCover = (signal: AbortSignal) => getMyProfilePhoto('cover', signal);

function Photo({ url }: { url: string }) {
    // The blob URL stays in this browser tab after a signed-in fetch; never send it to the optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className="block h-full w-full object-cover" />;
}

function ProfileSettings({ uid, name, email }: { uid: string; name: string; email: string }) {
    const [editor, setEditor] = useState<ProfilePhotoKind | null>(null);
    const [busy, setBusy] = useState(false);
    const [lastEditor, setLastEditor] = useState<ProfilePhotoKind | null>(null);
    const [version, setVersion] = useState({ avatar: 0, cover: 0 });
    const toast = useToast();
    const avatar = usePrivatePhoto(`${uid}:${version.avatar}`, true, loadAvatar);
    const cover = usePrivatePhoto(`${uid}:${version.cover}`, true, loadCover);
    const close = useCallback(() => { if (!busy) setEditor(null); }, [busy]);
    const restoreFocus = useCallback(() => {
        if (lastEditor) document.getElementById(`profile-edit-${lastEditor}`)?.focus({ preventScroll: true });
    }, [lastEditor]);

    return <main className="mx-auto w-full max-w-4xl px-4 pb-12 pt-6 sm:pt-10">
        <ProfileCoverHeader name={name}
            avatar={avatar.url ? <Photo url={avatar.url} /> : undefined}
            banner={cover.url ? <Photo url={cover.url} /> : undefined}
            details={<p className="wrap-anywhere text-sm text-text-muted"><bdi dir="ltr">{email}</bdi></p>} />
        <section className="mt-5 space-y-3 rounded-2xl border border-border bg-white p-4 sm:p-5" aria-labelledby="profile-settings-heading">
            <h2 id="profile-settings-heading" className="text-lg font-bold text-text-main">إعدادات الحساب</h2>
            <p className="text-sm leading-relaxed text-text-body">الغلاف خاص بيك. صورتك الشخصية بتظهر للمكاتب اللي قدّمت عندها.</p>
            {(avatar.loading || cover.loading) && <p role="status" className="text-sm text-text-muted">جاري تحميل الصور...</p>}
            {(avatar.failed || cover.failed) && <div className="flex flex-wrap items-center gap-2 text-sm text-red-700" role="alert">
                معرفناش نحمّل كل الصور.
                <Button variant="info" className="min-h-9 px-3" onClick={() => setVersion(prev => ({ avatar: prev.avatar + 1, cover: prev.cover + 1 }))}>حاول تاني</Button>
            </div>}
            <div className="flex flex-wrap gap-2">
                {(['avatar', 'cover'] as const).map(kind => {
                    const { title, icon: Icon } = actions[kind];
                    return <Button key={kind} id={`profile-edit-${kind}`} type="button" variant="info" aria-haspopup="dialog" className="min-h-11 px-3 text-sm font-semibold"
                        onClick={() => { setLastEditor(kind); setEditor(kind); }}><Icon className="size-4" aria-hidden="true" />{title}</Button>;
                })}
            </div>
        </section>
        <Modal open={!!editor} title={editor ? actions[editor].title : 'تعديل الصورة'} onClose={close} onExitComplete={restoreFocus}>
            {editor && <ProfilePhotoEditor key={editor} kind={editor} ownerUid={uid} hasPhoto={!!(editor === 'avatar' ? avatar.url : cover.url)}
                busy={busy} onBusy={setBusy} onChange={removed => {
                    setVersion(prev => ({ ...prev, [editor]: prev[editor] + 1 }));
                    setEditor(null);
                    toast(removed ? 'الصورة اتمسحت.' : 'الصورة اتحفظت.');
                }} />}
        </Modal>
    </main>;
}

export default function MyProfile() {
    const { user, dbUser, loading, dbUserError } = useAuth();
    if (loading) return <main className="mx-auto max-w-4xl px-4 py-12"><p role="status" className="text-text-muted">جاري تحميل الملف الشخصي...</p></main>;
    if (!user || dbUser?.firebaseUid !== user.uid || dbUser.role !== 'user' || dbUser.isAdmin) {
        return <main className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
            <h1 className="text-2xl font-bold">ملفي الشخصي</h1>
            <p className="text-sm text-text-muted">{dbUserError ? 'معرفناش نتحقق من الحساب. حدّث الصفحة وجرّب تاني.' : user ? 'الصفحة دي متاحة لحسابات الباحثين عن عمل.' : 'سجّل دخولك عشان تشوف ملفك الشخصي.'}</p>
            {!user && <BackOriginLink href="/login" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 font-semibold text-white"><LogIn className="size-4" aria-hidden="true" /> تسجيل الدخول</BackOriginLink>}
        </main>;
    }
    return <ProfileSettings key={user.uid} uid={user.uid} email={user.email ?? dbUser.email} name={dbUser.displayName || user.displayName || 'ملفي الشخصي'} />;
}
