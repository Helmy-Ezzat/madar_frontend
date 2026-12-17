import { saudiCities, type SaudiCity } from './saudi-map-data.ts';

export type SaudiCityCount = SaudiCity & { count: number };

/** Matches the list's case-insensitive location substring logic, once per city per posting. */
export function mapSaudiCityCounts(rows: readonly { name: string; count: number }[]): SaudiCityCount[] {
    return saudiCities.map(city => ({
        ...city,
        count: rows.reduce((sum, row) => row.name.includes(city.name) ? sum + row.count : sum, 0),
    })).filter(city => city.count > 0).sort((a, b) => b.count - a.count);
}
