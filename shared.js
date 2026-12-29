// Helpers used by both the calendar page and the day panel page.
const pad = n => String(n).padStart(2, '0');
const fmt = (d, opts) => new Intl.DateTimeFormat(localeCode(), opts).format(d);   // month / weekday names follow the app language
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

// black or white text, whichever reads better on this background color
function onColor(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '#ffffff';
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 160 ? '#1e2b2f' : '#ffffff';
}

// -> [{ name, sub }]  e.g. { name: 'Ana', sub: 'turns 30' }
function birthdaysOn(k, list) {
  const [y, m, d] = k.split('-').map(Number);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const out = [];
  list.forEach(b => {
    // 29 Feb birthdays are shown on 28 Feb in non-leap years
    const hit = (b.month === m && b.day === d) ||
                (!leap && b.month === 2 && b.day === 29 && m === 2 && d === 28);
    if (!hit) return;
    if (b.year) {
      const age = y - b.year;
      if (age > 0) out.push({ name: b.name, sub: t('bd.turns', { n: age }) });
    } else {
      out.push({ name: b.name, sub: t('bd.birthday') });
    }
  });
  return out;
}

// "9", "9:30", "09.30", "0930" -> "09:30"  (null when it isn't a time)
function parseTime(text) {
  const m = String(text).trim().match(/^(\d{1,2})(?:[:.\s]?(\d{2}))?$/);
  if (!m) return null;
  const h = +m[1], min = m[2] ? +m[2] : 0;
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

// Yearly events (anniversaries and the like) -> [{ name, sub, cat }]; sub = "5 years" when the year is known
function yearlyOn(k, list) {
  const [y, m, d] = k.split('-').map(Number);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const out = [];
  (list || []).forEach(e => {
    const hit = (e.month === m && e.day === d) ||
                (!leap && e.month === 2 && e.day === 29 && m === 2 && d === 28);
    if (!hit) return;
    if (e.year) {
      const years = y - e.year;
      if (years > 0) out.push({ name: e.name, sub: tn('year', years), cat: e.cat || null });
    } else {
      out.push({ name: e.name, sub: null, cat: e.cat || null });
    }
  });
  return out;
}

// Weekly recurring events that fall on this date -> [{ id, title, time|null, cat, recurring: true }]
function recurringOn(k, list) {
  const weekday = parseKey(k).getDay();            // 0 = Sunday
  return (list || [])
    .filter(r => r.mode !== 'span' && Array.isArray(r.days) && r.days.includes(weekday) && !(r.skip || []).includes(k))
    .map(r => ({ recId: r.id, id: 'rec_' + r.id, title: r.title, time: r.time || null, cat: r.cat || null, recurring: true }));
}

// Continuous events (shown as one bar from "from" to "until") that cover this date
function spansOn(k, list) {
  return (list || [])
    .filter(r => r.mode === 'span' && r.from && r.until && k >= r.from && k <= r.until)
    .map(r => ({ id: 'span_' + r.id, title: r.title, cat: r.cat || null, from: r.from, until: r.until }));
}

// The chosen font (any installed font, Verdana by default) is used for all text in every window.
function applyFont(name) {
  const family = String(name || 'Verdana').replace(/["'\\;{}<>]/g, '');
  document.documentElement.style.setProperty('--font', `"${family}", Verdana, "Segoe UI", system-ui, sans-serif`);
}

// Colour themes. "default" changes nothing (plain light / dark mode); the others replace it.
// The colors themselves are in themes.css; `colors` here is only for the previews: paper, accent, holiday, weekend, text.
const THEMES = [
  { id: 'default' },
  { id: 'ocean',    colors: ['#def0f8', '#17709c', '#f0785a', '#3887c8', '#0f2f45'] },
  { id: 'forest',   colors: ['#14241c', '#6fcf97', '#e08c5a', '#5aaa82', '#e1efe5'] },
  { id: 'sunset',   colors: ['#2e1c28', '#ff8a5c', '#ff9646', '#c86ea0', '#fde8dc'] },
  { id: 'midnight', colors: ['#0e1629', '#5aa2ff', '#f07864', '#608ce6', '#e3eaf6'] },
  { id: 'lavender', colors: ['#eee8fb', '#6c4cba', '#e86e8c', '#8c6ed2', '#2b2150'] },
  { id: 'rose',     colors: ['#fceaef', '#c13a64', '#eb5a5a', '#c86eaa', '#46202c'] },
  { id: 'sand',     colors: ['#f4ebda', '#9a5515', '#c85a46', '#be965a', '#3b2d1c'] },
  { id: 'mint',     colors: ['#e0f4eb', '#14805e', '#f08264', '#46a096', '#11382c'] },
  { id: 'contrast', colors: ['#000000', '#ffd60a', '#ff5a5a', '#508cff', '#ffffff'] },
];
function applyTheme(id) {
  const root = document.documentElement;
  if (!id || id === 'default' || !THEMES.some(th => th.id === id)) root.removeAttribute('data-skin');
  else root.setAttribute('data-skin', id);
}

// ---- Editable colors -------------------------------------------------------------------------------
// Each color the person can change in Settings -> Themes, and the CSS variable behind it.
//   kind 'hex'     the variable holds a #rrggbb color
//   kind 'rgb'     the variable holds "r, g, b" (the panels' background)
//   kind 'surface' "r, g, b" plus a strength: the picker shows the color you SEE (rgb blended over the background)
const EDITABLE_COLORS = [
  { id: 'background',  var: '--paper-rgb',   kind: 'rgb' },
  { id: 'cells',       var: '--cell-rgb',    kind: 'surface', alphaVar: '--cell-a',    baseAlpha: '--cell-a' },
  { id: 'weekend',     var: '--weekend-rgb', kind: 'surface', alphaVar: '--weekend-a', baseAlpha: '--tint-a' },
  { id: 'holiday',     var: '--holiday-rgb', kind: 'surface', alphaVar: '--holiday-a', baseAlpha: '--tint-a' },
  { id: 'ink',         var: '--ink',         kind: 'hex' },
  { id: 'muted',       var: '--muted',       kind: 'hex' },
  { id: 'holidayText', var: '--rust',        kind: 'hex' },
  { id: 'accent',      var: '--teal',        kind: 'hex' },
  { id: 'onAccent',    var: '--on-accent',   kind: 'hex' },
  { id: 'menu',        var: '--pop-bg',      kind: 'hex' },
  { id: 'field',       var: '--input',       kind: 'hex' },
];
// every variable applyPalette may set (so they can all be cleared again)
const PALETTE_VARS = [...EDITABLE_COLORS.map(c => c.var), '--cell-a', '--weekend-a', '--holiday-a', '--line', '--line-strong', '--danger'];

function hexToRgb(hex) {
  let h = String(hex).replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function rgbToHex(rgb) {
  return '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

// Edits are kept per palette: each theme has its own, and Default has one for light mode and one for dark mode.
function paletteKey(s) {
  return s.theme && s.theme !== 'default' ? s.theme : (s.dark ? 'default-dark' : 'default-light');
}

// Put the person's color edits for the current palette on top of the theme (inline variables beat the stylesheets).
function applyPalette(s) {
  const root = document.documentElement;
  PALETTE_VARS.forEach(v => root.style.removeProperty(v));
  const edits = (s.colors || {})[paletteKey(s)] || {};
  EDITABLE_COLORS.forEach(c => {
    const hex = edits[c.id];
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return;
    root.style.setProperty(c.var, c.kind === 'hex' ? hex : hexToRgb(hex).join(', '));
    if (c.kind === 'surface') root.style.setProperty(c.alphaVar, '1');      // show exactly the color that was picked
    if (c.id === 'ink') {                                                    // thin lines follow the text color
      const rgb = hexToRgb(hex).join(', ');
      root.style.setProperty('--line', `rgba(${rgb}, 0.14)`);
      root.style.setProperty('--line-strong', `rgba(${rgb}, 0.3)`);
    }
    if (c.id === 'holidayText') root.style.setProperty('--danger', hex);
  });
}
