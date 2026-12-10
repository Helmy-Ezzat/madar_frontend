import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Shared "back" link for sub-pages reached from a main listing
 *  (office profiles, apply form). RTL: the back arrow points right.
 *  Style follows the existing "رجوع للإدارة" link in admin. */
export default function BackLink({ href, label }: { href: string; label: string }) {
    return (
        <Link
            href={href}
            className="inline-flex w-fit items-center gap-1 text-primary text-sm font-bold hover:underline"
        >
            <ArrowRight aria-hidden="true" className="w-4 h-4 shrink-0" />
            {label}
        </Link>
    );
}
