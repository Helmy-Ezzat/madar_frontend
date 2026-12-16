import type { FaqItem } from "@/lib/faq";

export default function FaqAccordion({ items }: { items: FaqItem[] }) {
    return (
        <div className="flex flex-col gap-3">
            {items.map((item) => (
                <details
                    key={item.q}
                    name="faq"
                    className="faq-disclosure group bg-white border border-border rounded-2xl px-5 py-4 open:shadow-sm motion-safe:transition-shadow"
                >
                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-text-main font-bold text-base md:text-lg [&::-webkit-details-marker]:hidden">
                        {item.q}
                        <span className="shrink-0 text-primary motion-safe:transition-transform motion-safe:duration-200 group-open:rotate-180" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                        </span>
                    </summary>
                    <p className="text-text-body leading-relaxed mt-3 pt-3 border-t border-border-light">
                        {item.a}
                    </p>
                </details>
            ))}
        </div>
    );
}
