import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicJobUrl, shareJob } from '../lib/job-share.ts';

const data = { title: 'مهندس مدني', url: publicJobUrl('example') };

test('share links always use the canonical production route without filters', () => {
    assert.equal(data.url, 'https://madar-jobs.vercel.app/jobs/example');
    assert.equal(publicJobUrl('job?id=one#two'), 'https://madar-jobs.vercel.app/jobs/job%3Fid%3Done%23two');
});

test('touch-first browsers share the title and link, without copying', async () => {
    let payload;
    const browser = { share: async (value) => { payload = value; } };
    assert.equal(await shareJob(browser, data, true), 'shared');
    assert.deepEqual(payload, data);
});

test('desktop copies the link even when native sharing exists', async () => {
    let copied;
    let shared = false;
    const browser = { share: async () => { shared = true; }, clipboard: { writeText: async (text) => { copied = text; } } };
    assert.equal(await shareJob(browser, data, false), 'copied');
    assert.equal(shared, false);
    assert.equal(copied, data.url);
});

test('unsupported or denied native sharing falls back to copying', async () => {
    for (const shareSupport of [{}, { canShare: () => false, share: async () => assert.fail('native share not available') },
        { canShare: () => true, share: async () => { throw new DOMException('', 'NotAllowedError'); } }]) {
        let copied;
        const browser = { ...shareSupport, clipboard: { writeText: async (text) => { copied = text; } } };
        assert.equal(await shareJob(browser, data, true), 'copied');
        assert.equal(copied, data.url);
    }
});

test('closing native share does not copy or show a fallback', async () => {
    const browser = {
        share: async () => { throw new DOMException('', 'AbortError'); },
        clipboard: { writeText: async () => assert.fail('should not copy after cancelling') },
    };
    assert.equal(await shareJob(browser, data, true), 'cancelled');
});

test('a denied or unavailable clipboard returns the manual fallback', async () => {
    const denied = { clipboard: { writeText: async () => { throw new DOMException('', 'NotAllowedError'); } } };
    assert.equal(await shareJob(denied, data, false), 'manual');
    assert.equal(await shareJob({}, data, true), 'manual');
});
