import BackOriginLink from "@/components/BackOriginLink";
import MarkerHighlight from "@/components/MarkerHighlight";
import FaqAccordion from "@/components/FaqAccordion";
import faqs from "@/lib/faq";

const PREVIEW_COUNT = 3;

export default function FaqSection() {
    return (
        <section className="py-16 px-4 bg-background" aria-labelledby="faq-heading">
            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-12">
                    <h2 id="faq-heading" className="text-2xl md:text-4xl font-bold text-text-main mb-4">
                        الأسئلة <MarkerHighlight>الشائعة</MarkerHighlight>
                    </h2>
                    <p className="text-text-body text-lg max-w-2xl mx-auto">
                        إجابات مباشرة عن أكتر حاجة بتسألوا عنها
                    </p>
                </div>

                <div className="mb-10">
                    <FaqAccordion items={faqs.slice(0, PREVIEW_COUNT)} />
                </div>

                <div className="text-center">
                    <BackOriginLink
                        href="/faq"
                        className="inline-flex items-center gap-2 bg-primary text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-primary/90 transition-all hover:shadow-xl"
                    >
                        كل الأسئلة الشائعة
                        <span aria-hidden="true">←</span>
                    </BackOriginLink>
                </div>
            </div>
        </section>
    );
}
