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
        .replace(/ة/g, "ه")
        .replace(/\s+/g, " ")
        .trim();
}

/** Strips tatweel and collapses spaces but KEEPS diacritics, which carry meaning. */
function stripDecor(part: string): string {
    return part.replace(/\u0640/g, "").replace(/\s+/g, " ").trim();
}

/**
 * Explicit alias groups whose members unambiguously denote the same country.
 * Only these ever collapse; anything not matched here, including city
 * names, is always preserved.
 *
 * Oman is matched on the original diacritics on purpose: only «عُمان»
 * (damma) and the full «سلطنة عمان» spellings unambiguously mean the
 * country. A bare «عمان» without diacritics is ambiguous (it can be a
 * misspelled عمّان / Amman), and «عمّان» itself is Amman in Jordan, so
 * neither ever folds into Oman.
 */
const COUNTRY_ALIAS_GROUPS: { match: (part: string) => boolean }[] = [
    {
        match: (part) => {
            const text = stripDecor(part);
            return ["عُمان", "سلطنه عمان", "سلطنة عمان", "سلطنه عُمان", "سلطنة عُمان"].includes(text);
        },
    },
    { match: (part) => ["السعوديه", "المملكه العربيه السعوديه"].includes(normalizePlace(part)) },
    { match: (part) => ["الامارات", "الامارات العربيه المتحده", "دوله الامارات"].includes(normalizePlace(part)) },
    { match: (part) => ["الكويت", "دوله الكويت"].includes(normalizePlace(part)) },
    { match: (part) => ["قطر", "دوله قطر"].includes(normalizePlace(part)) },
    { match: (part) => ["البحرين", "مملكه البحرين"].includes(normalizePlace(part)) },
    { match: (part) => ["الاردن", "المملكه الاردنيه الهاشميه"].includes(normalizePlace(part)) },
    { match: (part) => ["مصر", "جمهوريه مصر العربيه"].includes(normalizePlace(part)) },
];

function countryGroupOf(part: string): number {
    return COUNTRY_ALIAS_GROUPS.findIndex((group) => group.match(part));
}

/**
 * Removes only safe duplicates: an exact repeat of the same text, or two
 * parts from the same explicit country alias group (the same country named
 * twice, like «سلطنه عمان، عُمان»), keeping the fuller wording. Anything
 * uncertain — cities, mixed city/country pairs like «مدينة الكويت، الكويت»
 * or «عمّان، الأردن» — stays exactly as the ad wrote it.
 */
function collapseAliases(parts: string[]): string[] {
    const kept: string[] = [];
    for (const part of parts) {
        if (kept.includes(part)) continue; // exact duplicate
        const group = countryGroupOf(part);
        const sameCountryIndex = group === -1 ? -1 : kept.findIndex((other) => countryGroupOf(other) === group);
        if (sameCountryIndex === -1) {
            kept.push(part);
        } else if (part.length > kept[sameCountryIndex].length) {
            kept[sameCountryIndex] = part; // same country, fuller wording
        }
    }
    return kept;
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
