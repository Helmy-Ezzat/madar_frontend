import assert from 'node:assert/strict';
import test from 'node:test';
import { cropSize } from '../lib/profile-image-size.ts';

test('largest inscribed avatar crop is square on both orientations', () => {
    assert.deepEqual(cropSize(1600, 1200, 1), { width: 1200, height: 1200 });
    assert.deepEqual(cropSize(900, 1500, 1), { width: 900, height: 900 });
});

test('cover crop keeps 8:3 without stretching or reading outside the source', () => {
    assert.deepEqual(cropSize(1600, 1200, 8 / 3), { width: 1600, height: 600 });
    assert.deepEqual(cropSize(1800, 450, 8 / 3), { width: 1200, height: 450 });
});
