/**
 * Booking handler for POST /api/book, called by worker/index.js.
 * Forwards booking requests as JSON to BOOKING_WEBHOOK_URL (set it in
 * the Worker's Settings > Variables and Secrets). Until then it answers 503 and
 * the page offers an email fallback, so no request is silently lost.
 */
const FIELDS = ['need', 'where', 'name', 'email', 'phone', 'business', 'notes'];
const REQUIRED = ['need', 'where', 'name', 'email'];

export async function onRequestPost({ request, env }) {
  const wantsJson = request.headers.get('Accept')?.includes('application/json');
  const reply = (status, ok, message) =>
    wantsJson
      ? Response.json({ ok, message }, { status })
      : new Response(`${message}\n\nUse your browser's back button to return.`, {
          status,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, false, 'Could not read the form.');
  }
  // Honeypot: real visitors never see this field.
  if (form.get('website')) return reply(400, false, 'Request rejected.');

  const booking = Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) ?? '').trim().slice(0, 2000)]));
  if (REQUIRED.some((f) => !booking[f]) || !/^\S+@\S+\.\S+$/.test(booking.email)) {
    return reply(422, false, 'Please fill in what you need, where, your name, and a valid email.');
  }
  if (!env.BOOKING_WEBHOOK_URL) return reply(503, false, 'Online booking is not connected yet. Please email us.');

  try {
    const res = await fetch(env.BOOKING_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...booking, submittedAt: new Date().toISOString() }),
    });
    if (!res.ok) throw new Error(`Webhook returned ${res.status}`);
  } catch (error) {
    console.error('Booking delivery failed:', error.message);
    return reply(502, false, 'We could not deliver your request. Please email us.');
  }
  return reply(200, true, 'Request received. We will reply to confirm a time.');
}
