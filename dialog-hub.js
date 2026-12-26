/* هسته‌ی گفتمان: وضعیت گفتگو + ترمیم برداشت + حافظه‌ی الگو (BM25) + حافظه‌ی علت و معلول.
   درست/غلط فقط از بازخورد کاربر یاد گرفته می‌شود، نه از حدس خود برنامه. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const BM = () => { const m = node ? require('./bm25.js') : root.FaSearch; return typeof m === 'function' ? m : m.BM25; };
  const V = () => node ? require('./fa-verb.js') : root.FaVerb;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u065F]/g, '').replace(/\u200c/g, ' ').replace(/[؟?!.،,]+/g, ' ').replace(/\s+/g, ' ').trim();
  const STOP = new Set('و در به از با را که این آن است هست من تو رو یک یه چی چه بگو کن لطفا'.split(' '));
  const cache = new Map();
  const terms = s => { let t = cache.get(s); if (!t) { if (cache.size > 6000) cache.clear(); cache.set(s, t = stem(s)); } return t; };
  const stem = s => norm(s).split(' ').filter(w => w && !STOP.has(w)).map(w => V()?.find([w])?.lemma || (w.length > 3 ? w.replace(/(هایی|های|ها)$/, '') : w));
  const KEY = 'aylm-hub';
  let mem, ram, S;
  const reset = () => { S = { last: null, topics: [] }; };
  function load() { if (mem) return mem; try { mem = JSON.parse(root.localStorage.getItem(KEY)); } catch {} return mem ||= ram || { pat: [], alias: [], cause: [] }; }
  const precious = p => p.score != null || p.note || p.fix;
  function trim(max) {
    for (let i = 0, over = mem.pat.length - max; i < mem.pat.length && over > 0; i++) if (!precious(mem.pat[i])) { mem.pat.splice(i--, 1); over--; }
    mem.pat = mem.pat.slice(-max);
  }
  function save() {
    trim(3000); mem.alias = mem.alias.slice(-1000); mem.cause = mem.cause.slice(-1000); ram = mem;
    for (let n = 0; n < 6; n++) try { root.localStorage?.setItem(KEY, JSON.stringify(mem)); return true; } catch { trim(Math.floor(mem.pat.length * .8)); }
    return false;
  }
  const cover = (a, b) => { const A = new Set(terms(a)), B = new Set(terms(b)); return [...A].filter(x => B.has(x)).length / Math.max(A.size, B.size, 1); };
  function search(list, text, get) {
    if (!list.length) return [];
    const s = new (BM())(list.map(get), terms).scores(text);
    return list.map((x, i) => ({ x, s: s[i] })).filter(h => h.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
  }
  /* پیش‌بینی مسیر از الگوهای پیشین؛ وزن = سابقه‌ی درست و غلط */
  function predict(text) {
    const votes = new Map(); let total = 0, near = 0;
    for (const { x, s } of search(load().pat, text, p => p.t)) {
      const w = s * (x.score != null ? Math.max(.05, 1 + x.score / 100) : (1 + x.ok) / (1 + x.ok + x.bad));
      votes.set(x.src, (votes.get(x.src) || 0) + w); total += w; near = Math.max(near, cover(text, x.t));
    }
    const top = [...votes].sort((a, b) => b[1] - a[1])[0];
    return top ? { src: top[0], conf: Math.round(top[1] / total * near * 100) } : null;
  }
  const judge = good => { const p = load().pat.find(x => x.t === S.last?.q); if (p) { good ? p.ok++ : p.bad++; save(); } };
  function causal(t) {
    let m;
    if ((m = /^چون (.+?)[،,] ?(.+)$/.exec(t))) return { why: norm(m[1]), effect: norm(m[2]) };
    if ((m = /^(.+?) (?:چون|زیرا) (.+)$/.exec(t))) return { effect: norm(m[1]), why: norm(m[2]) };
    if ((m = /^(.+?) باعث (.+?) (?:می ?شود|شد)$/.exec(norm(t)))) return { why: m[1], effect: m[2] };
    return null;
  }
  const items = a => String(a || '').split('\n').map(l => /^\s*(?:[•\-*]|[0-9۰-۹]+[.)])\s*(.+)$/.exec(l)?.[1]).filter(Boolean);
  const say = (text, step) => ({ reply: { text, src: 'گفتمان', steps: [step] } });

  const rating = q => load().pat.find(p => p.t === q)?.score ?? null;
  const nums = s => String(s).match(/[0-9۰-۹]+/g)?.join() || '';
  const similar = (q, ok) => search(load().pat.filter(ok), q, p => p.t).map(h => h.x).find(p => cover(q, p.t) >= .8 && nums(q) === nums(p.t));
  function explain(q, note, fix, src) {
    const M = load(); let p = M.pat.find(x => x.t === q);
    if (!p) M.pat.push(p = { t: q, src: src || 'گفتگو', ok: 0, bad: 0 });
    p.note = String(note).trim().slice(0, 400); p.fix = String(fix).trim().slice(0, 1000); return save();
  }
  const detail = q => load().pat.find(p => p.t === q) || {};
  const report = () => load().pat.filter(precious).slice(-60).map(p => JSON.stringify({ q: p.t, src: p.src, score: p.score, why: p.note, right: p.fix })).join('\n');

  /* امتیاز تازه جای قبلی را می‌گیرد (دوبار شمرده نمی‌شود) */
  function rate(q, v, src) {
    const M = load(); let p = M.pat.find(x => x.t === q);
    if (!p) M.pat.push(p = { t: q, src: src || 'گفتگو', ok: 0, bad: 0 });
    p.score = Math.max(-100, Math.min(100, v)); p.ok = Math.max(p.score, 0) / 100; p.bad = Math.max(-p.score, 0) / 100; save();
  }
  function summary() {
    const by = {};
    for (const p of load().pat) if (p.score != null) (by[p.src] ||= []).push(p.score);
    return Object.entries(by).map(([src, a]) => `• ${src}: میانگین ${fa(Math.round(a.reduce((x, y) => x + y, 0) / a.length))}٪ از ${fa(a.length)} امتیاز`).join('\n');
  }

  function before(raw) {
    const t = norm(raw), M = load(); let m;
    const prev = S.last?.q || M.lastQ;
    if (prev && /^(👍|👎)/u.test(t)) { const up = t.startsWith('👍'); rate(prev, up ? 100 : -100); return say(up ? 'ثبت شد: +۱۰۰٪' : 'ثبت شد: −۱۰۰٪', 'امتیاز'); }
    if (/^وضعیت (فهم|گفتگو)$/.test(t)) {
      const ok = M.pat.reduce((n, p) => n + p.ok, 0), bad = M.pat.reduce((n, p) => n + p.bad, 0);
      return say(`موضوع فعلی: ${S.topics.at(-1)?.q || '—'}\nالگوها: ${fa(M.pat.length)} ، اصلاح‌ها: ${fa(M.alias.length)} ، علت‌ها: ${fa(M.cause.length)}\nبازخورد درست: ${fa(ok)} ، غلط: ${fa(bad)}`, 'گزارش حافظه');
    }
    if (/^(گزارش|خروجی) بازخورد$/.test(t)) return say(`${summary() || 'هنوز امتیازی ثبت نشده.'}\n\n\`\`\`\n${report() || '—'}\n\`\`\``, 'گزارش بازخورد');
    const taught = similar(raw, p => p.fix);
    if (taught && !(taught.score > 0)) return say(`${taught.fix}\n\n(این جواب را خودت به من یاد داده‌ای.)`, 'جواب آموخته از کاربر');
    if (/^(پاک کردن|پاک کن) حافظه (ی )?فهم$/.test(t)) { mem = { pat: [], alias: [], cause: [] }; save(); reset(); return say('حافظه‌ی فهم پاک شد.', 'پاک‌سازی'); }
    {
      if (S.last && (m = /^(?:نه )?(?:منظورم|منظور من) (.+?)(?: (?:بود|است|هست))?(?: نه (.+?))?(?: بود)?$/.exec(t))) {
        const [, right, wrong] = m;
        const q = wrong && norm(S.last.q).includes(wrong) ? norm(S.last.q).replace(wrong, right) : right;
        judge(false); M.alias.push({ from: S.last.q, to: q }); save();
        return { q, note: `ترمیم: «${S.last.q}» ← «${q}»` };
      }
      if (/^(نه )?(اشتباه (فهمیدی|گفتی|بود)|غلط بود)$/.test(t)) { judge(false); return say('برداشتم اشتباه بود. بنویس «منظورم …» تا دوباره جواب بدهم.', 'بازخورد غلط'); }
      if (/^(درست بود|آفرین|عالی بود|دقیقا|همین بود)$/.test(t)) { judge(true); return say('خوب است؛ این الگو را به عنوان درست ثبت کردم.', 'بازخورد درست'); }
      if (/(ممنون|مرسی) (ولی|اما)|فایده (ای )?(نداشت|نداره)/.test(t)) { judge(false); return say('متأسفم که کمکی نکرد. کدام قسمتش به کارت نیامد؟', 'گلایه'); }
      if (/(عالی شد|چه خوب|دمت گرم|آفرین).*(خراب|دوباره|باز|کار نمی)/.test(t)) { judge(false); return say('به نظر می‌رسد از خراب شدن دوباره‌اش کلافه‌ای. دقیقاً چه چیزی خراب شد؟', 'کنایه'); }
      if (S.last && (m = /^(اولی|دومی|سومی)(?: (?:رو|را))?(?: (?:بگو|توضیح بده))?$/.exec(t))) {
        const it = S.last.items[['اولی', 'دومی', 'سومی'].indexOf(m[1])];
        return say(it || 'در جواب قبلی فهرستی با این شماره نبود. کدام را می‌گویی؟', 'ارجاع ترتیبی');
      }
    }
    if ((m = /^برگردیم (?:به|سر) (?:موضوع |بحث )?(.+)$/.exec(t))) {
      const h = search(S.topics, m[1], x => x.q + ' ' + x.a)[0]?.x;
      return say(h ? `درباره‌ی «${h.q}» بودیم:\n${h.a.slice(0, 300)}` : 'آن موضوع را در این گفتگو پیدا نکردم.', 'بازگشت به موضوع');
    }
    if (/(امتحان|کار|پروژه).*(خراب کردم|رد شدم|افتادم)|استرس دارم|خیلی نگرانم/.test(t)) return say('سخت است وقتی آن‌طور که می‌خواستی پیش نمی‌رود. می‌خواهی بگویی چه شد؟', 'اول گوش دادن');
    if (/^چرا /.test(t)) {
      const h = search(M.cause, t.slice(4), c => c.effect)[0]?.x;
      if (h && cover(t.slice(4), h.effect) >= .6) return say(`طبق حرف خودت: **${h.why}**`, 'حافظه‌ی علت و معلول');
    }
    const a = search(M.alias, t, x => x.from)[0]?.x, nums = s => String(s).match(/[0-9۰-۹]+/g)?.join() || '';
    if (a && cover(t, a.from) >= .8 && nums(t) === nums(a.from)) return { q: a.to, note: `از اصلاح قبلی: «${a.to}»` };
    return {};
  }

  function after(raw, q, done, note) {
    const M = load(), guess = predict(q), c = !/[؟?]\s*$|^چرا/.test(raw) && causal(raw.trim());
    let out = done;
    if (c) {
      M.cause.push(c);
      if (done.src === 'نمی‌دانم') out = { text: `ثبت کردم.\nعلت: ${c.why}\nمعلول: ${c.effect}`, src: 'گفتمان', steps: ['استخراج علت و معلول'] };
    }
    if (!['خطا', 'نمی‌دانم'].includes(out.src) && !M.pat.some(p => p.t === q)) M.pat.push({ t: q, src: out.src || 'گفتگو', ok: 0, bad: 0 });
    save();
    const poor = similar(q, p => p.score <= -50);
    if (poor) out = { ...out, text: `${out.text}\n\n⚠️ قبلاً به جواب پرسش مشابه امتیاز منفی داده‌ای${poor.note ? ': ' + poor.note : ''}.` };
    M.lastQ = q;
    S.last = { q, items: items(out.text) };
    S.topics.push({ q, a: String(out.text) }); S.topics = S.topics.slice(-20);
    const steps = [...(out.steps || []), ...(note ? [note] : []), ...(guess ? [`حافظه‌ی الگو: مسیر «${guess.src}» ${fa(guess.conf)}٪`] : [])];
    return { ...out, steps };
  }
  reset();
  const api = { explain, detail, rating, rate, summary, before, after, predict, causal, reset };
  if (node) module.exports = api; else root.DialogHub = api;
})(typeof window !== 'undefined' ? window : globalThis);
