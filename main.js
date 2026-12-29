const { app, BrowserWindow, Tray, Menu, ipcMain, screen, dialog, shell, nativeImage } = require('electron');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const I18N = require('./i18n.js');

const APP_NAME = 'Calendar Widget';     // shown in the About page and as the window title

// Keep notes and settings in one fixed folder, whether the app is started with `npm start` or is the
// installed .exe (whose display name differs from the project name). Don't change this later.
app.setPath('userData', path.join(app.getPath('appData'), 'calendar-widget'));

const CAL_W_DEFAULT = 560, CAL_H_DEFAULT = 620;
const CAL_MIN_W = 420, CAL_MIN_H = 420;
const PANEL_W_DEFAULT = 350, PANEL_H_DEFAULT = 420, PANEL_MIN = 300;
const GAP = 10;        // space between the calendar and the day panel
const MARGIN = 20;
const SET_W_DEFAULT = 680, SET_H_DEFAULT = 640;
const SET_MIN_W = 520, SET_MIN_H = 420;
const DATA_FILE = 'calendar-data.json';
const VIEW_W = 300;    // width of the clean read-only schedule view (one day)
const COL_W = 230;     // extra width for each additional day when comparing schedules
const HEX = /^#[0-9a-f]{6}$/i;
const DEFAULT_COLOR = '#8f3e2b';   // color of events without a category (changeable in settings)
const SIDES = ['left', 'right', 'top', 'bottom'];
const OPPOSITE = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };

const DEFAULT_CATEGORIES = [
  { id: 'birthdays', name: 'Birthdays', color: '#c0507a' },
  { id: 'doctor', name: 'Doctor appointments', color: '#2f7da8' },
  { id: 'milestones', name: 'Milestones', color: '#c98a1b' },
];

let win = null;            // the calendar
let panelWin = null;       // the day panel (its own window, so the calendar never moves)
let panelReady = null;
let settingsWin = null;
let tray = null;
let store = null;          // { days, categories, birthdays } - single source of truth
let panelOpen = false;
let panelSide = 'right';   // side the panel is on right now
let panelMode = 'edit';    // 'edit' = full day panel, 'view' = clean read-only schedule
let viewH = 200;           // height of the schedule view (it reports its content height)
let viewCount = 1;         // how many days the schedule view is showing
const viewWidth = () => Math.max(VIEW_W, viewCount * COL_W + 32);
let pw = PANEL_W_DEFAULT;  // panel width when it sits left/right of the calendar
let ph = PANEL_H_DEFAULT;  // panel height when it sits above/below the calendar
let lastSettingsPos = null;
let persistTimer = null;
const saveTimers = new Map();

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

// The colors a person can edit (see EDITABLE_COLORS in shared.js), kept per palette:
// { "ocean": { "accent": "#17709c", ... }, "default-dark": { ... } }
const COLOR_IDS = ['background', 'cells', 'weekend', 'holiday', 'ink', 'muted', 'holidayText', 'accent', 'onAccent', 'menu', 'field'];
function cleanColors(input) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  for (const [palette, set] of Object.entries(input)) {
    if (!/^[a-z0-9-]{1,30}$/.test(palette) || !set || typeof set !== 'object') continue;
    const clean = {};
    COLOR_IDS.forEach(id => { if (/^#[0-9a-f]{6}$/i.test(set[id] || '')) clean[id] = set[id].toLowerCase(); });
    if (Object.keys(clean).length) out[palette] = clean;
  }
  return out;
}

/* ---------- small file helpers ---------- */
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJSON(file, obj) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));
  fs.renameSync(tmp, file);
}

/* ---------- app settings (always in the default app folder) ---------- */
const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');
const readSettings = () => readJSON(settingsPath(), {});
const writeSettings = patch => writeJSON(settingsPath(), { ...readSettings(), ...patch });

/* ---------- calendar data (location can be changed) ---------- */
const defaultDir = () => app.getPath('userData');
function dataDir() {
  const dir = readSettings().dataDir;
  if (dir) {
    try { fs.mkdirSync(dir, { recursive: true }); return dir; } catch { /* fall back */ }
  }
  return defaultDir();
}
const dataFile = () => path.join(dataDir(), DATA_FILE);

