/* ایجنت فهم: مسئله‌ی کلامی ← دانش تازه از ویکی‌پدیا (با منبع و حافظه) ← «نمی‌دانم» به‌جای متن بی‌ربط؛ و تمرین خودکار */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u064B-\u065F؟?!.،,]/g, ' ').replace(/\s+/g, ' ').trim();
  /* فقط دو عدد و یک نشانه‌ی روشن؛ وگرنه ساکت */
  const RULES = [
    ['/', /تقسیم|قسمت|بین .*(نفر|بچه)|به هر (کدام|نفر)|سهم هر/, (a, b) => a / b],
    ['×', /ضرب|هر (جعبه|بسته|دسته|کیسه|ردیف|نفر)|\d+ تا \d+ تایی|\d+ دسته/, (a, b) => a * b],
    ['−', /منهای|تفریق|تفاضل|اختلاف|کم کن|کم کنیم|خوردم|خورد |برداشت|دادم|فروخت|چند تا (مانده|ماند)/, (a, b) => Math.abs(a - b)],
    ['+', /جمع|مجموع|روی هم|اضافه|بعلاوه|به علاوه|خریدم|گرفتم/, (a, b) => a + b]
  ];
  function math(q) {
    const t = norm(q), n = (t.match(/\d+/g) || []).map(Number);
    if (n.length !== 2 || /صفحه|فصل|ساعت|سال |خط |خلاصه/.test(t)) return null;
    const r = RULES.find(([, re]) => re.test(t));
    if (!r || (r[0] === '/' && !n[1])) return null;
    const v = Math.round(r[2](...n) * 1000) / 1000;
    return { text: `**${fa(v)}**\n${fa(n[0])} ${r[0]} ${fa(n[1])}`, src: 'ایجنت محاسبه', steps: ['تشخیص مسئله‌ی کلامی'] };
  }
  const ASK = [/^(.{2,40}?) (?:چیست|چیه|کیست|کیه|کجاست|یعنی چه|یعنی چی)$/, /^(?:درباره|در مورد) (.{2,40}?)(?: (?:بگو|توضیح بده|چه می دانی))?$/, /^(.{2,40}?) را (?:معرفی کن|توضیح بده)$/];
  const topic = q => { for (const re of ASK) { const m = re.exec(norm(q)); if (m && !/^(این|آن|اون|تو|من|اسم)( |$)/.test(m[1])) return m[1]; } return ''; };
  /* متن تولیدی اگر واژه‌های اصلی پرسش را نداشته باشد، بی‌ربط است */
  function relevant(q, text) {
    const w = norm(q).split(' ').filter(x => x.length > 2 && !/^(چیست|چیه|کیست|کجاست|درباره|مورد|بگو|کدام|چند|برای|است|توضیح|بده)$/.test(x));
    const a = norm(text);
    return !w.length || w.filter(x => a.includes(x)).length / w.length >= .6;
  }
  const KEY = 'aylm-agent';
  let ram, mem;
  function load() { if (mem) return mem; try { mem = JSON.parse(root.localStorage.getItem(KEY)); } catch {} return mem ||= ram || { know: {}, on: true, count: 0 }; }
  const save = () => { ram = mem; try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  async function knowledge(t) {
    const M = load();
    let k = M.know[t];
    if (!k && M.on && root.WEB?.wiki) {
      try {
        const p = (await root.WEB.wiki(t, 'fa'))?.[0];
        const body = p && (p.text || p.extract);
        if (body && relevant(t, p.name + ' ' + body.slice(0, 600))) {
          k = M.know[t] = { text: body.slice(0, 600), name: p.name, url: p.url };
          const keys = Object.keys(M.know); if (keys.length > 300) delete M.know[keys[0]];
          save();
        }
      } catch {}
    }
    return k && { text: `${k.text}\n\nمنبع: ${k.name} — ${k.url}\n(متن از اینترنت است؛ درستی‌اش را بررسی کن.)`, src: 'ایجنت دانش', steps: ['جست‌وجوی ویکی‌پدیا و ذخیره در حافظه'] };
  }
  async function improve(q, done) {
    const M = load();
    if (++M.count >= 30 && root.SelfImprove) { M.count = 0; setTimeout(() => { try { root.SelfImprove.cycle(); } catch {} }, 1500); }
    save();
    if (!/^(نمی‌دانم|مدل خودم)/.test(done.src)) return done;
    const m = math(q); if (m) return m;
    const t = topic(q), k = t && await knowledge(t); if (k) return k;
    if (/^مدل خودم/.test(done.src) && !relevant(q, done.text)) return { text: 'این را نمی‌دانم و نمی‌خواهم متن بی‌ربط بدهم. می‌توانی جواب درست را در «توضیحات» یادم بدهی یا بنویسی: وب: ' + norm(q), src: 'نمی‌دانم', steps: ['نگهبان ربط'] };
    return done;
  }
  function toggle(q) {
    const m = /^دانش (روشن|خاموش)$/.exec(norm(q)); if (!m) return null;
    load().on = m[1] === 'روشن'; save();
    return { text: `جست‌وجوی خودکار دانش ${m[1]} شد.`, src: 'ایجنت دانش', steps: [] };
  }
  const api = { improve, math, topic, relevant, toggle };
  if (node) module.exports = api; else {
    root.Agent = api;
    const h = root.DialogHub, b = h?.before;
    if (h) h.before = raw => { const r = toggle(raw); return r ? { reply: r } : b(raw); };
  }
})(typeof window !== 'undefined' ? window : globalThis);
