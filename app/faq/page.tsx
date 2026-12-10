import type { Metadata } from "next";
import Link from "next/link";
import MarkerHighlight from "@/components/MarkerHighlight";

export const metadata: Metadata = {
    title: "الأسئلة الشائعة",
    description: "إجابات مباشرة عن أكتر الأسئلة اللي بتسألها عن وظايف الخارج ومكاتب إلحاق العمالة وإزاي تستخدم مدار.",
    alternates: { canonical: "https://madar-jobs.vercel.app/faq" },
};

const faqs = [
    {
        q: "هل مدار مكتب توظيف؟",
        a: "لأ. مدار منصة تجميع وبحث: بنجمع الوظايف المنشورة من مكاتب إلحاق العمالة والمصادر العامة وننظمها في مكان واحد عشان توفر وقت البحث. التوظيف نفسه بيتم بينك وبين المكتب صاحب الإعلان مباشرة.",
    },
    {
        q: "هل استخدام مدار مجاني؟",
        a: "أيوه، تصفح الوظايف والتقديم عليها من خلال مدار مجاني تمامًا للباحثين عن عمل.",
    },
    {
        q: "إزاي أقدم على وظيفة؟",
        a: "افتح صفحة الوظيفة ودوس زرار التقديم، وسجل بياناتك وارفع الـ CV. طلبك بيوصل للمكتب صاحب الإعلان، وهو اللي بيراجع ويتواصل معاك.",
    },
    {
        q: "إيه هي مكاتب إلحاق العمالة بالخارج؟",
        a: "دي شركات مصرية مرخصة من وزارة العمل المصرية بتتعاقد مع جهات في الخارج (زي السعودية والخليج) عشان توفر وظايف للمصريين. الترخيص الرسمي هو الفرق بينها وبين أي حد بيبيع وهم على السوشيال ميديا.",
    },
    {
        q: "إزاي أتأكد إن المكتب موثوق؟",
        a: "على مدار، المكاتب اللي خلصت مراجعة بيظهر جنبها علامة التوثيق، وتقدر تشوف بيانات الترخيص في صفحة المكتب. وبره الموقع: اتأكد دايمًا إن المكتب عنده ترخيص إلحاق ساري من وزارة العمل قبل ما تدفع أي مبلغ أو تسلم أوراقك.",
    },
    {
        q: "إزاي أتجنب النصب في إعلانات الوظايف؟",
        a: "قواعد بسيطة: متدفعش فلوس لأي حد غير مكتب مرخص، متسلمش أصل أوراقك غير لجهة موثوقة، وابعد عن أي إعلان بيوعدك بمرتب خيالي من غير مقابلة أو عقد. لو شفت إعلان مريب على مدار ابعتهولنا ونراجعه.",
    },
    {
        q: "إزاي يوصلني إشعار أول ما تنزل وظيفة جديدة؟",
        a: "سجل حساب على مدار وفعّل التنبيهات من زرار الجرس، وهتوصلك إشعارات بالوظايف الجديدة اللي بتنزل.",
    },
    {
        q: "عندي مكتب إلحاق، إزاي أنزل وظايفي على مدار؟",
        a: "سجل حساب مكتب من صفحة التسجيل، وبعد مراجعة الترخيص والاعتماد هتقدر تنزل وظايفك وتستقبل التقديمات مباشرة من لوحة التحكم.",
    },
];

export default function FaqPage() {
    return (
        <main className="min-h-screen">
            {/* Hero */}
            <section className="py-16 px-4 bg-gradient-to-b from-primary/10 via-primary/5 to-background">
                <div className="max-w-4xl mx-auto text-center">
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
                <div className="max-w-3xl mx-auto flex flex-col gap-3">
                    {faqs.map((item) => (
                        <details
                            key={item.q}
                            name="faq"
                            className="group bg-white border border-border rounded-2xl px-5 py-4 open:shadow-sm transition-shadow"
                        >
                            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-text-main font-bold text-base md:text-lg [&::-webkit-details-marker]:hidden">
                                {item.q}
                                <span className="shrink-0 text-primary transition-transform duration-200 group-open:rotate-180" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                                </span>
                            </summary>
                            <p className="text-text-body leading-relaxed mt-3 pt-3 border-t border-border-light">
                                {item.a}
                            </p>
                        </details>
                    ))}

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