function normalizeStore(raw) {
  let days = {}, categories = null, birthdays = [], yearly = [], recurring = [], defaultColor = null;
  if (raw && typeof raw === 'object') {
    if (raw.days && typeof raw.days === 'object') {
      days = raw.days;
      categories = raw.categories;
      birthdays = Array.isArray(raw.birthdays) ? raw.birthdays : [];
      defaultColor = raw.defaultColor;
      yearly = Array.isArray(raw.yearly) ? raw.yearly : [];
      recurring = Array.isArray(raw.recurring) ? raw.recurring : [];
    } else {
      days = raw;   // oldest format: just the days
    }
  }
  if (!Array.isArray(categories) || !categories.length) {
    categories = DEFAULT_CATEGORIES.map(c => ({ ...c }));
  }
  if (!categories.some(c => c.id === 'birthdays')) categories.unshift({ ...DEFAULT_CATEGORIES[0] });
  return { version: 2, days, categories, birthdays, yearly, recurring, defaultColor: HEX.test(defaultColor || '') ? defaultColor : DEFAULT_COLOR };
}
const loadStoreFrom = file => normalizeStore(readJSON(file, null));

function persist() {
  persistTimer = null;
  try { writeJSON(dataFile(), store); } catch (err) { console.error('Could not save', err); }
}
function persistSoon() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(persist, 300);
}

/* ---------- helpers ---------- */
const storeExtras = () => ({
  categories: store.categories, birthdays: store.birthdays, yearly: store.yearly,
  recurring: store.recurring, defaultColor: store.defaultColor,
});
const iconPath = () => {
  const p = path.join(__dirname, 'icon.ico');
  return fs.existsSync(p) ? p : undefined;
};
const alive = w => w && !w.isDestroyed();
const sendToCalendar = (channel, payload) => { if (alive(win)) win.webContents.send(channel, payload); };
const sendToPanel = (channel, payload) => { if (alive(panelWin)) panelWin.webContents.send(channel, payload); };
const sendToBoth = (channel, payload) => { sendToCalendar(channel, payload); sendToPanel(channel, payload); };
const sendToAll = (channel, payload) => {
  sendToBoth(channel, payload);
  if (alive(settingsWin)) settingsWin.webContents.send(channel, payload);
};

function onScreen(x, y) {
  return screen.getAllDisplays().some(d => {
    const b = d.bounds;
    return x >= b.x - 50 && x < b.x + b.width - 100 && y >= b.y - 50 && y < b.y + b.height - 100;
  });
}

/* ---------- calendar window ---------- */
function createWindow() {
  const s = readSettings();
  pw = clamp(Number(s.pw) || PANEL_W_DEFAULT, PANEL_MIN, 900);
  ph = clamp(Number(s.ph) || PANEL_H_DEFAULT, PANEL_MIN, 900);

  const primary = screen.getPrimaryDisplay();
  const target = screen.getAllDisplays().find(d => d.id !== primary.id) || primary;
  const a0 = target.workArea;
  const width = clamp(Number(s.w) || CAL_W_DEFAULT, CAL_MIN_W, a0.width);
  const height = clamp(Number(s.h) || CAL_H_DEFAULT, CAL_MIN_H, a0.height);
  let x, y;
  if (Number.isFinite(s.x) && Number.isFinite(s.y) && onScreen(s.x, s.y)) {
    x = s.x; y = s.y;
  } else {                                   // first start: right edge of the second monitor
    x = a0.x + a0.width - width - MARGIN;
    y = a0.y + 40;
  }

  win = new BrowserWindow({
    x, y, width, height,
    minWidth: CAL_MIN_W,
    minHeight: CAL_MIN_H,
    title: APP_NAME,
    icon: iconPath(),
    frame: false,
    transparent: true,
    resizable: false,       // resizing is done by the handles in the page (works with transparency)
    skipTaskbar: true,      // lives in the system tray instead
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      spellcheck: false,
    },
  });

  win.loadFile('index.html');
  win.on('move', () => layoutPanel(false));      // the panel follows the calendar
  win.on('resize', () => layoutPanel(false));
  win.on('moved', () => {
    const b = win.getBounds();
    writeSettings({ x: b.x, y: b.y });
    layoutPanel(true);                           // re-check which side has room
  });
  win.on('hide', () => { if (panelOpen && alive(panelWin)) panelWin.hide(); });
  win.on('show', () => { if (panelOpen && alive(panelWin)) panelWin.showInactive(); });
  win.on('closed', () => app.quit());
}

