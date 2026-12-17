'use client';

import { createContext, useContext, useOptimistic, useTransition, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { clearInactiveTrustSource } from '@/lib/trust-job-display-name';

type CheckboxNavigation = {
    params: string;
    pending: boolean;
    toggle: (paramName: string, value: string) => void;
    setFilter: (paramName: string, value: string) => void;
};

const NavigationContext = createContext<CheckboxNavigation | null>(null);

export function FilterCheckboxNavigation({ children }: { children: ReactNode }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const committed = searchParams.toString();
    const [params, setOptimisticParams] = useOptimistic(committed);
    const [pending, startTransition] = useTransition();
    // Ignore a second tap against stale parameters until this navigation settles.
    const update = (paramName: string, value: string, toggle = false) => {
        if (pending) return;
        const next = new URLSearchParams(committed);
        if (!value || (toggle && next.get(paramName) === value)) next.delete(paramName);
        else next.set(paramName, value);
        clearInactiveTrustSource(next, paramName === 'company');
        next.set('page', '1');
        const query = next.toString();
        startTransition(() => {
            setOptimisticParams(query);
            router.push(`/jobs?${query}`, { scroll: false });
        });
    };

    return <NavigationContext.Provider value={{ params, pending, toggle: (name, value) => update(name, value, true), setFilter: update }}>{children}</NavigationContext.Provider>;
}

export function useFilterCheckboxNavigation() {
    const value = useContext(NavigationContext);
    if (!value) throw new Error('Filter checkboxes require FilterCheckboxNavigation.');
    return value;
}

export function FilterCheckboxStatus() {
    const { pending } = useFilterCheckboxNavigation();
    return <span role="status" className="text-xs font-medium text-text-muted">{pending ? 'جارٍ تحديث النتائج…' : ''}</span>;
}
