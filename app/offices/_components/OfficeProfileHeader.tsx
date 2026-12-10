import { ReactNode } from "react";
import { fromNow } from "@/lib/date-utils";

/** Shared office profile header: avatar initial, name, license, chips,
 *  job count + last publish, optional description and a banner slot. */
export default function OfficeProfileHeader({
    name,
    licenseNumber,
    jobCount,
    lastPublishedAt,
    description,
    chips,
    children,
}: {
    name: string;
    licenseNumber: string;
    jobCount: number;
    lastPublishedAt?: string;
    description?: string;
    chips?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <header className="bg-white rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-full bg-primary-tint flex items-center justify-center text-primary text-3xl sm:text-4xl font-bold select-none">
                    {name.trim().charAt(0)}
                </div>
                <div className="flex flex-col gap-1.5 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <h1 className="text-2xl sm:text-3xl font-bold truncate">{name}</h1>
                        {chips && <span className="shrink-0 inline-flex items-center">{chips}</span>}
                    </div>
                    {licenseNumber && <span className="text-[#828A93] text-xs">(ترخيص رقم {licenseNumber})</span>}
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm border-t border-slate-100 pt-4">
                <span className="text-slate-600 font-bold">{jobCount} وظيفة منشورة</span>
                {lastPublishedAt && (
                    <span className="text-slate-500">
                        آخر نشر: <span className="font-bold text-slate-600">{fromNow(lastPublishedAt)}</span>
                    </span>
                )}
            </div>
            {description && <p className="text-sm text-slate-600">{description}</p>}
            {children}
        </header>
    );
}
