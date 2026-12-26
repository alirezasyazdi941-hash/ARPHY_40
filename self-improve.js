/* چرخه‌ی خودبهبودی: تمرین بساز ← حل کن ← بسنج ← اصلاح کن ← امتحان بده ← اگر بدتر شد برگرد.
   سه دسته‌ی جدا: تمرین (seed زوج)، اعتبارسنجی (پذیرش/برگشت) و پنهان (فقط گزارش). */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const need = (g, f) => root[g] || (node ? require('./' + f + '.js') : null);
  const KEY = 'aylm-self';
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\u200c؟?!.،,«»*:]/g, ' ').replace(/\s+/g, ' ').trim();
  const rng = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  /* ۱) تمرین‌ساز: جواب را خود سازنده می‌داند */
  const NAMES = ['علی', 'مینا', 'سارا', 'رضا'], KINDS = [['کبوتر', 'پرنده', 'حیوان'], ['سیب', 'میوه', 'خوراکی'], ['گربه', 'پستاندار', 'جانور']];
  const VERBS = [['رفتم', 'رفتن', 'گذشتهٔ ساده'], ['خریدیم', 'خریدن', 'گذشتهٔ ساده'], ['دیدند', 'دیدن', 'گذشتهٔ ساده'], ['نوشتی', 'نوشتن', 'گذشتهٔ ساده'], ['می‌خوانند', 'خواندن', 'حال'], ['می‌گویم', 'گفتن', 'حال'], ['خواهم ساخت', 'ساختن', 'آینده']];
  const GEN = {
    'حساب': r => { const a = 2 + Math.floor(r() * 90), b = 2 + Math.floor(r() * 12), [s, w, f] = pick(r, [['+', 'به علاوه', (x, y) => x + y], ['*', 'ضربدر', (x, y) => x * y], ['-', 'منهای', (x, y) => x - y]]);
      return { q: `${a} ${s} ${b}`, variants: [`حاصل ${a} ${s} ${b}`, `${a} ${w} ${b} چند میشه`, `${fa(a)} ${w} ${fa(b)} چند می‌شود؟`], answer: String(f(a, b)) }; },
    'صرف فعل': r => { const [w, lemma, tense] = pick(r, VERBS); return { q: w, variants: [w], answer: `${lemma}|${tense}` }; },
    'منطق': r => { const [x, k, up] = pick(r, KINDS), n = pick(r, NAMES), p1 = `${n} ${k} است`, p2 = `هر ${k} ${up} است`, ask = `آیا ${n} ${up} است؟`;
      return { q: `${p1}. ${p2}. ${ask}`, variants: [`${p1}. ${p2}. ${ask}`, `${p2}. ${p1}. ${ask}`, `${p1}. تمام ${k}‌ها ${up} هستند. ${ask}`], answer: 'بله' }; }
  };
  const solvers = {
    'حساب': q => (need('Agent', 'agent').math(q) || need('Hub', 'router-hub').dispatch(q) || need('AYLM', 'engine').tryMath(q))?.text,
    'صرف فعل': q => { const v = need('FaVerb', 'fa-verb').find(q.split(' ')); return v && `${v.lemma}|${v.tense.split(' (')[0]}`; },
    'منطق': q => need('FaLogic', 'fa-logic').solve(q)?.text
  };
  const right = (kind, got, want) => got != null && (kind === 'حساب' ? (norm(got).match(/-?\d+/g) || []).includes(want) : kind === 'منطق' ? /^ ?بله/.test(norm(got)) : got === want);
  const solve = (kind, q) => { try { return solvers[kind](q); } catch { return null; } };

  /* ۲) هم‌ارزی + ۶) تمرین هدفمند */
  function practice(seed, total, weak) {
    const r = rng(seed), kinds = Object.keys(GEN), w = kinds.map(k => .2 + (weak[k] || 0)), sum = w.reduce((a, b) => a + b, 0), out = {};
    kinds.forEach((k, i) => {
      const n = Math.max(4, Math.round(total * w[i] / sum)), s = out[k] = { n: 0, ok: 0, split: 0, fails: [] };
      for (let j = 0; j < n; j++) {
        const t = GEN[k](r), res = t.variants.map(v => right(k, solve(k, v), t.answer));
        s.n += res.length; s.ok += res.filter(Boolean).length;
        if (res.some(Boolean) && !res.every(Boolean)) s.split++;
        t.variants.forEach((v, x) => { if (!res[x] && s.fails.length < 3 && !s.fails.includes(v)) s.fails.push(v); });
      }
    });
    return out;
  }

  /* ۳) مسیریاب یادگیرنده برای ۱۵ بخش */
  const SECTIONS = {
    frontal: 'برای پروژه‌ام برنامه بریز|کدام گزینه بهتر است تصمیم بگیرم|کارها را مرحله‌بندی کن', language: 'کتاب به انگلیسی چی میشه|مترادف شاد چیست|این جمله را دستوری درست کن',
    prosody: 'یک داستان بگو|لحنش را دوستانه کن|سلام خوبی', logic: 'ثابت کن سقراط فانی است|آیا این استدلال درست است|از این مقدمه‌ها چه نتیجه می‌شود',
    math: 'دو به علاوه سه چند میشه|میانگین این عددها|دترمینان ماتریس را حساب کن', motor: 'یک تابع پایتون بنویس|خطای کدم را رفع کن|یک سایت فروشگاهی بساز',
    discourse: 'خلاصه این متن را بگو|صرف فعل رفتن|نقش نهاد در جمله', vision: 'این فایل را بخوان|متن عکس را استخراج کن|صفحه ده کتاب',
    cingulate: 'خطای خواندن متن|متن پر از نویز است|مطمئن هستی یا نه', memory: 'این را به خاطر بسپار|پیام قبلی من چی بود|از آموخته‌هایت سؤال بساز',
    amygdala: 'احساس خطر می‌کنم|این کار آسیب دارد|کمک اضطراری لازم است', thalamus: 'تو کی هستی|چه کارهایی بلدی|امروز چندم است',
    callosum: 'نقشه مغز را نشان بده|دو نیم‌کره چطور وصل‌اند|مسیر مغز این پرسش', heart: 'پایتخت فرانسه کجاست|الگوریتم ژنتیک چیست|در اینترنت جست‌وجو کن',
    skin: 'برنامه باز نمی‌شود|تنظیمات ظاهر|برنامه را روی گوشی نصب کن'
  };
  /* تعامل‌های نمونه (محاوره‌ای) برای مسیریاب؛ هیچ‌کدام از امتحان‌ها در آن نیست */
  const MORE = {
    heart: 'مرکز این کشور کدومه|بزرگترین رود دنیا|فلان چیز یعنی چی|درباره کوروش بگو|اون آدم کی بود', math: 'چندتا میشه روی هم|حساب کن چقدر درمیاد|از این عدد کم کن چند می‌مونه|درصدش چقدره|هر کدوم چند تا می‌رسه',
    motor: 'یه برنامه کوچیک برام بنویس|کدم ارور می‌ده|اسکریپت می‌خوام|این تابع کار نمی‌کنه', frontal: 'چطور برنامه‌ریزی کنم|از کجا شروع کنم|کدومو انتخاب کنم|یه نقشه راه بده',
    prosody: 'یه قصه تعریف کن|حوصلم سر رفته|باهام حرف بزن|مودبانه‌ترش کن', logic: 'پس یعنی نتیجه می‌گیریم|این حرف منطقیه|اگر این باشه اون هم هست', language: 'انگلیسیش چی میشه|هم‌معنیش چیه|املای درستش چیه',
    discourse: 'کوتاهش کن|چکیده‌اش رو بده|این جمله رو تجزیه کن', vision: 'عکسه رو بخون|این پی‌دی‌اف رو باز کن', memory: 'یادت باشه|قبلا چی گفتم|فراموشش کن', thalamus: 'چیا بلدی|خودتو معرفی کن|ساعت چنده'
  };
  for (const [k, v] of Object.entries(MORE)) SECTIONS[k] += '|' + v;
  const HELD = [['heart', 'مرکز کشور آلمان کجاست'], ['math', 'سه تا چهارتا روی هم چقدر است'], ['motor', 'برام یه اسکریپت جاوا سر هم کن'], ['language', 'واژه‌ی خانه در زبان انگلیسی'], ['prosody', 'قصه‌ای برام تعریف کن'], ['logic', 'نشان بده که علی میراست'], ['memory', 'قبلاً ازت چی پرسیدم'], ['vision', 'نوشته‌ی داخل تصویر را دربیاور'], ['skin', 'اپ روی موبایلم بالا نمیاد'], ['thalamus', 'خودت را معرفی کن']];
  const VALID = [['heart', 'پایتخت ژاپن کجاست'], ['math', 'میانگین این چند عدد'], ['motor', 'کد پایتونم خطا دارد رفع کن'], ['language', 'مترادف بزرگ چیست'], ['prosody', 'سلام چطوری'], ['logic', 'آیا این نتیجه درست است'], ['memory', 'این نکته را به خاطر بسپار'], ['frontal', 'برای امتحان برنامه بریز'], ['discourse', 'خلاصه‌ی این متن'], ['skin', 'تنظیمات برنامه']];
  const PREFIX = ['', 'لطفاً ', 'میشه ', 'بگو ', 'می‌خوام '];
  /* ۵) هم‌معنی و الگو از دو مثال */
  const PLACES = ['فرانسه', 'آلمان', 'ژاپن', 'ایران', 'ایتالیا', 'اسپانیا'], STOP = 'کجاست کجا کدام شهر شهره است هست چیست چیه را رو از بگو'.split(' ');
  const core = s => norm(s).split(' ').filter(w => !PLACES.includes(w) && !STOP.includes(w));
  const canon = (q, syn = load().syn) => norm(q).split(' ').map(w => syn[w] || w).join(' ');
  function pattern(a, b) {
    const x = core(a), y = core(b);
    if (x.length !== 1 || y.length !== 1 || x[0] === y[0]) return null;
    const M = load(); M.syn[y[0]] = M.syn[x[0]] || x[0]; model = null; save(); return [y[0], M.syn[y[0]]];
  }
  const feats = s => canon(s).split(' ').flatMap(w => { const p = `^${w}$`, g = [w]; for (let i = 0; i + 3 <= p.length; i++) g.push('#' + p.slice(i, i + 3)); return g; });
  function train(rows) {
    const m = { c: {}, v: new Set() };
    for (const [y, t] of rows) { const c = m.c[y] ||= { total: 0, f: new Map() }; for (const f of feats(t)) { c.f.set(f, (c.f.get(f) || 0) + 1); c.total++; m.v.add(f); } }
    return m;
  }
  function classify(m, text, alpha) {
    const known = feats(text).filter(f => m.v.has(f));
    if (!known.length) return { label: null, margin: 0 };
    const s = Object.entries(m.c).map(([y, c]) => [y, known.reduce((a, f) => a + Math.log(((c.f.get(f) || 0) + alpha) / (c.total + alpha * m.v.size)), 0) / known.length]).sort((a, b) => b[1] - a[1]);
    return { label: s[0][0], margin: s[0][1] - s[1][1] };
  }
  const rows = () => Object.entries(SECTIONS).flatMap(([y, s]) => s.split('|').flatMap(t => PREFIX.slice(0, load().p.copies).map(p => [y, p + t])));
  let model = null, mem, ram;
  const fresh = () => ({ p: { alpha: .3, copies: 1, k1: 1.5, b: .75 }, syn: {}, weak: {}, round: 0, history: [] });
  function load() { if (mem) return mem; try { mem = JSON.parse(root.localStorage.getItem(KEY)); } catch {} return mem ||= ram || fresh(); }
  function save() { ram = mem; try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} }
  const current = () => model ||= train(rows());
  const routeScore = set => { const m = current(); return set.filter(([y, t]) => classify(m, t, load().p.alpha).label === y).length / set.length; };

  /* ۴) تنظیم BM25: پرسش از خود درسنامه ساخته می‌شود */
  let docs = null;
  function bmScore(parity) {
    const C = root.CHUNKS || (node ? (root.window ||= root, require('./chunks.js'), root.CHUNKS) : null); if (!C) return null;
    const S = need('FaSearch', 'bm25'), N = need('FaNorm', 'norm'), tok = s => N?.tokenize ? N.tokenize(N.normalizeText(s)) : norm(s).split(' ');
    const p = load().p; docs ||= C.slice(0, 300).map(c => c.text);
    const ix = new S.BM25(docs, tok, { k1: p.k1, b: p.b }); let sum = 0, n = 0;
    for (let i = parity; i < docs.length; i += 10) { const w = docs[i].split(/\s+/); const q = w.filter((_, j) => j % 4 === 1).slice(0, 4).join(' '), sc = ix.scores(q); let rank = 1; for (const v of sc) if (v > sc[i]) rank++; sum += sc[i] ? 1 / rank : 0; n++; }
    return n ? sum / n : null;
  }
  const applyBM = () => { const S = need('FaSearch', 'bm25'), p = load().p; if (S) S.BM25.defaults = { k1: p.k1, b: p.b }; };
  function tune() {
    const M = load(), kept = [];
    const tries = [['alpha', [.05, .1, 1]], ['copies', [3, 5]], ['k1', [M.p.k1 - .3, M.p.k1 + .3]], ['b', [M.p.b - .2, M.p.b + .2]]];
    for (const [name, values] of tries) {
      const score = name[0] === 'k' || name === 'b' ? () => bmScore(1) : () => routeScore(VALID);
      let best = score(); if (best == null) continue;
      for (const v of values) {
        if (v <= 0 || v > (name === 'b' ? 1 : 5)) continue;
        const old = M.p[name]; M.p[name] = +v.toFixed(2); model = null;
        const now = score();
        if (now > best + 1e-9) { best = now; kept.push(`${name}=${M.p[name]}`); } else { M.p[name] = old; model = null; }
      }
    }
    applyBM(); return kept;
  }

  /* ۷) چرخه و کارنامه */
  const pct = x => fa(Math.round(x * 100)) + '٪';
  const acc = s => Object.values(s).reduce((a, x) => a + x.ok, 0) / Object.values(s).reduce((a, x) => a + x.n, 0);
  function cycle() {
    const M = load(); M.round++;
    const s = practice(2 * M.round * 1009, 30, M.weak);
    for (const [k, x] of Object.entries(s)) M.weak[k] = 1 - x.ok / x.n;
    const kept = tune(), hidden = acc(practice(987651, 30, {})), route = routeScore(HELD), bm = bmScore(0);
    M.history = [...M.history, { round: M.round, hidden, route, bm }].slice(-30); save();
    const lines = Object.entries(s).map(([k, x]) => `• ${k}: ${fa(x.ok)} از ${fa(x.n)}${x.split ? ` · ناهم‌ارزی در ${fa(x.split)} تمرین` : ''}${x.fails.length ? `\n  نمونه‌ی خطا: ${x.fails[0]}` : ''}`);
    return `دور ${fa(M.round)}\n${lines.join('\n')}\nتغییرهای پذیرفته‌شده: ${kept.join('، ') || 'هیچ'}\nامتحان پنهان: ابزارها ${pct(hidden)} · مسیریابی ${pct(route)}${bm == null ? '' : ` · بازیابی ${pct(bm)}`}`;
  }
  const report = () => load().history.length ? 'کارنامه (امتحان پنهان)\n' + load().history.map(h => `دور ${fa(h.round)}: ابزار ${'▮'.repeat(Math.round(h.hidden * 10))} ${pct(h.hidden)} · مسیر ${'▮'.repeat(Math.round(h.route * 10))} ${pct(h.route)}`).join('\n') : 'هنوز تمرینی ثبت نشده. بنویس «تمرین کن».';
  /** انتخاب بخش وقتی نشانه‌ی ثابتی پیدا نشد؛ با تردید، null */
  function guess(q) { const r = classify(current(), q, load().p.alpha); return r.margin > .25 ? r.label : null; }
  function handle(q) {
    const t = norm(q), say = text => ({ text, src: 'خودبهبودی', steps: ['چرخه‌ی تمرین'] });
    let m;
    if (/^(تمرین کن|خودت را بهتر کن)$/.test(t)) return say(cycle());
    if (/^کارنامه$/.test(t)) return say(report());
    if (/^پاک کن تمرین ها$/.test(t)) { mem = fresh(); model = null; save(); applyBM(); return say('تنظیم‌ها و کارنامه‌ی تمرین پاک شد.'); }
    if ((m = /^\s*الگو\s*:\s*([^=]+)=([^=]+)$/.exec(q))) { const p = pattern(m[1], m[2]); return say(p ? `یاد گرفتم: «${p[0]}» یعنی «${p[1]}».` : 'از این دو مثال الگوی روشنی درنیامد. دو پرسش بده که فقط یک واژه‌ی کلیدی‌شان فرق کند.'); }
    return null;
  }
  applyBM();
  const api = { handle, guess, cycle, report, practice, pattern, canon, routeScore: () => routeScore(HELD), GEN };
  if (node) module.exports = api; else root.SelfImprove = api;
})(typeof window !== 'undefined' ? window : globalThis);
