import { booking } from '../config/booking';

type Slots = Record<string, number[]>;
const timeZone = booking.timeZone;
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone, ...options });
const longDay = format({ weekday: 'long', month: 'long', day: 'numeric' });
const weekday = format({ weekday: 'short' });
const monthDay = format({ month: 'short', day: 'numeric' });
const clock = format({ hour: 'numeric', minute: '2-digit' });

/** Monday of the week a time falls in, as a day number. Used only to group days into weeks. */
const weekOf = (ms: number) => {
  const [month, day, year] = format({ year: 'numeric', month: 'numeric', day: 'numeric' }).format(ms).split('/').map(Number);
  const dayNumber = Date.UTC(year, month - 1, day) / 86_400_000;
  return dayNumber - ((dayNumber + 3) % 7);
};

export const dayText = (ms: number) => longDay.format(ms);
export const timeText = (ms: number) => clock.format(ms);
export const lengthText = (minutes: number) => `${minutes / 60} hour${minutes === 60 ? '' : 's'}`;

/** POST to the booking API. Network and server failures come back as a normal { ok: false } reply. */
export async function post(path: string, body: unknown) {
  try {
    const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    return await response.json();
  } catch {
    return { ok: false, code: 'offline' };
  }
}

export function slotPicker(root: HTMLElement, detail: (minutes: number) => string) {
  const $ = (name: string) => root.querySelector<HTMLElement>(`[data-${name}]`)!;
  let slots: Slots = {};
  let minutes: number = booking.durations[0];
  let chosen: number | null = null;
  /** The week on show. Null follows the chosen time. */
  let week: number | null = null;
  const list = () => slots[minutes] ?? [];

  const choice = (lines: string[], on: boolean, pick: () => void) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...lines.map((line) => Object.assign(document.createElement('span'), { textContent: line, className: 'block' })));
    button.className = 'min-h-11 cursor-pointer rounded-lg border border-espresso/30 bg-card px-3 py-2 text-sm font-semibold text-espresso transition-colors hover:border-espresso aria-pressed:border-espresso aria-pressed:bg-espresso aria-pressed:text-linen';
    button.setAttribute('aria-pressed', String(on));
    button.addEventListener('click', pick);
    return button;
  };

  function draw() {
    const open = list();
    $('loading').hidden = true;
    $('ready').hidden = open.length === 0;
    $('none').hidden = open.length > 0;
    if (chosen === null || !open.includes(chosen)) chosen = open[0] ?? null;
    if (chosen === null) return;
    const current = chosen;
    $('day').textContent = dayText(current);
    $('time').textContent = timeText(current);
    $('detail').textContent = detail(minutes);

    const days = new Map<string, number[]>();
    for (const start of open) days.set(dayText(start), [...(days.get(dayText(start)) ?? []), start]);
    const select = (start: number, group: string) => {
      const index = [...$(group).children].indexOf(document.activeElement as Element);
      chosen = start;
      draw();
      // Buttons are redrawn, so return focus to the one that was pressed.
      ($(group).children[index] as HTMLElement | undefined)?.focus();
    };
    const weeks = [...new Set(open.map(weekOf))];
    if (week === null || !weeks.includes(week)) week = weekOf(current);
    const index = weeks.indexOf(week);
    const shown = [...days.values()].filter((starts) => weekOf(starts[0]) === week);
    $('week').textContent = shown.length > 1 ? `${monthDay.format(shown[0][0])} – ${monthDay.format(shown.at(-1)![0])}` : monthDay.format(shown[0][0]);
    const step = (name: string, target: number | undefined) => {
      const button = $(name) as HTMLButtonElement;
      button.disabled = target === undefined;
      button.onclick = () => { week = target!; draw(); };
    };
    step('earlier', weeks[index - 1]);
    step('later', weeks[index + 1]);
    $('days').replaceChildren(...shown.map((starts) => choice([weekday.format(starts[0]), monthDay.format(starts[0])], starts.includes(current), () => select(starts[0], 'days'))));
    $('times').replaceChildren(...(days.get(dayText(current)) ?? []).map((start) => choice([timeText(start)], start === current, () => select(start, 'times'))));
  }

  $('toggle').addEventListener('click', () => {
    const show = $('more').hidden;
    $('more').hidden = !show;
    $('toggle').setAttribute('aria-expanded', String(show));
    $('toggle').textContent = show ? 'Hide other times' : 'Need a different time?';
  });

  return {
    get value() { return chosen; },
    get minutes() { return minutes; },
    setSlots(next: Slots) { slots = next; draw(); },
    setMinutes(next: number) { if (next !== minutes) week = null; minutes = next; if (Object.keys(slots).length) draw(); },
    /** Shown instead of the picker when there is nothing to offer. */
    setEmptyText(text: string) { $('none').textContent = text; },
    unavailable(text: string) { slots = {}; chosen = null; $('none').textContent = text; $('loading').hidden = true; $('ready').hidden = true; $('none').hidden = false; },
    reveal() { if ($('more').hidden) $('toggle').click(); },
  };
}
