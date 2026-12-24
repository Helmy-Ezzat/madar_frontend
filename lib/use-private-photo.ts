"use client";

import { useEffect, useState } from 'react';

export function usePrivatePhoto(key: string, enabled: boolean, load: (signal: AbortSignal) => Promise<Blob | null>) {
    const [state, setState] = useState<{ key: string; url: string | null; failed: boolean }>();
    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        let url: string | null = null;
        load(controller.signal).then(blob => {
            if (controller.signal.aborted) return;
            if (blob) url = URL.createObjectURL(blob);
            setState({ key, url, failed: false });
        }).catch(() => {
            if (!controller.signal.aborted) setState({ key, url: null, failed: true });
        });
        return () => {
            controller.abort();
            if (url) URL.revokeObjectURL(url);
        };
    }, [enabled, key, load]);
    const current = enabled && state?.key === key ? state : undefined;
    return { url: current?.url ?? null, failed: current?.failed ?? false, loading: enabled && !current };
}
