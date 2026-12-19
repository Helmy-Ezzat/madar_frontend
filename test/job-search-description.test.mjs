import assert from 'node:assert/strict';
import test from 'node:test';
import { jobSearchDescription } from '../lib/job-search-description.ts';

test('the role and actual location lead, with a summary from the same ad', () => {
  assert.equal(jobSearchDescription({ title: 'مهندس مشاريع', location: 'الرياض، السعودية', summary: 'خبرة في إدارة\n المشاريع.', ad: 'نص أطول' }),
    'مهندس مشاريع في الرياض، السعودية. خبرة في إدارة المشاريع.');
});

test('blank summaries fall back to the ad, and missing locations are not invented', () => {
  assert.equal(jobSearchDescription({ title: 'شيف فطائر', location: null, summary: '  ', ad: '  يشترط خبرة في المخبوزات.  ' }),
    'شيف فطائر. يشترط خبرة في المخبوزات.');
  assert.equal(jobSearchDescription({ title: 'شيف فطائر', location: null }), 'شيف فطائر');
});

test('a long ad is shortened without losing the opening role and location', () => {
  const title = 'مهندس مشاريع';
  const location = 'الرياض، السعودية';
  const text = jobSearchDescription({ title, location, ad: 'خبرة في إدارة المشاريع والفرق. '.repeat(16) });
  assert.ok(text.length <= 160);
  assert.ok(text.startsWith(`${title} في ${location}. `));
  assert.ok(text.endsWith('…'));
});
