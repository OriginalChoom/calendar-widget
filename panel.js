// The day window: full editor (schedule, all-day items, notes) or a clean read-only schedule.
const $ = id => document.getElementById(id);
const uid = () => Date.now() + Math.random();

let key = null;                                  // date being edited, e.g. "2026-11-12"
let viewKeys = [];                               // dates in the schedule view (several when comparing)
let allDays = {};                                // every day's data, for the schedule view
let day = { note: '', events: [] };              // events: [{ id, time: "HH:MM" | null, title, cat }]
let categories = [];
let birthdays = [];
let yearly = [];                                 // yearly events (anniversaries …)
let recurring = [];                              // weekly recurring events
let defaultColor = '#8f3e2b';
let mode = 'edit';                               // 'edit' or 'view'
let settings = { dark: false, transparency: 5 };
let editing = null;                              // { kind: 'ev' | 'ad', id }
let noteTimer = null;

const catById = id => categories.find(c => c.id === id) || null;
const catColor = id => (catById(id) || {}).color || defaultColor;
const byTime = (a, b) => a.time.localeCompare(b.time) || String(a.title).localeCompare(String(b.title));
const timedEvents = () => [...day.events, ...recurringOn(key, recurring)].filter(e => e.time).sort(byTime);

function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = settings.dark ? 'dark' : 'light';
  root.style.setProperty('--alpha', String(1 - settings.transparency / 100));
  applyFont(settings.font);
  applyTheme(settings.theme);
  applyPalette(settings);
}

const timeError = () => t('panel.errTime');
const showErr = msg => { $('evErr').textContent = msg; };

/* ---------- saving ---------- */
function send() {
  if (!key) return;
  const empty = !day.note.trim() && !day.events.length;
  api.updateDay({ key, day: empty ? null : day });
}
function flushNote() {
  if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; send(); }
}
function changed() { send(); renderLists(); }

/* ---------- category pickers ---------- */
function fillCats() {
  ['evCat', 'adCat'].forEach(id => {
    const sel = $(id);
    const keep = sel.value;
    sel.innerHTML = '';
    sel.appendChild(new Option(t('common.noCategory'), ''));
    categories.forEach(c => sel.appendChild(new Option(c.name, c.id)));
    sel.value = catById(keep) ? keep : '';
  });
}

/* ---------- list rows (editor) ---------- */
const repeatMark = () => ({ glyph: '↻', title: t('panel.repeats') });
const spanMark = () => ({ glyph: '↔', title: t('panel.span') });

function chip({ time, text, color, wrap, isStatic, mark, removable }) {
  const el = document.createElement('div');
  el.className = 'item' + (wrap ? ' wrap' : '') + (isStatic ? ' static' : '') + (removable ? ' hasx' : '');
  if (time) {
    const b = document.createElement('b');
    b.textContent = time;
    el.appendChild(b);
  }
  const s = document.createElement('span');
  s.textContent = text;
  el.appendChild(s);
  if (mark) {
    const r = document.createElement('i');
    r.className = 'rep';
    r.textContent = mark.glyph;
    r.title = mark.title;
    el.appendChild(r);
  }
  el.style.setProperty('--c', color);
  el.style.setProperty('--on', onColor(color));
  return el;
}

// A weekly recurring event on this day: read-only here, but it can be removed from this one day.
function recurringRow(ev) {
  const el = chip({ time: ev.time, text: ev.title, color: catColor(ev.cat), isStatic: true, mark: repeatMark(), removable: true });
  const del = document.createElement('button');
  del.className = 'x';
  del.textContent = '✕';
  del.title = t('panel.removeOne');
  del.addEventListener('click', () => api.skipRecurring({ id: ev.recId, key }));
  el.appendChild(del);
  return el;
}

function removeEvent(id) {
  day.events = day.events.filter(e => e.id !== id);
  changed();
}

function rowEl(ev, kind) {
  const el = chip({
    time: kind === 'ev' ? ev.time : null,
    text: ev.title,
    color: catColor(ev.cat),
    wrap: kind === 'ad',
  });
  const del = document.createElement('button');
  del.className = 'x';
  del.textContent = '✕';
  del.title = t('common.delete');
  del.addEventListener('click', e => { e.stopPropagation(); removeEvent(ev.id); });
  el.appendChild(del);
  el.addEventListener('click', () => {
    editing = { kind, id: ev.id };
    renderLists();
    const first = document.querySelector('.editrow input, .editrow textarea');
    if (first) { first.focus(); first.select(); }
  });
  return el;
}

