"use client";

import { useState } from "react";

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    confirmLabel: string;
    onConfirm: (reason?: string) => void;
    onCancel: () => void;
    /** Show an optional reason box (max 300 chars); the text is passed to onConfirm. */
    reasonLabel?: string;
    /** Optional leading visual, e.g. a lucide icon. */
    icon?: React.ReactNode;
}

export default function ConfirmDialog({ open, title, confirmLabel, onConfirm, onCancel, reasonLabel, icon }: ConfirmDialogProps) {
    const [reason, setReason] = useState("");
    if (!open) return null;
    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
            role="dialog"
            aria-modal="true"
            onClick={() => { setReason(""); onCancel(); }}
        >
            <div
                className="bg-white rounded-2xl p-6 w-full max-w-sm flex flex-col gap-4 text-center shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                {icon}
                <p className="font-bold text-text-main">{title}</p>
                {reasonLabel && (
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        maxLength={300}
                        rows={3}
                        placeholder={reasonLabel}
                        className="w-full border border-border rounded-xl p-3 text-sm text-text-main resize-none focus:outline-none focus:border-primary"
                    />
                )}
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => { const r = reason.trim(); setReason(""); onConfirm(reasonLabel ? r : undefined); }}
                        className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 px-4 rounded-xl transition text-sm cursor-pointer"
                    >
                        {confirmLabel}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setReason(""); onCancel(); }}
                        className="flex-1 border border-border text-text-body font-semibold py-2.5 px-4 rounded-xl transition text-sm hover:bg-surface-hover cursor-pointer"
                    >
                        إلغاء
                    </button>
                </div>
            </div>
        </div>
    );
}
