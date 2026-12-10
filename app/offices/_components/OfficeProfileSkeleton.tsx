import JobCardSkeleton from "@/app/jobs/_components/skeleton/JobCardSkeleton";
import { twMerge } from "tailwind-merge";

/** Loading skeleton for the office profile pages (telegram + registered):
 *  mirrors OfficeProfileHeader (avatar, name, license, stats row) and the
 *  jobs grid (JobCardSkeleton, same grid classes as OfficeJobsGrid). */
export default function OfficeProfileSkeleton({ compactMobile = false }: { compactMobile?: boolean }) {
    return (
        <>
            <div className={twMerge("bg-white rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col gap-4 animate-pulse", compactMobile && "max-sm:p-4 max-sm:gap-3")} aria-hidden="true">
                <div className={twMerge("flex items-center gap-4", compactMobile && "max-sm:items-start max-sm:gap-3")}>
                    <div className={twMerge("w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-full bg-gray-200", compactMobile && "max-sm:size-11")} />
                    <div className="flex min-w-0 flex-col gap-2 w-full">
                        <div className={twMerge("h-8 bg-gray-200 rounded-md w-56 max-w-full", compactMobile && "max-sm:h-7")} />
                        <div className="h-3 bg-gray-100 rounded-md w-28 max-w-full" />
                        {compactMobile && <div className="h-4 bg-gray-100 rounded-full w-36 max-w-full sm:hidden" />}
                    </div>
                </div>
                <div className={twMerge("flex items-center gap-6 border-t border-slate-100 pt-4", compactMobile && "max-sm:flex-wrap max-sm:gap-2 max-sm:pt-3")}>
                    <div className="h-4 bg-gray-100 rounded-md w-24" />
                    <div className="h-4 bg-gray-100 rounded-md w-32" />
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 animate-pulse" aria-hidden="true">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <JobCardSkeleton key={i} />
                ))}
            </div>
        </>
    );
}
