"use client";

import Link from "next/link";
import { adminSectionEntries, adminSectionHref, type AdminSection } from "./admin-sections";
import { displayDigits } from "@/lib/display-digits";

export { getAdminSection } from "./admin-sections";
export type { AdminSection } from "./admin-sections";

export type AdminSidebarProps = {
    counts: { pendingOffices: number; pendingJobs: number; pendingOfficeClaims?: number } | null;
} & ({ section: AdminSection; onSelect: (section: AdminSection) => void } | { section: "telegram"; onSelect?: never });

/**
 * Desktop sidebar of the admin sections. On mobile these sections live under
 * «الإدارة» in the site menu (Navbar), so there is intentionally no second
 * mobile drawer here anymore.
 */
export default function AdminSidebar({ section, onSelect, counts }: AdminSidebarProps) {
    return (
        <div className="hidden min-w-0 lg:sticky lg:top-24 lg:block lg:self-start">
            <aside className="hidden rounded-xl border border-border bg-white lg:block">
                <h2 className="border-b border-border px-5 py-3.5 text-sm font-bold text-text-main">أقسام الإدارة</h2>
                <nav aria-label="أقسام الإدارة" className="p-2.5 sm:p-3">
                    <ul className="space-y-1">
                        {adminSectionEntries.map((entry) => {
                            const active = entry.section === section;
                            const count = entry.countKey ? counts?.[entry.countKey] ?? 0 : 0;
                            const className = `flex w-full min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${active ? "bg-primary-deep text-white" : "text-text-main hover:bg-surface-hover"}`;
                            const content = <>
                                <entry.icon aria-hidden={true} className={`size-[19px] shrink-0 ${active ? "text-white" : "text-primary"}`} />
                                <span>{entry.label}</span>
                                {count > 0 && <span className={`ms-auto rounded-full px-2 py-0.5 text-xs tabular-nums ${active ? "bg-white/20 text-white" : "bg-primary/10 text-primary-deep"}`}><span className="sr-only">قيد المراجعة: </span>{displayDigits(String(count))}</span>}
                            </>;
                            const target = entry.section;
                            return (
                                <li key={target}>
                                    {target === "telegram" || !onSelect ? (
                                        <Link href={adminSectionHref(target)} aria-current={active ? "page" : undefined} className={className}>{content}</Link>
                                    ) : (
                                        <button type="button" aria-pressed={active} className={`${className} cursor-pointer`} onClick={() => onSelect(target)}>
                                            {content}
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </aside>
        </div>
    );
}
