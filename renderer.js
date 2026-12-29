// The month calendar. The day panel is a separate window (panel.html / panel.js).
const $ = id => document.getElementById(id);

let data = {};         // days: { "2026-11-12": { note, events: [{id, time|null, title, cat|null}] } }
let categories = [];   // [{ id, name, color }]
let birthdays = [];    // [{ id, name, day, month, year|null }]
let yearly = [];       // yearly events: [{ id, name, day, month, year|null, cat }]
let recurring = [];    // weekly: [{ id, title, days: [0-6], time|null, cat, from|null, until|null }]
let defaultColor = '#8f3e2b';   // color of events without a category
let view = new Date(); view.setDate(1);
let selectedKeys = []; // days shown in the panel window (several when comparing schedules)
let selectedMode = null;        // 'edit' (full panel) or 'view' (clean schedule)
let lastToday = keyOf(new Date());
let lastArea = 0;
let settings = { dark: false, transparency: 5 };

/* ---------- settings ---------- */
function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = settings.dark ? 'dark' : 'light';
  root.style.setProperty('--alpha', String(1 - settings.transparency / 100));
  applyFont(settings.font);
  applyTheme(settings.theme);
  applyPalette(settings);
  fitMonthTitle();
}

/* ---------- data helpers ---------- */
const day = k => data[k];
const sortedEvents = d => (d ? [...d.events].sort((a, b) => (a.time || '').localeCompare(b.time || '')) : []);
const catById = id => categories.find(c => c.id === id) || null;
const catColor = id => (catById(id) || {}).color || defaultColor;
const birthdayColor = () => catColor('birthdays');

/* ---------- month grid ---------- */
function renderWeekdays() {
  const mon = new Date(2024, 0, 1); // a Monday
  $('dow').innerHTML = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon); d.setDate(mon.getDate() + i);
    const s = document.createElement('span');
    s.textContent = fmt(d, { weekday: 'short' });
    $('dow').appendChild(s);
  }
}

function lineEl(cls, text, color) {
  const el = document.createElement('div');
  el.className = 'ln ' + cls;
  el.textContent = text;
  if (color) el.style.setProperty('--c', color);
  return el;
}

// An item is one line, or two lines when it has a `sub` (birthday: name, then age).
function itemEl(it) {
  if (!it.sub) return lineEl(it.cls, it.text, it.color);
  const grp = document.createElement('div');
  grp.append(lineEl(it.cls, it.text, it.color), lineEl('sub', it.sub));
  return grp;
}

// Space (in px) for text lines in a day box; it depends on how tall the calendar is.
const LINE_H = 13, LANE_H = 15, MAX_LANES = 3;
function lineAreaPx() {
  const h = $('grid').clientHeight;
  if (!h) return 3 * LINE_H;                    // before the first layout: room for three lines
  const rowH = (h - 5 * 4) / 6;                 // six rows, 4px gaps
  return rowH - 8 - 20 - 1;                     // minus padding and the date row
}

// Whatever doesn't fit is counted as "+n" next to the date.
function fitItems(items, budget) {
  const shown = [];
  let used = 0;
  for (const it of items) {
    const cost = it.sub ? 2 : 1;
    if (used + cost > budget) break;
    shown.push(it);
    used += cost;
  }
  return { shown, hidden: items.length - shown.length };
}

// Continuous events: one bar per week row, in a lane under the dates. A span that continues into
// the next week keeps its lane when it can.
function layoutBars(keys) {
  const spans = recurring
    .filter(r => r.mode === 'span' && r.from && r.until)
    .sort((a, b) => a.from.localeCompare(b.from) || b.until.localeCompare(a.until) || String(a.title).localeCompare(String(b.title)));
  const bars = [];
  const lanes = [0, 0, 0, 0, 0, 0];             // lanes used in each week row
  const barHidden = new Array(42).fill(0);      // bars that didn't fit, per day
  const lastLane = {};
  for (let w = 0; w < 6; w++) {
    const wk = keys.slice(w * 7, w * 7 + 7);
    const wStart = wk[0], wEnd = wk[6];
    const taken = [];                           // lane -> [[firstCol, lastCol], ...]
    spans.filter(s => s.from <= wEnd && s.until >= wStart).forEach(s => {
      const c1 = s.from > wStart ? wk.indexOf(s.from) : 0;
      const c2 = s.until < wEnd ? wk.indexOf(s.until) : 6;
      const free = lane => !(taken[lane] || []).some(([a, b]) => c1 <= b && c2 >= a);
      let lane;
      if (lastLane[s.id] !== undefined && free(lastLane[s.id])) lane = lastLane[s.id];
      else { lane = 0; while (!free(lane)) lane++; }
      (taken[lane] = taken[lane] || []).push([c1, c2]);
      lastLane[s.id] = lane;
      if (lane >= MAX_LANES) { for (let c = c1; c <= c2; c++) barHidden[w * 7 + c]++; return; }
      lanes[w] = Math.max(lanes[w], lane + 1);
      bars.push({ w, lane, c1, c2, begins: s.from >= wStart, ends: s.until <= wEnd, span: s });
    });
  }
  return { bars, lanes, barHidden };
}

