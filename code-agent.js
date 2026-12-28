/* ایجنت کدنویسی حرفه‌ای (بدون مدل بیرونی):
   «پروژه: عنوان» + هر سطر «بخش: فیلد، فیلد:نوع»  ← برنامه‌ی مدیریت چندفایلی HTML/CSS/JS
   «تحلیل کد: …»                                  ← تحلیل HTML/CSS/JS حتی در چند هزار خط
   تولید از روی مشخصات و الگوست؛ منطق دلخواهِ خارج از الگو نوشته نمی‌شود. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const MAX_LINES = 15000, MAX_SECTIONS = 60, MAX_FIELDS = 30;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  const plain = s => norm(s).replace(/\u200c/g, ' ').replace(/\s+/g, ' ').trim();
  const q = v => JSON.stringify(v).replace(/</g, '\\u003c');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lines = files => files.reduce((n, f) => n + f.code.split('\n').length, 0);

  /* ───── مشخصات ───── */
  const TYPES = { متن: 'text', عدد: 'number', تاریخ: 'date', 'بله خیر': 'bool', 'بله/خیر': 'bool', انتخاب: 'select', 'متن بلند': 'long', توضیح: 'long', ایمیل: 'email', تلفن: 'tel', مرجع: 'ref' };
  const KNOWN = {
    'محصولات': ['products', 'نام، قیمت:عدد، موجودی:عدد، توضیح:متن بلند'], 'کالاها': ['goods', 'نام، قیمت:عدد، موجودی:عدد'],
    'مشتریان': ['customers', 'نام، تلفن:تلفن، ایمیل:ایمیل، نشانی'], 'سفارش ها': ['orders', 'شماره، تاریخ:تاریخ، مبلغ:عدد، پرداخت شده:بله خیر'],
    'کتاب ها': ['books', 'عنوان، نویسنده، سال:عدد، موجود:بله خیر'], 'اعضا': ['members', 'نام، تلفن:تلفن، تاریخ عضویت:تاریخ'],
    'امانت ها': ['loans', 'عنوان کتاب، امانت گیرنده، تاریخ:تاریخ، برگشته:بله خیر'], 'دانشجویان': ['students', 'نام، شماره دانشجویی، رشته، معدل:عدد'],
    'درس ها': ['courses', 'نام، واحد:عدد، استاد'], 'کارمندان': ['staff', 'نام، سمت، حقوق:عدد، تاریخ استخدام:تاریخ'],
    'بیماران': ['patients', 'نام، تلفن:تلفن، تاریخ تولد:تاریخ، توضیح:متن بلند'], 'نوبت ها': ['visits', 'نام، تاریخ:تاریخ، انجام شده:بله خیر'],
    'وظایف': ['tasks', 'عنوان، مهلت:تاریخ، اولویت:انتخاب(کم|متوسط|زیاد)، انجام شده:بله خیر']
  };
  const GENERIC = 'نام، تاریخ:تاریخ، توضیح:متن بلند';
  const known = name => Object.entries(KNOWN).find(([k]) => k === plain(name))?.[1];

  function parseFields(text) {
    return text.split(/[،,](?![^(]*\))/).map(x => x.trim()).filter(Boolean).map((raw, i) => {
      let [, label, type = 'متن'] = /^([^:]+?)(?:\s*:\s*(.+))?$/.exec(raw) || [null, raw];
      const opt = /^([^(]+?)\s*\((.*)\)\s*(\*)?$/.exec(type.trim());
      const required = /\*\s*$/.test(label) || /\*\s*$/.test(type) || i === 0;
      const t = TYPES[plain((opt ? opt[1] : type).replace(/\*/g, ''))];
      return { key: 'f' + (i + 1), label: label.replace(/\*/g, '').trim(), type: t || 'text', required, options: t === 'select' && opt ? opt[2].split('|').map(x => x.trim()).filter(Boolean) : [], ref: t === 'ref' && opt ? plain(opt[2]) : '', unknown: t ? '' : type };
    });
  }

  /** از فرمان «پروژه:» یا جمله‌ای مثل «سیستم مدیریت کتابخانه با کتاب‌ها و اعضا بساز» */
  function parseSpec(raw) {
    const text = norm(raw).trim(); let title, rows = [], guessed = [], m;
    if ((m = /^پروژه\s*[:：]\s*([^\n]*)\n([\s\S]+)$/.exec(text))) {
      title = m[1].trim();
      for (const line of m[2].split('\n').map(x => x.trim()).filter(Boolean)) {
        const r = /^([^:：]+?)\s*(?:[:：]\s*(.*))?$/.exec(line);
        rows.push([r[1].replace(/^[-•*]\s*/, ''), r[2] || '']);
      }
    } else {
      m = /^(?:پروژه\s*[:：]\s*)?(?:(?:یک|یه)\s+)?((?:سیستم|پنل|داشبورد|اپ|برنامه|سایت)[\s\u200c]*(?:ی )?مدیریت[^\n]*?)\s+(?:با|شامل|دارای)\s+(?:بخش[\s\u200c]*(?:های|‌ها)?\s+)?([^\n]+?)\s*(?:بساز|بنویس|طراحی کن|درست کن|می[\s\u200c]?خوا[\u0621-\u06CC]*)[.!]?$/.exec(text);
      if (!m) return null;
      title = m[1];
      rows = m[2].split(/[،,]| و /).map(x => [x.trim(), '']).filter(x => x[0]);
    }
    const used = new Set();
    const sections = rows.slice(0, MAX_SECTIONS).map(([name, spec], i) => {
      const k = known(name); let key = k?.[0] || 'section' + (i + 1);
      if (used.has(key)) key += i + 1;
      used.add(key);
      if (!spec) guessed.push(name);
      return { key, name: name.trim(), fields: parseFields(spec || k?.[1] || GENERIC).slice(0, MAX_FIELDS) };
    });
    const warnings = [];
    for (const s of sections) for (const f of s.fields) {
      if (f.unknown) warnings.push(`نوع «${f.unknown}» را نمی‌شناسم؛ «${f.label}» متن شد`);
      if (f.type === 'ref') { const to = sections.find(x => plain(x.name) === f.ref); if (to) f.ref = to.key; else { warnings.push(`بخش مرجع «${f.ref}» نیست؛ «${f.label}» متن شد`); f.type = 'text'; } }
      if (f.type === 'select' && !f.options.length) { warnings.push(`«${f.label}» گزینه ندارد؛ متن شد`); f.type = 'text'; }
    }
    if (rows.length > MAX_SECTIONS) warnings.push(`فقط ${fa(MAX_SECTIONS)} بخش اول ساخته شد`);
    return { title: title || 'سامانه', sections, guessed, warnings };
  }

  /* ───── هسته‌ی ثابت برنامه‌ی تولیدی ───── */
  const CORE = {
    'js/core/store.js': `/* ذخیره‌سازی: localStorage؛ اگر در دسترس نبود (مثلاً پیش‌نمایش)، حافظه‌ی موقت */
window.App = window.App || { sections: {} };
App.store = (function () {
  const memory = {};
  const read = key => {
    try { return JSON.parse(localStorage.getItem('app.' + key)) || []; }
    catch (e) { return memory[key] || []; }
  };
  const write = (key, rows) => {
    memory[key] = rows;
    try { localStorage.setItem('app.' + key, JSON.stringify(rows)); return true; }
    catch (e) { return false; }
  };
  return {
    all: read,
    get: (key, id) => read(key).find(row => row.id === id),
    save(key, record) {
      const rows = read(key);
      const at = rows.findIndex(row => row.id === record.id);
      if (at < 0) rows.push({ ...record, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) });
      else rows[at] = record;
      return write(key, rows);
    },
    remove: (key, id) => write(key, read(key).filter(row => row.id !== id)),
    replace: write
  };
})();
`,
    'js/core/dom.js': `/* ساخت امن عنصرها: متن کاربر هیچ‌وقت innerHTML نمی‌شود */
App.dom = {
  el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props || {});
    node.append(...children.filter(child => child !== null && child !== undefined));
    return node;
  },
  field(label, input) {
    const error = App.dom.el('small', { className: 'error' });
    const wrap = App.dom.el('label', { className: 'field' }, App.dom.el('span', { textContent: label }), input, error);
    return { wrap, input, error };
  },
  options(select, items, value) {
    select.replaceChildren(App.dom.el('option', { value: '', textContent: '—' }),
      ...items.map(item => App.dom.el('option', { value: item.value, textContent: item.text })));
    select.value = value || '';
  }
};
`,
    'js/core/util.js': `/* ابزارهای مشترک: رقم فارسی، اعتبارسنجی و CSV */
App.util = {
  digits: text => String(text).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)),
  isNumber: text => text !== '' && Number.isFinite(Number(App.util.digits(text))),
  isEmail: text => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(text),
  isPhone: text => /^\\+?[0-9 -]{5,20}$/.test(App.util.digits(text)),
  csvCell(value) {
    let text = String(value ?? '');
    if (/^[=+\\-@]/.test(text) && !App.util.isNumber(text)) text = "'" + text;
    return /[",\\n\\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  },
  toCSV: rows => rows.map(row => row.map(App.util.csvCell).join(',')).join('\\n'),
  parseCSV(text) {
    const rows = [[]];
    let cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { rows[rows.length - 1].push(cell); cell = ''; }
      else if (c === '\\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
      else if (c !== '\\r') cell += c;
    }
    rows[rows.length - 1].push(cell);
    return rows.filter(row => row.some(value => value !== ''));
  },
  download(name, text) {
    const url = URL.createObjectURL(new Blob(['\\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
    App.dom.el('a', { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
};
`,
    'js/main.js': `/* مسیریاب و داشبورد */
(function () {
  const { el } = App.dom;
  const view = document.querySelector('#view');
  const menu = document.querySelector('#menu');
  let current = '';
  function dashboard() {
    const cards = Object.values(App.sections).map(section =>
      el('button', { type: 'button', className: 'card', onclick: () => go(section.key) },
        el('strong', { textContent: section.name }),
        el('span', { textContent: App.store.all(section.key).length.toLocaleString('fa') + ' مورد' })));
    const report = el('pre', { className: 'report' });
    const test = el('button', {
      type: 'button', textContent: 'اجرای خودآزمایی',
      onclick: () => {
        const results = Object.values(App.sections).flatMap(section => section.selfTest());
        const failed = results.filter(r => !r.ok);
        report.textContent = (results.length - failed.length) + ' از ' + results.length + ' آزمون درست بود' +
          failed.map(r => '\\n✗ ' + r.name).join('');
      }
    });
    view.replaceChildren(el('div', { className: 'grid' }, ...cards), test, report);
  }
  function go(key) {
    current = key;
    for (const button of menu.children) button.classList.toggle('on', button.dataset.key === key);
    if (key) App.sections[key].render(view);
    else dashboard();
  }
  const item = (key, text) => {
    const button = el('button', { type: 'button', textContent: text, onclick: () => go(key) });
    button.dataset.key = key;
    return button;
  };
  addEventListener('DOMContentLoaded', () => {
    menu.append(item('', 'داشبورد'), ...Object.values(App.sections).map(s => item(s.key, s.name)));
    go(current);
  });
})();
`,
    'css/base.css': `* { box-sizing: border-box; }
body { margin: 0; font: 15px/1.8 system-ui, Tahoma, sans-serif; background: #f5f6fb; color: #1f2937; }
button, input, select, textarea { font: inherit; min-height: 40px; border: 1px solid #d5d8e3; border-radius: 10px; padding: 4px 12px; background: #fff; }
button { cursor: pointer; }
button.primary, nav button.on { background: #4f46e5; color: #fff; border-color: #4f46e5; }
button.danger { color: #b91c1c; }
`,
    'css/layout.css': `header { position: sticky; top: 0; background: #fff; padding: 8px 14px; box-shadow: 0 2px 10px #0001; z-index: 1; }
nav { display: flex; gap: 8px; overflow-x: auto; }
nav button { white-space: nowrap; }
main { max-width: 1000px; margin: auto; padding: 14px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; margin-bottom: 14px; }
.card { display: flex; flex-direction: column; padding: 16px; text-align: start; }
.form { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; background: #fff; padding: 14px; border-radius: 16px; }
.field { display: flex; flex-direction: column; gap: 2px; }
.form > button { align-self: center; }
.error { color: #b91c1c; min-height: 1em; }
.bar { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; align-items: center; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; background: #fff; }
th, td { border-bottom: 1px solid #eceef5; padding: 8px; text-align: start; }
th button { border: 0; font-weight: bold; padding: 0; }
.report { white-space: pre-wrap; }
`
  };

  /* ───── ماژول هر بخش: کد صریح برای هر فیلد ───── */
  const INPUT = { text: 'text', number: 'text', date: 'date', email: 'email', tel: 'tel' };
  const SAMPLE = { text: '"نمونه"', long: '"متن نمونه"', number: '"12"', date: '"2026-01-01"', email: '"a@b.co"', tel: '"0912000000"', bool: 'true', ref: '"x"' };
  function moduleJS(s, all) {
    const out = [], add = (...x) => out.push(...x), F = s.fields;
    add(`/* بخش «${s.name.replace(/\*\//g, '')}» */`, '(function () {', "  'use strict';", '  const { el, field, options } = App.dom;', '  const util = App.util;', `  const KEY = ${q(s.key)};`, "  const state = { editing: null, query: '', sort: 'f1', dir: 1, page: 0 };", '  const PAGE = 20;', '');
    for (const f of F) {
      const L = q(f.label);
      add(`  /* فیلد: ${f.label.replace(/\*\//g, '')} */`);
      add(`  function check_${f.key}(value) {`);
      if (f.type === 'bool') add("    return typeof value === 'boolean' ? '' : " + L + " + ' باید بله یا خیر باشد';");
      else {
        add("    const text = String(value ?? '').trim();", f.required ? `    if (!text) return ${L} + ' لازم است';` : "    if (!text) return '';");
        if (f.type === 'number') add(`    if (!util.isNumber(text)) return ${L} + ' باید عدد باشد';`);
        if (f.type === 'email') add(`    if (!util.isEmail(text)) return ${L} + ' ایمیل درستی نیست';`);
        if (f.type === 'tel') add(`    if (!util.isPhone(text)) return ${L} + ' شماره‌ی درستی نیست';`);
        if (f.type === 'date') add(`    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(text)) return ${L} + ' تاریخ درستی نیست';`);
        if (f.type === 'select') add(`    if (!${q(f.options)}.includes(text)) return ${L} + ' از گزینه‌ها نیست';`);
        if (f.type === 'long') add(`    if (text.length > 5000) return ${L} + ' خیلی بلند است';`);
        if (f.type === 'text') add(`    if (text.length > 300) return ${L} + ' خیلی بلند است';`);
        add("    return '';");
      }
      add('  }', `  function show_${f.key}(row) {`);
      if (f.type === 'bool') add(`    return row.${f.key} ? 'بله' : 'خیر';`);
      else if (f.type === 'ref') add(`    const target = App.store.get(${q(f.ref)}, row.${f.key});`, `    return target ? target.f1 : (row.${f.key} ? '(حذف‌شده)' : '');`);
      else add(`    return String(row.${f.key} ?? '');`);
      add('  }', `  function input_${f.key}(value) {`);
      if (f.type === 'bool') add("    const input = el('input', { type: 'checkbox', checked: Boolean(value) });");
      else if (f.type === 'long') add("    const input = el('textarea', { rows: 3, value: value || '' });");
      else if (f.type === 'select') add("    const input = el('select');", `    options(input, ${q(f.options)}.map(x => ({ value: x, text: x })), value);`);
      else if (f.type === 'ref') add("    const input = el('select');", `    options(input, App.store.all(${q(f.ref)}).map(x => ({ value: x.id, text: x.f1 })), value);`);
      else add(`    const input = el('input', { type: ${q(INPUT[f.type])}, value: value || '' });`);
      add(`    return field(${L}, input);`, '  }', '');
    }
    add('  function validate(record) {', '    return {', ...F.map(f => `      ${f.key}: check_${f.key}(record.${f.key}),`), '    };', '  }', '');
    add('  function form(view) {', "    const current = (state.editing && App.store.get(KEY, state.editing)) || {};", '    const parts = {', ...F.map(f => `      ${f.key}: input_${f.key}(current.${f.key}),`), '    };');
    add("    const node = el('form', { className: 'form', noValidate: true }, ...Object.values(parts).map(p => p.wrap),", "      el('button', { className: 'primary', textContent: state.editing ? 'ذخیره‌ی تغییر' : 'افزودن' }),", "      state.editing ? el('button', { type: 'button', textContent: 'انصراف', onclick: () => { state.editing = null; render(view); } }) : null);");
    add('    node.onsubmit = event => {', '      event.preventDefault();', '      const record = {', '        id: state.editing || undefined,', ...F.map(f => `        ${f.key}: parts.${f.key}.input.${f.type === 'bool' ? 'checked' : 'value'},`), '      };', '      const errors = validate(record);', '      for (const key in parts) parts[key].error.textContent = errors[key];', '      if (Object.values(errors).some(Boolean)) return;', "      if (!App.store.save(KEY, record)) alert('ذخیره‌ی دائمی ممکن نشد؛ داده با بستن صفحه پاک می‌شود.');", '      state.editing = null;', '      render(view);', '    };', '    return node;', '  }', '');
    add('  const COLUMNS = [', ...F.map(f => `    { key: ${q(f.key)}, label: ${q(f.label)}, show: show_${f.key}, numeric: ${f.type === 'number'} },`), '  ];', '');
    add('  function rows() {', '    const query = util.digits(state.query).toLowerCase();', '    const column = COLUMNS.find(c => c.key === state.sort);', '    return App.store.all(KEY)', "      .filter(row => !query || COLUMNS.some(c => util.digits(c.show(row)).toLowerCase().includes(query)))", '      .sort((a, b) => state.dir * (column.numeric', '        ? Number(util.digits(a[column.key] || 0)) - Number(util.digits(b[column.key] || 0))', "        : column.show(a).localeCompare(column.show(b), 'fa')));", '  }', '');
    add('  function table(view, host) {', '    const list = rows();', '    const last = Math.max(0, Math.ceil(list.length / PAGE) - 1);', '    state.page = Math.min(state.page, last);', "    const head = el('tr', null, ...COLUMNS.map(c => el('th', null, el('button', {", "      type: 'button', textContent: c.label + (state.sort === c.key ? (state.dir > 0 ? ' ▲' : ' ▼') : ''),", '      onclick: () => { state.dir = state.sort === c.key ? -state.dir : 1; state.sort = c.key; table(view, host); }', "    }))), el('th', { textContent: 'عملیات' }));", '    const body = list.slice(state.page * PAGE, (state.page + 1) * PAGE).map(row =>', "      el('tr', null, ...COLUMNS.map(c => el('td', { textContent: c.show(row) })),", "        el('td', null,", "          el('button', { type: 'button', textContent: 'ویرایش', onclick: () => { state.editing = row.id; render(view); } }),", "          el('button', { type: 'button', className: 'danger', textContent: 'حذف', onclick: () => { if (confirm('حذف شود؟')) { App.store.remove(KEY, row.id); if (state.editing === row.id) state.editing = null; render(view); } } }))));");
    const nums = F.filter(f => f.type === 'number'), bools = F.filter(f => f.type === 'bool');
    add("    const stats = [list.length.toLocaleString('fa') + ' مورد'];");
    for (const f of nums) add(`    stats.push('جمع ' + ${q(f.label)} + ': ' + list.reduce((sum, row) => sum + Number(util.digits(row.${f.key} || 0)), 0).toLocaleString('fa'));`);
    for (const f of bools) add(`    stats.push(${q(f.label)} + ': ' + list.filter(row => row.${f.key}).length.toLocaleString('fa'));`);
    add('    host.replaceChildren(', "      el('p', { textContent: stats.join(' · ') }),", "      el('div', { className: 'scroll' }, el('table', null, el('thead', null, head), el('tbody', null, ...body))),", "      el('div', { className: 'bar' },", "        el('button', { type: 'button', textContent: 'قبلی', disabled: state.page === 0, onclick: () => { state.page--; table(view, host); } }),", "        el('span', { textContent: (state.page + 1).toLocaleString('fa') + ' از ' + (last + 1).toLocaleString('fa') }),", "        el('button', { type: 'button', textContent: 'بعدی', disabled: state.page === last, onclick: () => { state.page++; table(view, host); } })));", '  }', '');
    add('  function exportCSV() {', '    const data = App.store.all(KEY).map(row => [', ...F.map(f => `      row.${f.key},`), '    ]);', '    return util.toCSV([COLUMNS.map(c => c.label), ...data]);', '  }', '');
    add('  /* ورودی CSV: سطر نامعتبر وارد نمی‌شود */', '  function importCSV(text) {', '    let added = 0, rejected = 0;', '    for (const cells of util.parseCSV(text.replace(/^\\ufeff/, \'\')).slice(1)) {', '      const record = {', ...F.map((f, i) => f.type === 'bool' ? `        ${f.key}: cells[${i}] === 'true',` : `        ${f.key}: cells[${i}] || '',`), '      };', '      if (Object.values(validate(record)).some(Boolean)) rejected++;', '      else { App.store.save(KEY, record); added++; }', '    }', '    return { added, rejected };', '  }', '');
    add('  function render(view) {', "    const host = el('div');", "    const search = el('input', { type: 'search', placeholder: 'جستجو', value: state.query });", '    search.oninput = () => { state.query = search.value; state.page = 0; table(view, host); };', "    const file = el('input', { type: 'file', accept: '.csv' });", '    file.onchange = async () => {', '      if (!file.files[0]) return;', '      const result = importCSV(await file.files[0].text());', "      alert(result.added + ' سطر وارد شد، ' + result.rejected + ' سطر رد شد');", '      render(view);', '    };', "    view.replaceChildren(el('h2', { textContent: " + q(s.name) + " }), form(view),", "      el('div', { className: 'bar' }, search, el('button', { type: 'button', textContent: 'خروجی CSV', onclick: () => util.download(KEY + '.csv', exportCSV()) }), file), host);", '    table(view, host);', '  }', '');
    add('  /* خودآزمایی: داده‌ی کاربر را تغییر نمی‌دهد */', '  function selfTest() {', '    const results = [];', "    const test = (name, ok) => results.push({ name: KEY + ': ' + name, ok: Boolean(ok) });");
    for (const f of F) {
      const good = f.type === 'select' ? q(f.options[0]) : SAMPLE[f.type];
      add(`    test(${q(f.label + ' مقدار درست')}, check_${f.key}(${good}) === '');`);
      const bad = { number: '"abc"', email: '"x"', tel: '"ab"', date: '"1/2"', select: '"__"', bool: '"no"' }[f.type] || (f.required ? '""' : null);
      if (bad) add(`    test(${q(f.label + ' مقدار نادرست')}, check_${f.key}(${bad}) !== '');`);
    }
    add("    test('CSV رفت و برگشت', util.parseCSV(util.toCSV([['a,b', 'c\"d']]))[0].join('|') === 'a,b|c\"d');", '    return results;', '  }', '', `  App.sections[KEY] = { key: KEY, name: ${q(s.name)}, render, validate, exportCSV, importCSV, selfTest };`, '})();', '');
    return out.join('\n');
  }

  function generate(spec) {
    const file = (name, code) => ({ name, lang: name.split('.').pop(), code });
    const core = ['js/core/store.js', 'js/core/dom.js', 'js/core/util.js'];
    const scripts = [...core, ...spec.sections.map(s => `js/sections/${s.key}.js`), 'js/main.js'];
    const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(spec.title)}</title>
  <link rel="stylesheet" href="css/base.css">
  <link rel="stylesheet" href="css/layout.css">
</head>
<body>
  <header>
    <strong>${esc(spec.title)}</strong>
    <nav id="menu"></nav>
  </header>
  <main id="view"></main>
${scripts.map(s => `  <script src="${s}"></script>`).join('\n')}
</body>
</html>
`;
    return [file('index.html', html), ...['css/base.css', 'css/layout.css', ...core].map(n => file(n, CORE[n])), ...spec.sections.map(s => file(`js/sections/${s.key}.js`, moduleJS(s, spec.sections))), file('js/main.js', CORE['js/main.js'])];
  }

  /* ───── تحلیل‌گر HTML/CSS/JS ───── */
  const langOf = (code, name = '') => /\.(html?|css|js)$/i.exec(name)?.[1].toLowerCase().replace(/^htm$/, 'html')
    || (/^\s*(<!doctype|<html|<!--|<\w+[\s>])/i.test(code) ? 'html' : /^\s*(\/\*[\s\S]*?\*\/\s*)?(@media|@import|:root|[.#*]?[\w-]+([ \t.#:>][^{\n;=()]*)?\s*\{\s*(\n\s*)?[\w-]+\s*:)/.test(code) ? 'css' : 'js');
  const lineAt = (code, i) => code.slice(0, i).split('\n').length;
  /* رشته‌ها و توضیح‌ها با فاصله پوشانده می‌شوند تا شمارش براکت خطا نکند */
  const mask = (code, lang) => code.replace(lang === 'css' ? /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g : /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`/g, m => m.replace(/[^\n]/g, ' '));

  function inspectFile(f) {
    const errors = [], notes = [], info = [], code = f.code, lang = f.lang;
    if (lang === 'js') {
      const module = /^\s*(import|export)\b/m.test(code);
      if (module) notes.push('ماژول ES است؛ نحو کامل آن اینجا بررسی نشد');
      else try { new Function(code); } catch (e) { if (!/await|unsafe-eval|Content Security/.test(e.message)) errors.push('خطای نحوی: ' + e.message); }
      const m = mask(code, 'js'), seen = new Map();
      for (const x of m.matchAll(/^(?:async )?function\s*\*?\s*([\w$]+)/gm)) seen.set(x[1], [...(seen.get(x[1]) || []), lineAt(m, x.index)]);
      for (const [name, at] of seen) if (at.length > 1) errors.push(`تابع «${name}» چند بار تعریف شده (خط ${at.join('، ')})`);
      info.push(`${fa((m.match(/\bfunction\b|=>/g) || []).length)} تابع`, `${fa((m.match(/\bclass\s+\w/g) || []).length)} کلاس`);
      for (const [re, msg] of [[/\beval\s*\(/g, 'eval'], [/\.innerHTML\s*\+?=/g, 'innerHTML'], [/(?<![=!<>])==(?!=)/g, '== به‌جای ==='], [/\bvar\s/g, 'var'], [/console\.log\(/g, 'console.log']]) {
        const hits = [...m.matchAll(re)];
        if (hits.length) notes.push(`${msg}: ${fa(hits.length)} بار، اولین در خط ${fa(lineAt(m, hits[0].index))}`);
      }
    } else if (lang === 'css') {
      const m = mask(code, 'css'); let depth = 0;
      for (let i = 0; i < m.length; i++) { if (m[i] === '{') depth++; else if (m[i] === '}' && --depth < 0) { errors.push('«}» اضافه در خط ' + fa(lineAt(m, i))); depth = 0; } }
      if (depth) errors.push(`${fa(depth)} «{» بسته نشده`);
      info.push(`${fa((m.match(/\{/g) || []).length)} قاعده`);
      const imp = (m.match(/!important/g) || []).length; if (imp) notes.push(`!important: ${fa(imp)} بار`);
    } else {
      const bare = code.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, m => m.replace(/[^\n]/g, ' '));
      const stack = [];
      for (const x of bare.matchAll(/<(\/?)([a-zA-Z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*?(\/?)>/g)) {
        const tag = x[2].toLowerCase();
        if (/^(br|hr|img|input|meta|link|source|area|base|col|embed|wbr|track|param|li|p|td|tr|th|option|thead|tbody|dt|dd)$/.test(tag) || x[3]) continue;
        if (!x[1]) stack.push([tag, x.index]);
        else { const at = stack.map(s => s[0]).lastIndexOf(tag); if (at < 0) errors.push(`</${tag}> بی‌آغاز در خط ${fa(lineAt(bare, x.index))}`); else for (const [t, i] of stack.splice(at).slice(1)) errors.push(`<${t}> در خط ${fa(lineAt(bare, i))} بسته نشده`); }
      }
      for (const [t, i] of stack) errors.push(`<${t}> در خط ${fa(lineAt(bare, i))} بسته نشده`);
      const ids = [...bare.matchAll(/\sid=["']([^"']+)["']/g)].map(x => x[1]);
      for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) errors.push(`id تکراری: ${id}`);
      const noAlt = (bare.match(/<img\b(?![^>]*\balt=)/gi) || []).length; if (noAlt) notes.push(`${fa(noAlt)} تصویر بدون alt`);
      if (!/<!doctype/i.test(code)) notes.push('<!doctype html> ندارد');
      if (!/name=["']viewport/i.test(code)) notes.push('متای viewport ندارد');
      info.push(`${fa(ids.length)} شناسه`);
      for (const [, tag, attr, body] of code.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
        if (!body.trim() || /type=["'](?!module|text\/javascript)/i.test(attr)) continue;
        const sub = inspectFile({ name: f.name, lang: tag.toLowerCase() === 'style' ? 'css' : 'js', code: body });
        errors.push(...sub.errors.map(e => `<${tag}>: ${e}`)); notes.push(...sub.notes.map(e => `<${tag}>: ${e}`));
      }
    }
    return { name: f.name, lang, lines: code.split('\n').length, errors, notes, info };
  }

  /** تحلیل چند فایل و ارجاع‌های میان آن‌ها */
  function inspect(files) {
    const reports = files.map(inspectFile), cross = [];
    const html = files.filter(f => f.lang === 'html'), names = new Set(files.map(f => f.name));
    if (files.length > 1) for (const h of html) for (const [, ref] of h.code.matchAll(/(?:src|href)=["'](?!https?:|#|data:|\/\/|mailto:)([^"']+\.(?:js|css))["']/g)) if (!names.has(ref.replace(/^\.\//, ''))) cross.push(`${h.name} فایل «${ref}» را می‌خواهد که نیست`);
    if (html.length) {
      const ids = new Set(html.flatMap(h => [...h.code.matchAll(/\sid=["']([^"']+)["']/g)].map(x => x[1])));
      const js = files.filter(f => f.lang !== 'css').map(f => f.code).join('\n');
      for (const id of new Set([...js.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)].map(x => x[1]))) if (!ids.has(id) && !new RegExp(`id\\s*[=:]\\s*["']${id.replace(/\W/g, '\\$&')}["']`).test(js)) cross.push(`getElementById('${id}') ولی چنین id در HTML نیست`);
    }
    return { reports, cross, errors: reports.reduce((n, r) => n + r.errors.length, 0) + cross.length, lines: lines(files) };
  }

  function summary(res) {
    const list = res.reports.filter(r => res.reports.length <= 8 || r.errors.length || r.notes.length).slice(0, 15);
    return [
      `${fa(res.reports.length)} فایل، ${fa(res.lines)} خط، ${fa(res.errors)} خطا`,
      ...list.map(r => `**${r.name}** (${r.lang}، ${fa(r.lines)} خط${r.info.length ? '، ' + r.info.join('، ') : ''})` + [...r.errors.slice(0, 8).map(e => '\n✗ ' + e), ...r.notes.slice(0, 6).map(e => '\n• ' + e)].join('')),
      ...res.cross.slice(0, 10).map(e => '✗ ' + e),
      'منطق برنامه بررسی نمی‌شود؛ فقط ساختار و نحو.'
    ].join('\n\n');
  }

  const INSPECT = /^\s*تحلیل[\s\u200c]*کد\s*[:：]?/;
  const wantsInspect = t => /^\s*تحلیل[\s\u200c]*(این )?(کد|فایل)/.test(t);
  function inspectReply(code, name) {
    const lang = langOf(code, name), f = { name: name || 'code.' + lang, lang, code };
    return { text: summary(inspect([f])), src: 'کدنویسی', steps: ['ایجنت کد: تشخیص ' + lang, 'تحلیل ساختار بدون اجرای کد'] };
  }

  function build(spec) {
    const files = generate(spec), total = lines(files);
    if (total > MAX_LINES) return { text: `این مشخصات حدود ${fa(total)} خط می‌شود؛ سقف ${fa(MAX_LINES)} خط است. بخش‌ها یا فیلدها را کم کن.`, src: 'کدنویسی', steps: ['ایجنت کد: کنترل سقف'] };
    const check = inspect(files);
    const text = [
      `**${spec.title}** ساخته شد: ${fa(spec.sections.length)} بخش، ${fa(files.length)} فایل، ${fa(total)} خط.`,
      'هر بخش: فرم با اعتبارسنجی، جدول، جستجو، مرتب‌سازی، صفحه‌بندی، ویرایش، حذف، خروجی و ورودی CSV و خودآزمایی.',
      spec.guessed.length ? 'فیلدهای این بخش‌ها را خودم حدس زدم: ' + spec.guessed.join('، ') : '',
      spec.warnings.length ? 'توجه:\n' + spec.warnings.map(w => '• ' + w).join('\n') : '',
      check.errors ? `راستی‌آزمایی ${fa(check.errors)} خطا پیدا کرد:\n` + summary(check) : 'راستی‌آزمایی: نحو همه‌ی فایل‌ها و ارجاع‌ها درست بود.',
      'داده فقط در مرورگر می‌ماند؛ سرور و ورود کاربران ندارد.'
    ].filter(Boolean).join('\n\n');
    return { text, src: 'کدنویسی', steps: ['ایجنت کد: خواندن مشخصات', 'ساخت فایل‌های ماژولار', 'راستی‌آزمایی نحو و ارجاع‌ها'], art: { title: spec.title, lang: 'html', files } };
  }

  const HELP = 'مشخصات را این‌طور بنویس (هر بخش در یک سطر):\n\nپروژه: فروشگاه من\nمحصولات: نام، قیمت:عدد، دسته:انتخاب(کتاب|لوازم)\nمشتریان: نام، تلفن:تلفن، ایمیل:ایمیل\nفاکتورها: شماره، مشتری:مرجع(مشتریان)، مبلغ:عدد، تاریخ:تاریخ\n\nنوع‌ها: متن، متن بلند، عدد، تاریخ، بله خیر، ایمیل، تلفن، انتخاب(الف|ب)، مرجع(نام بخش)';

  function handle(raw) {
    const text = String(raw || '');
    if (INSPECT.test(text)) {
      const code = text.replace(INSPECT, '').replace(/^\s*```\w*\n?|```\s*$/g, '').trim();
      return code ? inspectReply(code) : null;
    }
    const spec = parseSpec(text);
    if (spec) return build(spec);
    return /^\s*(پروژه\s*[:：]?|ایجنت کد)\s*$/.test(text) ? { text: HELP, src: 'کدنویسی', steps: ['راهنمای ایجنت کد'] } : null;
  }

  const api = { handle, parseSpec, generate, build, inspect, inspectReply, wantsInspect, summary, MAX_LINES };
  if (node) module.exports = api; else root.CodeAgent = api;
})(typeof window !== 'undefined' ? window : globalThis);
