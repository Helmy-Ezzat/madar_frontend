import type { Metadata } from "next";
import Link from "next/link";
import BackLink from "@/components/BackLink";
import MarkerHighlight from "@/components/MarkerHighlight";
import FaqAccordion from "@/components/FaqAccordion";
import faqs from "@/lib/faq";

export const metadata: Metadata = {
    title: "الأسئلة الشائعة",
    description: "إجابات مباشرة عن أكتر الأسئلة اللي بتسألها عن وظايف الخارج ومكاتب إلحاق العمالة وإزاي تستخدم مدار.",
    alternates: { canonical: "https://madar-jobs.vercel.app/faq" },
};

export default function FaqPage() {
    return (
        <main className="min-h-screen">
            {/* Hero */}
            <section className="py-16 px-4 bg-gradient-to-b from-primary/10 via-primary/5 to-background">
                <div className="max-w-4xl mx-auto text-center">
                    <div className="mb-3 text-start"><BackLink href="/" /></div>
                    <h1 className="text-3xl md:text-5xl font-bold text-text-main mb-6">
                        الأسئلة <MarkerHighlight>الشائعة</MarkerHighlight>
                    </h1>
                    <p className="text-lg md:text-xl text-text-body leading-relaxed">
                        إجابات مباشرة عن وظايف الخارج ومكاتب إلحاق العمالة وإزاي تستفيد من <span className="font-semibold text-primary">مدار</span>
                    </p>
                </div>
            </section>

            {/* FAQ list */}
            <section className="py-12 px-4 bg-background">
                <div className="max-w-3xl mx-auto">
                    <FaqAccordion items={faqs} />

                    <p className="text-center text-text-body text-sm mt-6">
                        لسه عندك سؤال؟{" "}
                        <a href="mailto:hellmyezzat@gmail.com" className="text-primary font-semibold hover:underline">
                            كلمنا من هنا
                        </a>
                        {" "}أو{" "}
                        <Link href="/about" className="text-primary font-semibold hover:underline">
                            اعرف أكتر عن مدار
                        </Link>
                    </p>
                </div>
            </section>

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "FAQPage",
                        "inLanguage": "ar",
                        "mainEntity": faqs.map((item) => ({
                            "@type": "Question",
                            "name": item.q,
                            "acceptedAnswer": {
                                "@type": "Answer",
                                "text": item.a,
                            },
                        })),
                    }),
                }}
            />
        </main>
    );
}
