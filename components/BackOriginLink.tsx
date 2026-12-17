"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { recordBackOrigin } from "@/lib/madar-back";

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "replace"> & { href: string };

/** Only entry links for pages with Back need this older-browser fallback. */
export default function BackOriginLink({ href, ...props }: Props) {
    return <Link {...props} href={href} onNavigate={() => recordBackOrigin(href)} />;
}
