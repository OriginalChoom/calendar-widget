// Translations (English + Croatian). Used by every page, and by main.js through require().
const I18N_STRINGS = {
  en: {
    // calendar
    'nav.prev': 'Previous month',
    'nav.today': 'Today',
    'nav.next': 'Next month',
    'nav.menu': 'Menu',
    'menu.settings': 'Settings…',
    'menu.about': 'About',
    'menu.quit': 'Quit calendar',
    'ctx.show': 'Show schedule',
    'ctx.hide': 'Hide schedule',
    'ctx.add': 'Add to comparison',
    'ctx.remove': 'Remove from comparison',
    'ctx.open': 'Open day',
    'ctx.hint': 'Hold Ctrl while right-clicking to compare days',
    'ctx.removeOne': 'Remove “{title}” from this day',
    'bd.turns': 'turns {n}',
    'bd.birthday': 'birthday',
    'year.one': '{n} year',
    'year.few': '{n} years',
    'year.other': '{n} years',

    // shared words
    'common.noCategory': 'No category',
    'common.add': 'Add',
    'common.delete': 'Delete',
    'common.remove': 'Remove',
    'common.name': 'Name',
    'common.datePlaceholder': 'DD/MM/YYYY',
    'common.editing': 'Editing enabled',
    'common.cancel': 'Cancel',
    'common.close': 'Close',

    // day panel
    'panel.schedule': 'Schedule',
    'panel.whatHappening': "What's happening?",
    'panel.allDay': 'All day',
    'panel.allDayPlaceholder': 'Write something for the whole day…',
    'panel.notes': 'Notes',
    'panel.notesPlaceholder': 'Notes for this day',
    'panel.emptySchedule': 'Nothing scheduled yet.',
    'panel.emptyAllDay': 'Nothing for the whole day yet.',
    'panel.emptyView': 'Nothing scheduled.',
    'panel.errTime': 'Enter the time as HH:MM, for example 14:30.',
    'panel.errTitle': 'Enter what is happening.',
    'panel.repeats': 'Repeats every week (change it in Settings)',
    'panel.span': 'Continuous event (change it in Settings)',
    'panel.removeOne': 'Remove from this day only',

    // settings window
    'set.title': 'Settings',
    'tab.general': 'General',
    'tab.language': 'Language',
    'tab.themes': 'Themes',
    'tab.categories': 'Categories',
    'tab.birthdays': 'Birthdays',
    'tab.yearly': 'Yearly events',
    'tab.recurring': 'Recurring',
    'tab.continuous': 'Continuous',
    'tab.data': 'Save location',
    'tab.about': 'About',

    'lang.title': 'Language and font',
    'lang.hint': 'Each part has its own language, so you can mix them. For example: English for the interface and Croatian for the holiday names.',
    'lang.interface': 'Interface language',
    'lang.interfaceHint': 'Menus, buttons, hints and messages.',
    'lang.holidays': 'Holiday names',
    'lang.holidaysHint': 'Names of the public holidays shown in the calendar.',
    'lang.dates': 'Day and month names',
    'lang.datesHint': 'Weekday and month names, and how dates are written.',
    'theme.title': 'Themes',
    'theme.hint': 'The default theme simply follows light or dark mode. The other themes bring their own colors and replace light and dark mode.',
    'theme.label': 'Theme',
    'theme.colors': 'Colors',
    'theme.colorsHint': 'Click a color to change it for the theme you have selected. Changes show right away, and Reset colors puts the original colors back.',
    'palette.reset': 'Reset colors',
    'palette.light': 'light mode',
    'palette.dark': 'dark mode',
    'color.background': 'Background',
    'color.cells': 'Day boxes',
    'color.weekend': 'Weekends',
    'color.holiday': 'Holidays',
    'color.ink': 'Text',
    'color.muted': 'Secondary text',
    'color.holidayText': 'Holiday text',
    'color.accent': 'Accent',
    'color.onAccent': 'Text on accent',
    'color.menu': 'Menus',
    'color.field': 'Text fields',
    'theme.darkNote': 'Dark mode has no effect while a theme other than Default is selected.',
    'theme.default': 'Default',
    'theme.ocean': 'Ocean',
    'theme.forest': 'Forest',
    'theme.sunset': 'Sunset',
    'theme.midnight': 'Midnight',
    'theme.lavender': 'Lavender',
    'theme.rose': 'Rose',
    'theme.sand': 'Sand',
    'theme.mint': 'Mint',
    'theme.contrast': 'High contrast',
    'lang.font': 'Font',
    'lang.fontHint': 'Any font installed on this PC. The default is Verdana.',
    'lang.fontSearch': 'Search fonts',
    'lang.fontReset': 'Reset to Verdana',
    'lang.fontLoading': 'Loading fonts…',
    'lang.fontUse': 'Use “{name}”',
    'lang.fontEmpty': 'No matching fonts.',
    'nav.pickMonth': 'Choose month',

    'gen.autostart': 'Start with Windows',
    'gen.dark': 'Dark mode',
    'gen.transCal': 'Calendar transparency',
    'gen.transSet': 'Settings window transparency',
    'gen.transHint': 'Drag the slider, or type an exact value from 0 to 70.',
    'gen.panelSide': 'Day panel opens on the',
    'gen.sideLeft': 'Left',
    'gen.sideRight': 'Right',
    'gen.sideTop': 'Top',
    'gen.sideBottom': 'Bottom',
    'gen.sideHint': "If there isn't enough room on that side of the screen, it opens on the opposite side instead.",

    'cat.title': 'Categories',
    'cat.hint': 'Pick a color for each category. When you add an event you can choose its category, and its color shows up in the calendar. “No category” is the color for events without one. Rename the others or add your own.',
    'cat.add': '+ Add category',
    'cat.newName': 'New category',
    'cat.delete': 'Delete category',

    'bdl.title': 'Birthdays',
    'bdl.hint': "Birthdays appear in the calendar every year with the person's name and the age they turn. The year is optional, but without it the age can't be shown.",
    'err.name': 'Enter a name.',
    'err.date': 'Enter the date as DD/MM/YYYY (the year is optional).',

    'yr.title': 'Yearly events',
    'yr.hint': 'Anniversaries and other things that come around once a year. Enter the date once and it shows up in the calendar every year. If you include the year, the calendar also shows how many years it has been.',
    'yr.namePlaceholder': 'Name, e.g. Wedding anniversary',

    'rec.title': 'Recurring events',
    'rec.hint': 'Things you do every week, like the gym on Wednesday and Friday. Set one up once and it appears on every matching day, so you never have to write it in advance. Leave the time empty for an all-day item.',
    'rec.titlePlaceholder': 'What is it?',
    'rec.restore': 'Restore removed days',
    'skipped.one': '{n} day removed',
    'skipped.few': '{n} days removed',
    'skipped.other': '{n} days removed',
    'cont.title': 'Continuous events',
    'rec.errTitle': 'Enter what it is.',
    'rec.errDays': 'Pick at least one weekday.',
    'rec.errTime': 'Enter the time as HH:MM, or leave it empty for an all-day item.',
    'rec.everyDay': 'Every day',
    'rec.weekdays': 'Weekdays',
    'rec.weekends': 'Weekends',
    'rec.allDay': 'all day',
    'dp.today': 'Today',
    'dp.clear': 'Clear',
    'dp.rangeHint': 'Click the first day, then the last day.',
    'cont.periodPlaceholder': 'Period: first day – last day',
    'cont.hint': 'Things that run over several days in a row, like a course or a trip. Click the period field and pick the first and the last day, and the calendar shows one bar across all of them. The period is needed.',
    'rec.errSpanDates': 'A continuous event needs a period. Click the field, then pick the first and the last day.',
    'rec.errPeriod': 'Enter the period as DD/MM/YYYY – DD/MM/YYYY.',

    'data.title': 'Save location',
    'data.hint1': 'Your notes, events, categories and birthdays are saved in this folder:',
    'data.isDefault': 'This is the default location.',
    'data.change': 'Change folder…',
    'data.reset': 'Use default location',
    'data.open': 'Open folder',
    'data.hint2': 'When you pick a new folder your calendar file is moved there. A synced folder (OneDrive, Dropbox, …) keeps a backup for you.',

    'about.version': 'Version {v}',
    'about.desc': 'A calendar that lives on your desktop.',

    // window titles, tray and dialogs (main process)
    'win.settings': 'Calendar settings',
    'win.day': 'Day',
    'tray.toggle': 'Show / hide calendar',
    'tray.quit': 'Quit',
    'dlg.chooseFolder': 'Choose a folder for the calendar data',
    'dlg.foundTitle': 'Calendar file found',
    'dlg.foundMsg': 'That folder already contains a calendar file.',
    'dlg.foundDetail': 'Do you want to use that file, or replace it with your current calendar?',
    'dlg.useFile': 'Use the file in that folder',
    'dlg.replaceFile': 'Replace it with my current data',
    'dlg.errMsg': 'Could not write to that folder.',
  },

  hr: {
    'nav.prev': 'Prethodni mjesec',
    'nav.today': 'Danas',
    'nav.next': 'Sljedeći mjesec',
    'nav.menu': 'Izbornik',
    'menu.settings': 'Postavke…',
    'menu.about': 'O aplikaciji',
    'menu.quit': 'Zatvori kalendar',
    'ctx.show': 'Prikaži raspored',
    'ctx.hide': 'Sakrij raspored',
    'ctx.add': 'Dodaj u usporedbu',
    'ctx.remove': 'Ukloni iz usporedbe',
    'ctx.open': 'Otvori dan',
    'ctx.hint': 'Držite Ctrl dok desnom tipkom miša kliknete na dan za usporedbu dana',
    'ctx.removeOne': 'Ukloni „{title}“ samo za ovaj dan',
    'bd.turns': 'navršava {n}',
    'bd.birthday': 'rođendan',
    'year.one': '{n} godina',
    'year.few': '{n} godine',
    'year.other': '{n} godina',

    'common.noCategory': 'Bez kategorije',
    'common.add': 'Dodaj',
    'common.delete': 'Obriši',
    'common.remove': 'Ukloni',
    'common.name': 'Ime',
    'common.datePlaceholder': 'DD/MM/GGGG',
    'common.editing': 'Uređivanje uključeno',
    'common.cancel': 'Odustani',
    'common.close': 'Zatvori',

    'panel.schedule': 'Raspored',
    'panel.whatHappening': 'Što se događa?',
    'panel.allDay': 'Cijeli dan',
    'panel.allDayPlaceholder': 'Napišite nešto za cijeli dan…',
    'panel.notes': 'Bilješke',
    'panel.notesPlaceholder': 'Bilješke za ovaj dan',
    'panel.emptySchedule': 'Još ništa nije zakazano.',
    'panel.emptyAllDay': 'Još ništa za cijeli dan.',
    'panel.emptyView': 'Ništa nije zakazano.',
    'panel.errTime': 'Unesite vrijeme kao HH:MM, na primjer 14:30.',
    'panel.errTitle': 'Unesite što se događa.',
    'panel.repeats': 'Ponavlja se svaki tjedan (promijenite u Postavkama)',
    'panel.span': 'Neprekidni događaj (promijenite u Postavkama)',
    'panel.removeOne': 'Ukloni samo za ovaj dan',

    'set.title': 'Postavke',
    'tab.general': 'Općenito',
    'tab.language': 'Jezik',
    'tab.themes': 'Teme',
    'tab.categories': 'Kategorije',
    'tab.birthdays': 'Rođendani',
    'tab.yearly': 'Godišnji događaji',
    'tab.recurring': 'Ponavljajući',
    'tab.continuous': 'Neprekidni',
    'tab.data': 'Mjesto spremanja',
    'tab.about': 'O aplikaciji',

    'lang.title': 'Jezik i font',
    'lang.hint': 'Svaki dio ima svoj jezik, pa ih možete miješati. Na primjer: engleski za sučelje, a hrvatski za nazive blagdana.',
    'lang.interface': 'Jezik sučelja',
    'lang.interfaceHint': 'Izbornici, gumbi, savjeti i poruke.',
    'lang.holidays': 'Nazivi blagdana',
    'lang.holidaysHint': 'Nazivi državnih blagdana prikazani u kalendaru.',
    'lang.dates': 'Nazivi dana i mjeseci',
    'lang.datesHint': 'Nazivi dana u tjednu i mjeseci te način zapisa datuma.',
    'theme.title': 'Teme',
    'theme.hint': 'Zadana tema samo prati svijetli ili tamni način. Ostale teme imaju vlastite boje i zamjenjuju svijetli i tamni način.',
    'theme.label': 'Tema',
    'theme.colors': 'Boje',
    'theme.colorsHint': 'Kliknite boju da je promijenite za odabranu temu. Promjene se vide odmah, a Vrati boje vraća izvorne boje.',
    'palette.reset': 'Vrati boje',
    'palette.light': 'svijetli način',
    'palette.dark': 'tamni način',
    'color.background': 'Pozadina',
    'color.cells': 'Okviri dana',
    'color.weekend': 'Vikendi',
    'color.holiday': 'Blagdani',
    'color.ink': 'Tekst',
    'color.muted': 'Sekundarni tekst',
    'color.holidayText': 'Tekst blagdana',
    'color.accent': 'Naglasak',
    'color.onAccent': 'Tekst na naglasku',
    'color.menu': 'Izbornici',
    'color.field': 'Tekstualna polja',
    'theme.darkNote': 'Tamni način nema učinka dok je odabrana tema različita od zadane.',
    'theme.default': 'Zadana',
    'theme.ocean': 'Ocean',
    'theme.forest': 'Šuma',
    'theme.sunset': 'Zalazak sunca',
    'theme.midnight': 'Ponoć',
    'theme.lavender': 'Lavanda',
    'theme.rose': 'Ruža',
    'theme.sand': 'Pijesak',
    'theme.mint': 'Metvica',
    'theme.contrast': 'Visoki kontrast',
    'lang.font': 'Font',
    'lang.fontHint': 'Bilo koji font instaliran na ovom računalu. Zadani je Verdana.',
    'lang.fontSearch': 'Pretraži fontove',
    'lang.fontReset': 'Vrati na Verdanu',
    'lang.fontLoading': 'Učitavanje fontova…',
    'lang.fontUse': 'Koristi „{name}“',
    'lang.fontEmpty': 'Nema odgovarajućih fontova.',
    'nav.pickMonth': 'Odaberi mjesec',

    'gen.autostart': 'Pokreni s Windowsima',
    'gen.dark': 'Tamni način',
    'gen.transCal': 'Prozirnost kalendara',
    'gen.transSet': 'Prozirnost prozora postavki',
    'gen.transHint': 'Povucite klizač ili upišite točnu vrijednost od 0 do 70.',
    'gen.panelSide': 'Panel dana otvara se',
    'gen.sideLeft': 'Lijevo',
    'gen.sideRight': 'Desno',
    'gen.sideTop': 'Gore',
    'gen.sideBottom': 'Dolje',
    'gen.sideHint': 'Ako na toj strani zaslona nema dovoljno mjesta, otvara se na suprotnoj strani.',

    'cat.title': 'Kategorije',
    'cat.hint': 'Odaberite boju za svaku kategoriju. Kad dodajete događaj, možete odabrati njegovu kategoriju, a njezina boja prikazuje se u kalendaru. „Bez kategorije“ je boja za događaje bez kategorije. Ostale kategorije možete preimenovati ili dodati vlastite.',
    'cat.add': '+ Dodaj kategoriju',
    'cat.newName': 'Nova kategorija',
    'cat.delete': 'Obriši kategoriju',

    'bdl.title': 'Rođendani',
    'bdl.hint': 'Rođendani se svake godine pojavljuju u kalendaru s imenom osobe i godinama koje navršava. Godina nije obavezna, ali bez nje se dob ne može prikazati.',
    'err.name': 'Unesite ime.',
    'err.date': 'Unesite datum kao DD/MM/GGGG (godina nije obavezna).',

    'yr.title': 'Godišnji događaji',
    'yr.hint': 'Godišnjice i drugi događaji koji se ponavljaju jednom godišnje. Unesite datum jednom i prikazivat će se u kalendaru svake godine. Ako unesete i godinu, kalendar prikazuje i koliko je godina prošlo.',
    'yr.namePlaceholder': 'Naziv, npr. Godišnjica braka',

    'rec.title': 'Ponavljajući događaji',
    'rec.hint': 'Stvari koje radite svaki tjedan, na primjer teretana srijedom i petkom. Postavite ih jednom i pojavljuju se na svakom odgovarajućem danu, pa ih ne morate unaprijed upisivati. Ostavite vrijeme prazno za stavku za cijeli dan.',
    'rec.titlePlaceholder': 'Što je to?',
    'rec.restore': 'Vrati uklonjene dane',
    'skipped.one': '{n} uklonjen dan',
    'skipped.few': '{n} uklonjena dana',
    'skipped.other': '{n} uklonjenih dana',
    'cont.title': 'Neprekidni događaji',
    'rec.errTitle': 'Unesite što je to.',
    'rec.errDays': 'Odaberite barem jedan dan u tjednu.',
    'rec.errTime': 'Unesite vrijeme kao HH:MM ili ga ostavite praznim za stavku za cijeli dan.',
    'rec.everyDay': 'Svaki dan',
    'rec.weekdays': 'Radnim danima',
    'rec.weekends': 'Vikendom',
    'rec.allDay': 'cijeli dan',
    'dp.today': 'Danas',
    'dp.clear': 'Očisti',
    'dp.rangeHint': 'Kliknite prvi dan, pa zadnji dan.',
    'cont.periodPlaceholder': 'Razdoblje: prvi dan – zadnji dan',
    'cont.hint': 'Stvari koje traju nekoliko dana zaredom, poput tečaja ili putovanja. Kliknite polje razdoblja i odaberite prvi i zadnji dan, a kalendar prikazuje jednu traku preko svih tih dana. Razdoblje je obavezno.',
    'rec.errSpanDates': 'Neprekidni događaj treba razdoblje. Kliknite polje, pa odaberite prvi i zadnji dan.',
    'rec.errPeriod': 'Unesite razdoblje kao DD/MM/GGGG – DD/MM/GGGG.',

    'data.title': 'Mjesto spremanja',
    'data.hint1': 'Vaše bilješke, događaji, kategorije i rođendani spremaju se u ovu mapu:',
    'data.isDefault': 'Ovo je zadano mjesto.',
    'data.change': 'Promijeni mapu…',
    'data.reset': 'Koristi zadano mjesto',
    'data.open': 'Otvori mapu',
    'data.hint2': 'Kad odaberete novu mapu, datoteka kalendara premješta se tamo. Mapa koja se sinkronizira (OneDrive, Dropbox, …) čuva sigurnosnu kopiju.',

    'about.version': 'Verzija {v}',
    'about.desc': 'Kalendar koji živi na vašoj radnoj površini.',

    'win.settings': 'Postavke kalendara',
    'win.day': 'Dan',
    'tray.toggle': 'Prikaži / sakrij kalendar',
    'tray.quit': 'Zatvori',
    'dlg.chooseFolder': 'Odaberite mapu za podatke kalendara',
    'dlg.foundTitle': 'Pronađena datoteka kalendara',
    'dlg.foundMsg': 'Ta mapa već sadrži datoteku kalendara.',
    'dlg.foundDetail': 'Želite li koristiti tu datoteku ili je zamijeniti vašim trenutnim kalendarom?',
    'dlg.useFile': 'Koristi datoteku iz te mape',
    'dlg.replaceFile': 'Zamijeni je mojim trenutnim podacima',
    'dlg.errMsg': 'Nije moguće pisati u tu mapu.',
  },
};

