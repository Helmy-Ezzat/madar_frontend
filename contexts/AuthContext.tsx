"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { usePrivatePhoto } from "@/lib/use-private-photo";
import { getProfilePhoto } from "@/services/seekerPhotoService";
import {
  loginWithEmail as _loginWithEmail,
  registerWithEmail as _registerWithEmail,
  loginWithGoogle as _loginWithGoogle,
  logout as _logout,
  syncUserWithBackend,
} from "@/services/authService";

interface DbUser {
  _id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoURL: string;
  provider: string;
  role: string;
  officeStatus: "pending" | "approved" | "rejected" | "suspended" | null;
  officeStatusReason?: string;
  officeName: string;
  officeDescription?: string;
  officeCity?: string;
  officeAddress?: string;
  officeMapsUrl?: string;
  officeWebsite?: string;
  officeWhatsapp?: string;
  licenseNumber: string;
  officeVerified?: boolean;
  isAdmin?: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextValue {
  user: User | null;
  dbUser: DbUser | null;
  loading: boolean;
  /** True when the backend sync failed (server waking up, network), so
   *  guards can tell an unverified state apart from verified-not-allowed. */
  dbUserError: boolean;
  avatar: ReturnType<typeof usePrivatePhoto>;
  refreshAvatar: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string, officeProfile?: { officeName: string; licenseNumber?: string }) => Promise<void>;
  loginWithGoogle: (officeProfile?: { officeName: string; licenseNumber?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [dbUserError, setDbUserError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const uid = user?.uid ?? '';
  const photoScope = uid && dbUser?.firebaseUid === uid
    ? dbUser.role === 'user' && !dbUser.isAdmin ? 'seeker'
      : dbUser.role === 'office' && dbUser.officeStatus === 'approved' ? 'office' : null
    : null;
  const loadAvatar = useCallback((signal: AbortSignal) =>
    photoScope ? getProfilePhoto(photoScope, 'avatar', uid, signal) : Promise.resolve(null), [photoScope, uid]);
  const avatar = usePrivatePhoto(`${uid}:${photoScope}:${avatarVersion}`, !!photoScope, loadAvatar);
  const refreshAvatar = useCallback(() => setAvatarVersion(version => version + 1), []);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setDbUserError(false);
      if (firebaseUser) {
        // One retry with a pause: the backend sleeps on the free host and the
        // first sync after a cold start can fail, which used to leave even
        // the admin behind the "admins only" gate until a manual reload.
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const data = await syncUserWithBackend(firebaseUser);
            setDbUser(data.data ?? data.user ?? data);
            break;
          } catch {
            setDbUser(null);
            if (attempt === 0) {
              await new Promise((r) => setTimeout(r, 3000));
            } else {
              setDbUserError(true);
            }
          }
        }
      } else {
        setDbUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  async function login(email: string, password: string) {
    const result = await _loginWithEmail(email, password);
    setUser(result.user);
    setDbUser(result.dbUser?.data ?? result.dbUser?.user ?? result.dbUser);
  }

  async function register(email: string, password: string, displayName: string, officeProfile?: { officeName: string; licenseNumber?: string }) {
    const result = await _registerWithEmail(email, password, displayName, officeProfile);
    setUser(result.user);
    setDbUser(result.dbUser?.data ?? result.dbUser?.user ?? result.dbUser);
  }

  async function handleLoginWithGoogle(officeProfile?: { officeName: string; licenseNumber?: string }) {
    const result = await _loginWithGoogle(officeProfile);
    setUser(result.user);
    setDbUser(result.dbUser?.data ?? result.dbUser?.user ?? result.dbUser);
  }

  async function handleLogout() {
    await _logout();
    setUser(null);
    setDbUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        dbUser,
        dbUserError,
        avatar,
        refreshAvatar,
        loading,
        login,
        register,
        loginWithGoogle: handleLoginWithGoogle,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
