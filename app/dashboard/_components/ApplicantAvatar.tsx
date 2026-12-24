"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { UserRound } from 'lucide-react';
import { usePrivatePhoto } from '@/lib/use-private-photo';
import { getApplicantPhoto } from '@/services/seekerPhotoService';

export default function ApplicantAvatar({ jobId, applicationId, hasAvatar }: { jobId: string; applicationId: string; hasAvatar?: boolean }) {
    const target = useRef<HTMLSpanElement>(null);
    const [nearScreen, setNearScreen] = useState(false);
    const load = useCallback((signal: AbortSignal) => getApplicantPhoto(jobId, applicationId, signal), [jobId, applicationId]);
    const { url } = usePrivatePhoto(`${jobId}:${applicationId}`, !!hasAvatar && nearScreen, load);

    useEffect(() => {
        if (!hasAvatar || !target.current || nearScreen) return;
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) { setNearScreen(true); observer.disconnect(); }
        }, { rootMargin: '120px' });
        observer.observe(target.current);
        return () => observer.disconnect();
    }, [hasAvatar, nearScreen]);

    return <span ref={target} aria-hidden="true" className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-tint text-primary sm:size-9">
        {url ? (
            // Browser-local blob URL created after an authorized fetch.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="size-full object-cover" />
        ) : <UserRound className="size-4" />}
    </span>;
}
