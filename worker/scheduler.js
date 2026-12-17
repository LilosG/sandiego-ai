/**
 * One Durable Object owns every booking, so two people can never take the same time.
 * Google Calendar is the source of truth for confirmed visits: move or delete one there and the site follows.
 */
import { DurableObject } from 'cloudflare:workers';
import { booking as rules } from '../src/config/booking';
import { site } from '../src/config/site';
import { Google } from './google.js';
import { ics, message } from './mail.js';
import { busyFromEvents, isFree, openStarts } from './schedule.js';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const KEEP_DAYS = 90;
const { contact } = site;
const office = `${contact.streetAddress}, ${contact.locality}, ${contact.region} ${contact.postalCode}`;
const footer = `${site.name} · ${office} · ${contact.phone} · ${site.url}`;

const when = (ms) => new Intl.DateTimeFormat('en-US', { timeZone: rules.timeZone, weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(ms);
const length = (minutes) => `${minutes / 60} hour${minutes === 60 ? '' : 's'}`;
const label = (list, key) => list.find((x) => x.key === key).label;
const fail = (status, message, code) => ({ status, body: { ok: false, message, code } });
const done = (body) => ({ status: 200, body: { ok: true, ...body } });
const hash = async (value) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), (b) => b.toString(16).padStart(2, '0')).join('');

