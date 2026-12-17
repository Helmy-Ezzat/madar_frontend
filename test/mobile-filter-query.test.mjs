import assert from 'node:assert/strict';
import test from 'node:test';
import { applyMobileFilterDraft, updateMobileFilterDraft } from '../lib/mobile-filter-query.ts';

test('draft changes can be composed without changing the applied query or page', () => {
    const original = 'q=accounting&page=3&company=old';
    let draft = updateMobileFilterDraft(original, 'company', 'new', true);
    draft = updateMobileFilterDraft(draft, 'location', 'الدمام', true);
    draft = updateMobileFilterDraft(draft, 'date_posted', '7d');
    assert.equal(new URLSearchParams(draft).get('page'), '3');
    const applied = new URLSearchParams(applyMobileFilterDraft(draft, original));
    assert.deepEqual([...applied], [['q','accounting'], ['page','1'], ['company','new'], ['location','الدمام'], ['date_posted','7d']]);
    assert.equal(new URLSearchParams(original).get('company'), 'old');
});

test('a second value replaces a category, and a selected checkbox can be removed', () => {
    assert.equal(updateMobileFilterDraft('location=one&date_posted=7d', 'location', 'two', true), 'location=two&date_posted=7d');
    assert.equal(updateMobileFilterDraft('location=two&date_posted=7d', 'location', 'two', true), 'date_posted=7d');
    assert.equal(updateMobileFilterDraft('date_posted=7d', 'date_posted', ''), '');
});

test('no-op on first page, but Apply resets a later page', () => {
    assert.equal(applyMobileFilterDraft('company=one', 'company=one'), undefined);
    assert.equal(applyMobileFilterDraft('company=one&page=1', 'company=one&page=1'), undefined);
    assert.equal(applyMobileFilterDraft('company=one&page=4', 'company=one&page=4'), 'company=one&page=1');
});
