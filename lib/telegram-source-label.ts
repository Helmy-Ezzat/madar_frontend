/** Display names for two specific feeds, never a classification of the job itself. */
export function telegramSourceLabel(username: string | null | undefined): string | undefined {
    switch (username?.trim().replace(/^@/, "").toLowerCase()) {
        case "trustgroupksa": return "تراست جروب | نقل خدمات";
        case "jobwayegypt": return "جوب واي | توظيف طبي";
        default: return undefined;
    }
}
