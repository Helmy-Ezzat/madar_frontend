"use client";

import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import {
    Menu,
    Home,
    Briefcase,
    Info,
    Heart,
    FileText,
    LogOut,
    Bell,
} from "lucide-react";
import { LayoutDashboard, ShieldCheck, ChevronDown, UserRound } from "lucide-react";
import { adminSectionEntries, adminSectionHref, getAdminSection, type AdminSection } from "@/app/admin/_components/admin-sections";
import Link from "next/link";
import BackOriginLink from "@/components/BackOriginLink";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/contexts/AuthContext";
import ConfirmDialog from "./ConfirmDialog";
import { useSavedJobs } from "@/contexts/SavedJobsContext";
import { useToast } from "@/components/Toast";
import Logo from "@/components/Logo";
import SidebarDrawer from "@/components/SidebarDrawer";
import { DrawerBadge, DrawerHeader, drawerIconClass, drawerIdleRowClass, drawerListClass, drawerRowClass } from "@/components/SidebarDrawerStyle";
import NotificationBell from "@/components/NotificationBell";
import { useOfficeNotifications } from "@/components/useOfficeNotifications";
import { fromNow } from "@/lib/date-utils";
import { cn } from "@/lib/utils";

interface NavItem {
    key: string;
    href: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
}

// Essentials stay in the top bar; everything else lives in the sidebar.
const topNavItems: NavItem[] = [
    { key: "الرئيسية", href: "/", icon: Home },
    { key: "الوظائف", href: "/jobs", icon: Briefcase },
    { key: "من نحن", href: "/about", icon: Info },
];

