/** Cloudflare Worker entry. Only /api/* reaches this script; every other route is served from ./dist. */
import { booking as rules } from '../src/config/booking';
import { site } from '../src/config/site';
export { Scheduler } from './scheduler.js';

const reply = ({ status, body }) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const bad = (message, status = 422) => ({ status, body: { ok: false, message } });
const clean = (value, max) => String(value ?? '').replace(/\0/g, '').trim().slice(0, max);
const isToken = (value) => /^[0-9a-f]{64}$/.test(value ?? '');
const hasKey = (list, key) => list.some((x) => x.key === key);

function parseHold(data) {
  const input = {
    need: clean(data.need, 20), place: clean(data.place, 20), minutes: Number(data.minutes), start: Number(data.start),
    name: clean(data.name, 120).replace(/\s+/g, ' '), email: clean(data.email, 160).toLowerCase(), phone: clean(data.phone, 40),
    address: clean(data.address, 240), notes: clean(data.notes, 2000),
    squareToken: clean(data.squareToken, 16384), postalCode: clean(data.postalCode, 12),
    cardConsent: data.cardConsent === true, policyVersion: clean(data.policyVersion, 40),
  };
  if (!hasKey(rules.needs, input.need)) return 'Please choose what you need.';
  if (!hasKey(rules.locations, input.place)) return 'Please choose where to meet.';
  if (!rules.durations.includes(input.minutes) || !Number.isInteger(input.start)) return 'Please choose a time.';
  if (!input.name) return 'Please add your name.';
  if (!/^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\]{2,}$/.test(input.email)) return 'Please add a valid email address.';
  if (input.phone.replace(/\D/g, '').length < 7) return 'Please add a phone number we can call or text.';
  if (input.place === 'onsite' && !input.address) return 'Please add the address we should come to.';
  return input;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const scheduler = env.SCHEDULER.getByName('main');
    try {
      if (url.pathname === '/api/availability' && request.method === 'GET') return reply(await scheduler.availability());
      if (url.pathname === '/api/payment-config' && request.method === 'GET') return reply(await scheduler.paymentConfig());
      if (!['/api/book', '/api/visit', '/api/admin-booking'].includes(url.pathname)) return reply(bad('Not found.', 404));
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return reply(bad('Request rejected.', 403));
      const data = await request.json().catch(() => null);
      if (!data || typeof data !== 'object') return reply(bad('Could not read the request.', 400));

      if (url.pathname === '/api/book') {
        // Honeypot: real visitors never see this field.
        if (data.website) return reply(bad('Request rejected.', 400));
        const input = parseHold(data);
        return reply(typeof input === 'string' ? bad(input) : await scheduler.hold(input, request.headers.get('CF-Connecting-IP') ?? ''));
      }

      if (!isToken(data.token)) return reply(bad('That link is incomplete. Please open it from your email again.', 404));
      if (url.pathname === '/api/admin-booking') {
        if (data.action === 'view') return reply(await scheduler.adminView(data.token));
        return reply(await scheduler.adminAction(data.token, clean(data.action, 40), Number(data.amountCents)));
      }
      switch (data.action) {
        case 'view': return reply(await scheduler.view(data.token));
        case 'confirm': return reply(await scheduler.confirm(data.token));
        case 'cancel': return reply(await scheduler.cancel(data.token));
        case 'times': return reply(await scheduler.availability(data.token));
        case 'move': return reply(Number.isInteger(data.start) ? await scheduler.move(data.token, data.start) : bad('Please choose a time.'));
        default: return reply(bad('Unknown action.', 400));
      }
    } catch (error) {
      console.error('Booking error:', error.message);
      return reply({ status: 502, body: { ok: false, code: 'offline', message: `We couldn’t complete that booking step. Please call or text ${site.contact.phone}.` } });
    }
  },
};
