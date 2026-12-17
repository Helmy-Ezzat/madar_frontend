import assert from 'node:assert/strict';
import test from 'node:test';
import { countSelectedJobFilters, getTrustSource, trustSourceFromQuery, clearInactiveTrustSource, trustCardChannelLabel, trustJobDisplayName, trustTelegramDisplayTitle, TRUST_OFFICE_NAME, TRUST_OFFICE_SLUG, TRUST_DISPLAY_TITLES } from '../lib/trust-job-display-name.ts';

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


test('counts the draft categories and exact Trust source, not q, page or default date', () => {
    const query = new URLSearchParams({q: 'doctor', page: '2', date_posted: 'all', trust_source: 'medical'});
    assert.equal(countSelectedJobFilters(query), 0);
    query.set('company', TRUST_OFFICE_NAME);
    assert.equal(countSelectedJobFilters(query), 2);
    query.set('location', 'الرياض');
    query.set('specialization', 'طبيب');
    query.set('date_posted', '30d');
    assert.equal(countSelectedJobFilters(query), 5);
    query.delete('location');
    query.delete('trust_source');
    assert.equal(countSelectedJobFilters(query), 3);
    query.set('company', 'مكتب آخر');
    query.set('trust_source', 'general');
    assert.equal(countSelectedJobFilters(query), 3);
});

test('admin source captions use the same exact public names', () => {
    assert.equal(trustTelegramDisplayTitle(' @TrustGroupKSA '), TRUST_DISPLAY_TITLES.transfer);
    assert.equal(trustTelegramDisplayTitle('jobWayEgypt'), TRUST_DISPLAY_TITLES.medical);
    assert.equal(trustTelegramDisplayTitle('@SaudiaJobsChannel'), undefined);
    assert.equal(trustTelegramDisplayTitle('jobWayEgypt-extra'), undefined);
});

test('cards show only the sub-label for known Trust sources, not the company prefix', () => {
    assert.equal(trustCardChannelLabel(TRUST_DISPLAY_TITLES.transfer), 'نقل خدمات');
    assert.equal(trustCardChannelLabel(TRUST_DISPLAY_TITLES.medical), 'توظيف طبي (جوب واي)');
    for (const unknown of [undefined, null, TRUST_OFFICE_NAME, 'القناة العامة', 'شركة تانية | توظيف طبي']) {
        assert.equal(trustCardChannelLabel(unknown), undefined);
    }
});