function barEl(b) {
  const color = catColor(b.span.cat);
  const el = document.createElement('div');
  el.className = 'spanbar' + (b.begins ? ' begins' : '') + (b.ends ? ' ends' : '');
  el.textContent = b.span.title;
  el.style.gridRow = String(b.w + 1);
  el.style.gridColumn = `${b.c1 + 1} / ${b.c2 + 2}`;
  el.style.marginTop = (25 + b.lane * LANE_H) + 'px';
  el.style.setProperty('--c', color);
  el.style.setProperty('--on', onColor(color));
  return el;
}

function renderGrid() {
  $('monthTitle').textContent = fmt(view, { month: 'long', year: 'numeric' }).replace(/\.$/, '');   // Croatian adds a trailing dot
  fitMonthTitle();
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7)); // weeks start on Monday
  const todayKey = keyOf(new Date());
  const area = lineAreaPx();
  lastArea = Math.round(area);
  const grid = $('grid');
  grid.innerHTML = '';

  const dates = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    dates.push({ d, k: keyOf(d) });
  }
  const { bars, lanes, barHidden } = layoutBars(dates.map(x => x.k));

  dates.forEach(({ d, k }, i) => {
    const w = Math.floor(i / 7);
    const hol = holidayName(k);
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.style.gridRow = String(w + 1);             // explicit places, so bars can sit on top of the cells
    cell.style.gridColumn = String((i % 7) + 1);
    if (d.getMonth() !== view.getMonth()) cell.classList.add('other');
    if (d.getDay() === 0 || d.getDay() === 6) cell.classList.add('weekend');
    if (hol) cell.classList.add('holiday');
    if (k === todayKey) cell.classList.add('today');
    if (selectedKeys.includes(k)) cell.classList.add('selected');

    // order: holiday, birthdays, all-day items, the timed schedule, then the note
    const items = [];
    if (hol) items.push({ cls: 'hol', text: hol });
    birthdaysOn(k, birthdays).forEach(b => items.push({ cls: 'tag', text: b.name, sub: b.sub, color: birthdayColor() }));
    yearlyOn(k, yearly).forEach(y => items.push({ cls: 'tag', text: y.name, sub: y.sub, color: catColor(y.cat) }));
    const dd = day(k);
    // the day's own events plus the weekly recurring ones that land on it
    const evs = [...(dd ? dd.events : []), ...recurringOn(k, recurring)]
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    evs.filter(e => !e.time).forEach(e => items.push({ cls: 'tag', text: e.title, color: catColor(e.cat) }));
    evs.filter(e => e.time).forEach(e => items.push({ cls: 'tag', text: `${e.time} ${e.title}`, color: catColor(e.cat) }));
    const noteLine = dd ? (dd.note || '').trim().split('\n')[0] : '';
    if (noteLine) items.push({ cls: 'note', text: noteLine });

    // bars in this week take space from the text lines
    const budget = Math.max(lanes[w] ? 1 : 2, Math.floor((area - lanes[w] * LANE_H) / LINE_H));
    const { shown, hidden } = fitItems(items, budget);
    const hiddenTotal = hidden + barHidden[i];

    const top = document.createElement('div');
    top.className = 'top';
    const num = document.createElement('div');
    num.className = 'num';
    num.textContent = d.getDate();
    top.appendChild(num);
    if (hiddenTotal) {
      const more = document.createElement('div');
      more.className = 'more';
      more.textContent = `+${hiddenTotal}`;
      top.appendChild(more);
    }
    cell.appendChild(top);
    if (lanes[w]) {
      const spacer = document.createElement('div');
      spacer.className = 'lanes';
      spacer.style.height = (lanes[w] * LANE_H) + 'px';
      cell.appendChild(spacer);
    }
    shown.forEach(it => cell.appendChild(itemEl(it)));

    cell.addEventListener('click', () => {
      if (selectedMode === 'edit' && selectedKeys[0] === k) api.closeDay();   // click the open day again to close it
      else openDay(k);
    });
    cell.addEventListener('contextmenu', e => showMenu(e, k));
    grid.appendChild(cell);
  });

  bars.forEach(b => grid.appendChild(barEl(b)));
}

