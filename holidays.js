// Croatian public holidays (blagdani i neradni dani), calculated locally so it works offline.
// Fixed dates + the Easter-based ones (Easter Sunday, Easter Monday, Corpus Christi).
// Names follow the "Holiday names" language setting (English / Croatian).

function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const dayN = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, dayN);
}

const holidayCache = {};

function holidaysFor(year) {
  if (holidayCache[year]) return holidayCache[year];
  const pad2 = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const map = {};
  const add = (d, hr, en) => { map[key(d)] = { hr, en }; };

  const fixed = [
    [1, 1, 'Nova godina', "New Year's Day"],
    [1, 6, 'Sveta tri kralja', 'Epiphany'],
    [5, 1, 'Praznik rada', 'Labour Day'],
    [5, 30, 'Dan državnosti', 'Statehood Day'],
    [6, 22, 'Dan antifašističke borbe', 'Anti-Fascist Struggle Day'],
    [8, 5, 'Dan pobjede i domovinske zahvalnosti', 'Victory and Homeland Thanksgiving Day'],
    [8, 15, 'Velika Gospa', 'Assumption Day'],
    [11, 1, 'Svi sveti', "All Saints' Day"],
    [11, 18, 'Dan sjećanja na žrtve Domovinskog rata', 'Remembrance Day for the Victims of the Homeland War'],
    [12, 25, 'Božić', 'Christmas Day'],
    [12, 26, 'Sveti Stjepan', "St. Stephen's Day"],
  ];
  fixed.forEach(([m, d, hr, en]) => add(new Date(year, m - 1, d), hr, en));

  const easter = easterSunday(year);
  add(easter, 'Uskrs', 'Easter Sunday');
  add(new Date(year, easter.getMonth(), easter.getDate() + 1), 'Uskrsni ponedjeljak', 'Easter Monday');
  add(new Date(year, easter.getMonth(), easter.getDate() + 60), 'Tijelovo', 'Corpus Christi');

  holidayCache[year] = map;
  return map;
}

function holidayName(dateKey) {
  const h = holidaysFor(Number(dateKey.slice(0, 4)))[dateKey];
  return h ? (getHolidayLanguage() === 'hr' ? h.hr : h.en) : null;
}
