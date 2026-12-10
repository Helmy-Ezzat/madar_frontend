import { z } from "zod";

z.config({ jitless: true });

/**
 * Shared client-side validation (zod). One place for every form's rules and
 * Arabic messages — don't re-declare per form. Errors are shown under the
 * input itself (FloatingInput error prop), not as a generic toast.
 */

export type FieldErrors = Record<string, string>;

/** Run a schema and return per-field messages keyed by the field name. */
export function validateFields<S extends z.ZodType>(
    schema: S,
    data: unknown,
): { ok: true; data: z.infer<S> } | { ok: false; errors: FieldErrors } {
    const res = schema.safeParse(data);
    if (res.success) return { ok: true, data: res.data };
    const errors: FieldErrors = {};
    for (const issue of res.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
}

const trimmed = (msg: string) => z.string().trim().min(1, msg);

export const emailField = trimmed("اكتب الإيميل").pipe(
    z.email("اكتب الإيميل صح، زي name@example.com"),
);

export const passwordField = z
    .string()
    .min(6, "كلمة المرور لازم تكون 6 حروف على الأقل");

export const displayNameField = trimmed("اكتب اسمك").pipe(
    z.string().min(2, "اكتب الاسم صح (حرفين على الأقل)"),
);

/** Saudi mobile: 05xxxxxxxx, or 5xxxxxxxx with optional +966/966 prefix. */
export const phoneField = trimmed("اكتب رقم الجوال").pipe(
    z.string().regex(/^(\+?966|0)?5\d{8}$/, "اكتب رقم جوال سعودي صح، زي 05xxxxxxxx"),
);

export const officeNameField = trimmed("اكتب اسم المكتب").pipe(
    z.string().min(2, "اكتب اسم المكتب صح (حرفين على الأقل)"),
);

export const licenseField = trimmed("اكتب رقم الترخيص").pipe(
    z.string().min(3, "اكتب رقم الترخيص صح (3 أرقام/حروف على الأقل)"),
);

export const loginSchema = z.object({
    email: emailField,
    password: z.string().min(1, "اكتب كلمة المرور"),
});

export const registerSchema = z
    .object({
        displayName: displayNameField,
        email: emailField,
        password: passwordField,
        confirmPassword: z.string().min(1, "أكّد كلمة المرور"),
    })
    .refine((v) => v.password === v.confirmPassword, {
        message: "كلمتا المرور مش متطابقتين",
        path: ["confirmPassword"],
    });

export const officeRequestSchema = z.object({
    officeName: officeNameField,
    licenseNumber: licenseField,
});

export const applySchema = z.object({
    name: displayNameField,
    phone: phoneField,
    note: z.string().trim().max(500, "الملاحظة طويلة أوي (500 حرف كحد أقصى)").optional(),
});

export const jobFormSchema = z.object({
    title: trimmed("اكتب المسمى الوظيفي").pipe(
        z.string().min(2, "اكتب المسمى الوظيفي صح (حرفين على الأقل)").max(120, "المسمى الوظيفي طويل أوي"),
    ),
    location: trimmed("اكتب المدينة / الدولة").pipe(
        z.string().min(2, "اكتب المدينة صح (حرفين على الأقل)"),
    ),
    salary: z.string().trim().max(60, "الراتب طويل أوي").optional(),
    experience: z.string().trim().max(60, "الخبرة طويلة أوي").optional(),
    summary: trimmed("اكتب تفاصيل الوظيفة").pipe(
        z.string().min(10, "اكتب تفاصيل أكتر عن الوظيفة (10 حروف على الأقل)").max(5000, "التفاصيل طويلة أوي"),
    ),
});

export const adminEmailSchema = z.object({
    email: emailField,
});

export const telegramChannelSchema = z.object({
    link: trimmed("اكتب رابط القناة").pipe(
        z.string().regex(/^(https?:\/\/)?(t\.me|telegram\.me)\/[\w+]+/i, "اكتب رابط تليجرام صح، زي t.me/channelname"),
    ),
    officeName: officeNameField,
    license: licenseField,
});

export const renameOfficeSchema = z.object({
    name: officeNameField,
});
