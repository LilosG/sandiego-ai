import assert from 'node:assert/strict';
import { test } from 'node:test';
import { booking as rules } from '../src/config/booking.ts';
import { busyFromEvents, localToUtc, openStarts } from '../worker/schedule.js';

const at = (y, m, d, h) => localToUtc(y, m, d, h, rules.timeZone);
const local = (ms) => new Intl.DateTimeFormat('en-US', { timeZone: rules.timeZone, weekday: 'short', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }).format(ms);
const hours = (starts, day) => starts.filter((s) => s < now + 7 * 86400e3).filter((s) => new Date(s - 8 * 3600e3).getUTCDate() === day).map((s) => new Date(s - 8 * 3600e3).getUTCHours());
const now = at(2027, 1, 4, 7); // Monday, 7 AM

test('one hour visits start 9 to 5, two hour visits 9 to 4', () => {
  assert.deepEqual(hours(openStarts(now, 60, [], rules), 5), [9, 10, 11, 12, 13, 14, 15, 16, 17]);
  assert.deepEqual(hours(openStarts(now, 120, [], rules), 5), [9, 10, 11, 12, 13, 14, 15, 16]);
});
test('four hours of notice, to the minute', () => {
  assert.equal(hours(openStarts(now, 60, [], rules), 4)[0], 11);
  assert.equal(hours(openStarts(now + 60e3, 60, [], rules), 4)[0], 12);
});
test('closed on Sunday, open on Saturday', () => {
  const starts = openStarts(now, 60, [], rules);
  assert.equal(starts.some((s) => local(s).includes('Sun')), false);
  assert.equal(starts.some((s) => local(s).includes('Sat')), true);
});
test('closed on Christmas Day, open the day before, bookable 60 days out', () => {
  const start = at(2026, 12, 21, 7);
  const starts = openStarts(start, 60, [], rules);
  const dates = new Set(starts.map((s) => new Intl.DateTimeFormat('en-CA', { timeZone: rules.timeZone }).format(s)));
  assert.equal(dates.has('2026-12-24'), true);
  assert.equal(dates.has('2026-12-25'), false);
  assert.equal(dates.has('2027-02-19'), true);
  assert.equal(dates.has('2027-02-20'), false);
});
test('a booked visit keeps an hour clear on both sides', () => {
  const visit = [{ start: at(2027, 1, 5, 12), end: at(2027, 1, 5, 13), visit: true }];
  assert.deepEqual(hours(openStarts(now, 60, visit, rules), 5), [9, 10, 14, 15, 16, 17]);
  assert.deepEqual(hours(openStarts(now, 120, visit, rules), 5), [9, 14, 15, 16]);
});
test('other calendar events block only their own time', () => {
  const call = [{ start: at(2027, 1, 5, 12), end: at(2027, 1, 5, 12) + 30 * 60e3, visit: false }];
  assert.deepEqual(hours(openStarts(now, 60, call, rules), 5), [9, 10, 11, 13, 14, 15, 16, 17]);
});
test('free, declined, and cancelled events do not block, all-day busy events do', () => {
  const time = { start: { dateTime: '2027-01-05T18:00:00Z' }, end: { dateTime: '2027-01-05T19:00:00Z' } };
  const busy = busyFromEvents([
    { ...time, id: 'a', transparency: 'transparent' },
    { ...time, id: 'b', attendees: [{ self: true, responseStatus: 'declined' }] },
    { ...time, id: 'c', status: 'cancelled' },
    { id: 'd', start: { date: '2027-01-06' }, end: { date: '2027-01-07' } },
    { ...time, id: 'e', extendedProperties: { private: { source: 'sandiego-ai' } } },
  ], rules.timeZone);
  assert.deepEqual(busy.map((b) => [b.id, b.visit]), [['d', false], ['e', true]]);
  assert.equal(hours(openStarts(now, 60, busy, rules), 6).length, 0);
});
test('opening time stays 9 AM across both clock changes', () => {
  for (const [y, m, d] of [[2027, 3, 12], [2027, 11, 5]]) {
    const starts = openStarts(at(y, m, d, 1), 60, [], rules);
    const firstPerDay = new Map(starts.map((s) => [new Intl.DateTimeFormat('en-US', { timeZone: rules.timeZone, dateStyle: 'short' }).format(s), 0]));
    for (const s of starts.toReversed()) firstPerDay.set(new Intl.DateTimeFormat('en-US', { timeZone: rules.timeZone, dateStyle: 'short' }).format(s), s);
    for (const s of firstPerDay.values()) assert.match(local(s), /09$/);
  }
});