/* ---------- day panel window ---------- */
function ensurePanel() {
  if (alive(panelWin)) return panelReady;
  const cb = win.getBounds();
  panelWin = new BrowserWindow({
    show: false,
    width: pw,
    height: cb.height,
    minWidth: 200,
    minHeight: 100,
    title: I18N.t('win.day'),
    icon: iconPath(),
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      spellcheck: false,
    },
  });
  panelReady = new Promise(resolve => panelWin.webContents.once('did-finish-load', resolve));
  panelWin.loadFile('panel.html');
  panelWin.on('closed', () => { panelWin = null; panelOpen = false; });
  return panelReady;
}

// Preferred side from the settings; if there isn't room there, the opposite side.
function chooseSide() {
  const cb = win.getBounds();
  const a = screen.getDisplayMatching(cb).workArea;
  const space = {
    left: cb.x - a.x,
    right: a.x + a.width - (cb.x + cb.width),
    top: cb.y - a.y,
    bottom: a.y + a.height - (cb.y + cb.height),
  };
  const view = panelMode === 'view';
  const need = side => (side === 'left' || side === 'right' ? (view ? VIEW_W : pw) : (view ? viewH : ph)) + GAP;
  const saved = readSettings().panelSide;
  const pref = SIDES.includes(saved) ? saved : 'right';
  if (space[pref] >= need(pref)) return pref;
  const opp = OPPOSITE[pref];
  if (space[opp] >= need(opp)) return opp;
  return space[pref] >= space[opp] ? pref : opp;   // neither fits: use the roomier side
}

function layoutPanel(recomputeSide = true) {
  if (!panelOpen || !alive(panelWin) || !alive(win)) return;
  const previous = panelSide;
  if (recomputeSide) panelSide = chooseSide();
  const cb = win.getBounds();
  const a = screen.getDisplayMatching(cb).workArea;

  const view = panelMode === 'view';
  let x, y, width, height;
  if (panelSide === 'left' || panelSide === 'right') {
    const room = Math.max(VIEW_W, (panelSide === 'right' ? a.x + a.width - (cb.x + cb.width) : cb.x - a.x) - GAP);
    width = view ? Math.min(viewWidth(), room) : pw;
    height = view ? Math.min(viewH, a.height) : cb.height;
    y = cb.y;
    x = panelSide === 'right' ? cb.x + cb.width + GAP : cb.x - GAP - width;
  } else {
    width = view ? Math.min(viewWidth(), a.width) : cb.width;
    height = view ? viewH : ph;
    x = cb.x;
    y = panelSide === 'bottom' ? cb.y + cb.height + GAP : cb.y - GAP - height;
  }
  x = clamp(x, a.x, a.x + a.width - width);
  y = clamp(y, a.y, a.y + a.height - height);
  panelWin.setBounds({ x, y, width, height });
  if (panelSide !== previous) sendToPanel('panel:side', panelSide);
}

// msg: { mode: 'edit', key } for the full editor, or { mode: 'view', keys: [...] } for the schedule view
async function openDay(msg) {
  if (!alive(win)) return;
  const isKey = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
  const mode = msg.mode === 'view' ? 'view' : 'edit';
  let key = null, keys = [];
  if (mode === 'view') {
    keys = (Array.isArray(msg.keys) ? msg.keys : []).filter(isKey).slice(0, 7);
    if (!keys.length) return;
    viewCount = keys.length;
  } else {
    if (!isKey(msg.key)) return;
    key = msg.key;
  }
  await ensurePanel();
  panelOpen = true;
  panelMode = mode;
  layoutPanel(true);
  panelWin.show();
  panelWin.focus();
  sendToPanel('day:select', { key, keys, side: panelSide, mode });
}

function closeDay() {
  if (!panelOpen) return;
  panelOpen = false;
  if (alive(panelWin)) panelWin.hide();
  sendToCalendar('day:closed');
}

function onPanelResized() {
  const b = panelWin.getBounds();
  if (panelSide === 'left' || panelSide === 'right') pw = Math.max(PANEL_MIN, b.width);
  else ph = Math.max(PANEL_MIN, b.height);
  layoutPanel(false);
}

