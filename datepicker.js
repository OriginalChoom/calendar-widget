// Pop-up calendars for date fields. Uses fmt() / t() / parseKey() from shared.js and i18n.js,
// so month and weekday names follow the language settings.
//   attachDatePicker(input)  one date, kept as DD/MM/YYYY text
//   attachRangePicker(input) a period: click the first day, then the last day -> "DD/MM/YYYY – DD/MM/YYYY"
// Both fields still accept typing.
(function () {
  let popup = null;
  let owner = null;
  let mode = 'single';
  let view = null;        // first day of the month being shown
  let selected = null;    // single: the date in the field
  let rangeA = null;      // range: first day
  let rangeB = null;      // range: last day
  let picking = false;    // range: the first day is chosen, waiting for the last
  let hover = null;       // range: day under the mouse while picking (previews the period)
  let dayButtons = [];

  const pad2 = n => String(n).padStart(2, '0');
  const toText = d => `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  const toKeyD = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  function parseText(s) {
    const m = String(s).trim().match(/^(\d{1,2})[./\-\s](\d{1,2})[./\-\s](\d{4})$/);
    if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1]);
    return d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d : null;
  }
  const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  // "24/11/2026 – 28/11/2026" -> { state: 'ok', from: '2026-11-24', until: '2026-11-28' }
  // other states: 'empty', 'incomplete' (only one date), 'invalid'. Any year from 1900 to 2200 is fine.
  window.parseDateRange = function (text) {
    const s = String(text).trim();
    if (!s) return { state: 'empty' };
    const found = s.match(/\d{1,2}[./\-\s]\d{1,2}[./\-\s]\d{4}/g) || [];
    const dates = found.map(parseText);
    if (!dates.length || dates.length > 2) return { state: 'invalid' };
    if (dates.some(d => !d || d.getFullYear() < 1900 || d.getFullYear() > 2200)) return { state: 'invalid' };
    if (dates.length === 1) return { state: 'incomplete' };
    let [a, b] = dates;
    if (a > b) [a, b] = [b, a];                      // typed the other way round: fine
    return { state: 'ok', from: toKeyD(a), until: toKeyD(b) };
  };

  function close() {
    if (popup) popup.remove();
    popup = null;
    owner = null;
  }

  function finish(text) {
    owner.value = text;
    owner.dispatchEvent(new Event('change', { bubbles: true }));   // so edit rows save the new value
    close();
  }
  const pick = d => finish(d ? toText(d) : '');

  function pickRange(d) {
    if (!picking) {                                  // first click: the first day
      picking = true;
      rangeA = d;
      rangeB = null;
      hover = d;
      owner.value = `${toText(d)} – `;
      paintRange();
      return;
    }
    let a = rangeA, b = d;                           // second click: the last day
    if (b < a) [a, b] = [b, a];
    finish(`${toText(a)} – ${toText(b)}`);
  }

  function paintRange() {
    const end = picking ? hover : rangeB;
    let lo = null, hi = null;
    if (rangeA && end) { lo = rangeA < end ? rangeA : end; hi = rangeA < end ? end : rangeA; }
    else if (rangeA) { lo = hi = rangeA; }
    dayButtons.forEach(({ el, d }) => {
      el.classList.toggle('sel', !!lo && (sameDay(d, lo) || sameDay(d, hi)));
      el.classList.toggle('inRange', !!lo && d > lo && d < hi);
    });
  }

  function button(cls, text, onClick) {
    const b = document.createElement('button');
    b.className = cls;
    b.textContent = text;
    b.addEventListener('click', onClick);
    return b;
  }

  function render() {
    popup.innerHTML = '';
    dayButtons = [];
    const today = new Date();

    const head = document.createElement('div');
    head.className = 'dpHead';
    const title = document.createElement('span');
    title.textContent = fmt(view, { month: 'long', year: 'numeric' }).replace(/\.$/, '');
    head.append(
      button('dpNav', '‹', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); }),
      title,
      button('dpNav', '›', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); }),
    );

    const grid = document.createElement('div');
    grid.className = 'dpGrid';
    for (let i = 0; i < 7; i++) {                       // Monday first (2024-01-01 is a Monday)
      const s = document.createElement('span');
      s.className = 'dpDow';
      s.textContent = fmt(new Date(2024, 0, 1 + i), { weekday: 'short' });
      grid.appendChild(s);
    }
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7));
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const b = button('dpDay', String(d.getDate()), () => (mode === 'range' ? pickRange(d) : pick(d)));
      if (d.getMonth() !== view.getMonth()) b.classList.add('other');
      if (sameDay(d, today)) b.classList.add('today');
      if (mode === 'single' && sameDay(d, selected)) b.classList.add('sel');
      if (mode === 'range') b.addEventListener('mouseenter', () => { if (picking) { hover = d; paintRange(); } });
      dayButtons.push({ el: b, d });
      grid.appendChild(b);
    }

    const foot = document.createElement('div');
    foot.className = 'dpFoot';
    if (mode === 'range') {
      const hint = document.createElement('span');
      hint.className = 'dpHint';
      hint.textContent = t('dp.rangeHint');
      foot.append(hint, button('dpLink', t('dp.clear'), () => pick(null)));
    } else {
      foot.append(
        button('dpLink', t('dp.today'), () => pick(new Date())),
        button('dpLink', t('dp.clear'), () => pick(null)),
      );
    }
    popup.append(head, grid, foot);
    if (mode === 'range') paintRange();
  }

  function position() {
    const r = owner.getBoundingClientRect();
    const w = popup.offsetWidth, h = popup.offsetHeight;
    let top = r.bottom + 4;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);   // no room below: open above
    const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    popup.style.top = top + 'px';
    popup.style.left = left + 'px';
  }

  function open(input, m) {
    close();
    owner = input;
    mode = m;
    picking = false;
    hover = null;
    selected = rangeA = rangeB = null;
    let base = null;
    if (m === 'range') {
      const r = window.parseDateRange(input.value);
      if (r.state === 'ok') { rangeA = parseKey(r.from); rangeB = parseKey(r.until); base = rangeA; }
    } else {
      selected = parseText(input.value);
      base = selected;
    }
    base = base || new Date();
    view = new Date(base.getFullYear(), base.getMonth(), 1);
    popup = document.createElement('div');
    popup.className = 'dp';
    popup.addEventListener('mousedown', e => e.preventDefault());   // keep the cursor in the field
    document.body.appendChild(popup);
    render();
    position();
  }

  window.addEventListener('scroll', close, true);
  window.addEventListener('resize', close);

  function attach(input, m) {
    input.autocomplete = 'off';
    input.addEventListener('focus', () => open(input, m));
    input.addEventListener('click', () => { if (owner !== input) open(input, m); });
    input.addEventListener('blur', () => { if (owner === input) close(); });
    input.addEventListener('input', () => {             // typing moves the calendar to what was typed
      if (owner !== input) return;
      if (m === 'range') {
        const r = window.parseDateRange(input.value);
        if (r.state !== 'ok') return;
        picking = false;
        rangeA = parseKey(r.from);
        rangeB = parseKey(r.until);
        view = new Date(rangeA.getFullYear(), rangeA.getMonth(), 1);
      } else {
        const d = parseText(input.value);
        if (!d) return;
        selected = d;
        view = new Date(d.getFullYear(), d.getMonth(), 1);
      }
      render();
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'Escape' && owner === input) { e.stopPropagation(); close(); }
    });
  }
  window.attachDatePicker = input => attach(input, 'single');
  window.attachRangePicker = input => attach(input, 'range');
})();
