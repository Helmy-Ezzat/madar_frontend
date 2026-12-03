// Turns any sign-in / sign-up error into a short Arabic message a real user can act on.
// Firebase errors carry a code like "auth/popup-closed-by-user"; never show that raw.
const FIREBASE_MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "الإيميل أو كلمة المرور غلط",
  "auth/wrong-password": "الإيميل أو كلمة المرور غلط",
  "auth/user-not-found": "الإيميل أو كلمة المرور غلط",
  "auth/invalid-email": "اكتب إيميل صحيح",
  "auth/email-already-in-use": "الإيميل ده مسجّل قبل كده، جرّب تسجيل الدخول",
  "auth/weak-password": "كلمة المرور ضعيفة، اكتب 6 أحرف على الأقل",
  "auth/user-disabled": "الحساب ده موقوف، تواصل معنا",
  "auth/too-many-requests": "محاولات كتير، استنى شوية وجرّب تاني",
  "auth/network-request-failed": "مفيش اتصال بالإنترنت، تأكد وجرّب تاني",
  "auth/popup-closed-by-user": "قفلت نافذة جوجل قبل ما تكمل، جرّب تاني",
  "auth/cancelled-popup-request": "قفلت نافذة جوجل قبل ما تكمل، جرّب تاني",
  "auth/popup-blocked": "المتصفح منع نافذة جوجل، اسمح بالنوافذ المنبثقة وجرّب تاني",
  "auth/unauthorized-domain": "تسجيل الدخول مش متاح من الرابط ده حاليا",
  "auth/operation-not-allowed": "طريقة التسجيل دي مش متاحة حاليا",
};

export const SERVICE_UNAVAILABLE = "الخدمة مش متاحة دلوقتي، جرّب بعد شوية";

export function friendlyAuthError(err: unknown, fallback: string): string {
  const code = (err as { code?: unknown } | null)?.code;
  if (typeof code === "string" && code.startsWith("auth/")) {
    return FIREBASE_MESSAGES[code] ?? fallback;
  }
  if (err instanceof Error) {
    const m = err.message;
    // Raw Firebase / English technical text must not reach users.
    if (/^Firebase:|auth\/|Failed to fetch|NetworkError|Load failed/i.test(m)) return fallback;
    return m || fallback;
  }
  return fallback;
}