// Left-click: the full editor for one day
function openDay(k) {
  selectedKeys = [k];
  selectedMode = 'edit';
  const d = parseKey(k);
  if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) {
    view = new Date(d.getFullYear(), d.getMonth(), 1);
  }
  renderGrid();
  api.openDay({ mode: 'edit', key: k });    // the panel opens in its own window next to the calendar
}

// Right-click → Show schedule: the clean read-only view. With Ctrl, days are added to / removed from a comparison.
function showSchedule(k, add) {
  const viewing = selectedMode === 'view';
  let keys;
  if (add && viewing) {
    keys = selectedKeys.includes(k) ? selectedKeys.filter(x => x !== k) : [...selectedKeys, k].sort();
  } else if (viewing && selectedKeys.length === 1 && selectedKeys[0] === k) {
    keys = [];                                   // same single day again: hide it
  } else {
    keys = [k];
  }
  if (!keys.length) { api.closeDay(); return; }
  selectedKeys = keys;
  selectedMode = 'view';
  renderGrid();
  api.openDay({ mode: 'view', keys });
}

/* ---------- right-click menu on a day ---------- */
let menuKey = null;
let menuCtrl = false;          // Ctrl was held when the menu was opened
function hideMenu() { $('ctx').classList.remove('open'); }

function showMenu(e, k) {
  e.preventDefault();
  hideMonthPop();
  $('pop').classList.remove('open');
  menuKey = k;
  menuCtrl = e.ctrlKey;
  const viewing = selectedMode === 'view';
  let label;
  if (menuCtrl && viewing) label = selectedKeys.includes(k) ? t('ctx.remove') : t('ctx.add');
  else if (viewing && selectedKeys.length === 1 && selectedKeys[0] === k) label = t('ctx.hide');
  else label = t('ctx.show');
  $('ctxSchedule').textContent = label;

  // weekly recurring events on this day can be removed from just this one day
  const rec = $('ctxRec');
  rec.innerHTML = '';
  recurringOn(k, recurring).forEach(r => {
    const b = document.createElement('button');
    b.textContent = t('ctx.removeOne', { title: r.title });
    b.title = b.textContent;
    b.addEventListener('click', () => { hideMenu(); api.skipRecurring({ id: r.recId, key: k }); });
    rec.appendChild(b);
  });

  const m = $('ctx');
  m.classList.add('open');
  m.style.left = Math.max(8, Math.min(e.clientX, window.innerWidth - m.offsetWidth - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(e.clientY, window.innerHeight - m.offsetHeight - 8)) + 'px';
}
$('ctx').addEventListener('click', e => e.stopPropagation());
$('ctxSchedule').addEventListener('click', e => {
  hideMenu();
  showSchedule(menuKey, menuCtrl || e.ctrlKey);
});
$('ctxOpen').addEventListener('click', () => { hideMenu(); openDay(menuKey); });

/* ---------- the month and year at the top always fit ---------- */
// The title is as big as it can be (up to 28px) while "November 2026" still fits next to the buttons.
// Only in a very narrow window does it go down to 22px; after that the buttons move to a second line.
const TITLE_MAX = 28, TITLE_MIN = 22;
function fitMonthTitle() {
  const bar = document.querySelector('.bar');
  const h1 = bar.querySelector('h1');
  const nav = bar.querySelector('.nav');
  const cs = getComputedStyle(bar);
  const gap = parseFloat(cs.columnGap) || 8;
  const room = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - nav.offsetWidth - gap;
  let size = TITLE_MAX;
  h1.style.fontSize = size + 'px';
  while (h1.offsetWidth > room && size > TITLE_MIN) {
    size -= 1;
    h1.style.fontSize = size + 'px';
  }
}
let lastBarWidth = 0;
new ResizeObserver(() => {                      // the window was resized: fit again (only when the width changed)
  const w = document.querySelector('.bar').clientWidth;
  if (w !== lastBarWidth) { lastBarWidth = w; fitMonthTitle(); }
}).observe(document.querySelector('.bar'));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitMonthTitle);   // once the chosen font is loaded

/* ---------- choosing a month: click the month name ---------- */
let pickYear = new Date().getFullYear();
function hideMonthPop() { $('monthPop').classList.remove('open'); }

function mpButton(cls, text, onClick) {
  const b = document.createElement('button');
  b.className = cls;
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}

