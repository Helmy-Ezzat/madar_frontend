'use client';

import { ChevronDown } from 'lucide-react';
import { trustSourceFromQuery, TRUST_OFFICE_NAME, TRUST_SOURCE_PARAM, TRUST_SOURCES } from '@/lib/trust-job-display-name';
import { useFilterCheckboxNavigation } from './FilterCheckboxNavigation';
import { useMobileFilterDraft } from './MobileFilterDraft';

export default function TrustSourceFilter() {
    const navigation = useFilterCheckboxNavigation();
    const draft = useMobileFilterDraft();
    const query = new URLSearchParams(draft?.params ?? navigation.params);
    if (query.get('company') !== TRUST_OFFICE_NAME) return null;

    return (
        <label className="mx-5 mb-2 mt-1 block rounded-lg bg-primary/5 px-3 py-2 max-[359px]:mx-4 max-[359px]:px-2">
            <span className="block pb-1 text-sm font-semibold text-primary">المصدر</span>
            <span className="relative block">
                <select
                    className="h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white ps-3 pe-9 text-sm text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-70 max-[359px]:ps-2 max-[359px]:pe-7"
                    disabled={!draft && navigation.pending}
                    value={trustSourceFromQuery(query) ?? ''}
                    onChange={(event) => (draft?.update ?? navigation.setFilter)(TRUST_SOURCE_PARAM, event.target.value)}
                >
                    <option value="">الكل</option>
                    {Object.entries(TRUST_SOURCES).map(([source, label]) => (
                        <option key={source} value={source}>{label}</option>
                    ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-3 top-1/2 max-[359px]:end-2 size-4 -translate-y-1/2 text-primary" aria-hidden="true" />
            </span>
        </label>
    );
}