const I18N_LANGS = ['en', 'hr'];
const I18N_LOCALES = { en: 'en-GB', hr: 'hr-HR' };
let I18N_LANG = 'en';           // interface: menus, buttons, hints, messages
let I18N_DATE_LANG = 'en';      // day and month names, and how dates are written
let I18N_HOLIDAY_LANG = 'en';   // names of the public holidays

const validLang = code => (I18N_LANGS.includes(code) ? code : 'en');
function setLanguage(code) { I18N_LANG = validLang(code); }
function setDateLanguage(code) { I18N_DATE_LANG = validLang(code); }
function setHolidayLanguage(code) { I18N_HOLIDAY_LANG = validLang(code); }
function getLanguage() { return I18N_LANG; }
function getHolidayLanguage() { return I18N_HOLIDAY_LANG; }
function localeCode() { return I18N_LOCALES[I18N_DATE_LANG]; }

// the three language settings at once (a missing one follows the interface language)
function applyLanguageSettings(s) {
  setLanguage(s.language);
  setDateLanguage(s.dateLanguage || s.language);
  setHolidayLanguage(s.holidayLanguage || s.language);
}
function languageSettingsChanged(a, b) {
  return ['language', 'holidayLanguage', 'dateLanguage'].some(k => a[k] !== b[k]);
}

// t('bd.turns', { n: 30 }) -> "turns 30"
function t(key, params) {
  let s = (I18N_STRINGS[I18N_LANG] || {})[key];
  if (s === undefined) s = I18N_STRINGS.en[key];
  if (s === undefined) s = key;
  return params ? s.replace(/\{(\w+)\}/g, (_, k) => (params[k] === undefined ? '' : params[k])) : s;
}

// plural forms: tn('year', 5) -> "5 years" / "5 godina"
function pluralCategory(n) {
  if (I18N_LANG === 'hr') {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return 'one';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'few';
    return 'other';
  }
  return n === 1 ? 'one' : 'other';
}
function tn(key, n) { return t(`${key}.${pluralCategory(n)}`, { n }); }

// Fill in everything marked data-i18n / data-i18n-title / data-i18n-placeholder (pages only)
function applyI18n() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = I18N_LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { t, tn, setLanguage, getLanguage, localeCode, applyLanguageSettings, STRINGS: I18N_STRINGS, LANGS: I18N_LANGS };
}
