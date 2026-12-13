"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./GoogleOnlyAuthContext";
import MarkerHighlight from "@/components/MarkerHighlight";
import { friendlyAuthError } from "./googleOnlyAuthErrors";

import GoogleIcon from "@/components/GoogleIcon";


export default function LoginPage() {
  const [error, setError] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const { loginWithGoogle } = useAuth();
  const router = useRouter();

  async function handleGoogle() {
    setError("");
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      router.push("/");
    } catch (err: unknown) {
      const message =
        friendlyAuthError(err, "حدث خطأ أثناء تسجيل الدخول بجوجل");
      setError(message);
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-border p-8 w-full max-w-md">
      <h1 className="text-2xl font-bold text-text-main text-center mb-6">
        تسجيل <MarkerHighlight>الدخول</MarkerHighlight>
      </h1>

      {error && (
        <div role="alert" className="bg-red-50 text-red-500 text-sm rounded-lg p-3 mb-4">
          {error}
        </div>
      )}

      <button
        onClick={handleGoogle}
        disabled={googleLoading}
        className="w-full flex items-center justify-center gap-3 border border-border bg-white hover:bg-surface-hover text-text-main font-medium py-3 rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <GoogleIcon />
        {googleLoading ? "جاري التحميل..." : "الدخول بحساب جوجل"}
      </button>

      <p className="text-center text-text-body text-sm mt-6">
        ليس لديك حساب؟{" "}
        <Link href="/register" className="text-primary hover:underline font-medium">
          أنشئ حساب جديد
        </Link>
      </p>
    </div>
  );
}
