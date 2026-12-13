"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./GoogleOnlyAuthContext";
import FloatingInput from "@/components/FloatingInput";
import MarkerHighlight from "@/components/MarkerHighlight";
import { friendlyAuthError } from "./googleOnlyAuthErrors";
import { officeRequestSchema, validateFields, type FieldErrors } from "@/lib/validation";

import GoogleIcon from "@/components/GoogleIcon";


export default function RegisterPage() {
  const [accountType, setAccountType] = useState<"seeker" | "office">("seeker");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("type") === "office") setAccountType("office");
  }, []);
  const [officeName, setOfficeName] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [googleLoading, setGoogleLoading] = useState(false);
  const { loginWithGoogle } = useAuth();
  const router = useRouter();

  async function handleGoogle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
        <div role="alert" className="bg-red-50 text-red-500 text-sm rounded-lg p-3 mb-4">
          {error}
        </div>
      )}

      <form noValidate onSubmit={handleGoogle} className="flex flex-col gap-4">
        {/* Account type: job seeker or labor-recruitment office */}
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="نوع الحساب">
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
        <button
          type="submit"
          disabled={googleLoading}
          className="w-full flex items-center justify-center gap-3 border border-border bg-white hover:bg-surface-hover text-text-main font-medium py-3 rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <GoogleIcon />
          {googleLoading
            ? "جاري التحميل..."
            : accountType === "office"
              ? "تسجيل المكتب بحساب جوجل"
              : "التسجيل بحساب جوجل"}
        </button>
      </form>

      <p className="text-center text-text-body text-sm mt-6">
        لديك حساب بالفعل؟{" "}
        <Link href="/login" className="text-primary hover:underline font-medium">
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}
