export function cityJobsUrl(city: string) {
    const query = new URLSearchParams({ location: city, page: '1' });
    return `/jobs?${query}`;
}
