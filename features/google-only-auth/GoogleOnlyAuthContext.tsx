"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  loginWithGoogle as _loginWithGoogle,
  logout as _logout,
  syncUserWithBackend,
  type OfficeProfile,
} from "./googleOnlyAuthService";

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
  loginWithGoogle: (officeProfile?: { officeName: string; licenseNumber?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const googleFlowInProgress = useRef(false);
  const [user, setUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [dbUserError, setDbUserError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (googleFlowInProgress.current) return;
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

  async function handleLoginWithGoogle(officeProfile?: OfficeProfile) {
    if (googleFlowInProgress.current) return;
    googleFlowInProgress.current = true;
    try {
      const result = await _loginWithGoogle(officeProfile);
      setDbUserError(false);
      setDbUser(result.dbUser?.data ?? result.dbUser?.user ?? result.dbUser);
      setUser(result.user);
    } catch (error) {
      if (!auth?.currentUser) {
        setUser(null);
        setDbUser(null);
        setDbUserError(false);
      }
      throw error;
    } finally {
      googleFlowInProgress.current = false;
      setLoading(false);
    }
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
        loading,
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
