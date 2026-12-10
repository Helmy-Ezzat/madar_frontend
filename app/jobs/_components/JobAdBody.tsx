import { formatJobText } from "@/utils/textFormatter";

export default function JobAdBody({ text, loading = false }: { text?: string; loading?: boolean }) {
    return (
        <article className="overflow-y-auto min-h-0 py-6 px-5">
            <h3 data-job-ad-heading className="mb-3 text-base font-bold text-text-main">نص الإعلان</h3>
            {!loading ? (
                <div className="whitespace-pre-wrap text-sm leading-8 text-gray-700 font-medium">
                    {formatJobText(text ?? "")}
                </div>
            ) : (
                <div className="flex flex-col gap-3 animate-pulse" aria-hidden="true">
                    <div className="h-4 bg-gray-100 rounded-md w-full" />
                    <div className="h-4 bg-gray-100 rounded-md w-11/12" />
                    <div className="h-4 bg-gray-100 rounded-md w-3/4" />
                </div>
            )}
        </article>
    );
}
