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
import { Square, SquareError } from './square.js';
import { bookedAmountCents, cancelCutoff, cardRequired, cutoffText, isLateChange, money, noShowFeeCents, policyVersion } from './payment-policy.js';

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
    this.square = new Square(env);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, ip_hash TEXT NOT NULL, status TEXT NOT NULL,
      start INTEGER NOT NULL, minutes INTEGER NOT NULL, need TEXT NOT NULL, place TEXT NOT NULL, address TEXT NOT NULL,
      name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, notes TEXT NOT NULL,
      meet TEXT NOT NULL DEFAULT '', moves INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL)`);
    // Additive card-hold columns. Existing bookings keep working with defaults.
    const columns = new Set(this.sql.exec(`PRAGMA table_info(bookings)`).toArray().map((c) => c.name));
    const additions = {
      admin_token_hash: "TEXT NOT NULL DEFAULT ''",
      square_customer_id: "TEXT NOT NULL DEFAULT ''",
      square_card_id: "TEXT NOT NULL DEFAULT ''",
      card_brand: "TEXT NOT NULL DEFAULT ''",
      card_last4: "TEXT NOT NULL DEFAULT ''",
      card_consent_at: 'INTEGER NOT NULL DEFAULT 0',
      policy_version: "TEXT NOT NULL DEFAULT ''",
      booked_amount_cents: 'INTEGER NOT NULL DEFAULT 0',
      payment_status: "TEXT NOT NULL DEFAULT 'none'",
      payment_id: "TEXT NOT NULL DEFAULT ''",
      payment_amount_cents: 'INTEGER NOT NULL DEFAULT 0',
      payment_attempts: 'INTEGER NOT NULL DEFAULT 0',
      payment_updated: 'INTEGER NOT NULL DEFAULT 0',
      no_show_status: "TEXT NOT NULL DEFAULT 'none'",
      no_show_payment_id: "TEXT NOT NULL DEFAULT ''",
      no_show_amount_cents: 'INTEGER NOT NULL DEFAULT 0',
      no_show_attempts: 'INTEGER NOT NULL DEFAULT 0',
      no_show_updated: 'INTEGER NOT NULL DEFAULT 0',
      card_disabled_at: 'INTEGER NOT NULL DEFAULT 0',
      payment_note: "TEXT NOT NULL DEFAULT ''",
    };
    for (const [name, type] of Object.entries(additions)) {
      if (!columns.has(name)) this.sql.exec(`ALTER TABLE bookings ADD COLUMN ${name} ${type}`);
    }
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

  paymentConfig() {
    return done({ payment: this.square.publicConfig(), policyVersion });
  }

  async hold(input, ip) {
    if (!this.google.ready) return fail(503, 'Online booking is not connected yet.', 'offline');
    const needsCard = cardRequired(input.place);
    if (needsCard && !this.square.ready) {
      return fail(503, `Card hold for onsite and virtual visits is not connected yet. Please call or text ${contact.phone} to book, or choose the San Diego office.`, 'payment_offline');
    }
    if (needsCard && (!input.squareToken || !input.cardConsent || input.policyVersion !== policyVersion)) {
      return fail(422, 'Please add a card and agree to the card-hold terms for onsite and virtual visits.', 'card_required');
    }
    const ipHash = await hash(`${ip}|sandiego-ai`);
    const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
    const tokenHash = await hash(token);
    const adminToken = needsCard
      ? Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('')
      : '';
    const adminTokenHash = adminToken ? await hash(adminToken) : '';
    const id = crypto.randomUUID().replace(/-/g, '');
    const busy = await this.#busy();

    const checkSlot = () => {
      const now = Date.now();
      const recent = this.sql.exec(`SELECT COUNT(*) AS n FROM bookings WHERE created > ? AND (ip_hash = ? OR email = ?)`, now - 60 * MINUTE, ipHash, input.email).one().n;
      if (recent >= 4) return fail(429, 'Too many requests. Please call or text us instead.', 'limit');
      if (!openStarts(now, input.minutes, busy(), rules).includes(input.start)) return fail(409, 'That time was just taken. Please pick another.', 'taken');
      return null;
    };

    // Check before touching Square, then recheck after Square because that call takes time.
    const early = checkSlot();
    if (early) return early;

    let customer = null;
    let card = null;
    if (needsCard) {
      try {
        customer = await this.square.createCustomer({ bookingId: id, name: input.name, email: input.email, phone: input.phone });
        card = await this.square.createCard({
          bookingId: id, customerId: customer.id, sourceId: input.squareToken,
          name: input.name,
        });
      } catch (error) {
        if (error instanceof SquareError) return fail(error.status, error.message, error.code);
        throw error;
      }
    }

    const late = checkSlot();
    if (late) {
      await this.#disableCardQuietly(card?.id);
      return late;
    }

    const now = Date.now();
    this.sql.exec(
      `INSERT INTO bookings (
        id, token_hash, admin_token_hash, ip_hash, status, start, minutes, need, place, address, name, email, phone, notes,
        square_customer_id, square_card_id, card_brand, card_last4, card_consent_at, policy_version,
        booked_amount_cents, payment_status, created, updated)
       VALUES (?, ?, ?, ?, 'held', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, tokenHash, adminTokenHash, ipHash, input.start, input.minutes, input.need, input.place, input.address,
      input.name, input.email, input.phone, input.notes,
      customer?.id ?? '', card?.id ?? '', card?.card_brand ?? '', card?.last_4 ?? '',
      needsCard ? now : 0, needsCard ? policyVersion : '',
      bookedAmountCents(input.minutes) ?? 0, needsCard ? 'card_on_file' : 'none', now, now,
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
      await this.#disableCardQuietly(card?.id);
      throw error;
    }
    await this.#tellOwner(row, 'New request, not confirmed yet', 'They’ve been sent a confirmation link. If they don’t use it, the time opens up again and you may want to follow up.', adminToken);
    await this.#schedule();
    return done({ start: row.start, minutes: row.minutes, cardOnFile: needsCard });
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
    if (row.square_card_id && row.card_disabled_at) return fail(409, `That card hold has expired. Please book a new time or call or text ${contact.phone}.`, 'card_expired');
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
    if (isLateChange(Date.now(), live.start, live.place)) {
      return fail(409, `Online moves close ${live.place === 'onsite' ? 'at 6 PM Pacific the day before' : '4 hours before the visit'}. Please call or text ${contact.phone} and we’ll help.`, 'late_change');
    }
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
    const live = row.status === 'confirmed' ? await this.#sync(row) : row;
    if (live.status === 'cancelled') return done({ visit: this.#public(live) });

    const late = live.status === 'confirmed' && isLateChange(Date.now(), live.start, live.place);
    let fee = null;
    if (late && live.square_card_id && live.payment_status !== 'charged' && live.no_show_status !== 'charged') {
      fee = await this.#chargeNoShow(live, 'Late cancellation fee');
    }

    if (live.status === 'confirmed') await this.google.deleteEvent(row.id);
    this.sql.exec(`UPDATE bookings SET status = 'cancelled', updated = ? WHERE id = ?`, Date.now(), row.id);
    let saved = this.#row(row.id);
    if (!fee || fee.ok) saved = await this.#disableCardFor(saved);
    if (live.status === 'confirmed') {
      const feeLine = fee?.ok
        ? ` Because this was inside the free-cancel window, the ${money(noShowFeeCents)} late-cancel fee was charged to your card on file.`
        : fee
          ? ` Because this was inside the free-cancel window, the ${money(noShowFeeCents)} late-cancel fee applies. We could not charge the card on file, so please call or text ${contact.phone}.`
          : '';
      await this.#tryMail(saved, {
        subject: 'Your visit is cancelled', heading: 'Your visit is cancelled',
        intro: `Hi ${saved.name}, we’ve taken this visit off the calendar.${feeLine}`,
        action: { label: 'Book another time', href: `${site.url}${site.booking.href}` },
      });
    }
    await this.#tellOwner(
      saved, 'Visit cancelled',
      fee?.ok ? `Late cancel. ${money(noShowFeeCents)} fee charged. The time is open again.`
        : fee ? `Late cancel. ${money(noShowFeeCents)} fee could not be charged. Follow up with the customer. The time is open again.`
        : 'The time is open again.',
    );
    return done({ visit: this.#public(saved), fee: fee ? { charged: fee.ok, amountCents: noShowFeeCents } : null });
  }

  /** Admin view and payment actions. Admin token is separate from the customer token and hashed at rest. */
  async adminView(token) {
    const row = await this.#findAdmin(token);
    if (!row) return fail(404, 'We can’t find that booking. The admin link may be incomplete.', 'missing');
    const live = row.status === 'confirmed' ? await this.#sync(row) : row;
    return done({ booking: this.#adminPublic(live) });
  }

  async adminAction(token, action, amountCents) {
    const row = await this.#findAdmin(token);
    if (!row) return fail(404, 'We can’t find that booking. The admin link may be incomplete.', 'missing');
    if (!row.square_card_id) return fail(409, 'This booking has no card on file.', 'no_card');
    let result;
    if (action === 'charge_session') result = await this.#chargeSession(row, row.booked_amount_cents, 'San Diego AI session');
    else if (action === 'charge_adjusted') {
      if (!Number.isInteger(amountCents) || amountCents < 100 || amountCents > 100_000) return fail(422, 'Enter an adjusted amount between $1 and $1,000.', 'amount');
      result = await this.#chargeSession(row, amountCents, 'San Diego AI session, adjusted amount approved by customer');
    } else if (action === 'charge_no_show') result = await this.#chargeNoShow(row, 'No-show fee');
    else if (action === 'no_charge') result = await this.#markNoCharge(row);
    else return fail(400, 'Unknown admin action.', 'action');
    const saved = this.#row(row.id);
    return result.ok
      ? done({ booking: this.#adminPublic(saved), message: result.message })
      : fail(result.status ?? 422, result.message, result.code ?? 'payment');
  }

  async #chargeSession(row, amountCents, note) {
    if (row.payment_status === 'charged') return { ok: true, message: 'Session already charged. No second charge was made.' };
    if (row.payment_status === 'no_charge') return { ok: false, status: 409, code: 'resolved', message: 'This session was marked no charge under the guarantee.' };
    if (row.status === 'cancelled' || row.no_show_status === 'charged') return { ok: false, status: 409, code: 'resolved', message: 'This booking was cancelled or resolved with a fee, so no session charge was made.' };
    if (Date.now() < row.start) return { ok: false, status: 409, code: 'early', message: 'Session charges unlock at the visit start time. Nothing was charged.' };
    const claim = this.#claimPayment(row, 'payment', amountCents);
    if (!claim.ok) return claim;
    try {
      const payment = await this.square.createPayment({
        bookingId: row.id, customerId: row.square_customer_id, cardId: row.square_card_id,
        amountCents, note, email: row.email,
        idempotencyKey: `sdai-session-${row.id}-${claim.attempt}`,
      });
      this.sql.exec(
        `UPDATE bookings SET payment_status = 'charged', payment_id = ?, payment_amount_cents = ?, payment_updated = ?, payment_note = ?, updated = ? WHERE id = ?`,
        payment.id, amountCents, Date.now(), note, Date.now(), row.id,
      );
      await this.#disableCardFor(this.#row(row.id));
      return { ok: true, message: `Charged ${money(amountCents)} to the card on file.` };
    } catch (error) {
      const message = error instanceof SquareError ? error.message : 'Square could not charge that card.';
      this.sql.exec(`UPDATE bookings SET payment_status = 'failed', payment_updated = ?, payment_note = ?, updated = ? WHERE id = ?`, Date.now(), message, Date.now(), row.id);
      return { ok: false, status: 422, code: 'charge_failed', message };
    }
  }

  async #chargeNoShow(row, label) {
    const current = this.#row(row.id);
    if (current.no_show_status === 'charged') return { ok: true, message: 'No-show fee already charged. No second charge was made.' };
    if (current.payment_status === 'charged') return { ok: false, status: 409, code: 'resolved', message: 'Session was already charged, so no no-show fee was added.' };
    if (!current.square_card_id) return { ok: false, status: 409, code: 'no_card', message: 'No card on file for the fee.' };
    if (Date.now() < current.start && current.status !== 'cancelled') return { ok: false, status: 409, code: 'early', message: 'No-show fee unlocks at the visit start time, or after a late cancellation.' };
    const claim = this.#claimPayment(current, 'no_show', noShowFeeCents);
    if (!claim.ok) return claim;
    try {
      const payment = await this.square.createPayment({
        bookingId: row.id, customerId: current.square_customer_id, cardId: current.square_card_id,
        amountCents: noShowFeeCents, note: `San Diego AI ${label.toLowerCase()}`, email: current.email,
        idempotencyKey: `sdai-noshow-${row.id}-${claim.attempt}`,
      });
      this.sql.exec(
        `UPDATE bookings SET no_show_status = 'charged', no_show_payment_id = ?, no_show_amount_cents = ?, no_show_updated = ?, updated = ? WHERE id = ?`,
        payment.id, noShowFeeCents, Date.now(), Date.now(), row.id,
      );
      if (current.status === 'cancelled') await this.#disableCardFor(this.#row(row.id));
      return { ok: true, message: `Charged the ${money(noShowFeeCents)} fee to the card on file.` };
    } catch (error) {
      const message = error instanceof SquareError ? error.message : 'Square could not charge that card.';
      this.sql.exec(`UPDATE bookings SET no_show_status = 'failed', no_show_updated = ?, payment_note = ?, updated = ? WHERE id = ?`, Date.now(), message, Date.now(), row.id);
      return { ok: false, status: 422, code: 'charge_failed', message };
    }
  }

  async #markNoCharge(row) {
    if (row.payment_status === 'charged') return { ok: false, status: 409, code: 'resolved', message: 'Session was already charged. Refund it in Square if the guarantee applies.' };
    if (row.payment_status === 'charging') return { ok: false, status: 409, code: 'charging', message: 'A charge is in progress. Check Square before marking no charge.' };
    this.sql.exec(
      `UPDATE bookings SET payment_status = 'no_charge', payment_amount_cents = 0, payment_updated = ?, payment_note = 'No charge under guarantee', updated = ? WHERE id = ?`,
      Date.now(), Date.now(), row.id,
    );
    await this.#disableCardFor(this.#row(row.id));
    return { ok: true, message: 'Marked no charge under the guarantee. Card on file disabled.' };
  }

  /** Atomic claim so double clicks and retries cannot create two session or fee charges. */
  #claimPayment(row, kind, amountCents) {
    const statusField = kind === 'payment' ? 'payment_status' : 'no_show_status';
    const amountField = kind === 'payment' ? 'payment_amount_cents' : 'no_show_amount_cents';
    const attemptsField = kind === 'payment' ? 'payment_attempts' : 'no_show_attempts';
    const updatedField = kind === 'payment' ? 'payment_updated' : 'no_show_updated';
    const current = this.#row(row.id);
    const status = current[statusField];
    if (status === 'charging') {
      // A crashed request can be retried after 10 minutes with the same attempt and amount,
      // so Square idempotency returns the original payment instead of charging twice.
      if (Date.now() - current[updatedField] < 10 * MINUTE) {
        return { ok: false, status: 409, code: 'charging', message: 'That charge is already in progress. Wait a moment and refresh.' };
      }
      if (current[amountField] !== amountCents) {
        return { ok: false, status: 409, code: 'charging', message: 'A charge with a different amount may be in progress. Check Square first.' };
      }
      this.sql.exec(`UPDATE bookings SET ${updatedField} = ? WHERE id = ?`, Date.now(), row.id);
      return { ok: true, attempt: current[attemptsField] };
    }
    const attempt = current[attemptsField] + 1;
    const claimed = this.sql.exec(
      `UPDATE bookings SET ${statusField} = 'charging', ${amountField} = ?, ${attemptsField} = ?, ${updatedField} = ?, updated = ?
       WHERE id = ? AND ${statusField} IN ('card_on_file', 'none', 'failed') RETURNING id`,
      amountCents, attempt, Date.now(), Date.now(), row.id,
    ).toArray().length > 0;
    return claimed ? { ok: true, attempt } : { ok: false, status: 409, code: 'resolved', message: 'That payment is already resolved.' };
  }

  async #disableCardQuietly(cardId) {
    if (!cardId) return;
    try { await this.square.disableCard(cardId); } catch (error) { console.error('Square disable card failed:', error.message); }
  }

  async #disableCardFor(row) {
    if (!row.square_card_id || row.card_disabled_at) return row;
    if (['failed', 'charging'].includes(row.no_show_status)) return row;
    try {
      if (await this.square.disableCard(row.square_card_id)) {
        this.sql.exec(`UPDATE bookings SET card_disabled_at = ?, updated = ? WHERE id = ?`, Date.now(), Date.now(), row.id);
      }
    } catch (error) {
      console.error('Square disable card failed:', error.message);
    }
    return this.#row(row.id);
  }

  /** Clears out personal details once a booking is no longer needed. */
  async alarm() {
    // Cards are for this booking only. Disable resolved, cancelled, and stale held cards.
    const stale = this.sql.exec(
      `SELECT * FROM bookings WHERE square_card_id != '' AND card_disabled_at = 0 AND (
        payment_status IN ('charged', 'no_charge') OR no_show_status = 'charged' OR
        (status = 'cancelled' AND no_show_status NOT IN ('failed', 'charging')) OR
        (status = 'held' AND created < ?))`,
      Date.now() - 7 * DAY,
    ).toArray();
    for (const row of stale) await this.#disableCardFor(row);
    this.sql.exec(`DELETE FROM bookings WHERE (status = 'confirmed' AND start < ?) OR (status != 'confirmed' AND created < ?)`, Date.now() - KEEP_DAYS * DAY, Date.now() - KEEP_DAYS * DAY);
    if (this.sql.exec(`SELECT COUNT(*) AS n FROM bookings`).one().n > 0) await this.ctx.storage.setAlarm(Date.now() + DAY);
  }
  async #schedule() {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + DAY);
  }

  #row(id) { return this.sql.exec(`SELECT * FROM bookings WHERE id = ?`, id).toArray()[0]; }
  async #find(token) { return this.sql.exec(`SELECT * FROM bookings WHERE token_hash = ?`, await hash(token)).toArray()[0]; }
  async #findAdmin(token) { return this.sql.exec(`SELECT * FROM bookings WHERE admin_token_hash = ? AND admin_token_hash != ''`, await hash(token)).toArray()[0]; }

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
    return {
      status: row.status, start: row.start, minutes: row.minutes, name: row.name,
      where: label(rules.locations, row.place), place: this.#place(row), placeKey: row.place,
      payment: row.square_card_id ? {
        cardOnFile: true, brand: row.card_brand, last4: row.card_last4,
        bookedAmountCents: row.booked_amount_cents, status: row.payment_status,
        noShowStatus: row.no_show_status, cutoff: cancelCutoff(row.start, row.place),
        lateFeeCents: noShowFeeCents, policy: cutoffText(row.place),
      } : { cardOnFile: false, cutoff: cancelCutoff(row.start, row.place), policy: cutoffText(row.place) },
    };
  }
  #adminPublic(row) {
    return {
      id: row.id, status: row.status, start: row.start, minutes: row.minutes,
      need: label(rules.needs, row.need), where: label(rules.locations, row.place), place: this.#place(row),
      name: row.name, email: row.email, phone: row.phone, notes: row.notes,
      card: row.square_card_id ? { brand: row.card_brand, last4: row.card_last4, disabled: Boolean(row.card_disabled_at) } : null,
      bookedAmountCents: row.booked_amount_cents, paymentStatus: row.payment_status,
      paymentId: row.payment_id, paymentAmountCents: row.payment_amount_cents,
      noShowStatus: row.no_show_status, noShowPaymentId: row.no_show_payment_id,
      noShowAmountCents: row.no_show_amount_cents, lateFeeCents: noShowFeeCents,
      cutoff: cancelCutoff(row.start, row.place), policyVersion: row.policy_version,
      consentAt: row.card_consent_at, note: row.payment_note,
    };
  }
  #paymentRows(row) {
    if (!row.square_card_id) {
      return [['Payment', `Pay after the session. ${cutoffText(row.place)}`]];
    }
    return [
      ['Card on file', `${row.card_brand || 'Card'} ending ${row.card_last4}. Nothing charged today.`],
      ['Session charge', `${money(row.booked_amount_cents)} charged manually after the session, unless the guarantee means no charge.`],
      ['Cancel policy', `${cutoffText(row.place)} Late cancel or no-show fee: ${money(noShowFeeCents)}.`],
    ];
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
      rows: [['When', `${when(row.start)} Pacific`], ['Length', length(row.minutes)], ['Where', this.#place(row)], ['For', label(rules.needs, row.need)], ...this.#paymentRows(row)],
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
  async #tellOwner(row, heading, intro, adminToken = '') {
    try {
      await this.google.send(message({
        from: contact.email, fromName: `${site.name} bookings`, to: contact.email, replyTo: row.email, footer,
        subject: `${heading}: ${row.name}, ${when(row.start)}`, heading, intro,
        rows: [['When', `${when(row.start)} Pacific`], ['Length', length(row.minutes)], ['Where', `${label(rules.locations, row.place)}: ${this.#place(row)}`], ['For', label(rules.needs, row.need)], ['Name', row.name], ['Email', row.email], ['Phone', row.phone], ...(row.notes ? [['Notes', row.notes]] : []), ...this.#paymentRows(row)],
        ...(adminToken && {
          action: { label: 'Open payment admin', href: `${site.url}/admin-booking#${adminToken}` },
          outro: 'Keep this admin link private. It charges the card on file, charges the no-show fee, or marks no charge under the guarantee.',
        }),
      }));
    } catch (error) {
      console.error('Owner email failed:', error.message);
    }
  }
}
