"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import FloatingInput from "@/components/FloatingInput";
import { updateMyOfficeProfile, type EditableOfficeProfile } from "@/services/officeDashboardService";

export default function OfficeProfileEditor({ initial }: { initial: EditableOfficeProfile }) {
    const [saved, setSaved] = useState(initial);
    const [draft, setDraft] = useState(initial);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");

    const city = draft.city.trim();
    const description = draft.description.trim();
    const cityChanged = city !== saved.city.trim();
    const descriptionChanged = description !== saved.description.trim();
    const hasChanges = cityChanged || descriptionChanged;
    const finish = useCallback(() => {
        setEditing(false);
        requestAnimationFrame(() => document.getElementById("office-profile-edit-trigger")?.focus({ preventScroll: true }));
    }, []);
    const dismiss = useCallback(() => {
        if (!saving) { setError(""); finish(); }
    }, [saving, finish]);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving || !hasChanges) return;
        setSaving(true);
        setError("");
        try {
            const { data, changed } = await updateMyOfficeProfile({
                ...(cityChanged && { city }), ...(descriptionChanged && { description }),
            });
            setSaved(data);
            setDraft(data);
            finish();
            setStatus(changed === false ? "مفيش تغيير في البيانات." : "اتحفظت البيانات. ظهورها على الصفحة العامة ممكن يتأخر شوية.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "مقدرناش نحفظ البيانات. جرّب تاني.");
        } finally {
            setSaving(false);
        }
    }

    return <section aria-labelledby="office-public-profile" className="bg-white border border-border rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
            <h2 id="office-public-profile" className="min-w-0 text-lg font-bold text-text-main">بيانات المكتب العامة</h2>
            <Button id="office-profile-edit-trigger" variant="info" aria-haspopup="dialog" aria-label="تعديل بيانات المكتب" className="min-h-11 shrink-0 gap-1.5 px-2.5 text-sm font-semibold" onClick={() => { setDraft(saved); setError(""); setStatus(""); setEditing(true); }}><Pencil aria-hidden="true" className="size-4 shrink-0" />تعديل</Button>
        </div>
        <p className="text-sm text-text-muted">النبذة والمدينة بيظهروا على صفحة المكتب العامة. ماتكتبش بيانات شخصية أو سرية.</p>
        {(saved.city || saved.description) && <div className="text-sm text-text-main wrap-anywhere">
            {saved.city && <p><strong>المدينة:</strong> <bdi>{saved.city}</bdi></p>}
            {saved.description && <p dir="auto" className="whitespace-pre-line">{saved.description}</p>}
        </div>}
        <Modal open={editing} title="تعديل بيانات المكتب" onClose={dismiss}>
        <form onSubmit={save} aria-busy={saving} className="flex flex-col gap-4">
            <FloatingInput id="office-profile-city" label="المدينة" dir="auto" maxLength={80} value={draft.city} disabled={saving} onChange={event => setDraft({ ...draft, city: event.target.value })} />
            <div className="flex flex-col gap-1">
                <label htmlFor="office-profile-description" className="text-sm font-semibold text-text-main">نبذة عن المكتب</label>
                <textarea id="office-profile-description" maxLength={500} rows={4} dir="auto" className="rounded-lg border border-border px-3 py-2 text-sm focus:outline-primary disabled:opacity-60" disabled={saving} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} />
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving || !hasChanges} className="min-h-11 px-4 text-sm font-semibold">{saving ? "جاري الحفظ…" : "حفظ البيانات"}</Button>
                <Button type="button" variant="info" disabled={saving} className="min-h-11 px-4 text-sm font-semibold" onClick={dismiss}>إلغاء</Button>
            </div>
        </form>
        </Modal>
        <p role="status" className="text-sm text-text-muted empty:hidden">{status}</p>
    </section>;
}