/* ---------- settings window ---------- */
function openSettings(tab) {
  if (alive(settingsWin)) {
    settingsWin.show();
    settingsWin.focus();
    if (tab) settingsWin.webContents.send('settings:tab', tab);
    return;
  }
  const s = readSettings();
  const cb = alive(win) ? win.getBounds() : null;
  const width = Math.max(SET_MIN_W, Number(s.sw) || (cb ? Math.min(SET_W_DEFAULT, cb.width) : SET_W_DEFAULT));
  const height = Math.max(SET_MIN_H, Number(s.sh) || (cb ? Math.min(SET_H_DEFAULT, cb.height) : SET_H_DEFAULT));

  const opts = {
    width, height,
    minWidth: SET_MIN_W,
    minHeight: SET_MIN_H,
    title: I18N.t('win.settings'),
    icon: iconPath(),
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      spellcheck: false,
    },
  };
  // First time in a session it opens right on top of the calendar; after that, where you left it.
  if (lastSettingsPos) {
    opts.x = lastSettingsPos.x; opts.y = lastSettingsPos.y;
  } else if (cb) {
    opts.x = Math.round(cb.x + (cb.width - width) / 2);
    opts.y = Math.round(cb.y + (cb.height - height) / 2);
  } else {
    opts.center = true;
  }
  settingsWin = new BrowserWindow(opts);
  settingsWin.loadFile('settings.html');
  if (tab) settingsWin.webContents.once('did-finish-load', () => settingsWin.webContents.send('settings:tab', tab));
  settingsWin.on('moved', () => {
    const b = settingsWin.getBounds();
    lastSettingsPos = { x: b.x, y: b.y };
  });
  settingsWin.on('closed', () => { settingsWin = null; });
}

/* ---------- system tray ---------- */
function toggleCalendar() {
  if (!alive(win)) return;
  if (win.isVisible()) {
    win.hide();
  } else {
    win.show();
    win.focus();
  }
}

function buildTrayMenu() {
  if (!tray) return;
  tray.setToolTip(APP_NAME);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: I18N.t('tray.toggle'), click: () => toggleCalendar() },
    { label: I18N.t('menu.settings'), click: () => openSettings() },
    { type: 'separator' },
    { label: I18N.t('tray.quit'), click: () => app.quit() },
  ]));
}

function createTray() {
  const file = iconPath();
  if (!file) return;
  tray = new Tray(nativeImage.createFromPath(file));
  buildTrayMenu();
  tray.on('click', () => toggleCalendar());
}

// after a language change: tray menu and window titles
function applyLanguageToShell() {
  buildTrayMenu();
  if (alive(win)) win.setTitle(APP_NAME);
  if (alive(panelWin)) panelWin.setTitle(I18N.t('win.day'));
  if (alive(settingsWin)) settingsWin.setTitle(I18N.t('win.settings'));
}

/* ---------- start with Windows ---------- */
function loginArgs() {
  // the portable .exe unpacks itself to a temp folder; PORTABLE_EXECUTABLE_FILE is the real file
  return { path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath, args: app.isPackaged ? [] : [app.getAppPath()] };
}
const isAutoStart = () => app.getLoginItemSettings(loginArgs()).openAtLogin;
const setAutoStart = on => app.setLoginItemSettings({ openAtLogin: on, ...loginArgs() });

/* ---------- settings the windows can read ---------- */
function publicSettings() {
  const s = readSettings();
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  const lang = I18N.LANGS.includes(s.language) ? s.language : 'en';   // the other two follow it until set
  return {
    dark: !!s.dark,
    transparency: num(s.transparency, 5),
    settingsTransparency: num(s.settingsTransparency, 5),
    panelSide: SIDES.includes(s.panelSide) ? s.panelSide : 'right',
    language: lang,
    font: typeof s.font === 'string' && s.font.trim() ? s.font : 'Verdana',
    theme: /^[a-z0-9-]{1,30}$/.test(s.theme || '') ? s.theme : 'default',
    colors: cleanColors(s.colors),
    holidayLanguage: I18N.LANGS.includes(s.holidayLanguage) ? s.holidayLanguage : lang,
    dateLanguage: I18N.LANGS.includes(s.dateLanguage) ? s.dateLanguage : lang,
    appName: APP_NAME,
    version: app.getVersion(),
    autoStart: isAutoStart(),
    dataDir: dataDir(),
    defaultDir: defaultDir(),
  };
}

