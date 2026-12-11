"use client";

import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import Modal from "@/components/Modal";
import FloatingInput from "@/components/FloatingInput";
import { applicantCallingCode, applicantCountries, westernPhone, type ApplicantCountry } from "@/lib/applicant-phone";

function Flag({ country }: { country: ApplicantCountry }) {
    return <svg aria-hidden="true" width="20" height="15" className="shrink-0 rounded-[2px] ring-1 ring-black/10"><use href={`/applicant-flags.svg#${country.toLowerCase()}`} /></svg>;
}

export default function ApplicantCountryPicker({ value, onChange }: { value: ApplicantCountry; onChange: (value: ApplicantCountry) => void }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const trigger = useRef<HTMLButtonElement>(null);
    const label = applicantCountries.find(([code]) => code === value)?.[1];
    const normalize = (text: string) => westernPhone(text).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const filter = normalize(query.trim());
    const countries = applicantCountries.filter(([code, name]) => normalize(`${name} ${code} ${applicantCallingCode(code)}`).includes(filter));
    const close = () => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()); };

    return <>
        <button ref={trigger} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`كود الدولة: ${label} ${applicantCallingCode(value)}`}
            className="flex min-h-12 items-center gap-2 rounded-md border border-gray-400 px-3 text-sm font-bold text-text-main hover:border-text-main focus-visible:outline-2 focus-visible:outline-primary"
            onClick={() => { setQuery(""); setOpen(true); }}>
            <Flag country={value} /><bdi>{applicantCallingCode(value)}</bdi><ChevronDown aria-hidden="true" className="size-4" />
        </button>
        <Modal open={open} title="اختار كود الدولة" onClose={close}>
            <div className="flex flex-col gap-3">
                <FloatingInput id="applicant-country-search" label="ابحث باسم الدولة أو الكود" value={query} onChange={e => setQuery(e.target.value)} autoFocus />
                <ul className="max-h-[42dvh] overflow-y-auto overscroll-contain" aria-label="الدول المتاحة">
                    {countries.map(([code, name]) => <li key={code}>
                        <button type="button" aria-pressed={code === value} onClick={() => { onChange(code); close(); }}
                            className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-start text-sm hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary-tint">
                            <Flag country={code} /><span>{name}</span><bdi className="ms-auto text-text-muted">{applicantCallingCode(code)}</bdi>
                        </button>
                    </li>)}
                </ul>
                {countries.length === 0 && <p role="status" className="py-3 text-center text-sm text-text-muted">مفيش دول مطابقة.</p>}
            </div>
        </Modal>
    </>;
}
