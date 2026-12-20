import { CRS, latLng, point } from 'leaflet';
import type { CityRegion } from './saudi-map-data';
import type { SaudiCityCount } from './saudi-map-counts';
import type { MapView } from './useMapCamera';

export const areas: Record<CityRegion, { label: string; lat: number; lng: number }> = {
    east: { label: 'الشرق', lat: 26.2, lng: 49.35 },
    west: { label: 'الغرب', lat: 22.5, lng: 39.55 },
    south: { label: 'الجنوب', lat: 17.95, lng: 43.2 },
    north: { label: 'الشمال', lat: 30.15, lng: 40.9 },
};

export const project = ({ lat, lng }: { lat: number; lng: number }) => CRS.EPSG3857.latLngToPoint(latLng(lat, lng), 0);
export const unproject = (x: number, y: number) => CRS.EPSG3857.pointToLatLng(point(x, y), 0);

export function fitWorld(points: { lat: number; lng: number }[], width: number, height: number, padding: number, minWidth = 0): MapView {
    const projected = points.map(project);
    const xs = projected.map(p => p.x), ys = projected.map(p => p.y);
    const west = Math.min(...xs), east = Math.max(...xs), north = Math.min(...ys), south = Math.max(...ys);
    const scale = Math.max((east - west) / Math.max(1, width - padding * 2), (south - north) / Math.max(1, height - padding * 2), minWidth / width);
    const w = width * scale, h = height * scale;
    return [(west + east - w) / 2, (north + south - h) / 2, w, h];
}

export function fitSaudi(width: number, height: number) {
    return fitWorld([{ lat: 16.2, lng: 34.4 }, { lat: 32.3, lng: 55.7 }], width, height, width < 500 ? 18 : 32);
}

export function fitRegion(cities: SaudiCityCount[], width: number, height: number, overview: MapView) {
    const fitted = fitWorld(cities, width, height, width < 500 ? 45 : 62, overview[2] / 7.75);
    // A click must reveal the cities even where a region spans most of the country.
    if (fitted[2] <= overview[2] / 1.68) return fitted;
    const w = overview[2] / 1.68, h = fitted[3] * w / fitted[2];
    return [fitted[0] + (fitted[2] - w) / 2, fitted[1] + (fitted[3] - h) / 2, w, h] as const;
}

export function keepMapPinInView(view: MapView, points: { lat: number; lng: number }[], previousAnchor?: { x: number; y: number }) {
    const [left, top, w, h] = view;
    const projected = points.map(project);
    // Do not change an ordinary zoom when it already has a real pin in view.
    if (projected.some(({ x, y }) => x >= left && x <= left + w && y >= top && y <= top + h)) return { view, anchor: undefined };
    const distance = ({ x, y }: { x: number; y: number }) => Math.hypot((x - left) / w - .5, (y - top) / h - .5);
    const samePin = projected.find(({ x, y }) => x === previousAnchor?.x && y === previousAnchor?.y);
    const anchor = samePin ?? projected.sort((a, b) => distance(a) - distance(b))[0];
    if (!anchor) return { view, anchor };
    // Restore just enough context to keep the closest genuine pin in view, without moving the pin itself.
    const x = Math.max(anchor.x - w * .82, Math.min(anchor.x - w * .18, left));
    const y = Math.max(anchor.y - h * .80, Math.min(anchor.y - h * .20, top));
    return { view: [x, y, w, h] as const, anchor };
}

export function placeMarkers<T extends { lat: number; lng: number }>(markers: T[], view: MapView, width: number, height: number) {
    const [left, top, w, h] = view;
    const placed: { marker: T; x: number; y: number; anchorX: number; anchorY: number; visible: boolean }[] = [];
    for (const marker of markers) {
        const p = project(marker), x = (p.x - left) / w * width, y = (p.y - top) / h * height;
        const visible = x >= 0 && x <= width && y >= 0 && y <= height;
        const keepX = (n: number) => Math.max(25, Math.min(width - 25, n));
        const keepY = (n: number) => Math.max(24, Math.min(height - 32, n));
        const choices = [[0, 0], [0, -51], [54, 0], [-54, 0], [0, 51], [54, -51], [-54, -51], [54, 51], [-54, 51], [104, 0], [-104, 0]];
        const candidates = choices.map(([dx, dy]) => [keepX(x + dx), keepY(y + dy)]);
        const [px, py] = visible ? candidates.find(([cx, cy]) => placed.every(p => !p.visible || Math.abs(cx - p.x) >= 52 || Math.abs(cy - p.y) >= 50)) ?? candidates[0] : [x, y];
        placed.push({ marker, x: px, y: py, anchorX: x, anchorY: y, visible });
    }
    return placed;
}
