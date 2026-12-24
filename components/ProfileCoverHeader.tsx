import type { ReactNode } from 'react';

export default function ProfileCoverHeader({ name, initials, avatar, banner, avatarAction, bannerAction, details, children, office = false }: {
    name: string;
    initials?: ReactNode;
    avatar?: ReactNode;
    banner?: ReactNode;
    avatarAction?: ReactNode;
    bannerAction?: ReactNode;
    details?: ReactNode;
    children?: ReactNode;
    office?: boolean;
}) {
    return (
        <header data-office-profile-cover={office || undefined} className="flex flex-col gap-3 border-b border-border pb-5 sm:gap-4">
            <div className="relative">
                <div aria-hidden="true" data-office-cover-band={office || undefined}
                    className={`overflow-hidden rounded-t-2xl rounded-b-sm bg-linear-to-l from-[#CDDAFF] via-[#DEE7FF] to-primary-tint ${office && !bannerAction ? 'h-20 sm:h-28 has-[img[data-loaded]]:h-auto has-[img[data-loaded]]:aspect-[8/3]' : 'aspect-[8/3] w-full'}`}>
                    {banner}
                </div>
                {bannerAction && <div className="absolute z-10 end-2 bottom-2 sm:end-4 sm:bottom-4">{bannerAction}</div>}
            </div>
            <div className="relative -mt-10 flex flex-col items-start gap-2 px-3 sm:-mt-12 sm:px-5">
                <div className="relative">
                    <div aria-hidden="true" className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-tint text-2xl font-bold text-primary ring-4 ring-[#F5F7F9] select-none sm:size-20 sm:text-4xl">
                        {avatar ?? initials ?? name.trim().charAt(0)}
                    </div>
                    {avatarAction && <div className="absolute start-full end-auto bottom-0 -translate-x-1/4 rtl:translate-x-1/4">{avatarAction}</div>}
                </div>
                <div className="min-w-0 space-y-1.5">
                    <h1 className="wrap-anywhere text-xl font-bold sm:text-3xl">{name}</h1>
                    {details}
                </div>
            </div>
            {children}
        </header>
    );
}
