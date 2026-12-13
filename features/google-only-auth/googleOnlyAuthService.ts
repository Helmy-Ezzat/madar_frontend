import {
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { SERVICE_UNAVAILABLE } from "./googleOnlyAuthErrors";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

function getFirebaseAuth() {
  if (!auth) {
    console.error("Firebase is not configured: missing NEXT_PUBLIC_FIREBASE_* env vars");
    throw new Error(SERVICE_UNAVAILABLE);
  }
  return auth;
}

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

export async function loginWithGoogle(officeProfile?: OfficeProfile) {
  const firebaseAuth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(firebaseAuth, provider);
  try {
    const dbUser = await syncUserWithBackend(credential.user, officeProfile);
    const account = dbUser?.data ?? dbUser?.user ?? dbUser;
    if (officeProfile && account?.role !== "office") {
      throw new Error("تعذّر فتح حساب مكتب بالإيميل ده. تأكد إن إيميل جوجل مؤكَّد وحاول تاني.");
    }
    return { user: credential.user, dbUser };
  } catch (error) {
    // Don't let an incomplete office signup resume as a generic seeker sync.
    await signOut(firebaseAuth);
    throw error;
  }
}

export async function logout() {
  const firebaseAuth = getFirebaseAuth();
  await signOut(firebaseAuth);
}
