import Link from "next/link";
import BackOriginLink from "@/components/BackOriginLink";
import { Bell, Mail } from "lucide-react";
import Logo from "@/components/Logo";

const navItems = [
    { key: "الرئيسية", href: "/" },
    { key: "الوظائف", href: "/jobs" },
    { key: "المحفوظة", href: "/saved" },
    { key: "من نحن", href: "/about" },
    { key: "الأسئلة الشائعة", href: "/faq" },
];
const legalItems = [
    { key: "سياسة الخصوصية", href: "/privacy" },
    { key: "شروط الاستخدام", href: "/terms" },
];
const currentYear = new Date().getFullYear();

export default function Footer() {

    return (
        <footer className="bg-primary-deep text-white/70 py-12 mt-auto rounded-t-2xl">
            <div className="max-w-7xl mx-auto px-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Logo & Description */}
                    <div className="flex flex-col gap-3">
                        <Link href="/" aria-label="مدار - الرئيسية" className="hover:opacity-80 transition-opacity w-fit">
                            <Logo />
                        </Link>
                        <p className="text-white/70 text-sm leading-relaxed">
                            وظايف مكاتب إلحاق العمالة المصرية بالخارج، كلها في مكان واحد.
                        </p>
                        <BackOriginLink
                            href="/login"
                            className="mt-1 inline-flex items-center gap-2 w-fit py-2 px-4 rounded-xl border border-white/30 text-white text-sm font-semibold hover:bg-white hover:text-primary-deep transition-all"
                        >
                            <Bell className="w-4 h-4" />
                            فعّل التنبيهات
                        </BackOriginLink>
                    </div>

                    {/* Quick Links */}
                    <div className="flex flex-col gap-4">
                        <h3 className="text-lg font-semibold text-white">روابط سريعة</h3>
                        <ul className="flex flex-col gap-2">
                            {navItems.map((item) => (
                                <li key={item.key}>
                                    <Link
                                        href={item.href}
                                        className="text-white/70 hover:text-white transition-colors text-sm font-medium"
                                    >
                                        {item.key}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <ul className="flex flex-col gap-2 pt-2 border-t border-white/10">
                            {legalItems.map((item) => (
                                <li key={item.key}>
                                    <Link
                                        href={item.href}
                                        className="text-white/70 hover:text-white transition-colors text-sm"
                                    >
                                        {item.key}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact Info */}
                    <div className="flex flex-col gap-4">
                        <h3 className="text-lg font-semibold text-white">تواصل معنا</h3>
                        <a
                            href="mailto:hellmyezzat@gmail.com"
                            className="inline-flex items-center gap-2 text-white hover:underline text-sm font-medium break-all"
                        >
                            <Mail className="w-4 h-4 shrink-0" />
                            hellmyezzat@gmail.com
                        </a>
                        <a
                            href="https://wa.me/201011839745"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-white hover:underline text-sm font-medium"
                        >
                            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0" aria-hidden="true">
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                            </svg>
                            <span dir="ltr">01011839745</span>
                        </a>
                        <div className="bg-white/5 border border-white/10 rounded-xl p-3.5">
                            <p className="text-white text-sm font-semibold mb-1">لأصحاب المكاتب</p>
                            <p className="text-white/70 text-xs leading-relaxed">
                                عندك مكتب إلحاق وعايز وظايفك تظهر على مدار؟{" "}
                                <a href="mailto:hellmyezzat@gmail.com?subject=إضافة مكتب" className="text-white font-semibold hover:underline">
                                    كلمنا من هنا
                                </a>
                            </p>
                        </div>
                    </div>
                </div>

                {/* Divider */}
                <hr className="border-white/10 my-8" />

                {/* Bottom Section */}
                <div className="text-center space-y-2">
                    <p className="text-xs">مدار هو محرك بحث يجمع الوظائف من المصادر العامة، وجميع الحقوق محفوظة لأصحاب الإعلانات الأصليين.</p>
                    <p className="text-xs">© {currentYear} مدار. جميع الحقوق محفوظة.</p>
                </div>
            </div>
        </footer>
    );
}