/* ---------- moving the save location ---------- */
async function moveDataTo(dir, parent) {
  const oldFile = dataFile();
  const newFile = path.join(dir, DATA_FILE);
  if (path.resolve(newFile) === path.resolve(oldFile)) return publicSettings();

  let adopt = false;
  if (fs.existsSync(newFile)) {
    const { response } = await dialog.showMessageBox(parent, {
      type: 'question',
      title: I18N.t('dlg.foundTitle'),
      message: I18N.t('dlg.foundMsg'),
      detail: I18N.t('dlg.foundDetail'),
      buttons: [I18N.t('dlg.useFile'), I18N.t('dlg.replaceFile'), I18N.t('common.cancel')],
      defaultId: 2,
      cancelId: 2,
    });
    if (response === 2) return publicSettings();
    adopt = response === 0;
  }

  try {
    if (adopt) {
      store = loadStoreFrom(newFile);
    } else {
      fs.mkdirSync(dir, { recursive: true });
      writeJSON(newFile, store);
    }
  } catch (err) {
    await dialog.showMessageBox(parent, {
      type: 'error',
      message: I18N.t('dlg.errMsg'),
      detail: String((err && err.message) || err),
    });
    return publicSettings();
  }

  writeSettings({ dataDir: path.resolve(dir) === path.resolve(defaultDir()) ? null : dir });
  if (!adopt) { try { fs.unlinkSync(oldFile); } catch { /* old file already gone */ } }
  sendToBoth('store:changed', { days: store.days, ...storeExtras() });
  return publicSettings();
}

/* ---------- IPC: data + settings ---------- */
ipcMain.handle('store:get', () => store);

ipcMain.on('day:open', (_e, msg) => { if (msg && typeof msg === 'object') openDay(msg); });
// the schedule view reports how tall its content is, so the window fits it
ipcMain.on('panel:fit', (_e, h) => {
  if (panelMode !== 'view' || !panelOpen || !alive(win)) return;
  const a = screen.getDisplayMatching(win.getBounds()).workArea;
  const next = clamp(Math.round(Number(h) || 0), 140, a.height - 20);
  if (next === viewH) return;                    // nothing changed: avoids resize loops
  viewH = next;
  layoutPanel(false);
});
ipcMain.on('day:close', closeDay);
ipcMain.on('day:update', (_e, msg) => {
  if (!msg || typeof msg.key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(msg.key)) return;
  const d = msg.day;
  if (d && typeof d === 'object') {
    store.days[msg.key] = { note: String(d.note || ''), events: Array.isArray(d.events) ? d.events : [] };
  } else {
    delete store.days[msg.key];
  }
  persistSoon();
  sendToCalendar('day:changed', { key: msg.key, day: store.days[msg.key] || null });
});

// Remove a weekly recurring event from one specific day (the event itself stays)
ipcMain.on('recurring:skip', (_e, msg) => {
  if (!msg || typeof msg.id !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(msg.key)) return;
  const r = store.recurring.find(x => x.id === msg.id);
  if (!r) return;
  r.skip = Array.isArray(r.skip) ? r.skip : [];
  if (!r.skip.includes(msg.key)) r.skip.push(msg.key);
  persistSoon();
  sendToAll('store:changed', { recurring: store.recurring });
});
ipcMain.on('recurring:restore', (_e, id) => {
  const r = store.recurring.find(x => x.id === id);
  if (!r) return;
  r.skip = [];
  persistSoon();
  sendToAll('store:changed', { recurring: store.recurring });
});

ipcMain.on('store:patch', (_e, patch) => {
  if (Array.isArray(patch.categories)) store.categories = patch.categories;
  if (Array.isArray(patch.birthdays)) store.birthdays = patch.birthdays;
  if (Array.isArray(patch.yearly)) store.yearly = patch.yearly;
  if (Array.isArray(patch.recurring)) store.recurring = patch.recurring;
  if (HEX.test(patch.defaultColor || '')) store.defaultColor = patch.defaultColor;
  persistSoon();
  sendToBoth('store:changed', storeExtras());
});

