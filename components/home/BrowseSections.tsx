import Link from "next/link";
import Image from "next/image";
import { pluralAr, nouns } from "@/lib/arabicPlural";
import { getSpecializations } from "@/services/specializationService";
import { Tags } from "lucide-react";
import MarkerHighlight from "../MarkerHighlight";

// 4:3 artwork from flag-icons 7.7.0. License in public/country-flags.
const countries = [
    { label: "السعودية", code: "sa" },
    { label: "الإمارات", code: "ae" },
    { label: "قطر", code: "qa" },
    { label: "الكويت", code: "kw" },
    { label: "عُمان", code: "om" },
    { label: "البحرين", code: "bh" },
    { label: "ليبيا", code: "ly" },
    { label: "الأردن", code: "jo" },
];

export default async function BrowseSections() {
    const specializations = (await getSpecializations()).slice(0, 8);

    return (
        <section className="py-16 px-4 bg-background" aria-labelledby="browse-heading">
            <div className="max-w-6xl mx-auto flex flex-col gap-14">
                {/* Specializations */}
                <div>
                    <div className="text-center mb-10">
                        <h2 id="browse-heading" className="text-2xl md:text-4xl font-bold text-text-main mb-4">
                            تصفح حسب <MarkerHighlight>التخصص</MarkerHighlight>
                        </h2>
                        <p className="text-text-body text-lg max-w-2xl mx-auto">
                            اختار مجالك وشوف كل الفرص المتاحة فيه
                        </p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {specializations.map((spec) => (
                            <Link
                                key={spec.name}
                                href={`/jobs?specialization=${encodeURIComponent(spec.name)}`}
                                className="bg-surface border border-border rounded-xl p-5 flex items-center gap-3 hover:border-primary hover:shadow-md transition-all duration-200"
                            >
                                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                    <Tags className="w-5 h-5" strokeWidth={1.8} />
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <span className="font-semibold text-text-main text-sm md:text-base leading-snug line-clamp-2">
                                        {spec.name}
                                    </span>
                                    <span className="text-xs text-text-muted">
                                        {pluralAr(spec.count, nouns.job)}
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Countries */}
                <div>
                    <div className="text-center mb-10">
                        <h2 className="text-2xl md:text-4xl font-bold text-text-main mb-4">
                            وظائف في <span className="text-primary">دول الخليج</span> وأكتر
                        </h2>
                        <p className="text-text-body text-lg max-w-2xl mx-auto">
                            مدار بيغطي فرص العمل في أهم الدول اللي بيسافر لها المصريين
                        </p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-3">
                        {countries.map(({ code, label }) => (
                            <Link
                                key={code}
                                href={`/jobs?location=${encodeURIComponent(label)}`}
                                className="inline-flex items-center gap-2 bg-surface border border-border rounded-full px-5 py-3 text-sm md:text-base font-semibold text-text-main hover:border-primary hover:text-primary hover:shadow-md transition-all duration-200"
                            >
                                <Image
                                    src={`/country-flags/${code}.svg`}
                                    alt=""
                                    aria-hidden="true"
                                    width={20}
                                    height={15}
                                    className="h-[15px] w-5 shrink-0 rounded-[2px] ring-1 ring-black/10"
                                />
                                {label}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
