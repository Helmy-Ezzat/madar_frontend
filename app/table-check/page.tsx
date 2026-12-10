"use client";

// TEMPORARY visual-verification page for the admin table mobile layout.
// Renders the real admin list components with sample data. Delete after checks.

import { useState } from "react";
import JobsList from "@/app/admin/_components/JobsList";
import OfficesList from "@/app/admin/_components/OfficesList";
import type { AdminJob, AdminOffice } from "@/services/officeDashboardService";

const sampleJobs: AdminJob[] = [
    {
        _id: "j1",
        company_name: "مجموعة محمد مطر للتوظيف والاستقدام الخارجي بالمملكة بالخارج",
        license_number: "123456",
        approval_status: "pending",
        office_verified: true,
        created_at: "2026-12-09T10:00:00Z",
        source_platform: "telegram",
        channel_title: "وظايف الخليج",
        job_info: { job_titles: ["مندوب مبيعات خارجية لكبرى الشركات"], location: "الرياض", salary: "6000", summary: "خبرة سنتين على الأقل في المبيعات الميدانية." },
    },
    {
        _id: "j2",
        company_name: "مكتب الحرمين للإلحاق",
        approval_status: "approved",
        created_at: "2026-12-08T10:00:00Z",
        posted_by: "uid-2",
        job_info: { job_titles: ["سائق خاص"], location: "جدة", salary: "4500" },
    },
    {
        _id: "j3",
        company_name: "مكتب اختبار تلقائي للحذف",
        approval_status: "suspended",
        approval_reason: "إعلان مخالف للشروط",
        created_at: "2026-12-07T10:00:00Z",
        posted_by: "uid-3",
        job_info: { job_titles: ["عامل نظافة"], location: "الدمام" },
    },
];

const sampleOffices: AdminOffice[] = [
    { _id: "o1", email: "momate45r@gmail.com", displayName: "محمد مطر", officeName: "مجموعة محمد مطر للتوظيف والاستقدام الخارجي بالمملكة", licenseNumber: "45812", officeStatus: "approved", officeVerified: true, createdAt: "2026-11-01T10:00:00Z" },
    { _id: "o2", email: "test-regtest-office2-1795243083@mail.example.com", displayName: "اختبار", officeName: "مكتب اختبار تلقائي 2 - للحذف", licenseNumber: "", officeStatus: "pending", createdAt: "2026-12-05T10:00:00Z" },
    { _id: "o3", email: "gms127454@gmail.com", displayName: "الأصدقاء", officeName: "الأصدقاء", licenseNumber: "7788", officeStatus: "rejected", officeStatusReason: "رقم الترخيص غير صحيح", createdAt: "2026-10-20T10:00:00Z" },
];

export default function TableCheck() {
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
    const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(new Set());
    const toggle = (set: ReadonlySet<string>, id: string) => {
        const next = new Set(set);
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    };
    return (
        <main dir="rtl" className="bg-background min-h-screen p-4 flex flex-col gap-8">
            <h1 className="text-lg font-bold">فحص الجداول (صفحة مؤقتة)</h1>
            <OfficesList offices={sampleOffices} actingId={null} onAction={() => {}} />
            <JobsList
                jobs={sampleJobs}
                emptyMessage="فارغ"
                selectedIds={selectedIds}
                expandedIds={expandedIds}
                actingId={null}
                onSelect={(id: string) => setSelectedIds((s) => toggle(s, id))}
                onSelectAll={() => {}}
                onToggle={(id: string) => setExpandedIds((s) => toggle(s, id))}
                onAction={() => {}}
            />
        </main>
    );
}
