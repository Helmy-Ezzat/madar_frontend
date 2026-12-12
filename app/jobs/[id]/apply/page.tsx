"use client";

import { displayDigits } from "@/lib/display-digits";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/Toast";
import Button, { BUTTON_VARIANTS } from "@/components/Button";
import FloatingInput from "@/components/FloatingInput";
import ApplicantCountryPicker from "@/components/ApplicantCountryPicker";
import { normalizeApplicantPhone, type ApplicantCountry } from "@/lib/applicant-phone";
import { applySchema, validateFields, type FieldErrors } from "@/lib/validation";
import VerifiedTick from "@/components/VerifiedTick";
import BackLink from "@/components/BackLink";
import JobSourceChip from "@/components/JobSourceChip";
import { APPLICATION_CV_MAX_BYTES, applyToJob, getAppliedState } from "@/services/officeDashboardService";
import type { Job } from "@/types";
import { ArrowRight, Building2, CheckCircle2, LogIn, MapPin, Send } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export default function ApplyPage() {
    const params = useParams();
    const jobId = typeof params.id === "string" ? params.id : "";
    const { user, dbUser, loading: authLoading } = useAuth();
    const showToast = useToast();

    const [job, setJob] = useState<Job | null>(null);
    const [notFound, setNotFound] = useState(false);
    const [applied, setApplied] = useState(false);
    const [sending, setSending] = useState(false);
    const [done, setDone] = useState(false);
    const [enteredName, setName] = useState<string | null>(null);
    const name = enteredName ?? dbUser?.displayName ?? user?.displayName ?? "";
    const [phone, setPhone] = useState("");
    const [whatsappDeclared, setWhatsappDeclared] = useState(false);
    const [country, setCountry] = useState<ApplicantCountry>("EG");
    const [note, setNote] = useState("");
    const [cv, setCv] = useState<File | null>(null);
    const [cvError, setCvError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

    useEffect(() => {
        if (!jobId) return;
        fetch(`${API_BASE_URL}/jobs/${jobId}`)
            .then((res) => (res.ok ? res.json() : Promise.reject()))
            .then((json) => setJob(json.data ?? json))
            .catch(() => setNotFound(true));
    }, [jobId]);

    useEffect(() => {
        if (!user || !jobId) return;
        getAppliedState(jobId)
            .then((res) => setApplied(!!res.data?.applied))
            .catch(() => {});
    }, [user, jobId]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const normalizedPhone = normalizeApplicantPhone(phone, country);
        const v = validateFields(applySchema, { name, phone: normalizedPhone ?? "", note: note.trim() || undefined });
        if (cvError) {
            document.getElementById("apply-cv")?.focus();
            return;
        }
        if (!v.ok || !whatsappDeclared) {
            setFieldErrors({ ...(!v.ok ? v.errors : {}), ...(phone.trim() ? {} : { phone: "اكتب رقم واتساب" }), ...(!whatsappDeclared ? { whatsappContactDeclared: "أكد إن الرقم عليه واتساب" } : {}) });
            return;
        }
        setFieldErrors({});
        setSending(true);
        try {
            await applyToJob(jobId, { name: name.trim(), phone: v.data.phone, whatsappContactDeclared: true, cv: cv ?? undefined, note: note.trim() || undefined });
            setDone(true);
            setApplied(true);
        } catch (err) {
            const message = err instanceof Error ? err.message : "حصل خطأ، حاول تاني";
            if (cv) setCvError(`${message} لو المشكلة في الملف، غيّره أو اختار التقديم من غيره.`);
            else showToast(message);
        } finally {
            setSending(false);
        }
    };

    if (notFound) {
        return (
            <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
                <p className="text-text-main font-bold">الوظيفة دي مش موجودة.</p>
                <BackLink href="/jobs" label="ارجع للوظائف" />
            </main>
        );
    }

    if (!job || authLoading) {
        return (
            <main className="bg-background min-h-screen py-10 px-4">
                <div className="max-w-xl mx-auto flex flex-col gap-6">
                    <BackLink href={`/jobs/${jobId}`} label="رجوع للوظيفة" />
                    <div className="flex flex-col gap-6 animate-pulse" aria-hidden="true">
                        <div className="bg-white border border-border rounded-2xl p-5 flex items-start gap-3">
                            <div className="w-11 h-11 rounded-full bg-gray-200 shrink-0" />
                            <div className="flex flex-col gap-2 w-full">
                                <div className="h-5 bg-gray-200 rounded-md w-1/2" />
                                <div className="h-4 bg-gray-100 rounded-md w-1/3" />
                                <div className="h-3 bg-gray-50 rounded-md w-2/5" />
                            </div>
                        </div>
                        <div className="bg-white border border-border rounded-2xl p-5 flex flex-col gap-4">
                            <div className="h-6 bg-gray-200 rounded-md w-32" />
                            <div className="h-12 bg-gray-100 rounded-lg w-full" />
                            <div className="h-12 bg-gray-100 rounded-lg w-full" />
                            <div className="h-12 bg-gray-100 rounded-lg w-full" />
                            <div className="h-11 bg-gray-200 rounded-lg w-full" />
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="bg-background min-h-screen py-10 px-4">
            <div className="max-w-xl mx-auto flex flex-col gap-6">
                <BackLink href={`/jobs/${jobId}`} label="رجوع للوظيفة" />
                {/* Job summary */}
                <div className="bg-white border border-border rounded-2xl p-5 flex items-start gap-3">
                    <div className="w-11 h-11 rounded-full bg-primary-tint text-primary flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col gap-1">
                        <p className="font-bold text-text-main">{displayDigits(job.job_info?.job_titles?.[0])}</p>
                        <div className="text-text-body text-sm flex items-center gap-2 flex-wrap">
                            {job.company_name}
                            {job.office_verified && <VerifiedTick />}
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                
                                <JobSourceChip postedBy={job.posted_by} />
                            </div>
                        </div>
                        <p className="text-text-muted text-xs flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {job.job_info?.location} · {displayDigits(job.job_info?.salary)}
                        </p>
                    </div>
                </div>

                {done || applied ? (
                    <div className="bg-white border border-border rounded-2xl p-8 flex flex-col items-center gap-3 text-center">
                        <CheckCircle2 className="w-12 h-12 text-primary" />
                        <h1 className="text-xl font-bold text-text-main">{job.posted_by === "madar" ? "طلبك اتسجل" : "طلبك وصل للمكتب"}</h1>
                        <p className="text-text-body text-sm leading-7">
                            {job.posted_by === "madar" ? "تم تسجيل طلبك في مدار." : "المكتب هيشوف بياناتك ويتواصل معاك على رقمك. بالتوفيق!"}
                        </p>
                        <Link
                            href="/jobs"
                            className={`mt-2 inline-flex items-center gap-1.5 ${BUTTON_VARIANTS.primary} font-bold text-sm px-6 py-2.5 rounded-lg transition`}
                        >
                            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                            ارجع للوظائف
                        </Link>
                    </div>
                ) : !user ? (
                    <div className="bg-white border border-border rounded-2xl p-8 flex flex-col items-center gap-3 text-center">
                        <p className="text-text-main font-bold">سجّل دخولك الأول عشان تقدّم على الوظيفة.</p>
                        <Link
                            href="/login"
                            className={`inline-flex items-center gap-1.5 ${BUTTON_VARIANTS.primary} font-bold text-sm px-6 py-2.5 rounded-lg transition`}
                        >
                            <LogIn aria-hidden="true" className="size-4 shrink-0" />
                            تسجيل الدخول
                        </Link>
                    </div>
                ) : (
                    <form noValidate onSubmit={submit} className="bg-white border border-border rounded-2xl p-5 flex flex-col gap-4">
                        <h1 className="text-lg font-bold text-text-main">قدّم على الوظيفة</h1>
                        <FloatingInput id="apply-name" type="text" label="الاسم بالكامل" value={name} onChange={(e) => { setName(e.target.value); if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: "" })); }} error={fieldErrors.name} required />
                        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2">
                            <ApplicantCountryPicker value={country} onChange={(value) => { setCountry(value); setWhatsappDeclared(false); setFieldErrors((p) => ({ ...p, phone: "" })); }} />
                            <FloatingInput id="apply-phone" type="tel" autoComplete="tel-national" inputMode="tel" label="رقم واتساب" aria-describedby="apply-whatsapp-notice" dir="ltr" value={phone} onChange={(e) => { setPhone(e.target.value); setWhatsappDeclared(false); if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: "" })); }} error={fieldErrors.phone} required />
                        </div>
                        <p id="apply-whatsapp-notice" className="text-sm text-text-body">
                            {job.posted_by === "madar"
                                ? "رقم واتساب مطلوب وبيتحفظ مع طلبك. الوظيفة دي منشورة من مدار، فمش هيتعرض الرقم على مكتب توظيف."
                                : "رقم واتساب مطلوب للتقديم. المكتب صاحب الوظيفة هيشوفه وممكن يكلمك عليه بخصوص الطلب."}
                        </p>
                        <div>
                            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-text-main">
                                <input type="checkbox" className="size-4 shrink-0 accent-primary" required checked={whatsappDeclared}
                                    aria-invalid={!!fieldErrors.whatsappContactDeclared}
                                    aria-describedby={fieldErrors.whatsappContactDeclared ? "apply-whatsapp-error" : undefined}
                                    onChange={(e) => { setWhatsappDeclared(e.target.checked); setFieldErrors((p) => ({ ...p, whatsappContactDeclared: "" })); }} />
                                الرقم ده عليه واتساب
                            </label>
                            {fieldErrors.whatsappContactDeclared && <p id="apply-whatsapp-error" className="text-sm text-red-500" role="alert">{fieldErrors.whatsappContactDeclared}</p>}
                        </div>
                        <FloatingInput id="apply-note" type="text" label="ملاحظة للمكتب (اختياري)" value={note} onChange={(e) => { setNote(e.target.value); if (fieldErrors.note) setFieldErrors((p) => ({ ...p, note: "" })); }} error={fieldErrors.note} />
                        {job.posted_by !== "madar" && <div className="space-y-2 rounded-lg border border-border px-3 py-3">
                            <label htmlFor="apply-cv" className="block text-sm font-bold text-text-main">السيرة الذاتية (اختياري)</label>
                            <p id="apply-cv-help" className="text-xs leading-relaxed text-text-body">
                                تقدر تقدّم من غير ملف. لو حابب ترفق السيرة الذاتية، اختار PDF واحد لحد 2 ميجا. المكتب صاحب الوظيفة يقدر ينزّله عشان يراجع طلبك.
                            </p>
                            <input id="apply-cv" type="file" accept="application/pdf,.pdf" disabled={sending}
                                aria-describedby={cvError ? "apply-cv-help apply-cv-error" : "apply-cv-help"}
                                aria-invalid={!!cvError}
                                className="peer sr-only"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = "";
                                    if (!file) return;
                                    if (file.size > APPLICATION_CV_MAX_BYTES) { setCv(null); setCvError("الملف أكبر من 2 ميجا."); return; }
                                    if (!file.size || !/\.pdf$/i.test(file.name) || (file.type && file.type !== "application/pdf")) { setCv(null); setCvError("اختار ملف PDF صحيح."); return; }
                                    setCv(file); setCvError("");
                                }} />
                            <label htmlFor="apply-cv" aria-hidden="true" className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border bg-primary/5 px-3 text-sm font-medium text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
                                {cv ? "غيّر الملف" : "اختار ملف PDF"}
                            </label>
                            {(cv || cvError) && (
                                <div className="flex items-center justify-between gap-2 text-sm">
                                    <bdi className="min-w-0 text-text-main [overflow-wrap:anywhere]">{cv?.name}</bdi>
                                    <button type="button" className="min-h-11 shrink-0 px-2 text-primary" disabled={sending} onClick={() => { setCv(null); setCvError(""); }}>شيل الملف وكمّل من غيره</button>
                                </div>
                            )}
                            {cvError && <p id="apply-cv-error" role="alert" className="text-sm text-red-500">{cvError}</p>}
                        </div>}
                        <Button
                            type="submit"
                            disabled={sending}
                            className="py-3 text-sm font-bold"
                        >
                            {!sending && <Send aria-hidden="true" className="size-4 shrink-0" />}
                            {sending ? "جاري الإرسال..." : "إرسال الطلب"}
                        </Button>
                    </form>
                )}
            </div>
        </main>
    );
}
