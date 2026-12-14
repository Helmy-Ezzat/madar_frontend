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

export function getJobTitleLocation(location: string | undefined | null): string | null {
    if (!location) return null;

    // Keep real place parts only; "غير محدد، السعودية" becomes "السعودية".
    const parts = location
        .split(/[،,]/)
        .map((part) => part.replace(/\s+/g, " ").trim())
        .filter((part) => part.length > 0 && !VAGUE_LOCATIONS.has(part));

    if (parts.length === 0) return null;

    const joined = parts.join("، ");
    if (joined.length <= MAX_TITLE_LOCATION_LENGTH) {
        return VAGUE_LOCATIONS.has(joined) ? null : joined;
    }

    // A long list of cities would flood the title; the country alone is
    // shorter and still accurate.
    const country = parts[parts.length - 1];
    return VAGUE_LOCATIONS.has(country) ? null : country;
}
