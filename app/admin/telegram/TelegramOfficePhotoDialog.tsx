'use client';

import { useCallback, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePrivatePhoto } from '@/lib/use-private-photo';
import type { ProfilePhotoKind } from '@/lib/profile-photo';
import { getProfilePhoto } from '@/services/seekerPhotoService';
import ProfilePhotoEditor from '@/app/profile/_components/ProfilePhotoEditor';
import { ProfilePhotoImage } from '@/components/ProfilePhotoControls';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import { useToast } from '@/components/Toast';

export default function TelegramOfficePhotoDialog({ slug, name, kind, onClose }: {
    slug: string; name: string; kind: ProfilePhotoKind; onClose: () => void;
}) {
    const { user } = useAuth();
    const uid = user?.uid ?? '';
    const [busy, setBusy] = useState(false);
    const [version, setVersion] = useState(0);
    const toast = useToast();
    const load = useCallback((signal: AbortSignal) => getProfilePhoto({ telegramSlug: slug }, kind, uid, signal), [kind, slug, uid]);
    const photo = usePrivatePhoto(`${uid}:${slug}:${kind}:${version}`, !!uid, load);
    return <Modal open={!!uid} title={`${kind === 'avatar' ? 'شعار' : 'غلاف'}: ${name}`}
        onClose={() => { if (!busy) onClose(); }}>
        {photo.loading ? <p role="status" className="text-sm text-text-muted">جاري تحميل صورة المكتب...</p>
            : photo.failed ? <div role="alert" className="space-y-2 text-sm text-text-muted">
                <p>معرفناش نحمّل الصورة.</p>
                <Button variant="info" className="min-h-10 px-3" onClick={() => setVersion(v => v + 1)}>حاول تاني</Button>
            </div> : <div className="space-y-3">
                {photo.url && <ProfilePhotoImage src={photo.url} className={kind === 'avatar' ? 'size-20 rounded-full object-cover' : 'aspect-[8/3] w-full rounded-lg object-cover'} />}
                <p className="text-sm text-text-muted">لو المكتب مرتبط بحساب معتمد، صور صاحب المكتب ليها الأولوية على الصفحة العامة.</p>
                <ProfilePhotoEditor kind={kind} target={{ telegramSlug: slug }} ownerUid={uid}
                    hasPhoto={!!photo.url} busy={busy} onBusy={setBusy} onChange={removed => {
                        toast(removed ? 'الصورة اتمسحت.' : 'الصورة اتحفظت.');
                        onClose();
                    }} />
            </div>}
    </Modal>;
}
