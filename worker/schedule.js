/** Pure scheduling rules. No network or storage, so they can be tested directly. */
const MINUTE = 60_000;

const parts = (ms, timeZone) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    }).formatToParts(ms).filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]),
  );

/** Local wall-clock time to a UTC timestamp, correct across daylight saving changes. */
export function localToUtc(year, month, day, hour, timeZone) {
  const wanted = Date.UTC(year, month - 1, day, hour);
  const offset = (ms) => {
    const p = parts(ms, timeZone);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms;
  };
  const guess = wanted - offset(wanted);
  return wanted - offset(guess);
}

/** Every start time the rules allow, before looking at the calendar. */
export function candidateStarts(now, minutes, rules) {
  const { timeZone, days, closedDates, openHour, closeHour, noticeHours, daysAhead } = rules;
  const earliest = now + noticeHours * 60 * MINUTE;
  const today = parts(now, timeZone);
  const starts = [];
  for (let i = 0; i <= daysAhead; i++) {
    const date = new Date(Date.UTC(today.year, today.month - 1, today.day + i));
    if (!days.includes(date.getUTCDay()) || closedDates.includes(date.toISOString().slice(5, 10))) continue;
    for (let hour = openHour; hour + minutes / 60 <= closeHour; hour++) {
      const start = localToUtc(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), hour, timeZone);
      if (start >= earliest) starts.push(start);
    }
  }
  return starts;
}

/** `busy` items are { start, end, visit }. Booked visits also keep the gap clear on both sides. */
export function isFree(start, minutes, busy, rules) {
  const end = start + minutes * MINUTE;
  return busy.every((b) => {
    const gap = b.visit ? rules.gapMinutes * MINUTE : 0;
    return end <= b.start - gap || start >= b.end + gap;
  });
}

export const openStarts = (now, minutes, busy, rules) =>
  candidateStarts(now, minutes, rules).filter((start) => isFree(start, minutes, busy, rules));

/** Google Calendar events to busy periods. Skips events marked Free, cancelled, or declined. */
export function busyFromEvents(events, timeZone) {
  const midnight = (date) => {
    const [y, m, d] = date.split('-').map(Number);
    return localToUtc(y, m, d, 0, timeZone);
  };
  const at = (t) => (t.dateTime ? Date.parse(t.dateTime) : midnight(t.date));
  return events
    .filter((e) => e.status !== 'cancelled' && e.transparency !== 'transparent' && e.start && e.end)
    .filter((e) => !e.attendees?.some((a) => a.self && a.responseStatus === 'declined'))
    .map((e) => ({ id: e.id, start: at(e.start), end: at(e.end), visit: e.extendedProperties?.private?.source === 'sandiego-ai' }));
}
