"use client";

import { displayDigits } from "@/lib/display-digits";
import { memo } from "react";
import VerifiedTick from "@/components/VerifiedTick";
import type { AdminOffice } from "@/services/officeDashboardService";
import { ActionButtons, StatusBadge, TH, STICKY_CELL, TableScroll, TD, TD_META, TABLE_ROW, STICKY_BODY, STICKY_HEADER, StickyLabel, formatDate, officeActions, type ActionDef } from "./adminShared";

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
        <tr className={TABLE_ROW}>
            <th scope="row" title={name} className={`${STICKY_BODY} ${STICKY_CELL} sticky-cell-edge`}>
                <span className="flex items-center gap-1">
                    <StickyLabel>{displayDigits(name)}</StickyLabel>
                    {office.officeVerified === true && <VerifiedTick />}
                </span>
            </th>
            <td className={`${TD_META} text-right overflow-hidden`} dir="ltr"><span className="block whitespace-nowrap" title={office.email}>{office.email}</span></td>
            <td className={`${TD} break-words`}><bdi dir="ltr" className="whitespace-nowrap">{displayDigits(office.licenseNumber) || EMPTY}</bdi></td>
            <td className={`${TD} break-words`}>{office.displayName || EMPTY}</td>
            <td className={`${TD_META} whitespace-nowrap`}>{formatDate(office.createdAt)}</td>
            <td className={TD}>
                <div className="flex flex-col gap-1">
                    <StatusBadge status={office.officeStatus} office />
                    {showReason(office) && <span className="text-red-500 text-xs">السبب: {office.officeStatusReason}</span>}
                </div>
            </td>
            <td className={TD}>
                <div className="flex items-center gap-2 flex-nowrap md:flex-wrap">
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
        <TableScroll label="المكاتب المسجلة">
                <table className="w-full min-w-[820px] table-fixed">
                    <caption className="sr-only">جدول المكاتب: الاسم والبريد والترخيص والمسؤول وتاريخ التسجيل والحالة والإجراءات</caption>
                    <thead>
                        <tr>
                            <th scope="col" className={`${TH} w-[130px] md:w-[20%] ${STICKY_HEADER} sticky-cell-edge`}>المكتب</th>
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
        </TableScroll>
    );
}
