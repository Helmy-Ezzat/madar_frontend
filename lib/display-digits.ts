/** Arabic formatting and wording with Western digits. */
export const ARABIC_LATIN_DIGITS = "ar-EG-u-nu-latn";

/** Display-only conversion. Don't use for submitted values, URLs, or IDs. */
export function displayDigits(value?: string | null): string {
    return typeof value === "string" ? value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 0xf)) : "";
}
