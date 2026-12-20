import JobCardSkeleton from "@/app/jobs/_components/skeleton/JobCardSkeleton";

/** Loading skeleton for the office profile pages (telegram + registered):
 *  mirrors OfficeProfileHeader (avatar, name, license, stats row) and the
 *  jobs grid (JobCardSkeleton, same grid classes as OfficeJobsGrid). */
export default function OfficeProfileSkeleton() {
    return (
        <>
            <div className="flex flex-col gap-3 border-b border-border pb-5 motion-safe:animate-pulse sm:gap-4" aria-hidden="true">
                <div className="h-20 rounded-t-2xl rounded-b-sm bg-primary-tint sm:h-28" />
                <div className="relative -mt-10 flex flex-col items-start gap-2 px-3 sm:-mt-12 sm:px-5">
                    <div className="size-14 rounded-full bg-slate-200 ring-4 ring-[#F5F7F9] sm:size-20" />
                    <div className="h-7 w-48 max-w-full rounded-md bg-slate-200" />
                    <div className="h-3 w-36 max-w-full rounded-md bg-slate-200" />
                </div>
                <div className="mx-3 h-11 w-36 rounded-full bg-slate-200 sm:mx-5" />
                <div className="flex gap-6 border-t border-border px-3 pt-3 sm:px-5">
                    <div className="h-4 w-24 rounded-md bg-slate-200" />
                    <div className="h-4 w-32 rounded-md bg-slate-200" />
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
