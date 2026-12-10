import OfficeProfileSkeleton from "../../_components/OfficeProfileSkeleton";

export default function RegisteredOfficeLoading() {
    return (
        <main className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-6">
            <OfficeProfileSkeleton compactMobile />
        </main>
    );
}
