"use client";

import { LogIn } from 'lucide-react';
import BackOriginLink from '@/components/BackOriginLink';
import ProfileCoverHeader from '@/components/ProfileCoverHeader';
import ProfilePhotoControls from '@/components/ProfilePhotoControls';
import { useAuth } from '@/contexts/AuthContext';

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
    return <main className="mx-auto w-full max-w-4xl space-y-3 px-4 pb-12 pt-6 sm:pt-10">
        <ProfilePhotoControls key={user.uid} scope="seeker" uid={user.uid}>{photos =>
            <ProfileCoverHeader {...photos} name={dbUser.displayName || user.displayName || 'ملفي الشخصي'}
                details={<p className="wrap-anywhere text-sm text-text-muted"><bdi dir="ltr">{user.email ?? dbUser.email}</bdi></p>} />
        }</ProfilePhotoControls>
    </main>;
}
