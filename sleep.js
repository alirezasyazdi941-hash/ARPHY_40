/* خواب: هر ۳۰ پیام (یا با «بخواب») پیام‌ها مرور و دسته‌بند Naive Bayes بازآموزی می‌شود.
   برچسب فقط از قاعده‌ی مطمئن یا خود کاربر می‌آید؛ مدلی که در امتحان ثابت بدتر شود پذیرفته نمی‌شود. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const Hub = node ? require('./dialog-hub.js') : root.DialogHub;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u065F؟?!.،,«»]/g, ' ').replace(/\u200c/g, ' ').replace(/\s+/g, ' ').trim();
  const NAMES = { 'اصلاح': 'برداشتت را درست کنم. منظورت دقیقاً چه بود؟', 'گلایه': 'به نظر می‌رسد مشکل هنوز حل نشده. کدام قسمت کار نمی‌کند؟', 'ناراحتی': 'سخت به نظر می‌رسد. می‌خواهی بگویی چه شد؟', 'تشکر': 'خواهش می‌کنم.', 'عادی': '' };
  const SEED = {
    'اصلاح': 'نه اون نبود|منظورم این نیست|اشتباه متوجه شدی|نه بابا یه چیز دیگه گفتم|اینو نخواستم|برداشتت غلطه|نه اون یکی|حرفم این نبود',
    'گلایه': 'بازم کار نمی کنه|دوباره خراب شد|مشکلم حل نشد|فایده نداشت|به درد نخورد|هنوز همون خطا رو میده|باز هم وصل نمیشه|جوابت کمکی نکرد',
    'ناراحتی': 'امتحانم رو خراب کردم|خیلی استرس دارم|حالم گرفته است|دلم خیلی گرفته|از کارم اخراج شدم|نمره ام افتضاح شد|گند زدم به مصاحبه|خیلی نگران آینده ام',
    'تشکر': 'ممنون خیلی خوب بود|دستت درد نکنه|عالی بود مرسی|دمت گرم حل شد|سپاسگزارم|آفرین درست شد',
    'عادی': 'پایتخت فرانسه کجاست|یک داستان بگو|کتاب به انگلیسی چی میشه|خلاصه این متن را بگو|دو به علاوه سه چند میشه|اسم من سارا است|یک تابع پایتون بنویس|امروز چند شنبه است|نقش دستوری جمله را بگو|ثابت کن سقراط فانی است|سلام خوبی|هوا چطور است|الگوریتم ژنتیک چیست|درستی این استدلال را بررسی کن'
  };
  const EXAM = [['نه اینو نگفتم', 'اصلاح'], ['برنامه باز هم خراب شد', 'گلایه'], ['برای امتحان خیلی استرس دارم', 'ناراحتی'], ['مرسی عالی بود', 'تشکر'], ['پایتخت آلمان کجاست', 'عادی'], ['یک داستان کوتاه بنویس', 'عادی'], ['این جمله به انگلیسی چی میشه', 'عادی'], ['مشکلم هنوز حل نشد', 'گلایه']];
  const feats = s => norm(s).split(' ').flatMap(w => { const p = `^${w}$`, g = [w]; for (let i = 0; i + 3 <= p.length; i++) g.push('#' + p.slice(i, i + 3)); return g; });
  function train(rows) {
    const m = { c: {}, vocab: new Set() };
    for (const [t, y] of rows) { const c = m.c[y] ||= { n: 0, total: 0, f: new Map() }; c.n++; for (const f of feats(t)) { c.f.set(f, (c.f.get(f) || 0) + 1); c.total++; m.vocab.add(f); } }
    return m;
  }
  function classify(m, text) {
    const all = feats(text), known = all.filter(f => m.vocab.has(f));
    if (!known.length) return { label: 'عادی', margin: 0, known: 0 };
    const r = Object.entries(m.c).map(([y, c]) => [y, known.reduce((s, f) => s + Math.log(((c.f.get(f) || 0) + .3) / (c.total + .3 * m.vocab.size)), 0) / known.length]).sort((a, b) => b[1] - a[1]);
    return { label: r[0][0], margin: r[0][1] - r[1][1], known: known.length / all.length };
  }
  const seeds = Object.entries(SEED).flatMap(([y, s]) => s.split('|').map(t => [t, y]));
  const score = m => EXAM.filter(([t, y]) => classify(m, t).label === y).length;
  const KEY = 'aylm-sleep';
  let ram, mem;
  function load() { if (mem) return mem; try { mem = JSON.parse(root.localStorage.getItem(KEY)); } catch {} return mem ||= ram || { learned: [], queue: [], count: 0, nights: 0 }; }
  const save = () => { ram = mem; try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  let model = null, previous = '';
  const current = () => model ||= train([...seeds, ...load().learned]);
  function sleep() {
    const M = load(), fresh = M.queue.filter(([t]) => !M.learned.some(x => x[0] === t));
    const next = [...M.learned, ...fresh].slice(-4000), cand = train([...seeds, ...next]);
    const was = score(current()), now = score(cand), ok = now >= was;
    if (ok) { M.learned = next; model = cand; }
    M.queue = []; M.count = 0; M.nights++; save();
    return `😴 خواب ${fa(M.nights)}: ${fa(fresh.length)} نمونه مرور شد. امتحان ${fa(was)} ← ${fa(now)} از ${fa(EXAM.length)}. ${ok ? 'پذیرفته شد.' : 'بدتر شد؛ برگشت به قبل.'}${Hub.summary() ? '\nکیفیت هر بخش:\n' + Hub.summary() : ''}`;
  }
  const label = (t, y) => { const M = load(); M.queue = M.queue.filter(x => x[0] !== t); M.queue.push([t, y]); save(); };
  const RULE = { 'کنایه': 'گلایه', 'گلایه': 'گلایه', 'اول گوش دادن': 'ناراحتی', 'بازخورد غلط': 'اصلاح', 'بازخورد درست': 'تشکر' };
  const reply = (text, step) => ({ text, src: 'گفتمان', steps: [step] });
  const before = Hub.before, after = Hub.after;
  Hub.before = raw => {
    const t = norm(raw), M = load(); let m;
    if (/^(بخواب|خواب|وقت خواب)$/.test(t)) return { reply: reply(sleep(), 'خواب') };
    if ((m = /^(?:برچسب ?:? ?|(?:آن|اون) (?:جمله )?)(اصلاح|گلایه|ناراحتی|تشکر|عادی)(?: بود)?$/.exec(t)) && previous) {
      label(previous, m[1]); return { reply: reply(`ثبت شد: «${previous}» = ${m[1]}. در خواب بعدی یاد می‌گیرم.`, 'آموزش از کاربر') };
    }
    if (/^پاک (کردن|کن) حافظه (ی )?فهم$/.test(t)) { mem = { learned: [], queue: [], count: 0, nights: 0 }; model = null; save(); return before(raw); }
    const r = before(raw), y = RULE[r.reply?.steps?.[0]] || (r.q ? 'اصلاح' : '');
    previous = raw; M.count++; if (y) label(raw, y); else save();
    if (r.reply && M.count >= 30) r.reply = { ...r.reply, text: r.reply.text + '\n\n' + sleep() };
    return r;
  };
  Hub.after = (raw, q, done, note) => {
    let d = done;
    if (d.src === 'نمی‌دانم') {
      const p = classify(current(), raw);
      if (NAMES[p.label] && p.label !== 'تشکر' && p.margin > .8 && p.known > .75) d = reply(NAMES[p.label], `حدس آموخته: ${p.label}. اگر غلط است بنویس «برچسب: عادی»`);
    }
    const out = after(raw, q, d, note);
    return load().count >= 30 ? { ...out, text: out.text + '\n\n' + sleep() } : out;
  };
  const api = { sleep, classify: t => classify(current(), t), score: () => score(current()) };
  if (node) module.exports = api; else root.Sleep = api;
})(typeof window !== 'undefined' ? window : globalThis);
