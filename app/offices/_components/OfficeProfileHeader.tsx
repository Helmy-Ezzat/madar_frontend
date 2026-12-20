import { displayDigits } from "@/lib/display-digits";
import { ReactNode } from "react";
import { fromNow } from "@/lib/date-utils";
import { twMerge } from "tailwind-merge";

/** Shared office profile header: avatar initial, name, license, chips,
 *  job count + last publish, optional description and a banner slot. */
export default function OfficeProfileHeader({
    name,
    licenseNumber,
    jobCount,
    lastPublishedAt,
    ownerView = false,
    description,
    city,
    chips,
    subtitle,
    actions,
    children,
    unclaimedMobile = false,
    registeredMobile = false,
    publicCover = false,
}: {
    name: string;
    licenseNumber: string;
    jobCount: number | null;
    ownerView?: boolean;
    lastPublishedAt?: string;
    description?: string;
    city?: string;
    chips?: ReactNode;
    subtitle?: ReactNode;
    actions?: ReactNode;
    children?: ReactNode;
    unclaimedMobile?: boolean;
    registeredMobile?: boolean;
    publicCover?: boolean;
}) {
    if (publicCover) {
        return (
            <header data-office-profile-cover className="flex flex-col gap-3 border-b border-border pb-5 sm:gap-4">
                <div aria-hidden="true" data-office-cover-band className="h-20 rounded-t-2xl rounded-b-sm bg-linear-to-l from-[#CDDAFF] via-[#DEE7FF] to-primary-tint sm:h-28" />
                <div className="relative -mt-10 flex flex-col items-start gap-2 px-3 sm:-mt-12 sm:px-5">
                    <div aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-primary-tint text-2xl font-bold text-primary ring-4 ring-[#F5F7F9] select-none sm:size-20 sm:text-4xl">
                        {name.trim().charAt(0)}
                    </div>
                    <div className="min-w-0 space-y-1.5">
                        <h1 className="wrap-anywhere text-xl font-bold sm:text-3xl">{name}</h1>
                        {(licenseNumber || chips) && <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            {licenseNumber && <span className="text-xs text-text-muted">(ترخيص رقم {displayDigits(licenseNumber)})</span>}
                            {chips && <span className="inline-flex items-center">{chips}</span>}
                        </div>}
                        {subtitle}
                    </div>
                </div>
                {children && <div className="px-3 empty:hidden sm:px-5">{children}</div>}
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-t border-border px-3 pt-3 text-sm text-text-body sm:px-5">
                    {jobCount !== null && <span>
                        <bdi className="font-semibold">{new Intl.NumberFormat("en-US").format(jobCount)}</bdi>{" "}
                        {unclaimedMobile ? <>إعلان منشور <span className="text-xs">(يشمل الإعلانات المقفولة)</span></> : "وظيفة منشورة"}
                    </span>}
                    {lastPublishedAt && <span>آخر نشر: <span className="font-semibold">{fromNow(lastPublishedAt)}</span></span>}
                </div>
                {city && <p className="wrap-anywhere px-3 text-sm text-text-body sm:px-5"><strong>المدينة:</strong> <bdi>{city}</bdi></p>}
                {description && <p dir="auto" className="wrap-anywhere whitespace-pre-line px-3 text-sm leading-relaxed text-text-body sm:px-5">{description}</p>}
            </header>
        );
    }
    const compactMobile = unclaimedMobile || registeredMobile;
    return (
        <header className={twMerge("bg-white rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col gap-4", compactMobile && "max-sm:p-4 max-sm:gap-3")}>
            <div className={twMerge("flex items-center gap-4", compactMobile && "max-sm:items-start max-sm:gap-3")}>
                <div aria-hidden="true" className={twMerge("w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-full bg-primary-tint flex items-center justify-center text-primary text-3xl sm:text-4xl font-bold select-none", compactMobile && "max-sm:size-11 max-sm:text-xl")}>
                    {name.trim().charAt(0)}
                </div>
                <div className={twMerge("flex flex-col gap-1.5 min-w-0", compactMobile && "max-sm:flex-1")}>
                    <div className={twMerge("flex items-center gap-1.5 min-w-0", unclaimedMobile && "max-sm:contents", registeredMobile && "max-sm:items-start")}>
                        <h1 className={twMerge("text-2xl sm:text-3xl font-bold truncate", compactMobile && "max-sm:text-xl max-sm:whitespace-normal max-sm:overflow-visible max-sm:wrap-anywhere")}>{name}</h1>
                        {chips && <span className={twMerge("shrink-0 inline-flex items-center", unclaimedMobile && "max-sm:order-1 max-sm:self-start", registeredMobile && "max-sm:mt-1")}>{chips}</span>}
                        {actions && <span className="shrink-0 inline-flex items-center self-start sm:self-center">{actions}</span>}
                    </div>
                    {subtitle}
                    {licenseNumber && <span className="text-[#828A93] text-xs">(ترخيص رقم {displayDigits(licenseNumber)})</span>}
                </div>
            </div>
            <div className={twMerge("flex flex-wrap items-center gap-x-6 gap-y-2 text-sm border-t border-slate-100 pt-4", unclaimedMobile && "max-sm:items-baseline max-sm:gap-x-4 max-sm:pt-3")}>
                <span className={twMerge("text-slate-600 font-bold", unclaimedMobile && "max-sm:hidden")}>
                    {ownerView ? (jobCount === null ? "الوظائف المنشورة حاليًا" : `الوظائف المنشورة حاليًا: ${jobCount}`) : `${jobCount} وظيفة منشورة`}
                </span>
                {unclaimedMobile && jobCount !== null && (
                    <span className="sm:hidden text-slate-600">
                        {new Intl.NumberFormat("en-US").format(jobCount)} إعلان منشور <span className="text-xs">(يشمل الإعلانات المقفولة)</span>
                    </span>
                )}
                {lastPublishedAt && (
                    <span className="text-slate-500">
                        آخر نشر: <span className="font-bold text-slate-600">{fromNow(lastPublishedAt)}</span>
                    </span>
                )}
            </div>
            {city && <p className="text-sm text-slate-600 wrap-anywhere"><strong>المدينة:</strong> <bdi>{city}</bdi></p>}
            {description && <p dir="auto" className="text-sm text-slate-600 whitespace-pre-line wrap-anywhere">{description}</p>}
            {children}
        </header>
    );
}
