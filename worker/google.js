/** Google Calendar and Gmail, using one account's own OAuth grant (see scripts/google-setup.mjs). */
export class GoogleError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
const CALENDAR = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const b64url = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export class Google {
  #env; #token = ''; #expires = 0;
  constructor(env) { this.#env = env; }

  get ready() {
    return Boolean(this.#env.GOOGLE_CLIENT_ID && this.#env.GOOGLE_CLIENT_SECRET && this.#env.GOOGLE_REFRESH_TOKEN);
  }

  async #access() {
    if (this.#token && Date.now() < this.#expires) return this.#token;
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        client_id: this.#env.GOOGLE_CLIENT_ID,
        client_secret: this.#env.GOOGLE_CLIENT_SECRET,
        refresh_token: this.#env.GOOGLE_REFRESH_TOKEN,
        grant_type: 'refresh_token',
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new GoogleError(`Google sign-in failed: ${data.error ?? res.status}`, res.status);
    this.#token = data.access_token;
    this.#expires = Date.now() + (data.expires_in - 120) * 1000;
    return this.#token;
  }

  async #call(url, init = {}) {
    const res = await fetch(url, {
      ...init,
      headers: { Authorization: `Bearer ${await this.#access()}`, ...(init.body && { 'Content-Type': 'application/json' }) },
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new GoogleError(`Google API ${res.status}: ${data.error?.message ?? 'error'}`, res.status);
    return data;
  }

  async events(from, to) {
    const items = [];
    let pageToken;
    do {
      const query = new URLSearchParams({
        timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString(), singleEvents: 'true', maxResults: '2500', ...(pageToken && { pageToken }),
      });
      const page = await this.#call(`${CALENDAR}?${query}`);
      items.push(...(page.items ?? []));
      pageToken = page.nextPageToken;
    } while (pageToken);
    return items;
  }

  /** Returns null when the event was deleted in Google Calendar. */
  async event(id) {
    try {
      const event = await this.#call(`${CALENDAR}/${id}`);
      return event.status === 'cancelled' ? null : event;
    } catch (error) {
      if (error.status === 404 || error.status === 410) return null;
      throw error;
    }
  }

  /** The id is ours, so a retry can never create a second event. */
  async createEvent(event) {
    try {
      return await this.#call(`${CALENDAR}?conferenceDataVersion=1&sendUpdates=none`, { method: 'POST', body: JSON.stringify(event) });
    } catch (error) {
      if (error.status !== 409) throw error;
      const existing = await this.event(event.id);
      if (!existing) throw error;
      return existing;
    }
  }

  moveEvent(id, start, end) {
    return this.#call(`${CALENDAR}/${id}?sendUpdates=none`, { method: 'PATCH', body: JSON.stringify({ start, end }) });
  }

  async deleteEvent(id) {
    try {
      await this.#call(`${CALENDAR}/${id}?sendUpdates=none`, { method: 'DELETE' });
    } catch (error) {
      if (error.status !== 404 && error.status !== 410) throw error;
    }
  }

  send(mime) {
    return this.#call('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST', body: JSON.stringify({ raw: b64url(new TextEncoder().encode(mime)) }),
    });
  }
}
