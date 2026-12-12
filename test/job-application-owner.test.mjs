import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOwnOfficeJob } from '../lib/job-application-owner.ts';

test('the application UI identifies the actual posting office, not any office or the platform', () => {
    assert.equal(isOwnOfficeJob('fixture-office', 'fixture-office'), true);
    assert.equal(isOwnOfficeJob('fixture-office', 'fixture-other'), false);
    assert.equal(isOwnOfficeJob('fixture-office', undefined), false);
    assert.equal(isOwnOfficeJob(undefined, 'fixture-office'), false);
    assert.equal(isOwnOfficeJob('madar', 'madar'), false);
});
