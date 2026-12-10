"use client";

import Button from "@/components/Button";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import FloatingInput from "@/components/FloatingInput";
import MarkerHighlight from "@/components/MarkerHighlight";
import { friendlyAuthError } from "@/lib/authErrors";
import { registerSchema, officeRequestSchema, validateFields, type FieldErrors } from "@/lib/validation";

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 48 48">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59a14.5 14.5 0 0 1 0-9.18l-7.98-6.19a24.014 24.014 0 0 0 0 21.56l7.98-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export default function RegisterPage() {
  const [accountType, setAccountType] = useState<"seeker" | "office">("seeker");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("type") === "office") setAccountType("office");
  }, []);
  const [displayName, setDisplayName] = useState("");
  const [officeName, setOfficeName] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { register, loginWithGoogle } = useAuth();
  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const v = validateFields(registerSchema, { displayName, email, password, confirmPassword });
    if (!v.ok) {
      setFieldErrors(v.errors);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      await register(
        email,
        password,
        displayName,
        accountType === "office"
          ? { officeName: officeName.trim(), licenseNumber: licenseNumber.trim() }
          : undefined
      );
      router.push("/");
    } catch (err: unknown) {
      const message =
        friendlyAuthError(err, "حدث خطأ أثناء إنشاء الحساب");
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setFieldErrors({});
    if (accountType === "office") {
      const v = validateFields(officeRequestSchema, { officeName, licenseNumber });
      if (!v.ok) {
        setFieldErrors(v.errors);
        document.getElementById(v.errors.officeName ? "officeName" : "licenseNumber")?.focus();
        return;
      }
    }
    setGoogleLoading(true);
    try {
      await loginWithGoogle(
        accountType === "office"
          ? { officeName: officeName.trim(), licenseNumber: licenseNumber.trim() }
          : undefined
      );
      router.push(accountType === "office" ? "/dashboard" : "/");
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
        إنشاء <MarkerHighlight>حساب جديد</MarkerHighlight>
      </h1>

      {error && (
        <div className="bg-red-50 text-red-500 text-sm rounded-lg p-3 mb-4">
          {error}
        </div>
      )}

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Account type: job seeker or labor-recruitment office */}
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="نوع الحساب">
          <button
            type="button"
            onClick={() => setAccountType("seeker")}
            aria-pressed={accountType === "seeker"}
            className={`rounded-xl border-2 py-2.5 text-sm font-bold transition ${
              accountType === "seeker"
                ? "border-primary bg-primary-tint text-primary"
                : "border-border text-text-body hover:border-primary/40"
            }`}
          >
            باحث عن عمل
          </button>
          <button
            type="button"
            onClick={() => setAccountType("office")}
            aria-pressed={accountType === "office"}
            className={`rounded-xl border-2 py-2.5 text-sm font-bold transition ${
              accountType === "office"
                ? "border-primary bg-primary-tint text-primary"
                : "border-border text-text-body hover:border-primary/40"
            }`}
          >
            مكتب إلحاق عمالة
          </button>
        </div>

        {accountType === "seeker" && (
          <FloatingInput
            id="name"
            type="text"
            label="الإسم"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (fieldErrors.displayName) setFieldErrors((p) => ({ ...p, displayName: "" }));
            }}
            error={fieldErrors.displayName}
            required
          />
        )}

        {accountType === "office" && (
          <>
            <FloatingInput
              id="officeName"
              type="text"
              label="اسم المكتب"
              value={officeName}
              onChange={(e) => {
                setOfficeName(e.target.value);
                if (fieldErrors.officeName) setFieldErrors((p) => ({ ...p, officeName: "" }));
              }}
              error={fieldErrors.officeName}
              required
            />
            <FloatingInput
              id="licenseNumber"
              type="text"
              label="رقم الترخيص"
              value={licenseNumber}
              onChange={(e) => {
                setLicenseNumber(e.target.value);
                if (fieldErrors.licenseNumber) setFieldErrors((p) => ({ ...p, licenseNumber: "" }));
              }}
              error={fieldErrors.licenseNumber}
              required
            />
            <p className="text-xs text-text-muted -mt-2">
              حسابات مكاتب إلحاق العمالة بتتفعّل بعد مراجعة الإدارة، وبعدها بتقدر تنزل وظائف. شارة "مكتب موثّق" تمنحها الإدارة يدويًا بعد مراجعة الترخيص.
            </p>
          </>
        )}
        {accountType === "seeker" && (
          <>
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
            <FloatingInput
              id="confirmPassword"
              type="password"
              label="تأكيد كلمة المرور"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: "" }));
              }}
              error={fieldErrors.confirmPassword}
              required
            />
            <Button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full font-medium py-3 disabled:cursor-not-allowed"
            >
              {loading ? "جاري التحميل..." : "إنشاء حساب"}
            </Button>
          </>
        )}
      </form>

      {accountType === "seeker" ? (
        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-border" />
          <span className="text-text-muted text-sm">أو</span>
          <div className="flex-1 h-px bg-border" />
        </div>
      ) : (
        <div className="my-4" />
      )}

      <button
        onClick={handleGoogle}
        disabled={loading || googleLoading}
        className="w-full flex items-center justify-center gap-3 border border-border bg-white hover:bg-surface-hover text-text-main font-medium py-3 rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <GoogleIcon />
        {googleLoading
          ? "جاري التحميل..."
          : accountType === "office"
            ? "تسجيل المكتب بحساب جوجل"
            : "الدخول بحساب جوجل"}
      </button>

      <p className="text-center text-text-body text-sm mt-6">
        لديك حساب بالفعل؟{" "}
        <Link href="/login" className="text-primary hover:underline font-medium">
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}
