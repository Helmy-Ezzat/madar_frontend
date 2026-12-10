import JobCardSkeleton from "@/app/jobs/_components/skeleton/JobCardSkeleton";

/** Loading skeleton for the office profile pages (telegram + registered):
 *  mirrors OfficeProfileHeader (avatar, name, license, stats row) and the
 *  jobs grid (JobCardSkeleton, same grid classes as OfficeJobsGrid). */
export default function OfficeProfileSkeleton() {
    return (
        <>
            <div className="bg-white rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col gap-4 animate-pulse" aria-hidden="true">
                <div className="flex items-center gap-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-full bg-gray-200" />
                    <div className="flex flex-col gap-2 w-full">
                        <div className="h-8 bg-gray-200 rounded-md w-56 max-w-full" />
                        <div className="h-3 bg-gray-100 rounded-md w-28" />
                    </div>
                </div>
                <div className="flex items-center gap-6 border-t border-slate-100 pt-4">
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
