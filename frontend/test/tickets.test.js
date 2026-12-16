import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, nextStatus } from '../src/tickets.js';

const example = { title: 'No water on floor two', category: 'Water', location: 'Hostel A', description: 'No running water since this morning.' };
test('validates report fields before requesting the API', () => {
  assert.equal(validate(example), '');
  assert.match(validate({ ...example, title: ' ' }), /title/);
  assert.match(validate({ ...example, category: 'invalid' }), /category/);
  assert.match(validate({ ...example, description: 'short' }), /description/);
});
test('only shows forward status actions', () => {
  assert.equal(nextStatus.Open, 'In Progress');
  assert.equal(nextStatus['In Progress'], 'Resolved');
  assert.equal(nextStatus.Resolved, undefined);
});
