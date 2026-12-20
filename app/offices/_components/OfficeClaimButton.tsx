'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import Button, { BUTTON_VARIANTS } from '@/components/Button';
import Modal from '@/components/Modal';
import FloatingInput from '@/components/FloatingInput';
import { useAuth } from '@/contexts/AuthContext';
import { myOfficeClaim, submitOfficeClaim, type OfficeClaimStatus } from '@/services/officeDashboardService';

export default function OfficeClaimButton({ slug, officeName, autoOpen = false }: { slug: string; officeName: string; autoOpen?: boolean }) {
    const { user, dbUser, loading, dbUserError } = useAuth();
    const [open, setOpen] = useState(autoOpen);
    const [license, setLicense] = useState('');
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<OfficeClaimStatus | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState('');
    const eligible = dbUser?.role === 'office' && (dbUser.officeStatus === 'approved' || dbUser.officeStatus === 'pending');
    useEffect(() => {
        if (!open || !user || !eligible) return;
        let current = true;
        myOfficeClaim(slug).then(result => { if (current) { setStatus(result.data); setLoaded(true); } }).catch(e => { if (current) { setError(e instanceof Error ? e.message : 'مقدرناش نجيب حالة الطلب. اقفل وجرّب تاني.'); } });
        return () => { current = false; };
    }, [open, user, slug, eligible]);
    function close() {
        if (busy) return;
        setOpen(false);setError('');setLoaded(false);setLicense('');
        requestAnimationFrame(() => document.getElementById(`office-claim-${slug}`)?.focus({ preventScroll: true }));
    }
    async function submit(event: FormEvent) {
        event.preventDefault();
        if (!loaded || busy || !license.trim()) return;
        setBusy(true);setError('');
        try { setStatus((await submitOfficeClaim(slug, license.trim())).data); }
        catch (e) { setError(e instanceof Error ? e.message : 'مقدرناش نبعت الطلب. جرّب تاني.'); }
        finally { setBusy(false); }
    }
    const link = `${BUTTON_VARIANTS.primary} inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-semibold`;
    const secondary = `${BUTTON_VARIANTS.info} inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-semibold`;
    const query = `claimOffice=${encodeURIComponent(slug)}`;

    return <>
        <Button id={`office-claim-${slug}`} type="button" variant="info" aria-haspopup="dialog" className="min-h-11 gap-1.5 rounded-full px-4 text-sm font-semibold" onClick={() => { setLoaded(false); setOpen(true); }}><BadgeCheck size={17} aria-hidden />ده مكتبك؟</Button>
        <Modal open={open} title="طلب ملكية المكتب" onClose={close}>
            <div className="space-y-4">
                <p className="text-sm leading-relaxed text-text-body"><strong>{officeName}</strong>، صفحة موجودة بالفعل على مدار. طلب الملكية بيروح للمراجعة، ورقم الترخيص لوحده مش إثبات ملكية.</p>
                {loading ? <p role="status" className="text-sm text-text-muted">جاري تحميل الحساب…</p> : dbUserError ? <p role="alert" className="text-sm text-red-600">مقدرناش نتحقق من الحساب. حدّث الصفحة وحاول تاني.</p> : !user ? <div className="flex flex-wrap gap-2"><Link className={link} href={`/login?${query}`}>دخول حساب المكتب</Link><Link className={secondary} href={`/register?type=office&${query}`}>إنشاء حساب مكتب</Link></div> : !eligible ? <div className="space-y-2"><p className="text-sm text-text-muted">المطالبة متاحة لحسابات المكاتب المعتمدة أو قيد المراجعة.</p>{dbUser?.role === 'user' && <Link className={secondary} href={`/register?type=office&${query}`}>كمّل تسجيل حساب مكتب</Link>}</div> : status?.status === 'pending' ? <p role="status" className="rounded-xl bg-primary-tint p-3 text-sm font-semibold text-primary-deep">طلبك قيد المراجعة. هيوصلك إشعار بالقرار.</p> : status?.status === 'approved' ? <p role="status" className="rounded-xl bg-primary-tint p-3 text-sm font-semibold text-primary-deep">اتقبل طلب ملكية المكتب.</p> : <form onSubmit={submit} className="space-y-3">
                    {status?.status === 'rejected' && <p className="text-sm font-medium text-red-700">الطلب السابق اترفض.{status.reason ? ` السبب: ${status.reason}` : ''}</p>}
                    <FloatingInput id="office-claim-license" label="رقم ترخيص مكتبك" dir="ltr" inputMode="numeric" maxLength={80} value={license} disabled={busy || !loaded} onChange={e => setLicense(e.target.value)} required />
                    <Button type="submit" className="min-h-11 px-4" disabled={busy || !loaded || !license.trim()}>{busy ? 'جاري إرسال الطلب…' : 'إرسال طلب الملكية'}</Button>
                </form>}
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            </div>
        </Modal>
    </>;
}
