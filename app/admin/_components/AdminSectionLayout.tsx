import type { ReactNode } from "react";
import AdminSidebar, { type AdminSidebarProps } from "./AdminSidebar";

export default function AdminSectionLayout({ children, ...navigation }: AdminSidebarProps & { children: ReactNode }) {
    return (
        <div className="max-w-6xl mx-auto flex flex-col gap-6">
            <h1 className="text-2xl font-bold text-text-main">الإدارة</h1>
            <div className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-6">
                <AdminSidebar {...navigation} />
                <div className="min-w-0 flex flex-col gap-6">{children}</div>
            </div>
        </div>
    );
}
