import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Serves the FCM service worker at the root scope with the public Firebase config
// inlined server-side, so it stays in sync with the app's env without hardcoding.
export function GET() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  const js = `
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  let link = new URL('/', self.location.origin);
  try {
    const requested = new URL((event.notification.data && event.notification.data.link) || '/', self.location.origin);
    if (requested.origin === self.location.origin) link = requested;
  } catch {}
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
      const existing = cs.find((c) => new URL(c.url).origin === link.origin);
      if (!existing) return clients.openWindow(link.href);
      return existing.navigate(link.href).then((client) => client ? client.focus() : clients.openWindow(link.href));
    })
  );
});

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(clients.claim()));

firebase.initializeApp(${JSON.stringify(config)});
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const d = payload.data || {};
  const n = payload.notification || {};
  const link = d.link || (payload.fcmOptions && payload.fcmOptions.link) || '/';
  return self.registration.showNotification(d.title || n.title || 'مدار', {
    body: d.body || n.body || '',
    icon: '/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    ...(d.kind === 'office_follow' && d.jobId ? { tag: 'office-job-' + d.jobId } : {}),
    data: { link },
  });
});


`;

  return new NextResponse(js, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Service-Worker-Allowed": "/",
      "Cache-Control": "no-store",
    },
  });
}