export class Scheduler extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.google = new Google(env);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, ip_hash TEXT NOT NULL, status TEXT NOT NULL,
      start INTEGER NOT NULL, minutes INTEGER NOT NULL, need TEXT NOT NULL, place TEXT NOT NULL, address TEXT NOT NULL,
      name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, notes TEXT NOT NULL,
      meet TEXT NOT NULL DEFAULT '', moves INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL)`);
  }

  /** Calendar events plus our own active holds. `except` leaves out the visit being moved or confirmed. */
  async #busy(except) {
    const now = Date.now();
    const events = await this.google.events(now - DAY, now + (rules.daysAhead + 2) * DAY);
    return () => {
      const at = Date.now();
      // Recent confirmations are included too, in case Google's list is a moment behind.
      const held = this.sql.exec(
        `SELECT id, start, minutes FROM bookings WHERE (status = 'held' AND created > ?) OR (status = 'confirmed' AND updated > ?)`,
        at - rules.holdMinutes * MINUTE, at - 2 * MINUTE,
      ).toArray().map((r) => ({ id: r.id, start: r.start, end: r.start + r.minutes * MINUTE, visit: true }));
      const ours = new Set(held.map((h) => h.id));
      return [...busyFromEvents(events, rules.timeZone).filter((e) => !ours.has(e.id)), ...held].filter((b) => b.id !== except);
    };
  }

  async availability(token) {
    if (!this.google.ready) return fail(503, 'Online booking is not connected yet.', 'offline');
    const row = token ? await this.#find(token) : null;
    const busy = (await this.#busy(row?.id))();
    return done({ slots: Object.fromEntries(rules.durations.map((m) => [m, openStarts(Date.now(), m, busy, rules)])) });
  }

  async hold(input, ip) {
    if (!this.google.ready) return fail(503, 'Online booking is not connected yet.', 'offline');
    const ipHash = await hash(`${ip}|sandiego-ai`);
    const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
    const tokenHash = await hash(token);
    const busy = await this.#busy();

    // No awaits from here to the insert, so the check and the write happen as one step.
    const now = Date.now();
    const recent = this.sql.exec(`SELECT COUNT(*) AS n FROM bookings WHERE created > ? AND (ip_hash = ? OR email = ?)`, now - 60 * MINUTE, ipHash, input.email).one().n;
    if (recent >= 4) return fail(429, 'Too many requests. Please call or text us instead.', 'limit');
    if (!openStarts(now, input.minutes, busy(), rules).includes(input.start)) return fail(409, 'That time was just taken. Please pick another.', 'taken');
    const id = crypto.randomUUID().replace(/-/g, '');
    this.sql.exec(
      `INSERT INTO bookings (id, token_hash, ip_hash, status, start, minutes, need, place, address, name, email, phone, notes, created, updated)
       VALUES (?, ?, ?, 'held', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, tokenHash, ipHash, input.start, input.minutes, input.need, input.place, input.address, input.name, input.email, input.phone, input.notes, now, now,
    );
    const row = this.#row(id);
    try {
      await this.#mail(row, {
        subject: 'Confirm your visit with San Diego AI',
        heading: 'One tap to confirm your visit',
        intro: `Hi ${row.name}, we’re holding this time for you. Confirm it within ${rules.holdMinutes} minutes to keep it.`,
        action: { label: 'Confirm my visit', href: this.#link(token) },
        outro: 'If you didn’t ask for this, ignore this email and the time will be released.',
      });
    } catch (error) {
      this.sql.exec(`DELETE FROM bookings WHERE id = ?`, id);
      throw error;
    }
    await this.#tellOwner(row, 'New request, not confirmed yet', 'They’ve been sent a confirmation link. If they don’t use it, the time opens up again and you may want to follow up.');
    await this.#schedule();
    return done({ start: row.start, minutes: row.minutes });
  }

  async view(token) {
    const row = await this.#find(token);
    if (!row) return fail(404, 'We can’t find that visit. The link may be incomplete.', 'missing');
    if (row.status === 'held' && row.created <= Date.now() - rules.holdMinutes * MINUTE) return done({ visit: this.#public({ ...row, status: 'expired' }) });
    if (row.status === 'confirmed') {
      const live = await this.#sync(row);
      return done({ visit: this.#public(live) });
    }
    return done({ visit: this.#public(row) });
  }

  async confirm(token) {
    const row = await this.#find(token);
    if (!row) return fail(404, 'We can’t find that visit. The link may be incomplete.', 'missing');
    if (row.status === 'confirmed') return done({ visit: this.#public(row) });
    if (row.status !== 'held') return fail(409, 'This visit was cancelled. Please book a new time.', 'cancelled');
    const free = (await this.#busy(row.id))();
    if (row.start <= Date.now() || !isFree(row.start, row.minutes, free, rules)) return fail(409, 'That time is no longer open. Please pick another.', 'taken');

    // An expired hold can still be confirmed if the time is free, so renew it before calling Google.
    const now = Date.now();
    this.sql.exec(`UPDATE bookings SET created = ?, updated = ? WHERE id = ? AND status = 'held'`, now, now, row.id);
    const event = await this.google.createEvent(this.#event(row));
    const first = this.sql.exec(`UPDATE bookings SET status = 'confirmed', meet = ?, updated = ? WHERE id = ? AND status = 'held' RETURNING id`, event.hangoutLink ?? '', Date.now(), row.id).toArray().length > 0;
    const saved = this.#row(row.id);
    if (saved.status === 'cancelled') {
      // Cancelled in another tab while Google was saving the event.
      await this.google.deleteEvent(row.id);
      return fail(409, 'This visit was cancelled. Please book a new time.', 'cancelled');
    }
    if (first) {
      await this.#tryMail(saved, {
        subject: `Confirmed: ${when(saved.start)}`,
        heading: 'You’re on the calendar',
        intro: `Hi ${saved.name}, your visit is confirmed. A calendar file is attached.`,
        action: { label: 'Change or cancel', href: this.#link(token) },
        outro: this.#bring(saved),
        calendar: true,
      });
      await this.#tellOwner(saved, 'Confirmed visit', 'It’s on your Google Calendar.');
    }
    await this.#schedule();
    return done({ visit: this.#public(saved) });
  }

  async move(token, start) {
    const row = await this.#find(token);
    if (!row) return fail(404, 'We can’t find that visit.', 'missing');
    if (row.status !== 'confirmed') return fail(409, 'Only a confirmed visit can be moved.', 'state');
    const live = await this.#sync(row);
    if (live.status !== 'confirmed') return fail(409, 'This visit was cancelled. Please book a new time.', 'cancelled');
    if (live.start <= Date.now()) return fail(409, 'This visit has already started. Please call or text us.', 'past');
    const free = (await this.#busy(row.id))();
    if (!openStarts(Date.now(), live.minutes, free, rules).includes(start)) return fail(409, 'That time was just taken. Please pick another.', 'taken');

    // Claim the new time first, then put it back if Google refuses.
    this.sql.exec(`UPDATE bookings SET start = ?, moves = moves + 1, updated = ? WHERE id = ?`, start, Date.now(), row.id);
    try {
      await this.google.moveEvent(row.id, { dateTime: new Date(start).toISOString() }, { dateTime: new Date(start + live.minutes * MINUTE).toISOString() });
    } catch (error) {
      this.sql.exec(`UPDATE bookings SET start = ? WHERE id = ?`, live.start, row.id);
      throw error;
    }
    const saved = this.#row(row.id);
    await this.#tryMail(saved, {
      subject: `Moved: ${when(saved.start)}`, heading: 'Your visit has moved', intro: `Hi ${saved.name}, here’s your new time. The attached file updates your calendar.`,
      action: { label: 'Change or cancel', href: this.#link(token) }, outro: this.#bring(saved), calendar: true,
    });
    await this.#tellOwner(saved, 'Visit moved', `It was ${when(live.start)}. Your Google Calendar is updated.`);
    return done({ visit: this.#public(saved) });
  }

  async cancel(token) {
    const row = await this.#find(token);
    if (!row) return fail(404, 'We can’t find that visit.', 'missing');
    if (row.status === 'cancelled') return done({ visit: this.#public(row) });
    if (row.status === 'confirmed') await this.google.deleteEvent(row.id);
    this.sql.exec(`UPDATE bookings SET status = 'cancelled', updated = ? WHERE id = ?`, Date.now(), row.id);
    const saved = this.#row(row.id);
    if (row.status === 'confirmed') {
      await this.#tryMail(saved, {
        subject: 'Your visit is cancelled', heading: 'Your visit is cancelled', intro: `Hi ${saved.name}, we’ve taken this visit off the calendar.`,
        action: { label: 'Book another time', href: `${site.url}${site.booking.href}` },
      });
    }
    await this.#tellOwner(saved, 'Visit cancelled', 'The time is open again.');
    return done({ visit: this.#public(saved) });
  }

  /** Clears out personal details once a booking is no longer needed. */
  async alarm() {
    this.sql.exec(`DELETE FROM bookings WHERE (status = 'confirmed' AND start < ?) OR (status != 'confirmed' AND created < ?)`, Date.now() - KEEP_DAYS * DAY, Date.now() - KEEP_DAYS * DAY);
    if (this.sql.exec(`SELECT COUNT(*) AS n FROM bookings`).one().n > 0) await this.ctx.storage.setAlarm(Date.now() + DAY);
  }
  async #schedule() {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + DAY);
  }

  #row(id) { return this.sql.exec(`SELECT * FROM bookings WHERE id = ?`, id).toArray()[0]; }
  async #find(token) { return this.sql.exec(`SELECT * FROM bookings WHERE token_hash = ?`, await hash(token)).toArray()[0]; }

  /** Picks up changes made directly in Google Calendar. */
  async #sync(row) {
    const event = await this.google.event(row.id);
    if (!event) {
      this.sql.exec(`UPDATE bookings SET status = 'cancelled', updated = ? WHERE id = ?`, Date.now(), row.id);
    } else if (event.start?.dateTime) {
      const start = Date.parse(event.start.dateTime);
      const minutes = Math.round((Date.parse(event.end.dateTime) - start) / MINUTE);
      if (start !== row.start || minutes !== row.minutes) this.sql.exec(`UPDATE bookings SET start = ?, minutes = ? WHERE id = ?`, start, minutes, row.id);
    }
    return this.#row(row.id);
  }

  #place(row) {
    if (row.place === 'onsite') return row.address;
    return row.place === 'office' ? office : row.meet || 'Online. We’ll send the link.';
  }
  #bring(row) {
    if (row.place === 'virtual') return 'Join from the computer where you need help, and have your logins ready.';
    return `Please have ${row.place === 'office' ? 'your laptop' : 'the computers you use'}, your logins, and the phone that gets your security codes.`;
  }
  #link(token) { return `${site.url}/booking#${token}`; }
  #public(row) {
    return { status: row.status, start: row.start, minutes: row.minutes, name: row.name, where: label(rules.locations, row.place), place: this.#place(row) };
  }

  #event(row) {
    return {
      id: row.id,
      summary: `${label(rules.needs, row.need)}: ${row.name}`,
      location: row.place === 'virtual' ? undefined : this.#place(row),
      description: [
        `Where: ${label(rules.locations, row.place)}`,
        `Email: ${row.email}`,
        ...(row.phone ? [`Phone: ${row.phone}`] : []),
        ...(row.notes ? [`Notes: ${row.notes}`] : []),
        'Booked on sandiego-ai.com',
      ].join('\n'),
      start: { dateTime: new Date(row.start).toISOString(), timeZone: rules.timeZone },
      end: { dateTime: new Date(row.start + row.minutes * MINUTE).toISOString(), timeZone: rules.timeZone },
      extendedProperties: { private: { source: 'sandiego-ai' } },
      ...(row.place === 'virtual' && { conferenceData: { createRequest: { requestId: row.id, conferenceSolutionKey: { type: 'hangoutsMeet' } } } }),
    };
  }

  #mail(row, { calendar, ...mail }) {
    return this.google.send(message({
      from: contact.email, fromName: site.name, to: row.email, footer,
      rows: [['When', `${when(row.start)} Pacific`], ['Length', length(row.minutes)], ['Where', this.#place(row)], ['For', label(rules.needs, row.need)]],
      ...(calendar && {
        ics: ics({
          id: row.id, start: row.start, end: row.start + row.minutes * MINUTE, sequence: row.moves,
          summary: `Visit with ${site.name}`, location: this.#place(row), description: `${this.#bring(row)}\nQuestions? ${contact.phone}`,
        }),
      }),
      ...mail,
    }));
  }
  /** Once the calendar is updated, a failed email must not report the booking as failed. */
  async #tryMail(row, mail) {
    try { await this.#mail(row, mail); } catch (error) { console.error('Visitor email failed:', error.message); }
  }
  async #tellOwner(row, heading, intro) {
    try {
      await this.google.send(message({
        from: contact.email, fromName: `${site.name} bookings`, to: contact.email, replyTo: row.email, footer,
        subject: `${heading}: ${row.name}, ${when(row.start)}`, heading, intro,
        rows: [['When', `${when(row.start)} Pacific`], ['Length', length(row.minutes)], ['Where', `${label(rules.locations, row.place)}: ${this.#place(row)}`], ['For', label(rules.needs, row.need)], ['Name', row.name], ['Email', row.email], ...(row.phone ? [['Phone', row.phone]] : []), ...(row.notes ? [['Notes', row.notes]] : [])],
      }));
    } catch (error) {
      console.error('Owner email failed:', error.message);
    }
  }
}
