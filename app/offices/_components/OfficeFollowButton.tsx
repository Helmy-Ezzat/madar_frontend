"use client";

import { Bell, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { enablePushOnDevice, isPushEnabledOnDevice, pushDeviceHelp, pushDeviceStateEvent } from "@/lib/push";

export default function OfficeFollowButton({ kind, officeKey }: { kind: "registered" | "telegram"; officeKey: string }) {
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState<{ account: string; following: boolean }>();
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [deviceState, setDeviceState] = useState<{ uid: string; enabled: boolean }>();
  const uid = user?.uid;
  const deviceEnabled = deviceState?.uid === uid ? deviceState?.enabled : undefined;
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

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    let revision = 0;
    const reconcile = () => {
      const current = ++revision;
      void isPushEnabledOnDevice(uid).then(enabled => {
        if (!cancelled && current === revision) setDeviceState({ uid, enabled });
      });
    };
    const onVisible = () => { if (!document.hidden) reconcile(); };
    reconcile();
    window.addEventListener(pushDeviceStateEvent, reconcile);
    window.addEventListener("storage", reconcile);
    window.addEventListener("focus", reconcile);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener(pushDeviceStateEvent, reconcile);
      window.removeEventListener("storage", reconcile);
      window.removeEventListener("focus", reconcile);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [uid]);

  async function activateDevice(): Promise<boolean> {
    if (!user) return false;
    if (deviceEnabled === true && Notification.permission === "granted") return true;
    const help = pushDeviceHelp();
    if (help) { setStatus(help); return false; }
    // Start from this click, before the authenticated network request (required by Safari).
    const enabled = await enablePushOnDevice(setStatus, user.uid);
    if (enabled) setDeviceState({ uid: user.uid, enabled: true });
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
    setStatus("");
    try {
      if (await activateDevice()) setStatus("");
    } finally { setPending(false); }
  }

  if (!user) return null;
  const Icon = following ? CheckCircle2 : Bell;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
      <button type="button" onClick={changeFollow}
        disabled={pending || (following === undefined && !loadFailed)}
        aria-pressed={following} aria-busy={pending}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60 ${following ? "bg-primary-tint text-primary-deep hover:bg-blue-100" : "bg-primary text-white hover:bg-primary-hover"}`}>
        <Icon size={16} aria-hidden="true" />
        {loadFailed && following === undefined ? "إعادة المحاولة" : following ? "إلغاء متابعة المكتب" : "متابعة المكتب"}
      </button>
      {following && deviceEnabled === false && <button type="button" onClick={enableHere} disabled={pending}
        className="min-h-11 rounded-md text-start text-xs font-semibold text-primary underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        فعّل الإشعارات على الجهاز ده
      </button>}
      {following && deviceEnabled === true && <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-body">
        <CheckCircle2 size={14} aria-hidden="true" /> الإشعارات مفعّلة على الجهاز ده
      </span>}
      <p role="status" className="w-full text-xs text-text-body empty:hidden">{status}</p>
    </div>
  );
}
