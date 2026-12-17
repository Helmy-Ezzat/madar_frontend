/** The sheet edits a copy of the URL, without changing the applied filters or page. */
export function updateMobileFilterDraft(draft: string, key: string, value: string, toggle = false): string {
    const query = new URLSearchParams(draft);
    if (!value || (toggle && query.get(key) === value)) query.delete(key);
    else query.set(key, value);
    return query.toString();
}

export function applyMobileFilterDraft(draft: string, current: string): string | undefined {
    const query = new URLSearchParams(draft);
    if (draft === current && (!query.has('page') || query.get('page') === '1')) return undefined;
    query.set('page', '1');
    return query.toString();
}
