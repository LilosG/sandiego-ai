/** Pure card-hold policy helpers, shared by the Worker and tests. */
import { booking as rules } from '../src/config/booking.ts';
import { localToUtc } from './schedule.js';

const MINUTE = 60_000;
const { payment } = rules;

export const cardRequired = (place) => payment.cardPlaces.includes(place);
export const bookedAmountCents = (minutes) => payment.amountsCents[minutes] ?? null;
export const noShowFeeCents = payment.noShowFeeCents;
export const policyVersion = payment.policyVersion;

const localParts = (ms) => Object.fromEntries(
  new Intl.DateTimeFormat('en-US', {
    timeZone: rules.timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(ms).filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]),
);

/**
 * Last moment a confirmed visit can be moved or cancelled without the fee.
 * Office and virtual: 4 hours before. Onsite: 6 PM Pacific the day before.
 */
export function cancelCutoff(start, place) {
  if (place !== 'onsite') return start - payment.freeCancelHours * 60 * MINUTE;
  const { year, month, day } = localParts(start);
  const previous = new Date(Date.UTC(year, month - 1, day - 1));
  return localToUtc(
    previous.getUTCFullYear(), previous.getUTCMonth() + 1, previous.getUTCDate(),
    payment.onsiteCancelHour, rules.timeZone,
  );
}

export const isLateChange = (now, start, place) => now >= cancelCutoff(start, place);

export function cutoffText(place) {
  return place === 'onsite'
    ? 'Free move or cancel until 6 PM Pacific the day before.'
    : `Free move or cancel until ${payment.freeCancelHours} hours before the visit.`;
}

export const money = (cents) => `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
