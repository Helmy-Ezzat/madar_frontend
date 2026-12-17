import test from 'node:test';
import assert from 'node:assert/strict';
import { mapSaudiCityCounts } from '../components/home/job-map/saudi-map-counts.ts';
import { cityDensityBand, densityBands } from '../components/home/job-map/map-density.ts';
import { cityJobsUrl } from '../components/home/job-map/city-jobs-url.ts';

test('map counts repeated location variants, each named city and no vague location', () => {
    const places = [{ name: 'الرياض، السعودية', count: 2 }, { name: 'الرياض وجدة والرياض', count: 3 }, { name: 'جدة', count: 4 }, { name: 'المملكة العربية السعودية', count: 100 }];
    assert.deepEqual(mapSaudiCityCounts(places).map(({ name, count }) => ({ name, count })), [{ name: 'جدة', count: 7 }, { name: 'الرياض', count: 5 }]);
    assert.deepEqual(mapSaudiCityCounts([]), []);
});

test('the city card opens the existing list with the exact location filter and page one', () => {
    const url = new URL(cityJobsUrl('المدينة المنورة'), 'http://localhost');
    assert.equal(url.pathname, '/jobs');
    assert.equal(url.searchParams.get('location'), 'المدينة المنورة');
    assert.equal(url.searchParams.get('page'), '1');
});


test('density uses fixed job count bands', () => {
    assert.deepEqual([1, 24, 25, 99, 100, 399, 400, 2500].map(n => cityDensityBand(n).minimum), [1, 1, 25, 25, 100, 100, 400, 400]);
    assert.equal(new Set(densityBands.map(band => band.color)).size, 4);
});
