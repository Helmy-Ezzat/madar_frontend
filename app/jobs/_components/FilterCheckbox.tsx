'use client';

import type { ReactNode } from 'react';
import Checkbox from '@/components/Checkbox';
import { useFilterCheckboxNavigation } from './FilterCheckboxNavigation';
import { useMobileFilterDraft } from './MobileFilterDraft';

interface FilterCheckboxProps {
    label: string;
    leading?: ReactNode;
    count?: number;
    value: string;
    paramName: string;
    highlightSelection?: boolean;
}

export default function FilterCheckbox({ label, leading, count, value, paramName, highlightSelection = true }: FilterCheckboxProps) {
    const { params, pending, toggle } = useFilterCheckboxNavigation();
    const draft = useMobileFilterDraft();
    const isChecked = new URLSearchParams(draft?.params ?? params).get(paramName) === value;
    const emphasized = isChecked && highlightSelection;
    const toggleFilter = () => draft ? draft.update(paramName, value, true) : toggle(paramName, value);

    return (
        <div
            onClick={toggleFilter}
            className={`px-5 py-2 flex items-center justify-between cursor-pointer transition-colors ${emphasized ? 'bg-primary/5' : isChecked ? '' : 'hover:bg-slate-50'}`}
        >
            <div className="flex items-center gap-2">
                <Checkbox checked={isChecked} onChange={toggleFilter} aria-label={label} aria-disabled={(!draft && pending) || undefined} className="transition-none" />
                {leading}
                <span className={`text-sm ${emphasized ? 'text-primary font-semibold' : 'text-primary'}`}>{label}</span>
            </div>
            {count !== undefined && <span className="text-xs text-[#828A93]">({count})</span>}
        </div>
    );
}
