"use client";

import { memo } from "react";
import { Building2 } from "lucide-react";
import VerifiedTick from "@/components/VerifiedTick";
import type { AdminOffice } from "@/services/officeDashboardService";
import { ActionButtons, StatusBadge, formatDate, officeActions, type ActionDef } from "./adminShared";

interface RowProps {
    office: AdminOffice;
    busy: boolean;
    onAction: (id: string, def: ActionDef) => void;
}

const nameOf = (o: AdminOffice) => o.officeName || o.displayName;
const showReason = (o: AdminOffice) => !!o.officeStatusReason && (o.officeStatus === "rejected" || o.officeStatus === "suspended");

const OfficeRow = memo(function OfficeRow({ office, busy, onAction }: RowProps) {
    const name = nameOf(office);
    return (
        <tr className="border-t border-border align-top hover:bg-surface">
            <th scope="row" className="px-3 py-3 text-start font-bold text-text-main text-sm break-words">
                <span className="inline-flex items-center gap-2 flex-wrap">
                    {name}
                    {office.officeVerified === true && <VerifiedTick />}
                </span>
            </th>
            <td className="px-3 py-3 text-xs text-text-muted text-right" dir="ltr"><span className="block truncate" title={office.email}>{office.email}</span></td>
            <td className="px-3 py-3 text-sm text-text-body break-words">{office.licenseNumber || EMPTY}</td>
            <td className="px-3 py-3 text-sm text-text-body break-words">{office.displayName || EMPTY}</td>
            <td className="px-3 py-3 text-xs text-text-muted whitespace-nowrap">{formatDate(office.createdAt)}</td>
            <td className="px-3 py-3">
                <div className="flex flex-col gap-1">
                    <StatusBadge status={office.officeStatus} />
                    {showReason(office) && <span className="text-red-500 text-xs">السبب: {office.officeStatusReason}</span>}
                </div>
            </td>
            <td className="px-3 py-3">
                <div className="flex items-center gap-2 flex-wrap">
                    <ActionButtons id={office._id} subject={name} actions={officeActions(office.officeStatus, office.officeVerified)} busy={busy} onAction={onAction} />
                </div>
            </td>
        </tr>
    );
});

const OfficeCard = memo(function OfficeCard({ office, busy, onAction }: RowProps) {
    const name = nameOf(office);
    return (
        <li className="bg-white border border-border rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-tint text-primary flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <h3 className="font-bold text-text-main text-sm flex items-center gap-2 flex-wrap">
                        {name}
                        {office.officeVerified === true && <VerifiedTick />}
                    </h3>
                    <p className="text-text-muted text-xs break-all" dir="ltr">{office.email}</p>
                </div>
                <StatusBadge status={office.officeStatus} />
            </div>
            <ul className="flex flex-wrap gap-1.5">
                {office.licenseNumber && <li className="bg-primary-tint text-primary rounded-full px-2.5 py-0.5 text-xs">ترخيص رقم {office.licenseNumber}</li>}
                <li className="bg-primary-tint text-primary rounded-full px-2.5 py-0.5 text-xs">المسؤول: {office.displayName}</li>
            </ul>
            {showReason(office) && <p className="text-red-500 text-xs">السبب: {office.officeStatusReason}</p>}
            <div className="flex items-center gap-2 flex-wrap">
                <ActionButtons id={office._id} subject={name} actions={officeActions(office.officeStatus, office.officeVerified)} busy={busy} onAction={onAction} />
            </div>
        </li>
    );
});

interface ListProps {
    offices: AdminOffice[];
    actingId: string | null;
    onAction: (id: string, def: ActionDef) => void;
}

const TH = "px-3 py-3 text-start text-xs font-bold text-text-muted bg-surface-hover sticky top-0 z-10";
const EMPTY = <span className="text-text-muted">—</span>;

export default function OfficesList({ offices, actingId, onAction }: ListProps) {
    return (
        <>
            <div className="hidden md:block border border-border rounded-2xl bg-white max-h-[75vh] overflow-auto">
                <table className="w-full min-w-[820px] table-fixed border-collapse">
                    <caption className="sr-only">جدول المكاتب: الاسم والبريد والترخيص والمسؤول وتاريخ التسجيل والحالة والإجراءات</caption>
                    <thead>
                        <tr>
                            <th scope="col" className={`${TH} w-[20%]`}>المكتب</th>
                            <th scope="col" className={`${TH} w-[24%]`}>الإيميل</th>
                            <th scope="col" className={`${TH} w-[10%]`}>الترخيص</th>
                            <th scope="col" className={`${TH} w-[13%]`}>المسؤول</th>
                            <th scope="col" className={`${TH} w-[9%]`}>التسجيل</th>
                            <th scope="col" className={`${TH} w-[10%]`}>الحالة</th>
                            <th scope="col" className={`${TH} w-[14%]`}>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        {offices.map((o) => (
                            <OfficeRow key={o._id} office={o} busy={actingId === o._id} onAction={onAction} />
                        ))}
                    </tbody>
                </table>
            </div>
            <ul className="md:hidden flex flex-col gap-3" aria-label="قائمة المكاتب">
                {offices.map((o) => (
                    <OfficeCard key={o._id} office={o} busy={actingId === o._id} onAction={onAction} />
                ))}
            </ul>
        </>
    );
}
