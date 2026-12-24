'use client';

import OfficeAvatar from "@/components/OfficeAvatar";
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import Button from '@/components/Button';
import Modal from '@/components/Modal';
import InfoNote from '@/components/InfoNote';
import { displayDigits } from '@/lib/display-digits';
import { adminDecideOfficeClaim, adminOfficeClaims, type AdminOfficeClaim, type OfficeClaimStatus } from '@/services/officeDashboardService';
import { EmptyState, ListError, formatDateTime } from './adminShared';

const tabs = [['pending', 'قيد المراجعة'], ['approved', 'المقبولة'], ['rejected', 'المرفوضة']] as const;
export default function OfficeClaimsPanel({ onDecision }: { onDecision: () => void }) {
    const [tab, setTab] = useState<OfficeClaimStatus['status']>('pending');
    const [page, setPage] = useState(1);
    const [data, setData] = useState<{ data: AdminOfficeClaim[]; total: number } | null>(null);
    const [error, setError] = useState('');
    const [action, setAction] = useState<{ row: AdminOfficeClaim; decision: 'approved' | 'rejected' } | null>(null);
    const [reason, setReason] = useState('');
    const [verified, setVerified] = useState(false);
    const [acting, setActing] = useState(false);
    const [decisionError, setDecisionError] = useState('');
    const [done, setDone] = useState('');
    const [refresh, setRefresh] = useState(0);
    useEffect(() => {
        let current = true;
        adminOfficeClaims(tab, page).then(rows => { if (current) setData(rows); }).catch(e => { if (current) setError(e instanceof Error ? e.message : 'مقدرناش نحمّل الطلبات.'); });
        return () => { current = false; };
    }, [tab, page, refresh]);
    const reset = () => { setData(null); setError(''); setDone(''); };
    const close = useCallback(() => { if (!acting) setAction(null); }, [acting]);
    const open = (row: AdminOfficeClaim, decision: 'approved' | 'rejected') => { setAction({ row, decision }); setVerified(false); setReason(''); setDecisionError(''); };
    async function decide() {
        if (!action || acting || (action.decision === 'approved' && !verified)) return;
        setActing(true); setDecisionError('');
        try {
            await adminDecideOfficeClaim(action.row._id, action.decision, reason.trim(), verified);
            setDone(action.decision === 'approved' ? 'اتسجّلت ملكية صفحة المكتب.' : 'اتسجّل رفض طلب الملكية.');
            setAction(null); setData(null); setError(''); setPage(1); setRefresh(n => n + 1); onDecision();
        } catch (e) { setDecisionError(e instanceof Error ? e.message : 'مقدرناش نحفظ القرار.'); }
        finally { setActing(false); }
    }
    return <section aria-labelledby="office-claim-queue" className="space-y-4">
        <div className="rounded-2xl border border-border bg-white p-4 sm:p-5">
            <h2 id="office-claim-queue" className="mb-2 text-xl font-bold text-text-main">طلبات ملكية المكاتب</h2>
            <InfoNote small>رقم الترخيص ظاهر على الصفحة ومش إثبات ملكية لوحده. راجع إثبات مستقل من المكتب قبل الموافقة.</InfoNote>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="حالة طلبات الملكية">
                {tabs.map(([value,label]) => <Button key={value} variant={tab === value ? 'primary' : 'info'} type="button" aria-pressed={tab === value} className="min-h-11 px-3 text-sm" onClick={() => { if (tab !== value) { reset(); setTab(value); setPage(1); } }}>{label}</Button>)}
            </div>
        </div>
        {done && <p role="status" className="text-sm font-semibold text-primary-deep">{done}</p>}
        {error ? <ListError message={error} onRetry={() => { reset(); setRefresh(n => n + 1); }} /> : !data ? <p role="status" className="p-4 text-sm text-text-muted">جاري تحميل الطلبات…</p> : data.data.length === 0 ? <EmptyState>مفيش طلبات في القائمة دي.</EmptyState> : <ul className="space-y-3">
            {data.data.map(row => <li key={row._id} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-white p-4 sm:p-5">
                <div className="min-w-0 space-y-1 text-sm text-text-body">
                    <Link href={`/offices/${encodeURIComponent(row.officeSlug)}`} className="flex w-fit items-center gap-2 wrap-anywhere font-bold text-primary underline underline-offset-2"><OfficeAvatar name={row.officeName} identity={{ kind: "telegram", key: row.officeSlug }} className="w-6 text-xs" />{row.officeName}</Link>
                    <p>الترخيص: <bdi>{displayDigits(row.licenseNumber)}</bdi></p>
                    <p className="wrap-anywhere">الحساب: {row.claimantName} <bdi dir="ltr">({row.claimantEmail})</bdi></p>
                    {row.createdAt && <p className="text-xs text-text-muted">{formatDateTime(row.createdAt)}</p>}
                    {row.reason && <p className="wrap-anywhere">السبب: {row.reason}</p>}
                </div>
                {tab === 'pending' && <div className="flex shrink-0 gap-2"><Button type="button" className="min-h-11 px-3 text-sm" onClick={() => open(row,'approved')}>موافقة</Button><Button type="button" variant="info" className="min-h-11 px-3 text-sm" onClick={() => open(row,'rejected')}>رفض</Button></div>}
            </li>)}
        </ul>}
        {data && data.total > 30 && <div className="flex items-center gap-2"><Button type="button" variant="info" disabled={page <= 1} onClick={() => { reset(); setPage(page - 1); }}>السابق</Button><bdi>{page}</bdi><Button type="button" variant="info" disabled={page * 30 >= data.total} onClick={() => { reset(); setPage(page + 1); }}>التالي</Button></div>}
        <Modal open={!!action} title={action?.decision === 'approved' ? 'تأكيد ملكية المكتب' : 'رفض طلب الملكية'} onClose={close}>
            {action && <form className="space-y-4" onSubmit={event => { event.preventDefault(); void decide(); }}>
                <p className="wrap-anywhere text-sm text-text-body"><strong>{action.row.officeName}</strong>، حساب <bdi dir="ltr">{action.row.claimantEmail}</bdi>.</p>
                {action.decision === 'approved' && <>
                    <p className="text-sm text-text-body">الموافقة بتربط الصفحة بالحساب وتفعّل حساب المكتب لو كان قيد المراجعة.</p>
                    <label className="flex items-start gap-2 text-sm font-semibold text-text-main"><input type="checkbox" disabled={acting} checked={verified} onChange={e => setVerified(e.target.checked)} className="mt-1 size-4 accent-primary" />تحقّقت من ملكية الحساب للمكتب من مصدر مستقل عن الرقم المعروض في الصفحة.</label>
                </>}
                <label className="block space-y-1 text-sm text-text-body"><span>ملاحظة للمكتب (اختياري)</span><textarea value={reason} maxLength={300} rows={3} disabled={acting} onChange={e => setReason(e.target.value)} className="w-full rounded-lg border border-border p-2" /></label>
                {decisionError && <p role="alert" className="text-sm text-red-700">{decisionError}</p>}
                <div className="flex gap-2"><Button type="submit" className="min-h-11 px-3" disabled={acting || (action.decision === 'approved' && !verified)}>{acting ? 'جاري الحفظ…' : 'تأكيد القرار'}</Button><Button type="button" variant="info" className="min-h-11 px-3" disabled={acting} onClick={close}>إلغاء</Button></div>
            </form>}
        </Modal>
    </section>;
}
