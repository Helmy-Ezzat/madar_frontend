import assert from 'node:assert/strict';
import test from 'node:test';
import { jobOfficeAvatar, officeAvatarUrl, officeInitial, publicOfficePhotoBase } from '../lib/office-avatar.ts';

test('job and profile use the same route for registered and Telegram logos', () => {
    const registered = jobOfficeAvatar({ posted_by: 'office?1' });
    assert.deepEqual(registered, { kind: 'registered', key: 'office?1' });
    assert.equal(officeAvatarUrl(registered), `${publicOfficePhotoBase('registered', 'office?1')}/avatar`);
    assert.match(officeAvatarUrl(registered), /\/registered-offices\/office%3F1\/photos\/avatar$/);
    const telegram = jobOfficeAvatar({ office: { slug: 'office-1488' }, posted_by: 'account' });
    assert.deepEqual(telegram, { kind: 'telegram', key: 'office-1488' });
    assert.equal(officeAvatarUrl(telegram), `${publicOfficePhotoBase('telegram', 'office-1488')}/avatar`);
});

test('the canonical backend identity works without legacy job fields, and absent sources fall back to a letter', () => {
    const identity = { kind: 'telegram', key: 'source' };
    assert.equal(jobOfficeAvatar({ officeAvatar: identity }), identity);
    assert.equal(jobOfficeAvatar({ posted_by: 'madar' }), undefined);
    assert.equal(officeAvatarUrl(), undefined);
    assert.equal(officeInitial('   إستدامة '), 'إ');
    assert.equal(officeInitial('  '), '');
});
