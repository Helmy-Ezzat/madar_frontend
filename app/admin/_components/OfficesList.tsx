"use client";

import { memo } from "react";
import VerifiedTick from "@/components/VerifiedTick";
import type { AdminOffice } from "@/services/officeDashboardService";
import { ActionButtons, StatusBadge, TH, STICKY_CELL, STICKY_EDGE, formatDate, officeActions, type ActionDef } from "./adminShared";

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
        <tr className="group border-t border-border align-top hover:bg-surface">
            <th scope="row" title={name} className={`px-3 py-2 md:py-3 text-start font-bold text-text-main text-sm break-words ${STICKY_CELL} ${STICKY_EDGE} bg-white group-hover:bg-surface`}>
                <span className="inline-flex items-start gap-1">
                    <span>{name}</span>
                    {office.officeVerified === true && <VerifiedTick />}
                </span>
            </th>
            <td className="px-3 py-2 md:py-3 text-xs text-text-muted text-right overflow-hidden" dir="ltr"><span className="block whitespace-nowrap" title={office.email}>{office.email}</span></td>
            <td className="px-3 py-2 md:py-3 text-sm text-text-body break-words">{office.licenseNumber || EMPTY}</td>
            <td className="px-3 py-2 md:py-3 text-sm text-text-body break-words">{office.displayName || EMPTY}</td>
            <td className="px-3 py-2 md:py-3 text-xs text-text-muted whitespace-nowrap">{formatDate(office.createdAt)}</td>
            <td className="px-3 py-2 md:py-3">
                <div className="flex flex-col gap-1">
                    <StatusBadge status={office.officeStatus} />
                    {showReason(office) && <span className="text-red-500 text-xs">السبب: {office.officeStatusReason}</span>}
                </div>
            </td>
            <td className="px-3 py-2 md:py-3">
                <div className="flex items-center gap-2 flex-wrap">
                    <ActionButtons id={office._id} subject={name} actions={officeActions(office.officeStatus, office.officeVerified)} busy={busy} onAction={onAction} />
                </div>
            </td>
        </tr>
    );
});


interface ListProps {
    offices: AdminOffice[];
    actingId: string | null;
    onAction: (id: string, def: ActionDef) => void;
}

const EMPTY = <span className="text-text-muted">—</span>;

export default function OfficesList({ offices, actingId, onAction }: ListProps) {
    return (
        <div className="border border-border rounded-2xl bg-white overflow-x-auto">
                <table className="w-full min-w-[820px] table-fixed border-collapse">
                    <caption className="sr-only">جدول المكاتب: الاسم والبريد والترخيص والمسؤول وتاريخ التسجيل والحالة والإجراءات</caption>
                    <thead>
                        <tr>
                            <th scope="col" className={`${TH} w-[130px] md:w-[20%] sticky start-0 z-20 ${STICKY_EDGE}`}>المكتب</th>
                            <th scope="col" className={`${TH} w-[230px] md:w-[24%]`}>الإيميل</th>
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
    );
}
