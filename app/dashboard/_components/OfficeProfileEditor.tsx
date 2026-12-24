"use client";

import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { Pencil } from "lucide-react";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import FloatingInput from "@/components/FloatingInput";
import { normalizeOfficeProfileField, officeProfileErrors, officeProfileFields, officeProfileLimits, type OfficeProfileField } from '@/lib/office-profile-fields';
import OfficePublicContact from '../../offices/_components/OfficePublicContact';
import ProfilePhotoControls from "@/components/ProfilePhotoControls";
import OfficeProfileHeader from "../../offices/_components/OfficeProfileHeader";
import { updateMyOfficeProfile, type EditableOfficeProfile } from "@/services/officeDashboardService";

export default function OfficeProfileEditor({ uid, initial, name, licenseNumber, jobCount, chips }: {
    uid: string;
    initial: EditableOfficeProfile;
    name: string;
    licenseNumber: string;
    jobCount: number | null;
    chips?: ReactNode;
}) {
    const [saved, setSaved] = useState(initial);
    const [draft, setDraft] = useState(initial);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");

    const edited = officeProfileFields.filter(key => draft[key].trim() !== saved[key].trim());
    const fieldError = edited.find(key => normalizeOfficeProfileField(key, draft[key]) === null);
    const changed = edited.filter(key => normalizeOfficeProfileField(key, draft[key]) !== normalizeOfficeProfileField(key, saved[key]));
    const hasChanges = changed.length > 0;
    const update = (key: OfficeProfileField, value: string) => { setDraft(prev => ({ ...prev, [key]: value })); setError(''); };
    const finish = useCallback(() => {
        setEditing(false);
        requestAnimationFrame(() => document.getElementById("office-profile-edit-trigger")?.focus({ preventScroll: true }));
    }, []);
    const dismiss = useCallback(() => {
        if (!saving) { setError(""); finish(); }
    }, [saving, finish]);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving || !hasChanges || fieldError) return;
        setSaving(true);
        setError("");
        try {
            const { data, changed: updated } = await updateMyOfficeProfile(Object.fromEntries(changed.map(key => [key, normalizeOfficeProfileField(key, draft[key]) ?? ''])));
            const profile = { ...saved, ...data };
            setSaved(profile);
            setDraft(profile);
            finish();
            setStatus(updated === false ? "مفيش تغيير في البيانات." : "اتحفظت البيانات. ظهورها على الصفحة العامة ممكن يتأخر شوية.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "مقدرناش نحفظ البيانات. جرّب تاني.");
        } finally {
            setSaving(false);
        }
    }

    return <>
        <ProfilePhotoControls scope="office" uid={uid}>{photos => <OfficeProfileHeader
            {...photos}
            publicCover
            name={name}
            licenseNumber={licenseNumber}
            jobCount={jobCount}
            chips={chips}
            ownerView
            registeredMobile
            city={saved.city.trim() || undefined}
            description={saved.description.trim() || undefined}
            actions={<Button id="office-profile-edit-trigger" variant="info" aria-haspopup="dialog" aria-label="تعديل بيانات المكتب" className="min-h-11 shrink-0 gap-1.5 px-2.5 text-sm font-semibold" onClick={() => { setDraft(saved); setError(""); setStatus(""); setEditing(true); }}><Pencil aria-hidden="true" className="size-4 shrink-0" />تعديل</Button>}
        />}</ProfilePhotoControls>
        <OfficePublicContact {...saved} />
        <Modal open={editing} title="تعديل بيانات المكتب" onClose={dismiss}>
        <form onSubmit={save} aria-busy={saving} className="flex flex-col gap-4">
            <p className="text-sm text-text-muted">البيانات دي بتظهر على صفحة المكتب العامة. استخدم عنوان وروابط ورقم واتساب المكتب، مش بيانات شخصية.</p>
            <FloatingInput id="office-profile-city" label="المدينة" dir="auto" maxLength={80} value={draft.city} disabled={saving} onChange={event => setDraft({ ...draft, city: event.target.value })} />
            <div className="flex flex-col gap-1">
                <label htmlFor="office-profile-description" className="text-sm font-semibold text-text-main">نبذة عن المكتب</label>
                <textarea id="office-profile-description" maxLength={500} rows={4} dir="auto" className="rounded-lg border border-border px-3 py-2 text-sm focus:outline-primary disabled:opacity-60" disabled={saving} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} />
            </div>
            <FloatingInput id="office-profile-address" label="عنوان المكتب" dir="auto" maxLength={officeProfileLimits.address} value={draft.address} disabled={saving} onChange={e => update('address', e.target.value)} />
            <FloatingInput id="office-profile-maps" label="رابط خرائط جوجل" dir="ltr" inputMode="url" maxLength={officeProfileLimits.mapsUrl} value={draft.mapsUrl} disabled={saving} error={fieldError === 'mapsUrl' ? officeProfileErrors.mapsUrl : undefined} onChange={e => update('mapsUrl', e.target.value)} />
            <FloatingInput id="office-profile-website" label="الموقع الرسمي" dir="ltr" inputMode="url" maxLength={officeProfileLimits.website} value={draft.website} disabled={saving} error={fieldError === 'website' ? officeProfileErrors.website : undefined} onChange={e => update('website', e.target.value)} />
            <FloatingInput id="office-profile-whatsapp" label="واتساب المكتب (برمز الدولة)" dir="ltr" inputMode="tel" maxLength={officeProfileLimits.whatsapp} value={draft.whatsapp} disabled={saving} error={fieldError === 'whatsapp' ? officeProfileErrors.whatsapp : undefined} onChange={e => update('whatsapp', e.target.value)} />
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving || !hasChanges || !!fieldError} className="min-h-11 px-4 text-sm font-semibold">{saving ? "جاري الحفظ…" : "حفظ البيانات"}</Button>
                <Button type="button" variant="info" disabled={saving} className="min-h-11 px-4 text-sm font-semibold" onClick={dismiss}>إلغاء</Button>
            </div>
        </form>
        </Modal>
        <p role="status" className="text-sm text-text-muted empty:hidden">{status}</p>
    </>;
}
