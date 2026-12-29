const $ = id => document.getElementById(id);
const PALETTE = ['#7b5ea7', '#3f9d72', '#d1603d', '#3b82c4', '#b08a2e', '#c0507a'];

let settings = { dark: false, transparency: 5, settingsTransparency: 5 };
let store = { categories: [], birthdays: [], yearly: [], recurring: [] };
let editing = false;

/* ---------- window + tabs ---------- */
$('close').addEventListener('click', () => api.closeSettings());
document.addEventListener('keydown', e => { if (e.key === 'Escape') api.closeSettings(); });

function showTab(name) {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  document.querySelectorAll('main section').forEach(s => { s.hidden = s.id !== 'tab-' + name; });
}
document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
api.onShowTab(showTab);

/* ---------- general ---------- */
function applyLook() {
  const root = document.documentElement;
  root.dataset.theme = settings.dark ? 'dark' : 'light';
  root.style.setProperty('--alpha', String(1 - settings.settingsTransparency / 100));
  applyFont(settings.font);
  applyTheme(settings.theme);
  applyPalette(settings);
}

// A slider and a number box that stay in sync; either one can be used.
function bindSlider(range, num, initial, onChange) {
  range.value = num.value = initial;
  range.addEventListener('input', () => { num.value = range.value; onChange(Number(range.value)); });
  num.addEventListener('input', () => {
    if (num.value === '') return;
    const v = Math.min(70, Math.max(0, Math.round(Number(num.value))));
    range.value = v;
    onChange(v);
  });
  num.addEventListener('change', () => { num.value = range.value; });   // tidy up what was typed
}

function markSide() {
  document.querySelectorAll('#optSide button').forEach(b => b.classList.toggle('on', b.dataset.side === settings.panelSide));
}
document.querySelectorAll('#optSide button').forEach(b => b.addEventListener('click', () => {
  settings.panelSide = b.dataset.side;
  api.setSettings({ panelSide: settings.panelSide });
  markSide();
}));

/* ---------- themes ---------- */
function renderThemes() {
  const sel = $('optTheme');
  sel.innerHTML = '';
  THEMES.forEach(th => {
    const o = new Option(t('theme.' + th.id), th.id);
    if (th.colors) { o.style.background = th.colors[0]; o.style.color = th.colors[4]; }   // each entry in its own colors
    sel.appendChild(o);
  });
  if (!THEMES.some(th => th.id === settings.theme)) settings.theme = 'default';
  sel.value = settings.theme;

  const box = $('themeSwatches');
  box.innerHTML = '';
  ((THEMES.find(th => th.id === settings.theme) || {}).colors || []).forEach(c => {
    const dot = document.createElement('span');
    dot.className = 'swatch';
    dot.style.background = c;
    box.appendChild(dot);
  });

  const isDefault = settings.theme === 'default';
  $('optDark').disabled = !isDefault;                 // a theme replaces light / dark mode
  $('themeNote').textContent = isDefault ? '' : t('theme.darkNote');
  renderPalette();
}
$('optTheme').addEventListener('change', e => {
  settings.theme = e.target.value;
  api.setSettings({ theme: settings.theme });
  applyTheme(settings.theme);
  applyPalette(settings);
  renderThemes();
});

/* ---------- editable colors ---------- */
const colorEdits = () => (settings.colors || {})[paletteKey(settings)] || {};
let colorSendTimer = null;

// The colors of the selected theme itself, without the person's edits: take the edits off for a moment and read.
function baseColors() {
  const root = document.documentElement;
  PALETTE_VARS.forEach(v => root.style.removeProperty(v));
  const cs = getComputedStyle(root);
  const val = v => cs.getPropertyValue(v).trim();
  const triple = v => val(v).split(',').map(n => parseFloat(n));
  const base = { hex: {}, surfaces: {}, paper: triple('--paper-rgb') };
  EDITABLE_COLORS.forEach(c => {
    if (c.kind === 'hex') base.hex[c.id] = rgbToHex(hexToRgb(val(c.var)));
    else if (c.kind === 'rgb') base.hex[c.id] = rgbToHex(triple(c.var));
    else base.surfaces[c.id] = { rgb: triple(c.var), a: parseFloat(val(c.baseAlpha)) };
  });
  applyPalette(settings);                       // and put the edits back
  return base;
}

