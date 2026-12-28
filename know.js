/* پایگاه دانش نمادین: «دانش:» + هر سطر یک گزاره. پاسخ هر پرسش منشأ دارد:
   [داده‌شده] گفته‌ی کاربر ، [استنتاج] نتیجه‌ی قاعده ، [قاعده‌ی داخلی] فرض ثابتِ همین فایل.
   گزاره‌ی متناقض ذخیره نمی‌شود؛ گزارش می‌شود تا کاربر تصمیم بگیرد. */
(function (root) {
  const KEY = 'aylm.know';
  let mem = [];
  const load = () => { try { return JSON.parse(root.localStorage.getItem(KEY)) || []; } catch { return mem; } };
  const save = f => { mem = f; try { root.localStorage.setItem(KEY, JSON.stringify(f)); } catch {} };
  const norm = s => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c]/g, ' ').replace(/[ \t]+/g, ' ').trim();
  const clean = s => norm(s).replace(/^\s*(?:[0-9۰-۹]+[.)]|[-•*])\s*/, '').replace(/[.!؟?]+$/, '').trim();
  const W = '([\\u0621-\\u06CC]+)';
  const re = s => new RegExp('^' + s + '$');

  /* ───── گزاره‌ها ───── */
  const PARSE = [
    [re(`${W} و ${W} (?:دو )?نویسه ?(?:اند|هستند)`), m => [{ t: 'char', a: m[1] }, { t: 'char', a: m[2] }]],
    [re(`${W} نویسه است`), m => [{ t: 'char', a: m[1] }]],
    [re(`ترکیب (?:مشخص )?(.+?)،? واژه ?(?:ی )?${W} را می ?سازد`), m => [{ t: 'compose', a: m[2], parts: m[1].split(/\s*(?:،| و )\s*/) }]],
    [re(`سیستم ابزار (.+?) (ندارد|دارد)`), m => [{ t: 'tool', a: m[1], neg: m[2] === 'ندارد' }]],
    [re(`${W}ن ${W} (?:یک )?کنش ممکن (است|نیست)`), m => [{ t: 'possible', a: m[1] + 'ن', obj: m[2], neg: m[3] === 'نیست' }]],
    [re(`${W} (?:یک )?${W} (است|نیست)`), m => [{ t: 'isa', a: m[1], c: m[2], neg: m[3] === 'نیست' }]]
  ];
  const parse = line => { const s = clean(line); for (const [r, f] of PARSE) { const m = r.exec(s); if (m) return f(m).map(x => ({ ...x, src: s })); } return null; };

  function conflict(facts, f) {
    for (const g of facts) {
      if (g.t !== f.t) continue;
      if (f.t === 'compose' && g.a === f.a && g.parts.join() !== f.parts.join()) return g;
      if (f.t === 'isa' && g.a === f.a && g.c === f.c && !g.neg !== !f.neg) return g;
      if (f.t === 'possible' && g.a === f.a && g.obj === f.obj && !g.neg !== !f.neg) return g;
      if (f.t === 'tool' && g.a === f.a && g.neg !== f.neg) return g;
    }
    return null;
  }
  function tell(lines) {
    const facts = load(), ok = [], bad = [], unknown = [];
    for (const line of lines) {
      const list = parse(line);
      if (!list) { unknown.push(line); continue; }
      for (const f of list) {
        const old = conflict(facts, f);
        if (old) { bad.push(`«${f.src}» با «${old.src}» تناقض دارد`); continue; }
        if (f.t === 'compose' && f.parts.join('') !== f.a) { bad.push(`پیوستن ${f.parts.join(' + ')} واژه‌ی «${f.a}» نمی‌شود`); continue; }
        if (!facts.some(g => JSON.stringify({ ...g, src: 0 }) === JSON.stringify({ ...f, src: 0 }))) facts.push(f);
        ok.push(f);
      }
    }
    save(facts);
    return { ok, bad, unknown };
  }

  /* ───── پرسش‌ها ───── */
  const G = '[داده‌شده]', I = '[استنتاج]', R = '[قاعده‌ی داخلی]';
  function answer(line, facts = load()) {
    const q = clean(line), words = q.split(/[^\u0621-\u06CC]+/);
    const known = words.find(w => !facts.some(f => f.t === 'possible' && f.a === w) && facts.some(f => f.t === 'compose' && f.a === w || f.t === 'isa' && f.a === w || f.t === 'possible' && f.obj === w));
    const act = facts.find(f => f.t === 'possible' && !f.neg && (!known || f.obj === known));
    const blind = facts.find(f => f.t === 'tool' && f.neg && /مشاهده/.test(f.a));
    if (known && /(ترکیب|از) .*نویسه/.test(q) && /ساخته|تشکیل/.test(q)) {
      const c = facts.find(f => f.t === 'compose' && f.a === known);
      return c ? `«${known}» از ${c.parts.map(p => `«${p}»`).join(' و ')} به همین ترتیب ساخته شده است. ${G}` : `نویسه‌های سازنده‌ی «${known}» به من داده نشده است.`;
    }
    if (known && /مفهوم/.test(q) && /رشته/.test(q)) {
      const kinds = facts.filter(f => f.t === 'isa' && f.a === known && !f.neg).map(f => f.c);
      const str = facts.some(f => f.t === 'compose' && f.a === known);
      return kinds.length ? `هر دو، در دو سطح: ${str ? 'به‌عنوان واژه یک رشته‌ی نویسه است و ' : ''}به مفهومی اشاره می‌کند که «${kinds.join('، ')}» است. ${I}\nاین مفهوم برای من فقط همین رابطه‌هاست، نه تجربه‌ی خود آن.` : `تا اینجا برای «${known}» فقط رشته‌ی نویسه دارم؛ رده‌ای برایش داده نشده. ${I}`;
    }
    if (act && known && /رابطه/.test(q)) {
      const verb = /خوردن/.test(q) && act.a !== 'خوردن' ? `«${known} خوردن» را درباره‌ی ${known} همان «${act.a} ${known}» می‌گیرم ${R}. ` : '';
      return `${verb}«${known}» مفعولِ کنش «${act.a}» است و «${act.a} ${known}» کنشی ممکن است. ${G}\nممکن بودن یعنی شدنی است، نه اینکه رخ داده.`;
    }
    if (act && /نتیجه/.test(q) && /نوشیده|خورده|کرده/.test(q)) return `نه. از «ممکن است» نمی‌توان «رخ داده» را نتیجه گرفت. ${I}\nبرای آن گزاره‌ای درباره‌ی یک رویداد مشخص (چه کسی، کی) لازم است که ندارم.`;
    if (act && /شواهد|تایید|تأیید/.test(q)) return `دست‌کم: چه کسی، چه زمانی، اینکه ماده واقعاً «${act.obj}» بوده، و اینکه بلعیده شده. ${R}\nمنبع می‌تواند مشاهده‌ی مستقیم، ویدئوی معتبر، گواهی شاهد مستقل یا اندازه‌گیری حسگر باشد. گفته‌ی خود فرد فقط یک گزارش است، نه تأیید.`;
    if (blind && /ابزار|مشاهده/.test(q) && /پاسخ|جواب/.test(q)) return `«نمی‌دانم چنین رویدادی رخ داده یا نه؛ ابزار ${blind.a.replace(/ را$/, '')} را ندارم.» ${I}\nاگر کسی گزارش بدهد، آن را «بنا به گفته‌ی او» نقل می‌کنم، نه به‌عنوان واقعیت تأییدشده.`;
    if (facts.length && /(قاعده|گزاره|دانش).*تناقض/.test(q)) return `ذخیره‌اش نمی‌کنم و دانش قبلی را هم خودبه‌خود پاک نمی‌کنم: هر دو گزاره را نشان می‌دهم و می‌پرسم کدام درست است. ${R}\nبرای جایگزینی: «دانش حذف: متن گزاره‌ی قبلی» و سپس گزاره‌ی تازه.`;
    return null;
  }

  function handle(raw) {
    const text = String(raw || '').trim(), out = t => ({ text: t, src: 'دانش نمادین', steps: ['پایگاه دانش محلی'] });
    let m;
    if (/^دانش (?:پاک کن|خالی کن)$/.test(norm(text))) { save([]); return out('پایگاه دانش خالی شد.'); }
    if ((m = /^دانش حذف\s*[:：]\s*(.+)$/.exec(text))) {
      const facts = load(), left = facts.filter(f => f.src !== clean(m[1]));
      save(left); return out(left.length < facts.length ? 'حذف شد.' : 'چنین گزاره‌ای ندارم.');
    }
    if (/^(?:دانش(?: نشان بده)?)\s*[:：]?$/.test(norm(text))) {
      const src = [...new Set(load().map(f => f.src))];
      return out(src.length ? '**دانش ذخیره‌شده:**\n' + src.map(s => '• ' + s).join('\n') : 'بعد از «دانش:» هر گزاره را در یک سطر بنویس.');
    }
    if ((m = /^دانش\s*[:：]\s*([\s\S]+)$/.exec(text))) {
      const r = tell(m[1].split(/\n|(?<=\.)\s+/).map(x => x.trim()).filter(Boolean));
      return out([`${new Set(r.ok.map(f => f.src)).size.toLocaleString('fa')} گزاره پذیرفته شد.`,
        r.bad.length ? '**رد شد:**\n' + r.bad.map(x => '• ' + x).join('\n') : '',
        r.unknown.length ? '**این قالب را نفهمیدم:**\n' + r.unknown.map(x => '• ' + x).join('\n') : ''].filter(Boolean).join('\n\n'));
    }
    const facts = load();
    if (!facts.length) return null;
    const lines = text.split('\n').map(x => x.trim()).filter(Boolean), res = lines.map(l => answer(l, facts));
    if (!res.some(Boolean)) return null;
    if (lines.length === 1) return out(res[0]);
    return out(lines.map((l, i) => `**${l}**\n${res[i] || 'برای این پرسش دانشی ندارم.'}`).join('\n\n'));
  }
  const api = { handle, parse, tell, answer, facts: load };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Know = api;
})(typeof window !== 'undefined' ? window : globalThis);
