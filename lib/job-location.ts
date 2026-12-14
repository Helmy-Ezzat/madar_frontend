/**
 * Picks a clean, truthful place string for a job's search-result title.
 * Returns null when the ad has no usable location, so the caller keeps the
 * plain title template instead of printing a vague phrase.
 *
 * The location field is free text from the original ad, e.g.
 * "محايل عسير، السعودية" or "غير محدد، السعودية" or
 * "الرياض، الدمام، الخبر، القطيف، الجبيل، المدينة المنورة، ينبع، السعودية".
 */

// Whole values that name no specific place, so appending them helps nobody.
const VAGUE_LOCATIONS = new Set([
    "غير محدد",
    "غير محددة",
    "إحدى الدول العربية",
]);

// Longest place string we put in a <title>. Longer lists fall back to the
// last part (the country), which stays true for every city before it.
const MAX_TITLE_LOCATION_LENGTH = 45;

/** Normalizes Arabic for duplicate comparison only; display keeps the original text. */
function normalizePlace(part: string): string {
    return part
        .replace(/[\u064B-\u0652\u0670\u0640]/g, "") // harakat, tanween, dagger alef, tatweel
        .replace(/[أإآ]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Collapses parts that clearly name the same place twice, like
 * «سلطنه عمان، عُمان»: when one normalized part is contained in another,
 * only the fuller original text stays. Distinct cities/countries are never
 * merged.
 */
function collapseAliases(parts: string[]): string[] {
    return parts.filter((part, index) => {
        const normalized = normalizePlace(part);
        return !parts.some((other, otherIndex) => {
            if (otherIndex === index) return false;
            const otherNormalized = normalizePlace(other);
            if (normalized === otherNormalized) {
                // Exact duplicate: keep the first occurrence only.
                return otherIndex < index;
            }
            return normalized.length < otherNormalized.length && otherNormalized.includes(normalized);
        });
    });
}

export function getJobTitleLocation(location: string | undefined | null): string | null {
    if (!location) return null;

    // Keep real place parts only; "غير محدد، السعودية" becomes "السعودية".
    const cleaned = location
        .split(/[،,]/)
        .map((part) => part.replace(/\s+/g, " ").trim())
        .filter((part) => part.length > 0 && !VAGUE_LOCATIONS.has(part));

    if (cleaned.length === 0) return null;

    const parts = collapseAliases(cleaned);

    const joined = parts.join("، ");
    if (joined.length <= MAX_TITLE_LOCATION_LENGTH) {
        return VAGUE_LOCATIONS.has(joined) ? null : joined;
    }

    // A long list of cities would flood the title; the country alone is
    // shorter and still accurate.
    const country = parts[parts.length - 1];
    return VAGUE_LOCATIONS.has(country) ? null : country;
}
