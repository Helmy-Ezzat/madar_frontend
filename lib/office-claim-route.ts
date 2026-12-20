export function officeClaimReturn(search: string): string | null {
    const slug = new URLSearchParams(search).get('claimOffice');
    return slug && /^[a-z0-9_-]{1,100}$/i.test(slug) ? `/offices/${encodeURIComponent(slug)}?claim=1` : null;
}