function renderPalette() {
  const list = $('paletteList');
  list.innerHTML = '';
  const base = baseColors();
  const edits = colorEdits();
  const paper = edits.background ? hexToRgb(edits.background) : base.paper;
  EDITABLE_COLORS.forEach(c => {
    let shown = edits[c.id];
    if (!shown && c.kind === 'surface') {        // day boxes, weekends, holidays: show the color you actually see
      const s = base.surfaces[c.id];
      shown = rgbToHex(s.rgb.map((v, i) => v * s.a + paper[i] * (1 - s.a)));
    }
    if (!shown) shown = base.hex[c.id];

    const row = document.createElement('label');
    row.className = 'colorRow' + (edits[c.id] ? ' edited' : '');
    const name = document.createElement('span');
    name.textContent = t('color.' + c.id);
    const input = document.createElement('input');
    input.type = 'color';
    input.value = shown;
    input.addEventListener('input', () => setColor(c.id, input.value, row));   // live while dragging in the picker
    row.append(name, input);
    list.appendChild(row);
  });
  $('paletteReset').disabled = !Object.keys(edits).length;
  $('paletteName').textContent = settings.theme === 'default'
    ? `${t('theme.default')} · ${t(settings.dark ? 'palette.dark' : 'palette.light')}`
    : t('theme.' + settings.theme);
}

function setColor(id, hex, row) {
  const key = paletteKey(settings);
  settings.colors = { ...(settings.colors || {}) };
  settings.colors[key] = { ...(settings.colors[key] || {}), [id]: hex.toLowerCase() };
  applyPalette(settings);
  row.classList.add('edited');
  $('paletteReset').disabled = false;
  clearTimeout(colorSendTimer);                 // saved a moment after the last change, not on every step
  colorSendTimer = setTimeout(() => api.setSettings({ colors: settings.colors }), 120);
}

$('paletteReset').addEventListener('click', () => {
  const next = { ...(settings.colors || {}) };
  delete next[paletteKey(settings)];            // back to the theme's own colors
  settings.colors = next;
  clearTimeout(colorSendTimer);
  applyPalette(settings);
  api.setSettings({ colors: settings.colors });
  renderPalette();
});

/* ---------- font: any font installed on this PC ---------- */
let fontFamilies = null;
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

async function loadFonts() {
  if (fontFamilies) return fontFamilies;
  let names = [];
  try {                                          // the browser knows every installed font ...
    if (window.queryLocalFonts) names = (await withTimeout(window.queryLocalFonts(), 4000)).map(f => f.family);
  } catch { /* not allowed here: ask the main process instead */ }
  if (!names.length) names = await api.listFonts();   // ... and so does Windows
  fontFamilies = [...new Set(names.filter(n => n && !n.startsWith('@')))].sort((a, b) => a.localeCompare(b));
  return fontFamilies;
}

const fontStyle = name => `"${String(name).replace(/["'\\;{}<>]/g, '')}", Verdana, sans-serif`;

function renderFontButton() {
  const b = $('fontBtn');
  b.textContent = settings.font;
  b.style.fontFamily = fontStyle(settings.font);   // the button previews the current font
}

function chooseFont(name) {
  settings.font = name;
  api.setSettings({ font: name });
  applyFont(name);
  renderFontButton();
  $('fontBox').hidden = true;
}

function fontItem(family, label, on) {
  const b = document.createElement('button');
  b.className = 'fontitem' + (on ? ' on' : '');
  b.textContent = label;
  b.style.fontFamily = fontStyle(family);          // every font is shown in itself
  b.addEventListener('click', () => chooseFont(family));
  return b;
}

function renderFontList() {
  const list = $('fontList');
  list.innerHTML = '';
  const typed = $('fontSearch').value.trim();
  const names = (fontFamilies || []).filter(n => n.toLowerCase().includes(typed.toLowerCase()));
  if (typed && !names.some(n => n.toLowerCase() === typed.toLowerCase())) {
    list.appendChild(fontItem(typed, t('lang.fontUse', { name: typed }), false));   // a name that isn't listed can still be used
  }
  names.forEach(n => list.appendChild(fontItem(n, n, n === settings.font)));
  if (!names.length && !typed) {
    const p = document.createElement('div');
    p.className = 'empty';
    p.textContent = t('lang.fontEmpty');
    list.appendChild(p);
  }
}

