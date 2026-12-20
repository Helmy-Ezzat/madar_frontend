import { getMessaging, getToken, deleteToken, onMessage, isSupported } from "firebase/messaging";
import { app, auth } from "@/lib/firebase";

// Public FCM Web Push (VAPID) key - public by design, paired with the server-side sender.
const VAPID_KEY =
  "BBn3bk3rxj3U702PtnShMO4yWJaqDsHpskBcJq2EUNZA4XzCkNzRg_R005TCb1zSQqxf6RvIY9IF7fUNrB8_na8";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const REGISTERED_FLAG = "madar-push-registered";
const DEVICE_TOKEN_KEY = "madar-fcm-device";
const DEVICE_OWNER_KEY = "madar-fcm-device-owner";
export const pushDeviceStateEvent = "madar-push-device-state";

export async function isPushEnabledOnDevice(uid: string): Promise<boolean> {
  try {
    if (auth?.currentUser?.uid !== uid || !("Notification" in window) || Notification.permission !== "granted"
      || !("serviceWorker" in navigator) || localStorage.getItem(DEVICE_OWNER_KEY) !== uid
      || !localStorage.getItem(DEVICE_TOKEN_KEY)) return false;
    const registration = await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js");
    if (!registration?.active || new URL(registration.active.scriptURL).pathname !== "/firebase-messaging-sw.js") return false;
    const subscription = await registration.pushManager?.getSubscription();
    return !!subscription && (!subscription.expirationTime || subscription.expirationTime > Date.now())
      && auth?.currentUser?.uid === uid && Notification.permission === "granted"
      && localStorage.getItem(DEVICE_OWNER_KEY) === uid;
  } catch {
    return false;
  }
}

export function pushDeviceHelp(): string | null {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  return isIOS && !standalone ? "على آيفون: افتح مشاركة، اختار إضافة إلى الشاشة الرئيسية، وبعدين افتح مدار من الأيقونة." : null;
}

/**
 * Asks for notification permission, registers the FCM service worker,
 * and sends the device token to the backend for the logged-in user.
 * Safe to call on every login - the backend upserts the token.
 * Every failure path reports through onStatus so the user can see what went wrong.
 */
export async function enablePushOnDevice(onStatus: (message: string) => void, expectedUid = auth?.currentUser?.uid): Promise<boolean> {
  try {
    if (!app || !expectedUid || typeof window === "undefined") {
      onStatus("الإشعارات مش متاحة دلوقتي. جرّب تاني بعد شوية.");
      return false;
    }
    if (!("serviceWorker" in navigator) || !("Notification" in window)) {
      onStatus("المتصفح ده مش بيدعم إشعارات الويب");
      return false;
    }
    const permissionRequest = Notification.permission === "granted" ? Promise.resolve("granted") : Notification.requestPermission();
    if (!(await isSupported())) {
      onStatus("المتصفح ده مش بيدعم إشعارات الويب");
      return false;
    }

    const permission = await permissionRequest;
    if (permission !== "granted") {
      onStatus("الإشعارات مرفوضة - فعّلها من إعدادات المتصفح الأول");
      return false;
    }

    let registration: ServiceWorkerRegistration;
    try {
      registration = await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js"
      );
      // Pick up a newer worker immediately (older ones rendered pushes empty)
      registration.update().catch(() => {});
      // Wait until the worker is actually active - getToken fails against an installing one
      registration = await navigator.serviceWorker.ready;
    } catch (error) {
      console.error("SW registration failed:", error);
      onStatus("حصلت مشكلة في تجهيز خدمة الإشعارات - جرب تحديث الصفحة");
      return false;
    }

    const messaging = getMessaging(app);

    let token: string;
    try {
      token = await getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: registration,
      });
    } catch (error) {
      console.error("FCM getToken failed:", error);
      onStatus("مقدرناش نجهز الإشعارات على الجهاز ده - جرب تحديث الصفحة");
      return false;
    }
    if (!token) {
      onStatus("مقدرناش نجهز الإشعارات على الجهاز ده - جرب تحديث الصفحة");
      return false;
    }

    const current = auth?.currentUser;
    if (!current || current.uid !== expectedUid) return false;
    const idToken = await current.getIdToken();
    if (auth?.currentUser?.uid !== expectedUid) return false;

    const res = await fetch(`${API_BASE_URL}/notifications/register-token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) {
      console.error("register-token failed:", res.status);
      onStatus("مقدرناش نسجل الجهاز للإشعارات - جرب تسجيل الدخول من جديد");
      return false;
    }

    if (auth?.currentUser?.uid !== expectedUid) return false;
    if (!localStorage.getItem(REGISTERED_FLAG)) {
      localStorage.setItem(REGISTERED_FLAG, "1");
      onStatus("الإشعارات اتفعّلت على الجهاز ده");
    }

    localStorage.setItem(DEVICE_TOKEN_KEY, token);
    localStorage.setItem(DEVICE_OWNER_KEY, expectedUid);
    window.dispatchEvent(new Event(pushDeviceStateEvent));
    return true;
  } catch (error) {
    console.error("Push registration failed:", error);
    onStatus("حصل خطأ أثناء تفعيل الإشعارات");
    return false;
  }
}

let stopForeground: (() => void) | undefined;
export async function registerForPush(
  onForeground: (title: string, body: string) => void,
  onStatus: (message: string) => void
): Promise<void> {
  if (!app || !await isSupported()) return;
  stopForeground?.();
  stopForeground = onMessage(getMessaging(app), async (payload) => {
      const data = (payload.data || {}) as Record<string, string>;
      const title = payload.notification?.title || data.title || "مدار";
      const body = payload.notification?.body || data.body || "";
      if (data.kind === "office_follow" && data.jobId) {
        const worker = await navigator.serviceWorker.ready;
        await worker.showNotification(title, { body, icon: "/icon-192.png", dir: "rtl", lang: "ar", tag: `office-job-${data.jobId}`, data: { link: data.link } }).catch(() => {});
      } else {
        onForeground(title, body ? `${title} - ${body}` : title);
      }
    });
  await enablePushOnDevice(onStatus);
}

/** Remove account-bound push on this browser before the session is signed out. */
export async function clearPushOnLogout(): Promise<void> {
  stopForeground?.();
  stopForeground = undefined;
  const token = localStorage.getItem(DEVICE_TOKEN_KEY);
  localStorage.removeItem(DEVICE_OWNER_KEY);
  localStorage.removeItem(DEVICE_TOKEN_KEY);
  window.dispatchEvent(new Event(pushDeviceStateEvent));
  if (!token) return;
  await Promise.allSettled([
    (async () => {
      const idToken = await auth?.currentUser?.getIdToken();
      if (idToken) await fetch(`${API_BASE_URL}/notifications/unregister-token`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ token }), signal: AbortSignal.timeout(2000),
      });
    })(),
    (async () => { if (app && await isSupported()) await deleteToken(getMessaging(app)); })(),
  ]);
}
