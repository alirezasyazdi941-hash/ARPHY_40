/* داور وزن‌دار: شش نقش، وزن‌ها روی همین دستگاه. Δw = η · r · (انتخاب − p) · x  (r از −۱ تا +۱، فقط از بازخورد)
   ریاضی و منطق و ایمنی با امتیاز عوض نمی‌شوند؛ وزن فقط ترتیب تلاش برای پرسش‌های بی‌جواب را تعیین می‌کند. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const Hub = node ? require('./dialog-hub.js') : root.DialogHub;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u064B-\u065F]/g, ' ').replace(/[؟?!.،,«»:]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  /* [نام، منبع‌هایی که مسئولش است، نشانه‌های اولیه] */
  const ROLES = {
    'پژوهشگر': [/درسنامه|خواننده|از متن|ترجمه|خلاصه|مدل خودم|پژوهش|فایل/, /مقاله|خلاصه|ترجمه|فصل|متن|جزوه|الگوریتم|تحقیق|نظریه/],
    'گپ‌زن': [/گفتگو|هم‌صحبت|گفتمان|داستان|لحن/, /سلام|خوبی|حوصله|دوست|خسته|جوک|قصه|حرف|دلم|نظرت/],
    'کدنویس': [/(?<![\u0621-\u06CC])کد(?:ها|ی|نویسی|نویس)?(?![\u0621-\u06CC])|برنامه‌نویس|پروژه|کنواس/, /(?<![\u0621-\u06CC])کد(?:ها|ی|نویسی|نویس)?(?![\u0621-\u06CC])|پایتون|تابع|برنامه|خطا|اسکریپت|html|javascript/],
    'اینترنت‌گرد': [/اینترنت|وب|دانش/, /کیست|کجاست|چیست|پایتخت|جمعیت|خبر|تاریخ|درباره/],
    'ریاضی‌دان': [/ریاضی|محاسبه|منطق|اثبات|تمرین/, /\d|[۰-۹]|حساب|ضرب|جمع|ثابت|نتیجه|احتمال/],
    'زبان‌دان': [/دستور|زبان|واژه|املا|پاراگراف/, /مترادف|متضاد|معنی|املا|دستور|فعل|انگلیسی|جمله/]
  };
  const NAMES = Object.keys(ROLES), ETA = .6, KEY = 'aylm-persona';
  const fresh = () => ({ w: {}, use: {}, n: 0, snap: null });
  let ram, mem, seen = new Map();
  function load() { if (mem) return mem; try { mem = JSON.parse(root.localStorage.getItem(KEY)); } catch {} return mem ||= ram || fresh(); }
  const save = () => { ram = mem; try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  const feats = q => { const t = norm(q); return [...new Set([...t.split(' ').filter(x => x.length > 1).slice(0, 30), ...(/[\d۰-۹]/.test(t) ? ['#عدد'] : []), ...(/(^| )(چی|چیه|چیست|کی|کجا|چرا|چطور|چند|آیا)( |$)/.test(t) ? ['#پرسش'] : []), '#همه'])]; };
  const roleOf = src => NAMES.find(n => ROLES[n][0].test(src || ''));
  function probs(q) {
    const M = load(), x = feats(q), total = Object.values(M.use).reduce((a, b) => a + b, 0);
    const z = NAMES.map(n => (ROLES[n][1].test(norm(q)) ? 1.5 : 0) + x.reduce((s, f) => s + (M.w[n]?.[f] || 0), 0) / Math.sqrt(x.length) + (total ? 1.5 * (M.use[n] || 0) / total : 0));
    const top = Math.max(...z), e = z.map(v => Math.exp(v - top)), sum = e.reduce((a, b) => a + b, 0);
    return NAMES.map((n, i) => [n, e[i] / sum]).sort((a, b) => b[1] - a[1]);
  }
  /* کاربرد روزمره: سهم هر نقش (با فراموشی تدریجی) */
  function used(src) {
    const M = load(), r = roleOf(src); if (!r) return;
    for (const k in M.use) M.use[k] *= .98;
    M.use[r] = (M.use[r] || 0) + 1; save();
  }
  function learn(q, src, r) {
    const M = load(), chosen = roleOf(src); if (!chosen || !r) return;
    if (M.n % 20 === 0) M.snap = JSON.stringify(M.w);
    const x = feats(q), p = Object.fromEntries(probs(q));
    for (const n of NAMES) {
      const w = M.w[n] ||= {}, g = ETA * r * ((n === chosen) - p[n]) / Math.sqrt(x.length);
      for (const f of x) w[f] = Math.max(-4, Math.min(4, (w[f] || 0) + g));
      const keys = Object.keys(w); if (keys.length > 2000) for (const k of keys.slice(0, 200)) delete w[k];
    }
    M.n++; save();
  }
  function profile() {
    const M = load(), total = Object.values(M.use).reduce((a, b) => a + b, 0);
    if (!total) return 'هنوز سابقه‌ای ندارم.';
    return 'نقش این دستگاه:\n' + NAMES.map(n => [n, (M.use[n] || 0) / total]).sort((a, b) => b[1] - a[1]).map(([n, v]) => `• ${n}: ${fa(Math.round(v * 100))}٪`).join('\n') + `\n\nبازخوردهای یادگرفته‌شده: ${fa(M.n)}`;
  }
  const reply = (text, step) => ({ text, src: 'نقش', steps: [step] });
  /* برای پرسش بی‌جواب: نقش‌ها به ترتیب وزن تلاش می‌کنند */
  async function improve(q, done) {
    if (!/^نمی‌دانم/.test(done.src)) return done;
    const clean = norm(q);
    const tries = {
      'ریاضی‌دان': () => root.Agent?.math(q),
      'پژوهشگر': () => root.Reader?.loose?.(q) || root.SOURCES?.answer?.(q),
      'اینترنت‌گرد': async () => { const t = root.Agent?.topic(q); if (!t) return null; const r = await root.Agent.improve(q, { src: 'نمی‌دانم', text: '' }); return r.src === 'ایجنت دانش' ? r : null; },
      'گپ‌زن': () => reply(/(چی|کی|کجا|چرا|چطور|آیا|\?|؟)/.test(q) ? 'این را درست نمی‌دانم. خودت چه فکر می‌کنی؟' : 'می‌شنوم. بیشتر برایم بگو.', 'گپ‌زن'),
      'کدنویس': () => /(?<![\u0621-\u06CC])کد(?:ها|ی|نویسی|نویس)?(?![\u0621-\u06CC])|برنامه|تابع|خطا/.test(clean) ? reply('زبان برنامه‌نویسی و چیزی که باید انجام دهد (یا متن خطا) را بنویس.', 'کدنویس') : null,
      'زبان‌دان': () => null
    };
    for (const [n, p] of probs(q)) {
      let out = null; try { out = await tries[n](); } catch {}
      if (out?.text) { seen.set(q, n); return { ...out, steps: [...(out.steps || []), `نقش ${n} (${fa(Math.round(p * 100))}٪)`] }; }
    }
    return done;
  }
  const before = Hub.before, rate = Hub.rate, after = Hub.after;
  /* هر جوابی (از هر مسیری) در سهم نقش شمرده می‌شود */
  Hub.after = (raw, q, done, note) => { if (roleOf(done.src)) { seen.set(raw, done.src); used(done.src); } return after(raw, q, done, note); };
  Hub.before = raw => {
    const t = norm(raw), M = load();
    if (/^(شخصیت|نقش من)$/.test(t)) return { reply: reply(profile(), 'گزارش نقش') };
    if (/^برگشت وزن ?ها$/.test(t)) { if (M.snap) { M.w = JSON.parse(M.snap); save(); } return { reply: reply('وزن‌ها به آخرین نقطه‌ی ذخیره‌شده برگشت.', 'برگشت') }; }
    if (/^پاک کردن شخصیت$/.test(t)) { mem = fresh(); save(); return { reply: reply('وزن‌ها و سابقه‌ی نقش پاک شد.', 'پاک‌سازی') }; }
    return before(raw);
  };
  Hub.rate = (q, v, src) => { learn(q, seen.get(q) || src, v / 100); return rate(q, v, src); };
  for (const n of NAMES) ROLES[n][0] = new RegExp('^' + n + '|' + ROLES[n][0].source);
  const api = { improve, learn, used, probs, roleOf, profile, reset: () => { mem = fresh(); save(); }, dump: () => mem, restore: m => { mem = m; } };
  if (node) module.exports = api; else root.Persona = api;
})(typeof window !== 'undefined' ? window : globalThis);