$('fontBtn').addEventListener('click', async () => {
  const box = $('fontBox');
  box.hidden = !box.hidden;
  if (box.hidden) return;
  $('fontList').textContent = t('lang.fontLoading');
  await loadFonts();
  $('fontSearch').value = '';
  renderFontList();
  $('fontSearch').focus();
  const current = $('fontList').querySelector('.on');
  if (current) current.scrollIntoView({ block: 'center' });
});
$('fontSearch').addEventListener('input', renderFontList);
$('fontSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') { const first = $('fontList').querySelector('.fontitem'); if (first) first.click(); }
  if (e.key === 'Escape') { e.stopPropagation(); $('fontBox').hidden = true; }
});
$('fontReset').addEventListener('click', () => chooseFont('Verdana'));

function renderAbout() {
  $('aboutName').textContent = settings.appName;
  $('aboutVersion').textContent = t('about.version', { v: settings.version });
}

// everything the language touches: static text, the lists, weekday names, the About page
function applyLanguage() {
  applyLanguageSettings(settings);
  applyI18n();
  fillAddSelects();
  buildAddForm();
  renderCategories();
  renderBirthdays();
  renderYearly();
  renderRecurring();
  renderData();
  renderAbout();
  renderFontButton();
  renderThemes();
  if (!$('fontBox').hidden) renderFontList();
}
// three independent language settings: interface, holiday names, day and month names
[['optLang', 'language'], ['optHolLang', 'holidayLanguage'], ['optDateLang', 'dateLanguage']].forEach(([id, key]) => {
  $(id).addEventListener('change', e => {
    settings[key] = e.target.value;
    api.setSettings({ [key]: settings[key] });
    applyLanguage();
  });
});

$('optAuto').addEventListener('change', e => api.setAutoStart(e.target.checked));
$('optDark').addEventListener('change', e => {
  settings.dark = e.target.checked;
  api.setSettings({ dark: settings.dark });
  applyLook();
  renderPalette();
});

/* ---------- categories ---------- */
const saveCategories = () => { api.patchStore({ categories: store.categories }); fillAddSelects(); };

function renderCategories() {
  const list = $('catList');
  list.innerHTML = '';

  // events without a category use this color
  const defRow = document.createElement('div');
  defRow.className = 'catRow';
  const defColor = document.createElement('input');
  defColor.type = 'color';
  defColor.value = store.defaultColor;
  defColor.addEventListener('change', () => {
    store.defaultColor = defColor.value;
    api.patchStore({ defaultColor: store.defaultColor });
  });
  const defName = document.createElement('span');
  defName.className = 'name fixed';
  defName.textContent = t('common.noCategory');
  defRow.append(defColor, defName);
  list.appendChild(defRow);

  store.categories.forEach(c => {
    const row = document.createElement('div');
    row.className = 'catRow';

    const color = document.createElement('input');
    color.type = 'color';
    color.value = c.color;
    color.addEventListener('change', () => { c.color = color.value; saveCategories(); });

    const name = document.createElement('input');
    name.className = 'name';
    name.value = c.name;
    name.addEventListener('change', () => {
      c.name = name.value.trim() || c.name;
      name.value = c.name;
      saveCategories();
    });

    row.append(color, name);
    if (c.id !== 'birthdays') {               // the birthday category is used by the birthday list
      const del = document.createElement('button');
      del.className = 'x';
      del.textContent = '✕';
      del.title = t('cat.delete');
      del.addEventListener('click', () => {
        store.categories = store.categories.filter(x => x.id !== c.id);
        saveCategories();
        renderCategories();
      });
      row.appendChild(del);
    }
    list.appendChild(row);
  });
}

function fillAddSelects() {
  fillCatSelect($('yCat'), $('yCat').value);
  recurringTabs.forEach(tab => tab.refreshCats());
}

$('catAdd').addEventListener('click', () => {
  store.categories.push({
    id: 'c_' + Date.now().toString(36),
    name: t('cat.newName'),
    color: PALETTE[store.categories.length % PALETTE.length],
  });
  saveCategories();
  renderCategories();
  const names = document.querySelectorAll('.catRow .name');
  const last = names[names.length - 1];
  last.focus();
  last.select();
});

