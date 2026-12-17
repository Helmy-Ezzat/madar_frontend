import test from 'node:test';
import assert from 'node:assert/strict';
import { mapSaudiCityCounts } from '../components/home/job-map/saudi-map-counts.ts';
import { cityJobsUrl } from '../components/home/job-map/city-jobs-url.ts';

test('map counts repeated location variants, each named city and no vague location', () => {
    const places = [{ name: 'الرياض، السعودية', count: 2 }, { name: 'الرياض وجدة والرياض', count: 3 }, { name: 'جدة', count: 4 }, { name: 'المملكة العربية السعودية', count: 100 }];
    assert.deepEqual(mapSaudiCityCounts(places).map(({ name, count }) => ({ name, count })), [{ name: 'جدة', count: 7 }, { name: 'الرياض', count: 5 }]);
    assert.deepEqual(mapSaudiCityCounts([]), []);
});

test('city pin opens the existing list with the exact location filter and page one', () => {
    const url = new URL(cityJobsUrl('المدينة المنورة'), 'http://localhost');
    assert.equal(url.pathname, '/jobs');
    assert.equal(url.searchParams.get('location'), 'المدينة المنورة');
    assert.equal(url.searchParams.get('page'), '1');
});
