import { clearPushOnLogout } from "@/lib/push";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  updateProfile,
  sendEmailVerification,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { SERVICE_UNAVAILABLE } from "@/lib/authErrors";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

function getFirebaseAuth() {
  if (!auth) {
    console.error("Firebase is not configured: missing NEXT_PUBLIC_FIREBASE_* env vars");
    throw new Error(SERVICE_UNAVAILABLE);
  }
  return auth;
}

export const OFFICE_GOOGLE_ONLY = "تسجيل المكاتب بحساب جوجل فقط.";

export interface OfficeProfile {
  officeName: string;
  licenseNumber?: string;
}

export async function syncUserWithBackend(user: User, officeProfile?: OfficeProfile, displayName?: string) {
  const token = await user.getIdToken(true);
  const body: Record<string, string> = {};
  // Send the name explicitly: the ID token's name claim can lag right after
  // updateProfile, which used to create accounts with a blank name.
  const name = (displayName ?? user.displayName ?? "").trim();
  if (name) body.displayName = name;
  if (officeProfile) {
    body.role = "office";
    body.officeName = officeProfile.officeName;
    if (officeProfile.licenseNumber) body.licenseNumber = officeProfile.licenseNumber;
  }
  const res = await fetch(`${API_BASE_URL}/auth/sync`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: Object.keys(body).length ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error("مقدرناش نكمّل تسجيل دخولك دلوقتي، جرّب تاني بعد شوية");
  }
  return res.json();
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
  officeProfile?: OfficeProfile
) {
  // Office accounts must prove their email through Google sign-in; the server
  // enforces it too (email_verified), this just fails fast with a clear message.
  if (officeProfile) throw new Error(OFFICE_GOOGLE_ONLY);
  const firebaseAuth = getFirebaseAuth();
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  await updateProfile(credential.user, { displayName });
  const dbUser = await syncUserWithBackend(credential.user, officeProfile, displayName);
  // Ownership proof: a verification link goes to the address used at signup.
  // A delivery failure must not fail registration itself.
  try {
    await sendEmailVerification(credential.user);
  } catch (error) {
    console.error("فشل إرسال إيميل التأكيد", error);
  }
  return { user: credential.user, dbUser };
}

export async function loginWithEmail(email: string, password: string) {
  const firebaseAuth = getFirebaseAuth();
  const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
  const dbUser = await syncUserWithBackend(credential.user);
  return { user: credential.user, dbUser };
}

export async function loginWithGoogle(officeProfile?: OfficeProfile) {
  const firebaseAuth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(firebaseAuth, provider);
  const dbUser = await syncUserWithBackend(credential.user, officeProfile);
  const account = dbUser?.data ?? dbUser?.user ?? dbUser;
  if (officeProfile && account?.role !== "office") {
    // The server refuses an office request without a verified email.
    throw new Error("تعذّر فتح حساب مكتب بالإيميل ده. تأكد إن إيميل جوجل مؤكَّد وحاول تاني.");
  }
  return { user: credential.user, dbUser };
}

export async function logout() {
  const firebaseAuth = getFirebaseAuth();
  await Promise.race([clearPushOnLogout().catch(() => {}), new Promise<void>(resolve => setTimeout(resolve, 2200))]);
  await signOut(firebaseAuth);
}
