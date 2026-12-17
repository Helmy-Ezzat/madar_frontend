interface NavigationEntry {
    index: number;
    url: string | null;
}

interface BrowserNavigation {
    canGoBack: boolean;
    currentEntry: NavigationEntry | null;
    entries: () => NavigationEntry[];
}

interface Arrival {
    from: string;
    to: string;
}

const arrivalKey = "madarBackArrival";
let pending: (Arrival & { expires: number }) | null = null;

function browserNavigation(): BrowserNavigation | undefined {
    return (window as Window & { navigation?: BrowserNavigation }).navigation;
}

function madarPage(href: string): URL | null {
    try {
        const url = new URL(href, window.location.href);
        return url.origin === window.location.origin &&
            !/^\/(?:api|_next)(?:\/|$)/.test(url.pathname) ? url : null;
    } catch {
        return null;
    }
}

const path = (url: URL) => url.pathname.replace(/\/$/, "") || "/";
const samePage = (from: URL, to: URL) => path(from) === path(to);

/** Capture only normal, same-tab pushes from known Madar Next links. */
export function recordBackOrigin(href: string) {
    if (browserNavigation()) return;
    const here = new URL(window.location.href);
    const target = madarPage(href);
    pending = target && !samePage(here, target)
        ? { from: here.href, to: target.href, expires: Date.now() + 30_000 }
        : null;
}

/** Stamp the destination entry without altering Next's history state or URL. */
export function rememberBackArrival() {
    if (browserNavigation() || !pending) return;
    const here = window.location.href;
    if (pending.expires < Date.now() || (here !== pending.from && here !== pending.to)) {
        pending = null;
    } else if (here === pending.to) {
        const { from, to } = pending;
        pending = null;
        window.history.replaceState({ ...window.history.state, [arrivalKey]: { from, to } }, "");
    }
}

export function canReturnToMadarPage(): boolean {
    const here = new URL(window.location.href);
    const nav = browserNavigation();
    if (nav) {
        const current = nav.currentEntry;
        if (!nav.canGoBack || !current || current.url !== here.href) return false;
        const previous = nav.entries().find(entry => entry.index === current.index - 1);
        const origin = previous?.url ? madarPage(previous.url) : null;
        return origin !== null && !samePage(origin, here);
    }
    rememberBackArrival();
    const arrival = window.history.state?.[arrivalKey] as Arrival | undefined;
    const origin = arrival?.to === here.href && typeof arrival.from === "string" ? madarPage(arrival.from) : null;
    return origin !== null && !samePage(origin, here);
}
