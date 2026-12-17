import assert from 'node:assert/strict';
import test from 'node:test';
import { countListingQuery, jobApiQuery, listingJobArgs } from '../lib/listing-job-query.ts';

const company = 'شركة تراست جروب';
test('draft count and listing share the exact search and all selected filters, independent of page', () => {
    const filters = { q: 'طبيب', search: 'older search', location: 'جدة', company, specialization: 'طبيب عام', date_posted: '7d', trust_source: 'medical' };
    const list = listingJobArgs(filters);
    const draft = new URLSearchParams({ ...filters, page: '8', limit: '50', office: 'other', posted_by: 'another' });
    assert.deepEqual(countListingQuery(draft), jobApiQuery({ ...list, page: 1, limit: 1 }));
    assert.equal(countListingQuery(draft).get('search'), 'طبيب');
    assert.equal(countListingQuery(draft).get('trust_source'), 'medical');
    assert.equal(countListingQuery(draft).has('office'), false);
    assert.equal(countListingQuery(draft).has('posted_by'), false);
});

test('legacy search alias and the Trust office scope work; unrelated or repeated sources are ignored', () => {
    const draft = new URLSearchParams({ search: 'jobs', company: 'another', trust_source: 'transfer' });
    assert.equal(countListingQuery(draft).get('search'), 'jobs');
    assert.equal(countListingQuery(draft).has('trust_source'), false);
    draft.set('company', company);
    draft.append('trust_source', 'medical');
    assert.equal(countListingQuery(draft).has('trust_source'), false);
});