function editorEl(ev, kind) {
  const wrap = document.createElement('div');
  wrap.className = 'editrow';

  const title = document.createElement(kind === 'ev' ? 'input' : 'textarea');
  title.value = ev.title;
  wrap.appendChild(title);

  let time = null;
  if (kind === 'ev') {
    time = document.createElement('input');
    time.className = 'time';
    time.value = ev.time;
    wrap.appendChild(time);
  }

  const sel = document.createElement('select');
  sel.appendChild(new Option(t('common.noCategory'), ''));
  categories.forEach(c => sel.appendChild(new Option(c.name, c.id)));
  sel.value = catById(ev.cat) ? ev.cat : '';
  wrap.appendChild(sel);

  let done = false;
  const finish = commit => {
    if (done) return;
    done = true;
    if (commit) {
      const t = title.value.trim();
      if (kind === 'ev') {
        const tm = parseTime(time.value);
        if (!tm) showErr(timeError());
        else if (t) { ev.title = t; ev.time = tm; ev.cat = sel.value || null; showErr(''); }
      } else if (t) {
        ev.title = t;
        ev.cat = sel.value || null;
      } else {
        day.events = day.events.filter(e => e.id !== ev.id);   // clearing an all-day item removes it
      }
    }
    editing = null;
    changed();
  };

  wrap.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && e.target.tagName !== 'SELECT') { e.preventDefault(); finish(true); }
    if (e.key === 'Escape') { e.stopPropagation(); finish(false); }
  });
  wrap.addEventListener('focusout', e => { if (!wrap.contains(e.relatedTarget)) finish(true); });
  return wrap;
}

function emptyHint(text) {
  const p = document.createElement('div');
  p.className = 'empty';
  p.textContent = text;
  return p;
}

function renderLists() {
  if (mode === 'view') { renderView(); return; }

  // schedule: everything with a time, in time order
  const evList = $('evList');
  evList.innerHTML = '';
  const timed = timedEvents();
  timed.forEach(ev => {
    if (ev.recurring) {
      evList.appendChild(recurringRow(ev));
    } else {
      evList.appendChild(editing && editing.id === ev.id ? editorEl(ev, 'ev') : rowEl(ev, 'ev'));
    }
  });
  if (!timed.length) evList.appendChild(emptyHint(t('panel.emptySchedule')));

  // all day: birthdays first, then the items written here
  const adList = $('adList');
  adList.innerHTML = '';
  const bdays = birthdaysOn(key, birthdays);
  bdays.forEach(b => adList.appendChild(chip({
    text: `${b.name} · ${b.sub}`, color: catColor('birthdays'), isStatic: true,
  })));
  const ydays = yearlyOn(key, yearly);
  ydays.forEach(y => adList.appendChild(chip({
    text: y.sub ? `${y.name} · ${y.sub}` : y.name, color: catColor(y.cat), isStatic: true,
  })));
  const recAll = recurringOn(key, recurring).filter(r => !r.time);
  recAll.forEach(r => adList.appendChild(recurringRow(r)));
  const spanAll = spansOn(key, recurring);
  spanAll.forEach(sp => adList.appendChild(chip({ text: sp.title, color: catColor(sp.cat), isStatic: true, mark: spanMark() })));
  const allDay = day.events.filter(e => !e.time);
  allDay.forEach(ev => adList.appendChild(editing && editing.id === ev.id ? editorEl(ev, 'ad') : rowEl(ev, 'ad')));
  if (!bdays.length && !ydays.length && !recAll.length && !spanAll.length && !allDay.length) {
    adList.appendChild(emptyHint(t('panel.emptyAllDay')));
  }
}

/* ---------- the clean schedule view: one column per day ---------- */
function renderView() {
  const cols = $('vCols');
  cols.innerHTML = '';
  viewKeys.forEach(k => {
    const d = parseKey(k);
    const col = document.createElement('div');
    col.className = 'vcol';

    const head = document.createElement('div');
    head.className = 'vhead';
    const h = document.createElement('h2');
    h.textContent = fmt(d, { weekday: 'long' });
    const p = document.createElement('p');
    p.textContent = fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
    head.append(h, p);
    col.appendChild(head);

    const timed = [...((allDays[k] || {}).events || []), ...recurringOn(k, recurring)]
      .filter(e => e.time)
      .sort(byTime);
    timed.forEach(ev => {
      const row = document.createElement('div');
      row.className = 'vrow';
      row.style.setProperty('--c', catColor(ev.cat));
      const t = document.createElement('span');
      t.className = 'vtime';
      t.textContent = ev.time;
      const s = document.createElement('span');
      s.className = 'vtitle';
      s.textContent = ev.title;
      row.append(t, s);
      col.appendChild(row);
    });
    if (!timed.length) col.appendChild(emptyHint(t('panel.emptyView')));
    cols.appendChild(col);
  });

  requestAnimationFrame(fitView);
}

