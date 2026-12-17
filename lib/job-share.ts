const JOBS_URL = "https://madar-jobs.vercel.app/jobs/";

export function publicJobUrl(jobId: string): string {
    return `${JOBS_URL}${encodeURIComponent(jobId)}`;
}

type ShareNavigator = Pick<Navigator, "share" | "canShare" | "clipboard">;

export async function shareJob(
    browser: Partial<ShareNavigator>,
    data: { title: string; url: string },
    preferNativeShare: boolean,
): Promise<"shared" | "cancelled" | "copied" | "manual"> {
    if (preferNativeShare && typeof browser.share === "function") {
        try {
            if (!browser.canShare || browser.canShare(data)) {
                // Call synchronously from the click, before transient activation is lost.
                await browser.share(data);
                return "shared";
            }
        } catch (error) {
            // Closing the OS sheet shouldn't copy anything behind the user's back.
            if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
        }
    }

    try {
        if (browser.clipboard) {
            await browser.clipboard.writeText(data.url);
            return "copied";
        }
    } catch {
        // Some browsers disallow clipboard access. Give the user the link instead.
    }
    return "manual";
}