/* ---------- birthdays ---------- */
function parseDate(s) {
  const m = s.trim().match(/^(\d{1,2})[./\-\s](\d{1,2})(?:[./\-\s](\d{4}))?$/);
  if (!m) return null;
  const day = +m[1], month = +m[2], year = m[3] ? +m[3] : null;
  if (month < 1 || month > 12 || day < 1) return null;
  if (day > new Date(year || 2000, month, 0).getDate()) return null;   // 2000 is a leap year
  if (year && (year < 1900 || year > new Date().getFullYear())) return null;
  return { day, month, year };
}
const fmtDate = b => `${pad(b.day)}/${pad(b.month)}${b.year ? '/' + b.year : ''}`;
const saveBirthdays = () => api.patchStore({ birthdays: store.birthdays });

function renderBirthdays() {
  const list = $('bdList');
  list.innerHTML = '';
  [...store.birthdays]
    .sort((a, b) => a.month - b.month || a.day - b.day || a.name.localeCompare(b.name))
    .forEach(b => {
      const row = document.createElement('div');
      row.className = 'bdRow';

      if (editing) {
        const name = document.createElement('input');
        name.className = 'who';
        name.value = b.name;
        name.addEventListener('change', () => {
          const v = name.value.trim();
          if (!v) { name.value = b.name; return; }
          b.name = v;
          $('bdError').textContent = '';
          saveBirthdays();
        });

        const date = document.createElement('input');
        date.className = 'when';
        date.value = fmtDate(b);
        date.addEventListener('change', () => {
          const d = parseDate(date.value);
          if (!d) { $('bdError').textContent = t('err.date'); date.value = fmtDate(b); return; }
          $('bdError').textContent = '';
          Object.assign(b, d);
          saveBirthdays();
          renderBirthdays();
        });
        row.append(name, date);
      } else {
        const who = document.createElement('span');
        who.className = 'who';
        who.textContent = b.name;
        const when = document.createElement('span');
        when.className = 'when';
        when.textContent = fmtDate(b);
        row.append(who, when);
      }

      const del = document.createElement('button');
      del.className = 'x';
      del.textContent = '✕';
      del.title = t('common.remove');
      del.addEventListener('click', () => {
        store.birthdays = store.birthdays.filter(x => x.id !== b.id);
        saveBirthdays();
        renderBirthdays();
      });
      row.appendChild(del);
      list.appendChild(row);
    });
}

