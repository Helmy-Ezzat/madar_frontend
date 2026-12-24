'use client';

import { useState, type ReactNode } from 'react';

export default function OfficePublicPhoto({ src, fallback }: { src: string; fallback?: ReactNode }) {
    const [loadedSrc, setLoadedSrc] = useState('');
    const loaded = loadedSrc === src;
    return <div className="relative grid size-full place-items-center">
        {!loaded && fallback}
        {/* Serve only re-encoded WebP from the office photo endpoint, with no browser cache. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className={`absolute inset-0 size-full object-cover ${loaded ? '' : 'opacity-0'}`}
            onLoad={() => setLoadedSrc(src)} onError={() => setLoadedSrc('')} />
    </div>;
}