function renderMonthPop() {
  const box = $('monthPop');
  box.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'mpHead';
  const year = document.createElement('span');
  year.textContent = String(pickYear);
  head.append(
    mpButton('mpNav', '‹', () => { pickYear--; renderMonthPop(); }),
    year,
    mpButton('mpNav', '›', () => { pickYear++; renderMonthPop(); }),
  );
  const grid = document.createElement('div');
  grid.className = 'mpGrid';
  const now = new Date();
  for (let m = 0; m < 12; m++) {
    const b = mpButton('mpMonth', fmt(new Date(pickYear, m, 1), { month: 'long' }), () => {
      view = new Date(pickYear, m, 1);
      hideMonthPop();
      renderGrid();
    });
    if (pickYear === view.getFullYear() && m === view.getMonth()) b.classList.add('on');
    if (pickYear === now.getFullYear() && m === now.getMonth()) b.classList.add('now');
    grid.appendChild(b);
  }
  box.append(head, grid);
}

$('monthBtn').addEventListener('click', e => {
  e.stopPropagation();
  $('pop').classList.remove('open');
  hideMenu();
  const box = $('monthPop');
  if (box.classList.contains('open')) { hideMonthPop(); return; }
  pickYear = view.getFullYear();                  // opens on the year you are looking at
  renderMonthPop();
  const btn = $('monthBtn');
  box.style.top = (btn.offsetTop + btn.offsetHeight + 6) + 'px';
  box.classList.add('open');
});
$('monthPop').addEventListener('click', e => e.stopPropagation());

/* ---------- wiring ---------- */
$('prev').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); renderGrid(); });
$('next').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); renderGrid(); });
$('today').addEventListener('click', () => { const n = new Date(); view = new Date(n.getFullYear(), n.getMonth(), 1); renderGrid(); });

// ⋯ menu
$('menu').addEventListener('click', e => { e.stopPropagation(); hideMenu(); hideMonthPop(); $('pop').classList.toggle('open'); });
$('pop').addEventListener('click', e => e.stopPropagation());
document.addEventListener('click', () => { $('pop').classList.remove('open'); hideMenu(); hideMonthPop(); });
$('optOpen').addEventListener('click', () => { $('pop').classList.remove('open'); api.openSettings(); });
$('optAbout').addEventListener('click', () => { $('pop').classList.remove('open'); api.openSettings('about'); });
$('optQuit').addEventListener('click', () => api.quit());

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if ($('ctx').classList.contains('open')) { hideMenu(); return; }
  if ($('pop').classList.contains('open')) { $('pop').classList.remove('open'); return; }
  if ($('monthPop').classList.contains('open')) { hideMonthPop(); return; }
  if (selectedMode) api.closeDay();
});

// Messages from the other windows
api.onSettingsChanged(s => {
  const languageChanged = languageSettingsChanged(settings, s);
  settings = { ...settings, ...s };
  applySettings();
  if (languageChanged) {              // month and weekday names, holidays, menus and tooltips
    applyLanguageSettings(settings);
    applyI18n();
    hideMonthPop();
    renderWeekdays();
    renderGrid();
  }
});
api.onStoreChanged(p => {
  if (p.days) data = p.days;
  if (p.categories) categories = p.categories;
  if (p.birthdays) birthdays = p.birthdays;
  if (p.yearly) yearly = p.yearly;
  if (p.recurring) recurring = p.recurring;
  if (p.defaultColor) defaultColor = p.defaultColor;
  renderGrid();
});
api.onDayChanged(({ key, day: d }) => {
  if (d) data[key] = d; else delete data[key];
  renderGrid();
});
api.onDayClosed(() => { selectedKeys = []; selectedMode = null; renderGrid(); });

// Bigger calendar = more lines per day box
new ResizeObserver(() => { if (Math.round(lineAreaPx()) !== lastArea) renderGrid(); }).observe($('grid'));

// Keep "today" correct if the widget runs past midnight
setInterval(() => {
  const k = keyOf(new Date());
  if (k !== lastToday) { lastToday = k; renderGrid(); }
}, 60000);

(async function init() {
  settings = await api.getSettings();
  applyLanguageSettings(settings);
  applyI18n();
  const st = await api.getStore();
  data = st.days || {};
  categories = st.categories || [];
  birthdays = st.birthdays || [];
  yearly = st.yearly || [];
  recurring = st.recurring || [];
  defaultColor = st.defaultColor || defaultColor;
  applySettings();
  renderWeekdays();
  renderGrid();
})();
