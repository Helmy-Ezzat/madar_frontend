import assert from 'node:assert/strict';
import test from 'node:test';
import { trustJobDisplayName, TRUST_OFFICE_NAME, TRUST_OFFICE_SLUG, TRUST_DISPLAY_TITLES } from '../lib/trust-job-display-name.ts';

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
