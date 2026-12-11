"use client";

import { useState, type FormEvent } from "react";
import Button from "@/components/Button";
import FloatingInput from "@/components/FloatingInput";
import { updateMyOfficeProfile, type EditableOfficeProfile } from "@/services/officeDashboardService";

export default function OfficeProfileEditor({ initial }: { initial: EditableOfficeProfile }) {
    const [saved, setSaved] = useState(initial);
    const [draft, setDraft] = useState(initial);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;
        setSaving(true);
        setError("");
        try {
            const { data } = await updateMyOfficeProfile({ city: draft.city.trim(), description: draft.description.trim() });
            setSaved(data);
            setDraft(data);
            setEditing(false);
            setStatus("اتحفظت البيانات. ظهورها على الصفحة العامة ممكن يتأخر شوية.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "مقدرناش نحفظ البيانات. جرّب تاني.");
        } finally {
            setSaving(false);
        }
    }

    return <section aria-labelledby="office-public-profile" className="bg-white border border-border rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="office-public-profile" className="text-lg font-bold text-text-main">بيانات المكتب العامة</h2>
            {!editing && <Button variant="info" className="min-h-11 px-4 text-sm font-semibold" onClick={() => { setDraft(saved); setError(""); setStatus(""); setEditing(true); }}>تعديل النبذة والمدينة</Button>}
        </div>
        <p className="text-sm text-text-muted">النبذة والمدينة بيظهروا على صفحة المكتب العامة. ماتكتبش بيانات شخصية أو سرية.</p>
        {!editing && (saved.city || saved.description) && <div className="text-sm text-text-main wrap-anywhere">
            {saved.city && <p><strong>المدينة:</strong> <bdi>{saved.city}</bdi></p>}
            {saved.description && <p dir="auto" className="whitespace-pre-line">{saved.description}</p>}
        </div>}
        {editing && <form onSubmit={save} className="flex flex-col gap-4">
            <FloatingInput id="office-profile-city" label="المدينة" dir="auto" maxLength={80} value={draft.city} disabled={saving} onChange={event => setDraft({ ...draft, city: event.target.value })} />
            <div className="flex flex-col gap-1">
                <label htmlFor="office-profile-description" className="text-sm font-semibold text-text-main">نبذة عن المكتب</label>
                <textarea id="office-profile-description" maxLength={500} rows={4} dir="auto" className="rounded-lg border border-border px-3 py-2 text-sm focus:outline-primary disabled:opacity-60" disabled={saving} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} />
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving} className="min-h-11 px-4 text-sm font-semibold">{saving ? "جاري الحفظ…" : "حفظ البيانات"}</Button>
                <Button type="button" variant="info" disabled={saving} className="min-h-11 px-4 text-sm font-semibold" onClick={() => { setEditing(false); setError(""); }}>إلغاء</Button>
            </div>
        </form>}
        <p role="status" className="text-sm text-text-muted empty:hidden">{status}</p>
    </section>;
}
