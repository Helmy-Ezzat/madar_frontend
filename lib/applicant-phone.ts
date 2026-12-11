import { getCountryCallingCode, parsePhoneNumberWithError } from "libphonenumber-js/max";

export const applicantCountries = [
    ["EG", "مصر"], ["SA", "السعودية"], ["AE", "الإمارات"], ["BH", "البحرين"], ["DZ", "الجزائر"],
    ["KM", "جزر القمر"], ["DJ", "جيبوتي"], ["IQ", "العراق"], ["JO", "الأردن"], ["KW", "الكويت"],
    ["LB", "لبنان"], ["LY", "ليبيا"], ["MA", "المغرب"], ["MR", "موريتانيا"], ["OM", "عُمان"],
    ["PS", "فلسطين"], ["QA", "قطر"], ["SD", "السودان"], ["SO", "الصومال"], ["SY", "سوريا"],
    ["TN", "تونس"], ["YE", "اليمن"],
] as const;
export type ApplicantCountry = typeof applicantCountries[number][0];
export const applicantCallingCode = (country: ApplicantCountry) => `+${getCountryCallingCode(country)}`;
export const westernPhone = (s: string) => s.replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
export function normalizeApplicantPhone(value: string, country: ApplicantCountry) {
    const text = westernPhone(value.trim()).replace(/^00/, "+");
    if (!/^[+\d() .-]{5,36}$/.test(text)) return null;
    try {
        const number = parsePhoneNumberWithError(text, { defaultCountry: country, extract: false });
        return number.country === country && number.isValid() ? number.number : null;
    } catch { return null; }
}
