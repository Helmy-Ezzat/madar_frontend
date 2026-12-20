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

type ScreenPoint = { x: number; y: number };

function pinHitArea(pin: ScreenPoint, neighbors: ScreenPoint[], size: number) {
    const half = size / 2;
    let polygon = [{ x: -half, y: -half }, { x: half, y: -half }, { x: half, y: half }, { x: -half, y: half }];
    for (const other of neighbors) {
        const dx = other.x - pin.x, dy = other.y - pin.y;
        if ((!dx && !dy) || Math.abs(dx) >= size || Math.abs(dy) >= size) continue;
        const guard = (dx * dx + dy * dy) / 2;
        // Divide overlapping hit areas at the midpoint. The SVG stays at its actual map coordinate.
        const side = (p: ScreenPoint) => p.x * dx + p.y * dy - guard;
        polygon = polygon.flatMap((b, i, all) => {
            const a = all[(i + all.length - 1) % all.length], fa = side(a), fb = side(b);
            if (fa <= 0 && fb <= 0) return [b];
            if (fa > 0 && fb > 0) return [];
            const t = fa / (fa - fb);
            const cross = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
            return fb <= 0 ? [cross, b] : [cross];
        });
    }
    return `polygon(${polygon.map(p => `${p.x + half}px ${p.y + half}px`).join(', ')})`;
}

const pinTipFromCenter = 43.7 / 46 - .5;

export function placeMarkers<T extends { lat: number; lng: number; city?: unknown }>(markers: T[], view: MapView, width: number, height: number) {
    const [left, top, w, h] = view;
    const anchors = markers.flatMap(marker => {
        const p = project(marker);
        const x = (p.x - left) / w * width, y = (p.y - top) / h * height;
        return x >= 0 && x <= width && y >= 0 && y <= height ? [{ marker, x, y }] : [];
    });
    const pins = anchors.map(anchor => {
        const city = Boolean(anchor.marker.city);
        const spacing = Math.min(...anchors.filter(other => other !== anchor).map(other => Math.hypot(other.x - anchor.x, other.y - anchor.y)));
        // Keep nearby pins recognizable without displacing their pointed ends.
        const scale = Math.max(.67, Math.min(1, spacing / 34));
        const pinHeight = (city ? 39 : 43) * scale;
        return { marker: anchor.marker, x: anchor.x, y: anchor.y - pinHeight * pinTipFromCenter, scale };
    });
    return pins.map(pin => ({ ...pin, hitArea: pinHitArea(pin, pins.filter(other => other !== pin), 44) }));
}