// من نحن renders separately at the bottom of the sidebar, so keep it out here
const sidebarNavItems: NavItem[] = topNavItems.filter((i) => i.key !== "من نحن");

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);

    const sidebarTrigger = useRef<HTMLButtonElement>(null);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const { user, dbUser, logout, loading, avatar: madarAvatar } = useAuth();
    const toast = useToast();
    const { savedIds } = useSavedJobs();
    const savedCount = user ? savedIds.size : 0;
    const isOffice = !!user && dbUser?.role === "office";
    const isAdmin = dbUser?.isAdmin === true;
    const isSeeker = !!user && dbUser?.role === "user" && !isAdmin;
    const notif = useOfficeNotifications(isOffice || isAdmin);
    const [bellOpen, setBellOpen] = useState(false);

    // Mobile home: nav blends into the hero at the top, navy appears on scroll
    const pathname = usePathname();
    const router = useRouter();
    const logoutPending = useRef(false);
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);
    const blendTop = pathname === "/" && !scrolled;

    const [adminCounts, setAdminCounts] = useState<{ pendingOffices: number; pendingJobs: number; pendingOfficeClaims?: number } | null>(null);
    const adminPending = (adminCounts?.pendingOffices ?? 0) + (adminCounts?.pendingJobs ?? 0) + (adminCounts?.pendingOfficeClaims ?? 0);
    useEffect(() => {
        if (!isAdmin) return;
        let alive = true;
        const load = async () => {
            try {
                const { adminGetCounts } = await import("@/services/officeDashboardService");
                const res = await adminGetCounts();
                const d = res?.data;
                // Only items the admin can act on inside /admin. newApplications (24h)
                // belongs to each office's own dashboard, so it must not inflate this badge.
                if (alive && d) setAdminCounts({ pendingOffices: d.pendingOffices ?? 0, pendingJobs: d.pendingJobs ?? 0, pendingOfficeClaims: d.pendingOfficeClaims ?? 0 });
            } catch {
                // badge failure should never break the nav
            }
        };
        load();
        const t = setInterval(load, 60000);
        return () => { alive = false; clearInterval(t); };
    }, [isAdmin]);

    const sendTestNotification = async () => {
        try {
            const { auth } = await import("@/lib/firebase");
            const idToken = await auth?.currentUser?.getIdToken();
            const base = process.env.NEXT_PUBLIC_API_URL || "";
            const res = await fetch(`${base}/notifications/test`, {
                method: "POST",
                headers: { Authorization: `Bearer ${idToken}` },
            });
            const json = await res.json();
            const sent = json?.data?.sent ?? 0;
            const devices = json?.data?.devices ?? 0;
            const firstError = json?.data?.firstError;
            const tokenInfo = json?.data?.tokenInfo as { updatedAt: string }[] | undefined;
            const ages = tokenInfo?.length
                ? ` [${tokenInfo.map((t) => fromNow(t.updatedAt)).join("، ")}]`
                : "";
            toast(
                sent > 0
                    ? `اتبعت الإشعار لـ ${sent} من ${devices} جهاز مسجل${ages}`
                    : devices > 0
                      ? `فيه ${devices} جهاز مسجل بس الإرسال فشل${firstError ? ` (${firstError})` : ""} - جرب تاني${ages}`
                      : `مفيش أجهزة مسجلة - الجهاز ده لسه ما اتسجلش للإشعارات${firstError ? ` (${firstError})` : ""}`
            );
        } catch {
            toast("حصل خطأ أثناء إرسال الإشعار");
        }
    };

    const displayName = user?.displayName || dbUser?.displayName || "مستخدم";
    const firebaseInitial = (user?.displayName || user?.email || "U").charAt(0).toUpperCase();
    const syncedDisplayName = user && dbUser?.firebaseUid === user.uid ? dbUser.displayName : undefined;
    const initial = (user?.displayName || syncedDisplayName || user?.email || "U").charAt(0).toUpperCase();

    const officeDisplayName = dbUser?.officeName?.trim() || displayName;

    const avatarClass = `w-9 h-9 rounded-full border object-cover ${blendTop ? "border-primary/40" : "border-white/30"}`;
    const renderInitial = (letter: string) => (
        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${blendTop ? "bg-primary/10 text-primary" : "bg-white/20"}`}>
            {letter}
        </div>
    );
    const avatar = madarAvatar.url ? (
        // The authenticated blob stays in this tab; do not send it to Next's optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={madarAvatar.url} alt={displayName} className={avatarClass} />
    ) : !isSeeker && user?.photoURL ? (
        <Image
            src={user.photoURL}
            alt={displayName}
            width={36}
            height={36}
            referrerPolicy="no-referrer"
            className={avatarClass}
        />
    ) : renderInitial(initial);

    return (
        <>
            <header className={`top-0 left-0 right-0 z-50 py-2 md:py-4 transition-colors duration-300 ${
                blendTop
                    ? "sticky bg-transparent text-primary shadow-none"
                    : "sticky bg-primary-deep text-white shadow-sm"
            }`}>
                <nav className="relative px-6 flex items-center justify-between">
                    {/* Logo */}
                    <Link
                        href="/"
                        className="flex items-center hover:opacity-90 transition-opacity"
                        aria-label="مدار - بحث الوظائف"
                    >
                        <Logo dark={blendTop} />
                    </Link>

                    {/* Desktop essentials */}
                    <ul className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
                        {topNavItems.map((item) => (
                            <li key={item.key}>
                                <Link
                                    href={item.href}
                                    className="text-sm font-bold transition-colors hover:underline"
                                >
                                    {item.key}
                                </Link>
                            </li>
                        ))}
                    </ul>

                    <div className="flex items-center gap-2">
                    {(isOffice || isAdmin) && <NotificationBell blend={blendTop} notif={notif} open={bellOpen} onOpenChange={setBellOpen} />}
                    {/* Trigger: desktop (logged in) opens a dropdown; mobile opens the sidebar. Guests on desktop get auth buttons instead. */}
                    <div className={`relative ${user ? "" : "md:hidden"}`}>
                        <button
                            ref={sidebarTrigger}
                            onClick={() => {
                                if (user && window.matchMedia("(min-width: 768px)").matches) {
                                    setMenuOpen((v) => !v);
                                } else {
                                    setIsOpen(true);
                                }
                            }}
                            className={`flex items-center gap-2 p-2 -m-2 rounded-lg transition cursor-pointer ${blendTop ? "hover:bg-primary/10" : "hover:bg-white/10"}`}
                            aria-label="فتح القائمة"
                        >
                        {loading ? (
                            // Firebase already knows the user while Madar checks roles. Only show their initial early.
                            user ? renderInitial(firebaseInitial) : <div className="w-9 h-9 rounded-full bg-white/20 animate-pulse" />
                        ) : user ? (
                            <span className="relative inline-flex">
                                {avatar}
                                <span className="md:hidden absolute -bottom-1 -left-1 w-4 h-4 rounded-full bg-white text-primary border border-primary/60 flex items-center justify-center shadow-sm">
                                    <Menu size={9} strokeWidth={3.5} />
                                </span>
                                {/* Counts exactly the set the bell lists (personal unread).
                                    Admin pending counts stay on the "الإدارة" menu items below. */}
                                {notif.unread > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-4.5 h-4.5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-primary-deep">
                                        {notif.unread}
                                    </span>
                                )}
                                {savedCount > 0 && (
                                    <span className="absolute -top-1 -left-1 min-w-4.5 h-4.5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-primary-deep">
                                        {savedCount}
                                    </span>
                                )}
                            </span>
                        ) : (
                            <Menu size={22} />
                            )}
                        </button>

                        {/* Desktop account dropdown */}
                        {menuOpen && user && (
                            <>
                                <div
                                    className="fixed inset-0 z-40 hidden md:block"
                                    onClick={() => setMenuOpen(false)}
                                />
                                <div className="dropdown-enter absolute end-0 top-full mt-2 z-50 w-64 hidden md:block bg-white text-text-main rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
                                    {isOffice ? (
                                        <Link href="/dashboard" onClick={() => setMenuOpen(false)}
                                            className="flex items-center gap-3 p-4 border-b border-slate-100 hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
                                            <span aria-hidden="true" className="shrink-0">{avatar}</span>
                                            <span className="min-w-0">
                                                <span className="block text-sm font-bold truncate">{officeDisplayName}</span>
                                                <span className="block truncate text-start text-xs text-text-muted"><bdi>{user?.email}</bdi></span>
                                            </span>
                                        </Link>
                                    ) : (
                                        <div className="flex items-center gap-3 p-4 border-b border-slate-100">
                                            {avatar}
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold truncate">{displayName}</p>
                                                <p className="text-xs text-text-muted truncate" dir="ltr">{user?.email}</p>
                                            </div>
                                        </div>
                                    )}
                                    {isSeeker && (
                                        <Link href="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 py-2.5 px-4 hover:bg-surface-hover transition text-sm">
                                            <UserRound className="w-4.5 h-4.5 text-slate-400" aria-hidden="true" />
                                            <span>ملفي الشخصي</span>
                                        </Link>
                                    )}
                                    {dbUser?.role !== "office" && (
                                        <Link
                                            href="/applications"
                                            onClick={() => setMenuOpen(false)}
                                            className="flex items-center gap-3 py-2.5 px-4 hover:bg-surface-hover transition text-sm"
                                        >
                                            <FileText className="w-4.5 h-4.5 text-slate-400" />
                                            <span>طلباتي</span>
                                        </Link>
                                    )}
                                    <Link
                                        href="/saved"
                                        onClick={() => setMenuOpen(false)}
                                        className="flex items-center gap-3 py-2.5 px-4 hover:bg-surface-hover transition text-sm"
                                    >
                                        <Heart className="w-4.5 h-4.5 text-slate-400" />
                                        <span>المحفوظة</span>
                                        {savedCount > 0 && (
                                            <span className="ms-auto min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center">
                                                {savedCount}
                                            </span>
                                        )}
                                    </Link>
                                    {dbUser?.role === "office" && (
                                        <Link
                                            href="/dashboard"
                                            onClick={() => setMenuOpen(false)}
                                            className="flex items-center gap-3 py-2.5 px-4 hover:bg-surface-hover transition text-sm"
                                        >
                                            <LayoutDashboard className="w-4.5 h-4.5 text-slate-400" />
                                            <span>لوحة المكتب</span>
                                        </Link>
                                    )}
                                    {isAdmin && (
                                        <Link
                                            href="/admin"
                                            onClick={() => setMenuOpen(false)}
                                            className="flex items-center gap-3 py-2.5 px-4 hover:bg-surface-hover transition text-sm"
                                        >
                                            <ShieldCheck className="w-4.5 h-4.5 text-slate-400" />
                                            <span>الإدارة</span>
                                            {adminPending > 0 && (
                                                <span className="ms-auto inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-none">
                                                    {adminPending}
                                                </span>
                                            )}
                                        </Link>
                                    )}
                                    {isAdmin && (
                                        <button
                                            onClick={() => {
                                                setMenuOpen(false);
                                                sendTestNotification();
                                            }}
                                            className="w-full flex items-center gap-3 py-2.5 px-4 hover:bg-surface-hover transition text-sm cursor-pointer text-start"
                                        >
                                            <Bell className="w-4.5 h-4.5 text-slate-400" />
                                            <span>جرّب الإشعارات</span>
                                        </button>
                                    )}
                                    <button
                                        onClick={() => {
                                            setMenuOpen(false);
                                            setShowLogoutConfirm(true);
                                        }}
                                        className="w-full flex items-center gap-3 py-2.5 px-4 border-t border-slate-100 text-red-500 hover:bg-red-50 transition text-sm cursor-pointer text-start"
                                    >
                                        <LogOut className="w-4.5 h-4.5" />
                                        <span>تسجيل الخروج</span>
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    </div>

                    {/* Guest actions on desktop: login/signup instead of the sidebar */}
                    {!loading && !user && (
                        <div className="hidden md:flex items-center gap-4">
                            <BackOriginLink
                                href="/login"
                                className="text-sm transition-colors hover:underline"
                            >
                                دخول
                            </BackOriginLink>
                            <BackOriginLink
                                href="/register"
                                className="bg-white text-primary text-sm font-semibold py-1.5 px-4 rounded-lg hover:bg-white/90 transition"
                            >
                                تسجيل
                            </BackOriginLink>
                        </div>
                    )}
                </nav>
            </header>

            <SidebarDrawer
                id="site-sidebar"
                label="القائمة الجانبية"
                open={isOpen}
                onClose={() => setIsOpen(false)}
                triggerRef={sidebarTrigger}
                focusPaused={showLogoutConfirm}
            >
                    {/* Header: account card when logged in, brand logo otherwise */}
                    {user || loading ? (
                        <DrawerHeader closeLabel="إغلاق القائمة" onClose={() => setIsOpen(false)}>
                                {loading ? (
                                    <div className="w-12 h-12 rounded-full bg-white/20 animate-pulse" />
                                ) : isOffice ? (
                                    <Link href="/dashboard" onClick={() => setIsOpen(false)}
                                        className="flex min-w-0 items-center gap-3 rounded-lg hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                                        <span aria-hidden="true" className="shrink-0 [&>div]:size-12 [&>div]:text-lg [&_img]:size-12">{avatar}</span>
                                        <span className="min-w-0">
                                            <span className="block text-sm font-bold truncate">{officeDisplayName}</span>
                                            <span className="block truncate text-start text-xs text-white/70"><bdi>{user?.email}</bdi></span>
                                        </span>
                                    </Link>
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <div className="[&>div]:w-12 [&>div]:h-12 [&>div]:text-lg [&_img]:w-12 [&_img]:h-12">
                                            {avatar}
                                        </div>
                                        <div className="truncate max-w-[170px]">
                                            <p className="text-sm font-bold truncate">{displayName}</p>
                                            <p className="text-xs text-white/70 truncate">{user?.email}</p>
                                        </div>
                                    </div>
                                )}
                        </DrawerHeader>
                    ) : (
                        <DrawerHeader dark={false} closeLabel="إغلاق القائمة" onClose={() => setIsOpen(false)}>
                            <Link
                                href="/"
                                onClick={() => setIsOpen(false)}
                                className="hover:opacity-80 transition-opacity"
                                aria-label="مدار - الرئيسية"
                            >
                                <Logo dark />
                            </Link>
                        </DrawerHeader>
                    )}

                    {/* Links */}
                    <ul className={`${drawerListClass} flex-1`}>
                        {sidebarNavItems.map((item) => (
                            <MobileDrawerLink key={item.href} item={item} pathname={pathname} onNavigate={() => setIsOpen(false)} />
                        ))}
                        {isSeeker && (
                            <MobileDrawerLink item={{ key: "ملفي الشخصي", href: "/profile", icon: UserRound }} pathname={pathname} onNavigate={() => setIsOpen(false)} />
                        )}
                        {user && dbUser?.role !== "office" && (
                            <MobileDrawerLink item={{ key: "طلباتي", href: "/applications", icon: FileText }} pathname={pathname} onNavigate={() => setIsOpen(false)} />
                        )}
                        {user && (
                            <MobileDrawerLink item={{ key: "المحفوظة", href: "/saved", icon: Heart }} pathname={pathname} onNavigate={() => setIsOpen(false)}>
                                {savedCount > 0 && <DrawerBadge count={savedCount} />}
                            </MobileDrawerLink>
                        )}
                        {dbUser?.role === "office" && (
                            <MobileDrawerLink item={{ key: "لوحة المكتب", href: "/dashboard", icon: LayoutDashboard }} pathname={pathname} onNavigate={() => setIsOpen(false)} />
                        )}
                        {isAdmin && (
                            <Suspense fallback={null}>
                                <MobileAdminNavigation counts={adminCounts} onNavigate={() => setIsOpen(false)} />
                            </Suspense>
                        )}
                        {/* من نحن stays last in the sidebar */}
                        <MobileDrawerLink item={{ key: "من نحن", href: "/about", icon: Info }} pathname={pathname} onNavigate={() => setIsOpen(false)} />
                    </ul>

                    {/* Guest welcome, pinned to the bottom */}
                    {!loading && !user && (
                        <div className="bg-primary-deep text-white p-5">
                            <p className="font-bold">أهلاً بك في مدار</p>
                            <p className="text-xs text-white/70 mt-1">
                                سجل دخولك لحفظ الوظائف وتفعيل التنبيهات
                            </p>
                            <div className="flex items-center gap-2 mt-4">
                                <BackOriginLink
                                    href="/register"
                                    onClick={() => setIsOpen(false)}
                                    className="flex-1 text-center bg-white text-primary font-semibold py-2 px-4 rounded-lg transition shadow-sm text-sm"
                                >
                                    تسجيل
                                </BackOriginLink>
                                <BackOriginLink
                                    href="/login"
                                    onClick={() => setIsOpen(false)}
                                    className="flex-1 text-center border border-white/50 text-white font-medium py-2 px-4 rounded-lg transition hover:bg-white/10 text-sm"
                                >
                                    دخول
                                </BackOriginLink>
                            </div>
                        </div>
                    )}

                    {/* Push preview: test button visible only on Helmy's account */}
                    {isAdmin && (
                        <div className="px-4 pb-2">
                            <button
                                onClick={() => {
                                    setIsOpen(false);
                                    sendTestNotification();
                                }}
                                className="w-full flex items-center justify-center gap-2 border border-primary/30 text-primary hover:bg-primary/5 py-2 px-4 rounded-xl transition text-sm font-medium cursor-pointer"
                            >
                                جرّب الإشعارات
                            </button>
                        </div>
                    )}

                    {/* Logout */}
                    {user && (
                        <div className="p-4 border-t border-slate-100">
                            <button
                                onClick={() => setShowLogoutConfirm(true)}
                                className="w-full flex items-center justify-center gap-2 text-red-500 hover:bg-red-50 py-2.5 px-4 rounded-xl transition text-sm font-medium cursor-pointer"
                            >
                                <LogOut className="w-4 h-4" />
                                <span>تسجيل الخروج</span>
                            </button>
                        </div>
                    )}
            </SidebarDrawer>

            {/* Logout confirmation */}
            <ConfirmDialog
                open={showLogoutConfirm}
                title="متأكد إنك عايز تسجل خروج؟"
                confirmLabel="تسجيل خروج"
                icon={<LogOut className="w-10 h-10 text-red-500 mx-auto" strokeWidth={1.8} />}
                onConfirm={async () => {
                    if (logoutPending.current) return;
                    logoutPending.current = true;
                    setShowLogoutConfirm(false);
                    setIsOpen(false);
                    try {
                        await logout();
                        router.replace("/");
                        toast("تم تسجيل الخروج بنجاح");
                    } catch {
                        toast("تسجيل الخروج ما تمش. جرّب تاني.");
                    } finally {
                        logoutPending.current = false;
                    }
                }}
                onCancel={() => setShowLogoutConfirm(false)}
            />
        </>
    );
}


const mobileActiveLabel = "font-bold text-primary-deep";
const mobileActiveIcon = "text-primary-deep";
const mobileActiveStroke = 2.75;

function MobileDrawerLink({ item, pathname, onNavigate, children }: {
    item: NavItem;
    pathname: string | null;
    onNavigate: () => void;
    children?: ReactNode;
}) {
    const current = pathname === item.href ? "page" : item.href !== "/" && pathname?.startsWith(`${item.href}/`) ? "location" : undefined;
    return (
        <li>
            <Link href={item.href} onClick={onNavigate} aria-current={current} className={cn(drawerRowClass, drawerIdleRowClass, current && mobileActiveLabel)}>
                <item.icon className={cn(drawerIconClass, current && mobileActiveIcon)} strokeWidth={current ? mobileActiveStroke : undefined} aria-hidden={true} />
                <span>{item.key}</span>
                {children}
            </Link>
        </li>
    );
}

type MobileAdminNavigationProps = {
    counts: { pendingOffices: number; pendingJobs: number; pendingOfficeClaims?: number } | null;
    onNavigate: () => void;
};

function MobileAdminNavigation(props: MobileAdminNavigationProps) {
    const pathname = usePathname();
    const params = useSearchParams();
    const section = pathname === "/admin/telegram" ? "telegram" : pathname === "/admin" ? getAdminSection(params.get("section")) : null;
    const isAdminRoute = pathname === "/admin" || Boolean(pathname?.startsWith("/admin/"));
    return <MobileAdminAccordion key={`${pathname}:${section ?? ""}`} {...props} activeAdminSection={section} isAdminRoute={isAdminRoute} />;
}

function MobileAdminAccordion({ counts: adminCounts, onNavigate, activeAdminSection, isAdminRoute }: MobileAdminNavigationProps & {
    activeAdminSection: AdminSection | "telegram" | null;
    isAdminRoute: boolean;
}) {
    const [adminExpanded, setAdminExpanded] = useState(isAdminRoute);
    const adminPending = (adminCounts?.pendingOffices ?? 0) + (adminCounts?.pendingJobs ?? 0) + (adminCounts?.pendingOfficeClaims ?? 0);
    return (
        <li>
            <button
                type="button"
                aria-expanded={adminExpanded}
                aria-controls="admin-sections-accordion"
                onClick={() => setAdminExpanded((expanded) => !expanded)}
                className={cn(drawerRowClass, drawerIdleRowClass, "cursor-pointer", isAdminRoute && mobileActiveLabel)}
            >
                <ShieldCheck className={cn(drawerIconClass, isAdminRoute && mobileActiveIcon)} strokeWidth={isAdminRoute ? mobileActiveStroke : undefined} aria-hidden="true" />
                <span>الإدارة</span>
                {adminPending > 0 && (
                    <DrawerBadge count={adminPending} />
                )}
                <ChevronDown className={`size-4 shrink-0 motion-safe:transition-transform ${adminExpanded ? "rotate-180" : ""} ${adminPending > 0 ? "" : "ms-auto"} text-slate-500`} aria-hidden="true" />
            </button>
            <div hidden={!adminExpanded} className="disclosure-enter">
                <ul id="admin-sections-accordion" aria-label="أقسام الإدارة" className="ms-4 flex flex-col">
                    {adminSectionEntries.map((entry) => {
                        const active = entry.section === activeAdminSection;
                        const count = entry.countKey ? adminCounts?.[entry.countKey] ?? 0 : 0;
                        return (
                            <li key={entry.section}>
                                <Link
                                    href={adminSectionHref(entry.section)}
                                    aria-current={active ? "page" : undefined}
                                    onClick={onNavigate}
                                    className={cn(drawerRowClass, "py-2.5 text-sm/6", active ? "bg-primary-deep/10 font-bold text-primary-deep" : drawerIdleRowClass)}
                                >
                                    <entry.icon className={cn(drawerIconClass, active && "text-primary-deep")} aria-hidden={true} />
                                    <span>{entry.label}</span>
                                    {count > 0 && <DrawerBadge count={count} label="قيد المراجعة" />}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </li>
    );
}
