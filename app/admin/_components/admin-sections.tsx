import type { ComponentType } from "react";
import { Building2, ClipboardCheck, History, BadgeCheck, ShieldCheck, UsersRound } from "lucide-react";

const adminSections = ["offices", "office-claims", "jobs", "audit", "admins", "seekers"] as const;
export type AdminSection = (typeof adminSections)[number];

export function getAdminSection(value: string | null): AdminSection {
    return adminSections.find((section) => section === value) ?? "offices";
}

type IconProps = { className?: string; "aria-hidden"?: boolean };

export function TelegramIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
            <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0Zm5.56 8.16-1.71 8.07c-.13.57-.47.71-.95.44l-2.61-1.93-1.26 1.21c-.14.14-.26.26-.53.26l.18-2.66 4.84-4.37c.21-.19-.05-.29-.32-.11l-5.98 3.77-2.57-.8c-.56-.18-.57-.56.12-.83l10.05-3.88c.47-.17.88.11.74.83Z" />
        </svg>
    );
}

export type AdminSectionEntry = {
    label: string;
    icon: ComponentType<IconProps>;
    section: AdminSection | "telegram";
    countKey?: "pendingOffices" | "pendingJobs" | "pendingOfficeClaims";
};

export const adminSectionEntries: AdminSectionEntry[] = [
    { section: "offices", label: "المكاتب المسجلة", icon: Building2, countKey: "pendingOffices" },
    { section: "office-claims", label: "طلبات ملكية المكاتب", icon: BadgeCheck, countKey: "pendingOfficeClaims" },
    { section: "telegram", label: "مكاتب تليجرام", icon: TelegramIcon },
    { section: "jobs", label: "مراجعة الوظائف", icon: ClipboardCheck, countKey: "pendingJobs" },
    { section: "seekers", label: "الباحثين عن عمل", icon: UsersRound },
    { section: "admins", label: "الأدمن", icon: ShieldCheck },
    { section: "audit", label: "السجل", icon: History },
];

/** Canonical link for each section, shared by the desktop sidebar and the mobile menu accordion. */
export function adminSectionHref(section: AdminSection | "telegram"): string {
    return section === "telegram" ? "/admin/telegram" : section === "offices" ? "/admin" : `/admin?section=${section}`;
}
