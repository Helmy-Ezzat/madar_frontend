"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { Building2, ClipboardCheck, History, Menu, ShieldCheck, UsersRound } from "lucide-react";
import SidebarDrawer from "@/components/SidebarDrawer";
import { DrawerBadge, DrawerHeader, drawerIconClass, drawerIdleRowClass, drawerListClass, drawerRowClass } from "@/components/SidebarDrawerStyle";
import { displayDigits } from "@/lib/display-digits";

const adminSections = ["offices", "jobs", "audit", "admins", "seekers"] as const;
export type AdminSection = (typeof adminSections)[number];

export function getAdminSection(value: string | null): AdminSection {
    return adminSections.find((section) => section === value) ?? "offices";
}

type IconProps = { className?: string; "aria-hidden"?: boolean };

function TelegramIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
            <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0Zm5.56 8.16-1.71 8.07c-.13.57-.47.71-.95.44l-2.61-1.93-1.26 1.21c-.14.14-.26.26-.53.26l.18-2.66 4.84-4.37c.21-.19-.05-.29-.32-.11l-5.98 3.77-2.57-.8c-.56-.18-.57-.56.12-.83l10.05-3.88c.47-.17.88.11.74.83Z" />
        </svg>
    );
}

type SidebarEntry = {
    label: string;
    icon: ComponentType<IconProps>;
    section: AdminSection | "telegram";
    countKey?: "pendingOffices" | "pendingJobs";
};

const entries: SidebarEntry[] = [
    { section: "offices", label: "المكاتب المسجلة", icon: Building2, countKey: "pendingOffices" },
    { section: "telegram", label: "مكاتب تليجرام", icon: TelegramIcon },
    { section: "jobs", label: "مراجعة الوظائف", icon: ClipboardCheck, countKey: "pendingJobs" },
    { section: "seekers", label: "الباحثين عن عمل", icon: UsersRound },
    { section: "admins", label: "الأدمن", icon: ShieldCheck },
    { section: "audit", label: "السجل", icon: History },
];

export type AdminSidebarProps = {
    counts: { pendingOffices: number; pendingJobs: number } | null;
} & ({ section: AdminSection; onSelect: (section: AdminSection) => void } | { section: "telegram"; onSelect?: never });

export default function AdminSidebar({ section, onSelect, counts }: AdminSidebarProps) {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const desktop = window.matchMedia("(min-width: 1024px)");
        const onResize = () => { if (desktop.matches) setOpen(false); };
        onResize();
        desktop.addEventListener("change", onResize);
        return () => desktop.removeEventListener("change", onResize);
    }, [open]);

    const sections = (mobile: boolean) => (
        <nav aria-label="أقسام الإدارة" className={mobile ? undefined : "p-2.5 sm:p-3"}>
            <ul className={mobile ? drawerListClass : "space-y-1"}>
                {entries.map((entry) => {
                    const active = entry.section === section;
                    const count = entry.countKey ? counts?.[entry.countKey] ?? 0 : 0;
                    const className = mobile
                        ? `${drawerRowClass} ${active ? "bg-primary-deep text-white" : drawerIdleRowClass}`
                        : `flex w-full min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${active ? "bg-primary-deep text-white" : "text-text-main hover:bg-surface-hover"}`;
                    const content = <>
                        <entry.icon aria-hidden={true} className={mobile ? (active ? "size-5 shrink-0 text-white" : drawerIconClass) : `size-[19px] shrink-0 ${active ? "text-white" : "text-primary"}`} />
                        <span>{entry.label}</span>
                        {count > 0 && (mobile ? <DrawerBadge count={count} label="قيد المراجعة" /> : <span className={`ms-auto rounded-full px-2 py-0.5 text-xs tabular-nums ${active ? "bg-white/20 text-white" : "bg-primary/10 text-primary-deep"}`}><span className="sr-only">قيد المراجعة: </span>{displayDigits(String(count))}</span>)}
                    </>;
                    const target = entry.section;
                    const href = target === "telegram" ? "/admin/telegram" : target === "offices" ? "/admin" : `/admin?section=${target}`;
                    return (
                        <li key={target}>
                            {target === "telegram" || !onSelect ? (
                                <Link href={href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)} className={className}>{content}</Link>
                            ) : (
                                <button type="button" aria-pressed={active} className={`${className} cursor-pointer`} onClick={() => { onSelect(target); setOpen(false); }}>
                                    {content}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );

    return (
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <aside className="hidden rounded-xl border border-border bg-white lg:block">
                <h2 className="border-b border-border px-5 py-3.5 text-sm font-bold text-text-main">أقسام الإدارة</h2>
                {sections(false)}
            </aside>
            <button
                ref={triggerRef}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls="admin-sidebar"
                onClick={() => setOpen(true)}
                className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-bold text-text-main transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
            >
                <Menu className="size-5 text-primary" aria-hidden="true" />
                أقسام الإدارة
            </button>
            <SidebarDrawer id="admin-sidebar" label="أقسام الإدارة" open={open} onClose={() => setOpen(false)} triggerRef={triggerRef} className="lg:hidden">
                <DrawerHeader closeLabel="إغلاق أقسام الإدارة" onClose={() => setOpen(false)}>
                    <h2 className="text-sm font-bold">أقسام الإدارة</h2>
                </DrawerHeader>
                {sections(true)}
            </SidebarDrawer>
        </div>
    );
}
