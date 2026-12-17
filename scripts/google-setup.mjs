/**
 * Connects online booking to Google Calendar and Gmail. Run once: npm run google-setup
 * Opens Google in your browser, then stores the sign-in as encrypted Cloudflare secrets.
 * Nothing is written to this folder, and no password or key is printed.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';

const FROM = 'hello@sandiego-ai.com';
const SCOPES = ['https://www.googleapis.com/auth/calendar.events', 'https://www.googleapis.com/auth/gmail.send'];
const stop = (message) => { console.error(`\nSTOPPED: ${message}\n`); process.exit(1); };

// 1. The client file downloaded from Google Cloud.
const folder = join(homedir(), 'Downloads');
const file = process.argv[2] ?? readdirSync(folder)
  .filter((name) => /^client_secret.*\.json$/.test(name))
  .map((name) => join(folder, name))
  .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
if (!file) stop('No client_secret file in your Downloads folder. Download the JSON from Google Cloud, then run this again.');
const client = JSON.parse(readFileSync(file, 'utf8')).installed;
if (!client?.client_id || !client.client_secret) stop('That file is not a "Desktop app" client. Create one with that type in Google Cloud, then run this again.');
console.log(`Using ${file}`);

// 2. Sign in through the browser.
const b64url = (data) => Buffer.from(data).toString('base64url');
const verifier = b64url(randomBytes(48));
const state = b64url(randomBytes(24));
let redirect;
const code = await new Promise((resolve) => {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/') return res.writeHead(404).end();
    if (url.searchParams.get('state') !== state) return res.writeHead(400).end('Unexpected request.');
    const ok = url.searchParams.has('code');
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', Connection: 'close' }).end(ok ? 'Connected. You can close this tab and go back to Terminal.' : 'Google did not grant access. Go back to Terminal.');
    server.close();
    if (!ok) stop(`Google said: ${url.searchParams.get('error')}`);
    resolve(url.searchParams.get('code'));
  });
  server.listen(0, '127.0.0.1', () => {
    redirect = `http://127.0.0.1:${server.address().port}`;
    const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: client.client_id, redirect_uri: redirect, response_type: 'code', scope: SCOPES.join(' '), state,
      code_challenge: b64url(createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent',
    })}`;
    console.log(`\nOpening Google. Sign in with the account whose calendar you want booked.\nIf no window opens, paste this into your browser:\n\n${url}\n`);
    if (process.platform === 'darwin') spawn('open', [url], { stdio: 'ignore' });
  });
});

const response = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({ client_id: client.client_id, client_secret: client.client_secret, code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: redirect }),
});
const token = await response.json();
if (!response.ok) stop(`Google sign-in failed: ${token.error_description ?? token.error}`);
if (!token.refresh_token) stop('Google did not return a lasting sign-in. Run this again.');
if (SCOPES.some((scope) => !token.scope.split(' ').includes(scope))) stop('Both boxes have to be ticked on the Google screen. Run this again and allow both.');

// 3. Check both permissions before saving anything.
const headers = { Authorization: `Bearer ${token.access_token}`, 'Content-Type': 'application/json' };
const check = async (name, url, init) => {
  const res = await fetch(url, { headers, ...init });
  if (!res.ok) stop(`${name} check failed: ${(await res.json().catch(() => ({}))).error?.message ?? res.status}`);
  console.log(`${name}: working`);
};
await check('Google Calendar', 'https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=1');
const mail = [`From: San Diego AI <${FROM}>`, `To: ${FROM}`, 'Subject: Booking email test', 'Content-Type: text/plain; charset=UTF-8', '', `If this came from ${FROM}, booking email is set up correctly.`].join('\r\n');
await check('Gmail', 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST', body: JSON.stringify({ raw: b64url(mail) }) });

// 4. Store as encrypted secrets on the sandiego-ai Worker.
console.log('\nSaving to Cloudflare. A browser window may ask you to log in.');
const saved = spawnSync('npx', ['--yes', 'wrangler@4', 'secret', 'bulk'], {
  input: JSON.stringify({ GOOGLE_CLIENT_ID: client.client_id, GOOGLE_CLIENT_SECRET: client.client_secret, GOOGLE_REFRESH_TOKEN: token.refresh_token }),
  stdio: ['pipe', 'inherit', 'inherit'],
});
if (saved.status !== 0) stop('Cloudflare did not save the sign-in. Run "npx wrangler@4 login", then run this again.');
console.log(`\nDONE. Booking is connected. Check your inbox for "Booking email test" from ${FROM}.\nYou can now delete ${file}\n`);
