'use client';

import { useCallback, useState, type ReactNode } from 'react';

export default function OfficePublicPhoto({ src, fallback, lazy }: { src: string; fallback?: ReactNode; lazy?: boolean }) {
    const [loadedSrc, setLoadedSrc] = useState('');
    const loaded = loadedSrc === src;
    // A fast image may finish before React attaches the load listener.
    const attachImage = useCallback((image: HTMLImageElement | null) => {
        if (image?.complete && image.naturalWidth > 0) setLoadedSrc(src);
    }, [src]);
    return <span className="relative grid size-full place-items-center">
        {!loaded && fallback}
        {/* Serve only re-encoded WebP from the office photo endpoint, with no browser cache. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={attachImage} src={src} alt="" loading={lazy ? 'lazy' : undefined} decoding="async" data-loaded={loaded || undefined} className={`absolute inset-0 size-full object-cover ${loaded ? '' : 'opacity-0'}`}
            onLoad={() => setLoadedSrc(src)} onError={() => setLoadedSrc('')} />
    </span>;
}
