import { test } from 'node:test';
import assert from 'node:assert/strict';
import { telegramSourceLabel } from '../lib/telegram-source-label.ts';

test('labels only the two exact Telegram feeds, independent of case or @ prefix', () => {
    assert.equal(telegramSourceLabel('@trustgroupksa'), 'تراست جروب | نقل خدمات');
    assert.equal(telegramSourceLabel(' @TrustGroupKSA '), 'تراست جروب | نقل خدمات');
    assert.equal(telegramSourceLabel('JobWayEgypt'), 'جوب واي | توظيف طبي');
    for (const source of ['@SaudiaJobsChannel', '@trustgroupksax', '@jobwayegypt2', 'شركة تراست جروب', 'office:trustgroupksa', 'madar:platform', '', null, undefined]) {
        assert.equal(telegramSourceLabel(source), undefined);
    }
});
