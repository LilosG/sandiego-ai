/** Email and calendar-file formatting. Every value from a visitor is escaped or encoded here. */
const bytes = (s) => new TextEncoder().encode(s);
const b64 = (s) => btoa(Array.from(bytes(s), (b) => String.fromCharCode(b)).join(''));
const wrap = (s) => s.replace(/.{76}(?=.)/g, '$&\r\n');
const oneLine = (s) => String(s).replace(/[\r\n\0]+/g, ' ').trim();
/** RFC 2047 words, split on whole characters so each stays under the length limit. */
const header = (s) => {
  const chunks = [''];
  for (const ch of oneLine(s)) {
    if (bytes(chunks.at(-1) + ch).length > 42) chunks.push('');
    chunks[chunks.length - 1] += ch;
  }
  return chunks.map((c) => `=?UTF-8?B?${b64(c)}?=`).join('\r\n ');
};
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** `rows` are [label, value]; `action` is { label, href }. The text version is built from the same content. */
export function message({ from, fromName, to, replyTo, subject, heading, intro, rows = [], action, outro = '', footer, ics }) {
  const text = [
    heading, '', intro, '', ...rows.map(([k, v]) => `${k}: ${v}`), ...(action ? ['', `${action.label}:`, action.href] : []), ...(outro ? ['', outro] : []), '', footer,
  ].join('\r\n');
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#F5F2EB;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#524540">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#FCFBF7;border:1px solid #E4DDD0;border-radius:12px"><tr><td style="padding:28px">
<p style="margin:0 0 18px;font-weight:bold;color:#221714">${escapeHtml(fromName)}</p>
<h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:26px;line-height:1.2;color:#221714">${escapeHtml(heading)}</h1>
<p style="margin:0 0 18px;font-size:16px;line-height:1.5">${escapeHtml(intro)}</p>
<table role="presentation" width="100%" style="font-size:15px;line-height:1.5">${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid #E4DDD0;vertical-align:top;width:110px">${escapeHtml(k)}</td><td style="padding:8px 0;border-top:1px solid #E4DDD0;color:#221714;font-weight:bold">${escapeHtml(v).replace(/\r?\n/g, '<br>')}</td></tr>`).join('')}</table>
${action ? `<p style="margin:24px 0"><a href="${escapeHtml(action.href)}" style="display:inline-block;background:#355673;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:8px">${escapeHtml(action.label)}</a></p>` : ''}
${outro ? `<p style="margin:18px 0 0;font-size:14px;line-height:1.5">${escapeHtml(outro)}</p>` : ''}
<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #E4DDD0;font-size:13px;line-height:1.5">${escapeHtml(footer)}</p>
</td></tr></table></body></html>`;

  const mixed = `m${crypto.randomUUID()}`;
  const alt = `a${crypto.randomUUID()}`;
  const part = (type, body, extra = []) => [`Content-Type: ${type}; charset=UTF-8`, 'Content-Transfer-Encoding: base64', ...extra, '', wrap(b64(body))].join('\r\n');
  return [
    `From: ${header(fromName)} <${from}>`,
    `To: ${oneLine(to)}`,
    ...(replyTo ? [`Reply-To: ${oneLine(replyTo)}`] : []),
    `Subject: ${header(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${mixed}"`,
    '',
    `--${mixed}`,
    `Content-Type: multipart/alternative; boundary="${alt}"`,
    '',
    `--${alt}`, part('text/plain', text),
    `--${alt}`, part('text/html', html),
    `--${alt}--`,
    ...(ics ? [`--${mixed}`, part('text/calendar', ics, ['Content-Disposition: attachment; filename="visit.ics"'])] : []),
    `--${mixed}--`, '',
  ].join('\r\n');
}

const icsText = (s) => String(s).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
const icsTime = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
const fold = (line) => {
  const out = [''];
  for (const ch of line) {
    if (bytes(out.at(-1) + ch).length > 73) out.push(' ');
    out[out.length - 1] += ch;
  }
  return out.join('\r\n');
};
export const ics = ({ id, start, end, summary, location, description, sequence = 0 }) => [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//San Diego AI//Booking//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
  `UID:${id}@sandiego-ai.com`, `SEQUENCE:${sequence}`, `DTSTAMP:${icsTime(Date.now())}`, `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(end)}`,
  `SUMMARY:${icsText(summary)}`, `LOCATION:${icsText(location)}`, `DESCRIPTION:${icsText(description)}`, 'END:VEVENT', 'END:VCALENDAR', '',
].map(fold).join('\r\n');
