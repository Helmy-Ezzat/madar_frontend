import assert from 'node:assert/strict';
import test from 'node:test';
import { getTrustSource, trustSourceFromQuery, clearInactiveTrustSource, trustJobDisplayName, TRUST_OFFICE_NAME, TRUST_OFFICE_SLUG, TRUST_DISPLAY_TITLES } from '../lib/trust-job-display-name.ts';

const job = { company_name: TRUST_OFFICE_NAME, license_number: '878' };

test('uses alternate display titles only for the two Trust channels', () => {
    assert.equal(trustJobDisplayName({ ...job, channel_username: ' @TrustGroupKSA ' }), TRUST_DISPLAY_TITLES.transfer);
    assert.equal(trustJobDisplayName({ ...job, channel_username: 'jobWayEgypt', office: { slug: TRUST_OFFICE_SLUG } }), TRUST_DISPLAY_TITLES.medical);
    for (const channel_username of ['@SaudiaJobsChannel', 'trustgroupksa_help', '@@trustgroupksa', undefined]) {
        assert.equal(trustJobDisplayName({ ...job, channel_username }), undefined);
    }
    assert.equal(trustJobDisplayName({ ...job, channel_username: 'jobwayegypt', posted_by: 'office-uid' }), undefined);
    assert.equal(trustJobDisplayName({ ...job, channel_username: 'jobwayegypt', office: { slug: 'office-other' } }), undefined);
    assert.equal(trustJobDisplayName({ ...job, channel_username: 'jobwayegypt', license_number: '123' }), undefined);
    assert.equal(trustJobDisplayName({ ...job, channel_username: 'jobwayegypt', company_name: 'مكتب آخر' }), undefined);
});

test('the source is scoped to one Trust office and removed when that office changes', () => {
    for (const source of ['transfer', 'medical', 'general']) assert.equal(getTrustSource(TRUST_OFFICE_NAME, source), source);
    for (const source of [undefined, ['transfer'], 'all', 'constructor', 'transfer-plus']) assert.equal(getTrustSource(TRUST_OFFICE_NAME, source), undefined);
    assert.equal(getTrustSource('مكتب آخر', 'transfer'), undefined);
    const query = new URLSearchParams({ company: TRUST_OFFICE_NAME, trust_source: 'general', page: '2' });
    assert.equal(trustSourceFromQuery(query), 'general');
    clearInactiveTrustSource(query);
    assert.equal(query.get('trust_source'), 'general');
    query.append('trust_source', 'medical');
    assert.equal(trustSourceFromQuery(query), undefined);
    clearInactiveTrustSource(query);
    assert.equal(query.has('trust_source'), false);
    query.set('trust_source', 'medical');
    clearInactiveTrustSource(query, true);
    assert.equal(query.has('trust_source'), false);
    assert.equal(query.get('page'), '2');
});