// let the window fit the content (days wrap into rows, so the height depends on the width)
function fitView() {
  const cols = $('vCols');
  api.fitPanel($('view').offsetHeight - cols.clientHeight + cols.scrollHeight);
}
let fitFrame = 0;
window.addEventListener('resize', () => {
  if (mode !== 'view') return;
  cancelAnimationFrame(fitFrame);
  fitFrame = requestAnimationFrame(fitView);
});

function renderAll() {
  if (mode === 'view') { renderView(); return; }
  const d = parseKey(key);
  $('dayTitle').textContent = fmt(d, { weekday: 'long' });
  $('daySub').textContent = fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
  $('dayHol').textContent = holidayName(key) || '';
  $('dayNote').value = day.note;
  $('evTitle').value = '';
  $('evTime').value = '';
  $('adText').value = '';
  showErr('');
  fillCats();
  renderLists();
}

/* ---------- adding ---------- */
function addEvent() {
  const title = $('evTitle').value.trim();
  const time = parseTime($('evTime').value);
  if (!title) { showErr(t('panel.errTitle')); return; }
  if (!time) { showErr(timeError()); return; }
  showErr('');
  day.events.push({ id: uid(), time, title, cat: $('evCat').value || null });
  $('evTitle').value = '';
  $('evTime').value = '';
  $('evCat').value = '';                         // back to "No category"
  changed();
  $('evTitle').focus();
}
$('evAdd').addEventListener('click', addEvent);
['evTitle', 'evTime'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') addEvent(); }));

function addAllDay() {
  const title = $('adText').value.trim();
  if (!title) return;
  day.events.push({ id: uid(), time: null, title, cat: $('adCat').value || null });
  $('adText').value = '';
  $('adCat').value = '';                         // back to "No category"
  changed();
  $('adText').focus();
}
$('adAdd').addEventListener('click', addAllDay);
$('adText').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addAllDay(); }   // Shift+Enter = new line
});

/* ---------- notes ---------- */
$('dayNote').addEventListener('input', e => {
  day.note = e.target.value;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { noteTimer = null; send(); }, 250);
});
$('dayNote').addEventListener('blur', flushNote);

/* ---------- closing ---------- */
function closePanel() { flushNote(); api.closeDay(); }
$('close').addEventListener('click', closePanel);
$('vClose').addEventListener('click', closePanel);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });

/* ---------- messages from the main process ---------- */
const setSide = side => { document.documentElement.dataset.side = side || 'right'; };
const setMode = m => { mode = m === 'view' ? 'view' : 'edit'; document.documentElement.dataset.mode = mode; };

const copyDay = d => (d ? { note: d.note || '', events: (d.events || []).map(e => ({ ...e })) } : { note: '', events: [] });

api.onPanelSide(setSide);
api.onSettingsChanged(s => {
  const languageChanged = languageSettingsChanged(settings, s);
  settings = { ...settings, ...s };
  applySettings();
  if (languageChanged) {
    applyLanguageSettings(settings);
    applyI18n();
    if (mode === 'view' ? viewKeys.length : key) renderAll();   // dates, labels and hints in the new language
  }
});
api.onStoreChanged(p => {
  if (p.categories) categories = p.categories;
  if (p.birthdays) birthdays = p.birthdays;
  if (p.yearly) yearly = p.yearly;
  if (p.recurring) recurring = p.recurring;
  if (p.defaultColor) defaultColor = p.defaultColor;
  if (p.days) allDays = p.days;
  if (p.days && key && mode === 'edit') {
    day = copyDay(p.days[key]);
    $('dayNote').value = day.note;
  }
  if (mode === 'view') { if (viewKeys.length) renderView(); }
  else if (key) { fillCats(); renderLists(); }
});

api.onDaySelect(async ({ key: next, keys, side, mode: m }) => {
  flushNote();                                   // save what was typed on the previous day
  setSide(side);
  setMode(m);
  const st = await api.getStore();
  categories = st.categories || [];
  birthdays = st.birthdays || [];
  yearly = st.yearly || [];
  recurring = st.recurring || [];
  defaultColor = st.defaultColor || defaultColor;
  allDays = st.days || {};
  editing = null;
  if (mode === 'view') {
    viewKeys = keys || [];
    key = null;
    day = copyDay(null);
  } else {
    key = next;
    day = copyDay(allDays[next]);
  }
  renderAll();
});

(async function init() {
  settings = await api.getSettings();
  applyLanguageSettings(settings);
  applyI18n();
  applySettings();
})();
