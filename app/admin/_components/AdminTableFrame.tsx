import { Search } from "lucide-react";
import type { ReactNode } from "react";

interface AdminTableFrameProps {
    standalone?: boolean;
    title: string;
    placeholder: string;
    query: string;
    onQueryChange: (value: string) => void;
    action?: ReactNode;
    children: ReactNode;
}

export default function AdminTableFrame({ standalone, title, placeholder, query, onQueryChange, action, children }: AdminTableFrameProps) {
    if (standalone) return <>{children}</>;
    return (
        <div className="min-w-0 rounded-2xl border border-border bg-white">
            <div className="flex flex-wrap items-center gap-2 rounded-t-2xl border-b border-border px-3 py-2.5 sm:gap-3">
                <h2 className="min-w-0 flex-1 text-sm font-bold text-text-main sm:flex-none">{title}</h2>
                {action && <div className="sm:order-last">{action}</div>}
                <div className="relative w-full sm:w-auto sm:min-w-[180px] sm:flex-1">
                    <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                    <input
                        type="search"
                        aria-label={`بحث في ${title}`}
                        value={query}
                        onChange={(e) => onQueryChange(e.target.value)}
                        placeholder={placeholder}
                        className="w-full min-h-11 rounded-lg border border-border bg-surface py-2 ps-9 pe-3 text-sm text-text-main focus:border-primary focus:outline-2 focus:outline-primary"
                    />
                </div>
            </div>
            {children}
        </div>
    );
}
