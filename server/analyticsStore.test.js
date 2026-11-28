const test = require('node:test');
const assert = require('node:assert/strict');
const { validateEvent } = require('./analyticsValidation');

const valid = {
  sessionId: '12345678-1234-4234-a234-123456789abc',
  path: '/project/42',
  source: 'github.com',
  device: 'desktop',
};

test('accepts limited anonymous page-view fields', () => {
  assert.deepEqual(validateEvent(valid), valid);
  assert.ok(validateEvent({ ...valid, path: '/' }));
});

test('rejects admin pages, arbitrary URLs and invalid device values', () => {
  assert.equal(validateEvent({ ...valid, path: '/admin' }), null);
  assert.equal(validateEvent({ ...valid, path: '/project/42?secret=abc' }), null);
  assert.equal(validateEvent({ ...valid, path: 'https://example.com/' }), null);
  assert.equal(validateEvent({ ...valid, device: 'my device' }), null);
});

test('rejects identifying and excessive referrer strings', () => {
  assert.equal(validateEvent({ ...valid, source: 'https://example.com/?email=user@example.com' }), null);
  assert.equal(validateEvent({ ...valid, source: 'a'.repeat(121) }), null);
  assert.equal(validateEvent({ ...valid, sessionId: 'user@example.com' }), null);
});

test('rejects invalid shapes, injection-like paths and missing fields', () => {
  assert.equal(validateEvent(null), null);
  assert.equal(validateEvent([]), null);
  assert.equal(validateEvent({ ...valid, path: '/admin/login' }), null);
  assert.equal(validateEvent({ ...valid, path: '/project/1/../../admin' }), null);
  assert.equal(validateEvent({ ...valid, path: '/project/abc' }), null);
  assert.equal(validateEvent({ ...valid, source: '' }), null);
  assert.equal(validateEvent({ ...valid, device: null }), null);
});
