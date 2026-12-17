/**
 * Square card-on-file client.
 * Card numbers never reach this Worker: the browser tokenizes with Square's
 * Web Payments SDK, and this module only handles Square IDs and tokens.
 */
import { booking as rules } from '../src/config/booking.ts';

const VERSION = '2026-11-18';
const BASE = {
  production: 'https://connect.squareup.com',
  sandbox: 'https://connect.squareupsandbox.com',
};

export class SquareError extends Error {
  constructor(message, { status = 502, code = 'square' } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function squareConfig(env = {}) {
  const environment = ['production', 'sandbox'].includes(env.SQUARE_ENVIRONMENT)
    ? env.SQUARE_ENVIRONMENT
    : rules.payment.square.environment;
  const defaults = rules.payment.square[environment];
  return {
    environment,
    applicationId: env.SQUARE_APPLICATION_ID || defaults.applicationId,
    locationId: env.SQUARE_LOCATION_ID || defaults.locationId,
    sdkUrl: defaults.sdkUrl,
    // The token itself is never returned by publicConfig.
    ready: Boolean(env.SQUARE_ACCESS_TOKEN && (env.SQUARE_APPLICATION_ID || defaults.applicationId) && (env.SQUARE_LOCATION_ID || defaults.locationId)),
  };
}

const safeMessage = (data, status) => {
  const error = data?.errors?.[0];
  if (error?.code === 'CARD_DECLINED' || error?.category === 'PAYMENT_METHOD_ERROR') {
    return 'Square could not save or charge that card. Please check the card and try again, or call or text us.';
  }
  if (status === 401 || status === 403) return 'Card hold is not connected correctly. Please call or text us to book.';
  return 'Square could not complete that card step. Please try again, or call or text us.';
};

export class Square {
  #env;
  config;

  constructor(env = {}) {
    this.#env = env;
    this.config = squareConfig(env);
  }

  get ready() { return this.config.ready; }

  /** Safe for the browser. Never includes the access token. */
  publicConfig() {
    const { environment, applicationId, locationId, sdkUrl, ready } = this.config;
    return { enabled: ready, environment, applicationId, locationId, sdkUrl };
  }

  async #call(path, { method = 'POST', body } = {}) {
    if (!this.ready) throw new SquareError('Card hold is not connected yet.', { status: 503, code: 'payment_offline' });
    let response;
    try {
      response = await fetch(`${BASE[this.config.environment]}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.#env.SQUARE_ACCESS_TOKEN}`,
          'Square-Version': VERSION,
          'Content-Type': 'application/json',
        },
        ...(body && { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new SquareError('Square could not be reached. Please try again, or call or text us.', { code: 'square_unreachable' });
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const code = data?.errors?.[0]?.code ?? 'square';
      console.error('Square API error:', response.status, code, data?.errors?.[0]?.field ?? '');
      throw new SquareError(safeMessage(data, response.status), { status: response.status >= 500 ? 502 : 422, code });
    }
    return data;
  }

  async createCustomer({ bookingId, name, email, phone }) {
    const [givenName, ...rest] = name.split(/\s+/);
    const data = await this.#call('/v2/customers', {
      body: {
        idempotency_key: `sdai-customer-${bookingId}`,
        given_name: givenName,
        ...(rest.length && { family_name: rest.join(' ') }),
        email_address: email,
        phone_number: phone,
        reference_id: bookingId,
        note: 'San Diego AI booking card hold',
      },
    });
    if (!data.customer?.id) throw new SquareError('Square did not return a customer record.');
    return data.customer;
  }

  async createCard({ bookingId, customerId, sourceId, name, postalCode }) {
    const data = await this.#call('/v2/cards', {
      body: {
        idempotency_key: `sdai-card-${bookingId}`,
        source_id: sourceId,
        card: {
          customer_id: customerId,
          cardholder_name: name,
          reference_id: bookingId,
          ...(postalCode && { billing_address: { postal_code: postalCode, country: 'US' } }),
        },
      },
    });
    if (!data.card?.id) throw new SquareError('Square did not return a saved card.');
    return data.card;
  }

  async createPayment({ bookingId, customerId, cardId, amountCents, note, email, idempotencyKey }) {
    const data = await this.#call('/v2/payments', {
      body: {
        idempotency_key: idempotencyKey,
        source_id: cardId,
        customer_id: customerId,
        location_id: this.config.locationId,
        amount_money: { amount: amountCents, currency: 'USD' },
        autocomplete: true,
        buyer_email_address: email,
        reference_id: bookingId,
        note,
        // Later charges are seller-initiated under the consent captured at booking.
        customer_details: { customer_initiated: false, seller_keyed_in: false },
      },
    });
    if (!data.payment?.id) throw new SquareError('Square did not return a payment.');
    return data.payment;
  }

  async disableCard(cardId) {
    if (!cardId || !this.ready) return false;
    await this.#call(`/v2/cards/${encodeURIComponent(cardId)}/disable`, { body: {} });
    return true;
  }
}
