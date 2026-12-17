import assert from 'node:assert/strict';
import { test } from 'node:test';
import { booking as rules } from '../src/config/booking.ts';
import { bookedAmountCents, cancelCutoff, cardRequired, isLateChange, money, noShowFeeCents } from '../worker/payment-policy.js';
import { localToUtc } from '../worker/schedule.js';
import { Square, squareConfig } from '../worker/square.js';

const at = (y, m, d, h) => localToUtc(y, m, d, h, rules.timeZone);

test('card is required onsite and virtual, not office', () => {
  assert.equal(cardRequired('onsite'), true);
  assert.equal(cardRequired('virtual'), true);
  assert.equal(cardRequired('office'), false);
});

test('booked amounts and fee match approved policy', () => {
  assert.equal(bookedAmountCents(60), 5000);
  assert.equal(bookedAmountCents(120), 9000);
  assert.equal(noShowFeeCents, 2500);
  assert.equal(money(5000), '$50');
  assert.equal(money(7550), '$75.50');
});

test('office and virtual free-cancel cutoff is four hours before', () => {
  const start = at(2027, 1, 5, 13);
  assert.equal(cancelCutoff(start, 'office'), at(2027, 1, 5, 9));
  assert.equal(cancelCutoff(start, 'virtual'), at(2027, 1, 5, 9));
  assert.equal(isLateChange(at(2027, 1, 5, 8), start, 'virtual'), false);
  assert.equal(isLateChange(at(2027, 1, 5, 9), start, 'virtual'), true);
});

test('onsite free-cancel cutoff is 6 PM Pacific the day before', () => {
  const start = at(2027, 1, 5, 9);
  assert.equal(cancelCutoff(start, 'onsite'), at(2027, 1, 4, 18));
  assert.equal(isLateChange(at(2027, 1, 4, 17), start, 'onsite'), false);
  assert.equal(isLateChange(at(2027, 1, 4, 18), start, 'onsite'), true);
});

test('onsite cutoff stays 6 PM Pacific across daylight saving change', () => {
  // Monday after spring forward in 2027.
  const start = at(2027, 3, 15, 9);
  assert.equal(cancelCutoff(start, 'onsite'), at(2027, 3, 14, 18));
});

test('Square config fails closed without token and never exposes it publicly', () => {
  const missing = new Square({});
  assert.equal(missing.ready, false);
  assert.equal(missing.publicConfig().enabled, false);
  assert.equal('accessToken' in missing.publicConfig(), false);

  const sandbox = squareConfig({
    SQUARE_ENVIRONMENT: 'sandbox',
    SQUARE_ACCESS_TOKEN: 'test-token',
    SQUARE_LOCATION_ID: 'sandbox-location',
  });
  assert.equal(sandbox.ready, true);
  assert.equal(sandbox.applicationId, 'sandbox-sq0idb-2WVJO1iJpfAaShBfKjjtUA');
  assert.equal(sandbox.sdkUrl, 'https://sandbox.web.squarecdn.com/v1/square.js');
});