function addBirthday() {
  const name = $('bdName').value.trim();
  const date = parseDate($('bdDate').value);
  if (!name) { $('bdError').textContent = t('err.name'); return; }
  if (!date) { $('bdError').textContent = t('err.date'); return; }
  $('bdError').textContent = '';
  store.birthdays.push({ id: 'b_' + Date.now().toString(36), name, ...date });
  saveBirthdays();
  renderBirthdays();
  $('bdName').value = '';
  $('bdDate').value = '';
  $('bdName').focus();
}
$('bdAdd').addEventListener('click', addBirthday);
['bdName', 'bdDate'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') addBirthday(); }));
$('bdEdit').addEventListener('change', e => { editing = e.target.checked; renderBirthdays(); });


/* ---------- shared bits for the yearly + recurring lists ---------- */
const colorOf = id => (store.categories.find(c => c.id === id) || {}).color || store.defaultColor;
const catName = id => (store.categories.find(c => c.id === id) || {}).name || t('common.noCategory');

function fillCatSelect(sel, value) {
  sel.innerHTML = '';
  sel.appendChild(new Option(t('common.noCategory'), ''));
  store.categories.forEach(c => sel.appendChild(new Option(c.name, c.id)));
  sel.value = store.categories.some(c => c.id === value) ? value : '';
}
function catSelectEl(value) {
  const sel = document.createElement('select');
  fillCatSelect(sel, value);
  return sel;
}
function dotEl(color) {
  const d = document.createElement('span');
  d.className = 'dot';
  d.style.setProperty('--c', color);
  return d;
}
function xButton(title, onClick) {
  const b = document.createElement('button');
  b.className = 'x';
  b.textContent = '✕';
  b.title = title;
  b.addEventListener('click', onClick);
  return b;
}

/* ---------- yearly events ---------- */
let yEditing = false;
const saveYearly = () => api.patchStore({ yearly: store.yearly });

function renderYearly() {
  const list = $('yList');
  list.innerHTML = '';
  [...store.yearly]
    .sort((a, b) => a.month - b.month || a.day - b.day || a.name.localeCompare(b.name))
    .forEach(y => {
      const row = document.createElement('div');
      row.className = 'bdRow';

      if (yEditing) {
        const name = document.createElement('input');
        name.className = 'who';
        name.value = y.name;
        name.addEventListener('change', () => {
          const v = name.value.trim();
          if (!v) { name.value = y.name; return; }
          y.name = v;
          $('yError').textContent = '';
          saveYearly();
        });
        const date = document.createElement('input');
        date.className = 'when';
        date.value = fmtDate(y);
        date.addEventListener('change', () => {
          const d = parseDate(date.value);
          if (!d) { $('yError').textContent = t('err.date'); date.value = fmtDate(y); return; }
          $('yError').textContent = '';
          Object.assign(y, d);
          saveYearly();
          renderYearly();
        });
        const sel = catSelectEl(y.cat);
        sel.addEventListener('change', () => { y.cat = sel.value || null; saveYearly(); });
        row.append(name, date, sel);
      } else {
        const who = document.createElement('span');
        who.className = 'who';
        who.textContent = y.name;
        const cat = document.createElement('span');
        cat.className = 'catname';
        cat.append(dotEl(colorOf(y.cat)), document.createTextNode(catName(y.cat)));
        const when = document.createElement('span');
        when.className = 'when';
        when.textContent = fmtDate(y);
        row.append(who, cat, when);
      }
      row.appendChild(xButton(t('common.remove'), () => {
        store.yearly = store.yearly.filter(x => x.id !== y.id);
        saveYearly();
        renderYearly();
      }));
      list.appendChild(row);
    });
}

function addYearly() {
  const name = $('yName').value.trim();
  const date = parseDate($('yDate').value);
  if (!name) { $('yError').textContent = t('err.name'); return; }
  if (!date) { $('yError').textContent = t('err.date'); return; }
  $('yError').textContent = '';
  store.yearly.push({ id: 'y_' + Date.now().toString(36), name, ...date, cat: $('yCat').value || null });
  saveYearly();
  renderYearly();
  $('yName').value = '';
  $('yDate').value = '';
  $('yCat').value = '';
  $('yName').focus();
}
$('yAdd').addEventListener('click', addYearly);
['yName', 'yDate'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') addYearly(); }));
$('yEdit').addEventListener('change', e => { yEditing = e.target.checked; renderYearly(); });

/* ---------- recurring events: weekly ones and continuous ones, each in its own tab ---------- */
const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 0];   // JS getDay() values, Monday first
const weekName = d => fmt(new Date(2024, 0, 1 + ((d + 6) % 7)), { weekday: 'short' });   // 2024-01-01 is a Monday
const saveRecurring = () => api.patchStore({ recurring: store.recurring });

const keyText = k => { const [y, m, d] = k.split('-'); return `${d}/${m}/${y}`; };

function daysLabel(days) {
  const set = new Set(days);
  if (set.size === 7) return t('rec.everyDay');
  if (set.size === 5 && [1, 2, 3, 4, 5].every(d => set.has(d))) return t('rec.weekdays');
  if (set.size === 2 && set.has(6) && set.has(0)) return t('rec.weekends');
  return WEEK_DAYS.filter(d => set.has(d)).map(weekName).join(', ');
}

// f = what the form holds -> { data } or { error }
function checkRecurring(f) {
  const title = f.title.trim();
  if (!title) return { error: t('rec.errTitle') };

  if (f.mode === 'span') {                      // one bar across the days: the period is needed
    const r = parseDateRange(f.period);         // any year is fine, also years ahead
    if (r.state === 'empty' || r.state === 'incomplete') return { error: t('rec.errSpanDates') };
    if (r.state === 'invalid') return { error: t('rec.errPeriod') };
    return { data: { mode: 'span', title, time: null, days: [], from: r.from, until: r.until } };
  }

  // weekly: weekdays and an optional time, nothing else
  if (!f.days.length) return { error: t('rec.errDays') };
  let time = null;
  if (f.time.trim()) {
    time = parseTime(f.time);
    if (!time) return { error: t('rec.errTime') };
  }
  return { data: { mode: 'weekly', title, time, days: f.days, from: null, until: null } };
}

function dayChips(selected, onToggle) {
  const wrap = document.createElement('div');
  wrap.className = 'daychips';
  WEEK_DAYS.forEach(d => {
    const b = document.createElement('button');
    b.textContent = weekName(d);
    b.classList.toggle('on', selected.has(d));
    b.addEventListener('click', () => {
      if (selected.has(d)) selected.delete(d); else selected.add(d);
      b.classList.toggle('on', selected.has(d));
      if (onToggle) onToggle();
    });
    wrap.appendChild(b);
  });
  return wrap;
}

// The fields for one event (used for the add form and for each row in edit mode).
// mode 'weekly': title, time, category and weekdays.  mode 'span': title, category and ONE period field.
// init: { title, time, cat, days, period }  (period as "DD/MM/YYYY – DD/MM/YYYY")
function recurringForm(mode, init, { onChange, onEnter } = {}) {
  const span = mode === 'span';
  const days = new Set(init.days || []);
  const changed = () => { if (onChange) onChange(); };

  const wrap = document.createElement('div');
  wrap.className = 'addcol';

  const title = document.createElement('input');
  title.className = 'grow';
  title.placeholder = t('rec.titlePlaceholder');
  title.value = init.title || '';
  const sel = document.createElement('select');
  fillCatSelect(sel, init.cat);
  const line1 = document.createElement('div');
  line1.className = 'addline';
  line1.appendChild(title);

  let time = null, period = null, line2 = null;
  if (!span) {
    time = document.createElement('input');
    time.className = 'time';
    time.placeholder = 'HH:MM';
    time.value = init.time || '';
    line1.appendChild(time);
  }
  line1.appendChild(sel);
  wrap.appendChild(line1);

  if (!span) {
    wrap.appendChild(dayChips(days, changed));
  } else {
    period = document.createElement('input');    // first and last day in one field, picked on one calendar
    period.className = 'period';
    period.placeholder = t('cont.periodPlaceholder');
    period.value = init.period || '';
    attachRangePicker(period);
    line2 = document.createElement('div');
    line2.className = 'addline';
    line2.appendChild(period);
    wrap.appendChild(line2);
  }

  [title, time, period].filter(Boolean).forEach(i => {
    i.addEventListener('change', changed);
    if (onEnter) i.addEventListener('keydown', e => { if (e.key === 'Enter') onEnter(); });
  });
  sel.addEventListener('change', changed);

  return {
    el: wrap,
    line1,
    line2: line2 || line1,                       // where the Add button goes
    read: () => ({
      mode, title: title.value, time: time ? time.value : '', cat: sel.value,
      days: span ? [] : [...days], period: period ? period.value : '',
    }),
    refreshCats: () => fillCatSelect(sel, sel.value),
  };
}

// One tab's worth of events: the add form, the list, and the "Editing enabled" switch.
// ids: the element ids of this tab ({ form, error, edit, list }).
function recurringTab(mode, ids) {
  let editing = false;
  let addForm = null;
  const setError = msg => { $(ids.error).textContent = msg; };
  const sortKey = r => (mode === 'span' ? r.from : (r.time || ''));

  function render() {
    const box = $(ids.list);
    box.innerHTML = '';
    store.recurring
      .filter(r => (r.mode || 'weekly') === mode)
      .sort((a, b) => sortKey(a).localeCompare(sortKey(b)) || a.title.localeCompare(b.title))
      .forEach(r => {
        const row = document.createElement('div');
        row.className = 'recRow';
        const remove = () => {
          store.recurring = store.recurring.filter(x => x.id !== r.id);
          saveRecurring();
          render();
        };

        if (!editing) {
          const top = document.createElement('div');
          top.className = 'top';
          const who = document.createElement('span');
          who.className = 'who';
          who.textContent = r.title;
          top.append(dotEl(colorOf(r.cat)), who, xButton(t('common.remove'), remove));

          const meta = document.createElement('div');
          meta.className = 'meta';
          if (mode === 'span') {
            meta.textContent = `${keyText(r.from)} – ${keyText(r.until)}`;
          } else {
            meta.textContent = [daysLabel(r.days), r.time || t('rec.allDay')].join(' · ');
            const skipped = (r.skip || []).length;          // days removed one by one from the calendar
            if (skipped) {
              const restore = document.createElement('button');
              restore.className = 'linkbtn';
              restore.textContent = t('rec.restore');
              restore.addEventListener('click', () => { r.skip = []; api.restoreRecurring(r.id); render(); });
              meta.append(` · ${tn('skipped', skipped)} · `, restore);
            }
          }
          row.append(top, meta);
        } else {
          // save whatever is valid; if something isn't, say so and put the old values back
          const form = recurringForm(mode, {
            title: r.title, time: r.time, cat: r.cat, days: r.days,
            period: r.from && r.until ? `${keyText(r.from)} – ${keyText(r.until)}` : '',
          }, {
            onChange: () => {
              const f = form.read();
              const res = checkRecurring(f);
              if (res.error) { setError(res.error); render(); return; }
              setError('');
              Object.assign(r, res.data, { cat: f.cat || null });
              saveRecurring();
            },
          });
          form.line1.appendChild(xButton(t('common.remove'), remove));
          row.appendChild(form.el);
        }
        box.appendChild(row);
      });
  }

  function add() {
    const f = addForm.read();
    const res = checkRecurring(f);
    if (res.error) { setError(res.error); return; }
    setError('');
    store.recurring.push({ id: 'r_' + Date.now().toString(36), ...res.data, cat: f.cat || null });
    saveRecurring();
    render();
    buildAdd();
  }

  function buildAdd() {
    const box = $(ids.form);
    box.innerHTML = '';
    addForm = recurringForm(mode, {}, { onEnter: add });
    const btn = document.createElement('button');
    btn.className = 'primary';
    btn.textContent = t('common.add');
    btn.addEventListener('click', add);
    addForm.line2.appendChild(btn);
    box.appendChild(addForm.el);
  }

  $(ids.edit).addEventListener('change', e => { editing = e.target.checked; render(); });
  return { render, buildAdd, refreshCats: () => { if (addForm) addForm.refreshCats(); } };
}

const weeklyTab = recurringTab('weekly', { form: 'rForm', error: 'rError', edit: 'rEdit', list: 'rList' });
const spanTab = recurringTab('span', { form: 'cForm', error: 'cError', edit: 'cEdit', list: 'cList' });
const recurringTabs = [weeklyTab, spanTab];
function renderRecurring() { recurringTabs.forEach(tab => tab.render()); }
function buildAddForm() { recurringTabs.forEach(tab => tab.buildAdd()); }

// a day was removed (or restored) from a recurring event somewhere else: keep this window's list current
api.onStoreChanged(p => {
  if (!p.recurring) return;
  store.recurring = p.recurring;
  renderRecurring();
});

/* ---------- save location ---------- */
function renderData() {
  const isDefault = settings.dataDir === settings.defaultDir;
  $('dirPath').textContent = settings.dataDir;
  $('dirNote').textContent = isDefault ? t('data.isDefault') : '';
  $('dirReset').disabled = isDefault;
}
async function afterDirChange(newSettings) {
  settings = { ...settings, ...newSettings };
  store = await api.getStore();
  renderData();
  renderCategories();
  fillAddSelects();
  renderBirthdays();
  renderYearly();
  renderRecurring();
}
$('dirChoose').addEventListener('click', async () => afterDirChange(await api.chooseDataDir()));
$('dirReset').addEventListener('click', async () => afterDirChange(await api.resetDataDir()));
$('dirOpen').addEventListener('click', () => api.openDataDir());

/* ---------- start ---------- */
(async function init() {
  settings = await api.getSettings();
  store = await api.getStore();
  applyLanguageSettings(settings);
  applyI18n();
  $('optLang').value = settings.language;
  $('optHolLang').value = settings.holidayLanguage;
  $('optDateLang').value = settings.dateLanguage;
  $('optAuto').checked = settings.autoStart;
  $('optDark').checked = settings.dark;
  bindSlider($('optTrans'), $('optTransNum'), settings.transparency, v => {
    settings.transparency = v;
    api.setSettings({ transparency: v });
  });
  bindSlider($('optSTrans'), $('optSTransNum'), settings.settingsTransparency, v => {
    settings.settingsTransparency = v;
    api.setSettings({ settingsTransparency: v });
    applyLook();
  });
  applyLook();
  markSide();
  renderCategories();
  fillAddSelects();
  buildAddForm();
  renderBirthdays();
  renderYearly();
  renderRecurring();
  renderData();
  renderAbout();
  renderFontButton();
  renderThemes();
})();
