'use client';

import { createContext, useContext } from 'react';

export const MobileFilterDraft = createContext<{
    params: string;
    update: (key: string, value: string, toggle?: boolean) => void;
} | null>(null);

export function useMobileFilterDraft() {
    return useContext(MobileFilterDraft);
}
