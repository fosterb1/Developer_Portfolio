import test from 'node:test';
import assert from 'node:assert/strict';
import { TOUR_STOPS, getNextStop } from '../client/src/components/portfolioTour.js';

test('guided tour uses only existing named homepage landmarks', () => {
  assert.deepEqual(TOUR_STOPS.map((stop) => stop.id), ['home', 'about', 'experience', 'projects', 'contact']);
  for (const stop of TOUR_STOPS) {
    assert.ok(stop.label && stop.title && stop.description, stop.id);
    assert.ok(stop.description.length < 165, stop.id);
    assert.ok(!/admin|password|sign in/i.test(stop.description), stop.id);
  }
});
test('tour advances and repeats without navigating to another route', () => {
  assert.equal(getNextStop(0), 1);
  assert.equal(getNextStop(3), 4);
  assert.equal(getNextStop(4), 0);
});