ipcMain.handle('settings:get', () => publicSettings());
ipcMain.on('settings:set', (_e, patch) => {
  const next = {};
  if ('dark' in patch) next.dark = !!patch.dark;
  ['transparency', 'settingsTransparency'].forEach(k => {
    if (k in patch) next[k] = clamp(Math.round(Number(patch[k]) || 0), 0, 70);
  });
  if (SIDES.includes(patch.panelSide)) next.panelSide = patch.panelSide;
  if (typeof patch.theme === 'string' && /^[a-z0-9-]{1,30}$/.test(patch.theme)) next.theme = patch.theme;
  if ('colors' in patch) next.colors = cleanColors(patch.colors);
  if (typeof patch.font === 'string') {
    next.font = patch.font.replace(/["'\\;{}<>]/g, '').trim().slice(0, 100) || 'Verdana';
  }
  ['language', 'holidayLanguage', 'dateLanguage'].forEach(k => {
    if (I18N.LANGS.includes(patch[k])) next[k] = patch[k];
  });
  if (Object.keys(next).length) writeSettings(next);
  if (next.panelSide) layoutPanel(true);
  if (next.language) { I18N.setLanguage(next.language); applyLanguageToShell(); }
  sendToBoth('settings:changed', publicSettings());
});
// Every font family installed on this PC (the settings window asks the browser first and uses this as a backup)
let fontCache = null;
ipcMain.handle('fonts:list', () => {
  if (fontCache) return fontCache;
  return new Promise(resolve => {
    const script = '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Add-Type -AssemblyName System.Drawing; ' +
      '(New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }';
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
      { encoding: 'utf8', windowsHide: true, timeout: 20000, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout) => {
        const names = err ? [] : String(stdout).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        const list = [...new Set(names)].sort((a, b) => a.localeCompare(b));
        if (list.length) fontCache = list;          // don't remember a failed attempt
        resolve(list);
      });
  });
});

ipcMain.on('autostart:set', (_e, on) => setAutoStart(!!on));
ipcMain.on('settings:open', (_e, tab) => openSettings(typeof tab === 'string' ? tab : undefined));
ipcMain.on('settings:close', () => { if (alive(settingsWin)) settingsWin.close(); });
ipcMain.on('app:quit', () => app.quit());

ipcMain.handle('data:chooseDir', async e => {
  const parent = BrowserWindow.fromWebContents(e.sender);
  const r = await dialog.showOpenDialog(parent, {
    title: I18N.t('dlg.chooseFolder'),
    defaultPath: dataDir(),
    properties: ['openDirectory', 'createDirectory'],
  });
  if (r.canceled || !r.filePaths[0]) return publicSettings();
  return moveDataTo(r.filePaths[0], parent);
});
ipcMain.handle('data:resetDir', e => moveDataTo(defaultDir(), BrowserWindow.fromWebContents(e.sender)));
ipcMain.on('data:openDir', () => shell.openPath(dataDir()));

/* ---------- IPC: resizing (handles are drawn by frame.js in each page) ---------- */
ipcMain.handle('win:getBounds', e => {
  const w = BrowserWindow.fromWebContents(e.sender);
  return w ? w.getBounds() : null;
});

function saveSizeSoon(w) {
  clearTimeout(saveTimers.get(w));
  saveTimers.set(w, setTimeout(() => {
    if (!alive(w)) return;
    const b = w.getBounds();
    if (w === win) writeSettings({ w: b.width, h: b.height, x: b.x, y: b.y });
    else if (w === panelWin) writeSettings({ pw, ph });
    else writeSettings({ sw: b.width, sh: b.height });
  }, 300));
}

ipcMain.on('win:resize', (e, msg) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!w || !msg || !msg.start || typeof msg.edge !== 'string') return;
  if (w === panelWin && panelMode === 'view') return;
  const { edge, start } = msg;
  const dx = Math.round(Number(msg.dx) || 0);
  const dy = Math.round(Number(msg.dy) || 0);
  const [minW, minH] = w === win ? [CAL_MIN_W, CAL_MIN_H]
    : w === panelWin ? [PANEL_MIN, PANEL_MIN]
    : [SET_MIN_W, SET_MIN_H];

  let { x, y, width, height } = start;
  if (edge.includes('e')) width = Math.max(minW, start.width + dx);
  if (edge.includes('s')) height = Math.max(minH, start.height + dy);
  if (edge.includes('w')) { width = Math.max(minW, start.width - dx); x = start.x + start.width - width; }
  if (edge.includes('n')) { height = Math.max(minH, start.height - dy); y = start.y + start.height - height; }
  w.setBounds({ x, y, width, height });
  if (w === panelWin) onPanelResized();
  saveSizeSoon(w);
});

/* ---------- start ---------- */
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (alive(win)) { win.show(); win.focus(); } });
  app.on('before-quit', () => {
    if (persistTimer) { clearTimeout(persistTimer); persist(); }
    if (tray) tray.destroy();
  });
  app.whenReady().then(() => {
    I18N.setLanguage(readSettings().language);
    store = loadStoreFrom(dataFile());
    createWindow();
    createTray();
  });
}
