"use client";

import { officeClaimReturn } from "@/lib/office-claim-route";
import Button from "@/components/Button";
import { useState, type FormEvent } from "react";
import BackLink from "@/components/BackLink";
import BackOriginLink from "@/components/BackOriginLink";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import FloatingInput from "@/components/FloatingInput";
import MarkerHighlight from "@/components/MarkerHighlight";
import { friendlyAuthError } from "@/lib/authErrors";
import { loginSchema, validateFields, type FieldErrors } from "@/lib/validation";

import GoogleIcon from "@/components/GoogleIcon";


export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const v = validateFields(loginSchema, { email, password });
    if (!v.ok) {
      setFieldErrors(v.errors);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      await login(email, password);
      router.push(officeClaimReturn(window.location.search) ?? "/");
    } catch (err: unknown) {
      const message =
        friendlyAuthError(err, "حدث خطأ أثناء تسجيل الدخول");
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      router.push(officeClaimReturn(window.location.search) ?? "/");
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
      <div className="mb-3"><BackLink href="/" /></div>
      <h1 className="text-2xl font-bold text-text-main text-center mb-6">
        تسجيل <MarkerHighlight>الدخول</MarkerHighlight>
      </h1>

      {error && (
        <div className="bg-red-50 text-red-500 text-sm rounded-lg p-3 mb-4">
          {error}
        </div>
      )}

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
  <FloatingInput
    id="email"
    type="email"
    label="البريد الإلكتروني"
    value={email}
    onChange={(e) => {
      setEmail(e.target.value);
      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
    }}
    error={fieldErrors.email}
    required
  />
  <FloatingInput
    id="password"
    type="password"
    label="كلمة المرور"
    value={password}
    onChange={(e) => {
      setPassword(e.target.value);
      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
    }}
    error={fieldErrors.password}
    required
  />
  <Button
    type="submit"
    disabled={loading || googleLoading}
    className="w-full font-medium py-3 disabled:cursor-not-allowed"
  >
    {loading ? "جاري التحميل..." : "تسجيل الدخول"}
  </Button>
</form>

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-border" />
        <span className="text-text-muted text-sm">أو</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      <button
        onClick={handleGoogle}
        disabled={loading || googleLoading}
        className="w-full flex items-center justify-center gap-3 border border-border bg-white hover:bg-surface-hover text-text-main font-medium py-3 rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <GoogleIcon />
        {googleLoading ? "جاري التحميل..." : "الدخول بحساب جوجل"}
      </button>

      <p className="text-center text-text-body text-sm mt-6">
        ليس لديك حساب؟{" "}
        <BackOriginLink href="/register" className="text-primary hover:underline font-medium">
          أنشئ حساب جديد
        </BackOriginLink>
      </p>
    </div>
  );
}
