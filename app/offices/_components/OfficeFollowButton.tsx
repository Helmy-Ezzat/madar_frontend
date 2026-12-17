"use client";

import { Bell, BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { enablePushOnDevice, pushDeviceHelp } from "@/lib/push";

export default function OfficeFollowButton({ kind, officeKey }: { kind: "registered" | "telegram"; officeKey: string }) {
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState<{ account: string; following: boolean }>();
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [deviceEnabled, setDeviceEnabled] = useState(false);
  const endpoint = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/notifications/office-follows/${kind}/${encodeURIComponent(officeKey)}`;
  const account = user ? `${user.uid}:${endpoint}` : "";
  const following = snapshot?.account === account ? snapshot.following : undefined;

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch(endpoint, { signal: controller.signal, cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error("Could not load office follow");
        const data: { following: boolean } = await res.json();
        if (!controller.signal.aborted) { setSnapshot({ account, following: data.following }); setLoadFailed(false); }
      } catch {
        if (!controller.signal.aborted) setLoadFailed(true);
      }
    })();
    return () => controller.abort();
  }, [user, endpoint, account, attempt]);

  async function activateDevice(): Promise<boolean> {
    if (!user) return false;
    const help = pushDeviceHelp();
    if (help) { setStatus(help); return false; }
    // Start from this click, before the authenticated network request (required by Safari).
    const enabled = await enablePushOnDevice(setStatus, user.uid);
    if (enabled) setDeviceEnabled(true);
    return enabled;
  }

  async function changeFollow() {
    if (!user || pending) return;
    if (following === undefined) { setLoadFailed(false); retry(n => n + 1); return; }
    const shouldFollow = !following;
    setPending(true);
    setStatus("");
    try {
      if (shouldFollow && !await activateDevice()) return;
      const token = await user.getIdToken();
      const res = await fetch(endpoint, { method: shouldFollow ? "PUT" : "DELETE", headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Could not change office follow");
      const data: { following: boolean } = await res.json();
      setSnapshot({ account, following: data.following });
      setStatus(data.following ? "هيوصلك إشعار لما المكتب ينشر وظيفة جديدة." : "وقفت إشعارات المكتب.");
    } catch {
      setStatus("مقدرناش نغيّر المتابعة. جرّب تاني.");
    } finally { setPending(false); }
  }

  async function enableHere() {
    setPending(true);
    setStatus("");
    try {
      if (await activateDevice()) setStatus("الإشعارات اتفعّلت على الجهاز ده.");
    } finally { setPending(false); }
  }

  if (!user) return null;
  const Icon = following ? BellRing : Bell;
  return (
    <div className="flex min-w-0 flex-col items-start gap-1.5">
      <button type="button" onClick={changeFollow}
        disabled={pending || (following === undefined && !loadFailed)}
        aria-pressed={following} aria-busy={pending}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary px-3 py-2 text-sm font-bold text-primary hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60">
        <Icon size={16} aria-hidden="true" />
        {loadFailed && following === undefined ? "إعادة المحاولة" : following ? "إلغاء متابعة المكتب" : "متابعة المكتب"}
      </button>
      {following && !deviceEnabled && <button type="button" onClick={enableHere} disabled={pending}
        className="min-h-11 rounded-lg text-sm font-semibold text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        فعّل الإشعارات على الجهاز ده
      </button>}
      <p role="status" className="max-w-72 text-xs text-slate-600 empty:hidden">{status}</p>
    </div>
  );
}
