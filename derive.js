/* کشف نتیجه‌ی تازه: گزاره‌ها را از همه‌جا (گفتگو، آموخته‌ها، منبع، کتاب) برمی‌دارد، کنار هم می‌گذارد
   و با قاعده‌ها نتیجه‌ای می‌سازد که در هیچ‌کدام تنها نبود؛ با زنجیره‌ی اثبات و منبع هر حلقه.
   حل‌کننده‌ی رابطه‌ها: هر فرمول را برای هر مجهولش حل می‌کند و فرمول‌ها را زنجیر می‌کند.
   دستورها:  «کشف: …»  ،  «فرمول: سود = فروش - هزینه»
   مرزها: جمله‌های ساده را می‌فهمد، نه هر نثری را؛ واژه‌ی چندمعنا را تشخیص نمی‌دهد؛ یکای اندازه‌گیری تبدیل نمی‌شود. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s || '')
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[أإ]/g, 'ا').replace(/[\u064B-\u065F\u0654\u0640]/g, '')
    .replace(/[\u200c\u200f\u200e]/g, ' ').replace(/٫/g, '.').replace(/(^|\s)(ن?می)\s+/g, '$1$2')
    .replace(/\s+/g, ' ').trim();

  /* ───────── گزاره‌ها ───────── */
  const BAD = new Set('که و یا اگر اما ولی چون زیرا این آن او وی ما من تو شما ها آنها همین همان چه چی کدام کی کجا چند چرا چگونه آیا بسیار خیلی را'.split(' '));
  const term = s => {
    let t = String(s || '').trim().replace(/^(?:یک|هر) /, '').replace(/ (?:ها|های|هایی)(?= |$)/g, '')
      .replace(/(\S{3,})(?:ها|هایی)(?= |$)/g, '$1').replace(/(\S{2,})گان(?= |$)/g, '$1ه').replace(/(\S+و)یان(?= |$)/g, '$1');
    const w = t.split(' ');
    return t && w.length <= 4 && !w.some(x => BAD.has(x)) && !/[،,:«»()"=؟?!]/.test(t) ? t : null;
  };
  const OPPOSITE = { کوچکتر: 'بزرگتر', کوتاهتر: 'بلندتر', کندتر: 'سریعتر', سردتر: 'گرمتر', سبکتر: 'سنگینتر', جوانتر: 'پیرتر', ارزانتر: 'گرانتر', ضعیفتر: 'قویتر', کمتر: 'بیشتر', دیرتر: 'زودتر', پایینتر: 'بالاتر' };
  const COP = '(است|هست|هستند|اند|میباشد|میباشند|نیست|نیستند)';
  const R = s => new RegExp('^' + s + '$');
  const neg = w => /^(نی|نم|ندار)|نمی| ندارد$/.test(w);
  const fact = (rel, a, b, not, extra) => {
    const x = term(a), y = rel === 'does' ? b : term(b);
    return x && y && x !== y ? [{ rel, a: x, b: y, neg: !!not, ...extra }] : [];
  };
  const verb = v => v.replace(/ند$/, 'د');

  const PATTERNS = [
    [R('اگر (?:کسی|چیزی|فردی|موجودی|یک نفر) (.+?) (?:باشد|بود) ?[،,]? (?:(?:آنگاه|پس) )?(?:(?:او|آن) )?(.+?) (است|هست|نیست|خواهد بود)'), m => fact('isa', m[1], m[2], neg(m[3]), { all: true })],
    [R('(.+?) (?:باعث|موجب|سبب) (.+?) (میشود|میشوند|میگردد|است|نمیشود|نمیگردد|نیست)'), m => fact('cause', m[1], m[2], neg(m[3]))],
    [R('(.+?) منجر به (.+?) (میشود|میشوند|میگردد|نمیشود)'), m => fact('cause', m[1], m[2], neg(m[3]))],
    [R('(.+?) از (.+?) (\\S+تر) ' + COP), m => compare(m[1], m[2], m[3], neg(m[4]))],
    [R('(.+?) (\\S+تر) از (.+?) ' + COP), m => compare(m[1], m[3], m[2], neg(m[4]))],
    [R('(.+?) (?:بخشی|جزئی|جزیی|قسمتی|عضوی|زیرمجموعه ای|زیرمجموعه) (?:از )?(.+?) ' + COP), m => fact('part', m[1], m[2], neg(m[3]))],
    [R('(.+?) در (.+?) (قرار دارد|قرار ندارد|واقع است|واقع شده است)'), m => fact('in', m[1], m[2], neg(m[3]))],
    [R('(\\S+(?: \\S+)?) در (\\S+) (است|هست|نیست)'), m => fact('in', m[1], m[2], neg(m[3]))],
    [R('(?:هر|همه|تمام) (.+?) (?:(?:یک|نوعی) )?(\\S+) ' + COP), m => fact('isa', m[1], m[2], neg(m[3]), { all: true })],
    [R('هیچ (.+?) (?:یک )?(\\S+) (نیست|نیستند)'), m => [...fact('isa', m[1], m[2], true, { all: true }), ...fact('isa', m[2], m[1], true, { all: true })]],
    [R('(?:(?:هر|همه|تمام) )?(\\S+(?: ها)?) (.+?) (دارد|دارند|ندارد|ندارند)'), m => /(^| )(از|به|در|با|قرار|وجود)( |$)/.test(m[2]) ? [] : fact('has', m[1], m[2], neg(m[3]))],
    [R('(?:(?:هر|همه|تمام) )?(\\S+(?: ها)?) ((?:\\S+ )?)(ن?می\\S+(?:د|ند))'), m => {
      const not = m[3].startsWith('نمی'), v = m[2] + verb(not ? m[3].slice(1) : m[3]);
      return /(^| )(از|به|در|با|را)( |$)/.test(v) || /میشو|میگرد|میباش/.test(v) ? [] : fact('does', m[1], v, not);
    }],
    [R('(.+?) همان (.+?) (است|هست)'), m => [...fact('isa', m[1], m[2], false), ...fact('isa', m[2], m[1], false)]],
    [R('(.+?) (?:یک|نوعی) (.+?) ' + COP), m => fact('isa', m[1], m[2], neg(m[3]))],
    [R('(\\S+(?: ها)?) (\\S+) ' + COP), m => fact('isa', m[1], m[2], neg(m[3]))]
  ];
  function compare(a, b, adj, not) {
    return OPPOSITE[adj] ? fact('cmp:' + OPPOSITE[adj], b, a, not) : fact('cmp:' + adj, a, b, not);
  }
  /** یک جمله‌ی خبری ← صفر یا چند گزاره */
  function parse(sentence) {
    let s = norm(sentence).replace(/(\S+) تر(?= |$)/g, '$1تر').replace(/[.!؛]+$/, '').replace(/^(?:و|همچنین|پس|بنابراین|از طرفی) /, '').trim();
    if (!s || s.length > 140 || /[؟?]|^(شاید|ممکن|آیا)( |$)/.test(s)) return [];
    const soft = /^معمولا /.test(s);
    s = s.replace(/^معمولا /, '');
    for (const [r, make] of PATTERNS) {
      const m = r.exec(s);
      if (m) return make(m).map(f => ({ ...f, soft, text: s }));
    }
    return [];
  }

  /* ───────── استنتاج پیش‌رو ───────── */
  const key = f => [f.rel, f.a, f.b].join('|');
  const TRANS = f => f.rel === 'isa' || f.rel === 'cause' || f.rel === 'part' || f.rel === 'in' || f.rel.startsWith('cmp:');
  function join(x, y) {
    const out = [];
    const add = (rel, a, b, not, rule) => { if (a !== b) out.push({ rel, a, b, neg: not, rule }); };
    if (x.b === y.a && x.rel === y.rel && TRANS(x) && !x.neg && !y.neg) add(x.rel, x.a, y.b, false, 'تعدی');
    if (x.rel === 'isa' && !x.neg && x.b === y.a) {
      if (y.rel === 'has' || y.rel === 'does') add(y.rel, x.a, y.b, y.neg, 'ارث‌بری ویژگی از دسته');
      if (y.rel === 'isa' && y.neg) add('isa', x.a, y.b, true, 'طرد از دسته');
    }
    /* رفع تالی: x عضو c نیست و همه‌ی b ها c اند، پس x از b نیست */
    if (x.rel === 'isa' && x.neg && y.rel === 'isa' && !y.neg && y.all && x.b === y.b) add('isa', x.a, y.a, true, 'رفع تالی');
    if (!x.neg && !y.neg && x.b === y.a && (x.rel === 'part' && y.rel === 'in' || x.rel === 'in' && y.rel === 'part')) add('in', x.a, y.b, false, 'جزء در مکانِ کل است');
    return out;
  }
  /** facts: گزاره‌های صریح با src. خروجی: همه‌ی گزاره‌ها (صریح + تازه) و تناقض‌های صریح */
  function infer(facts, { maxFacts = 4000, maxRounds = 8 } = {}) {
    const known = new Map(), conflicts = [], byA = new Map(), byB = new Map();
    const put = f => {
      known.set(key(f), f);
      (byA.get(f.a) || byA.set(f.a, []).get(f.a)).push(f);
      (byB.get(f.b) || byB.set(f.b, []).get(f.b)).push(f);
    };
    for (const f of facts) {
      const old = known.get(key(f));
      if (!old) put({ ...f, depth: 0 });
      else if (old.neg !== f.neg) conflicts.push([old, f]);
    }
    let fresh = [...known.values()];
    for (let round = 1; round <= maxRounds && fresh.length && known.size < maxFacts; round++) {
      const next = [];
      const tryPair = (x, y) => {
        for (const c of join(x, y)) {
          if (known.size >= maxFacts || known.has(key(c))) continue; // گزاره‌ی صریح و اثبات کوتاه‌تر (خاص‌تر) مقدم است
          const d = { ...c, from: [x, y], depth: round, soft: x.soft || y.soft || c.rel === 'cause' };
          put(d); next.push(d);
        }
      };
      for (const f of fresh) {
        for (const y of [...(byA.get(f.b) || [])]) tryPair(f, y);
        for (const x of [...(byB.get(f.a) || [])]) tryPair(x, f);
        if (f.rel === 'isa') for (const y of [...(byB.get(f.b) || [])]) { tryPair(f, y); tryPair(y, f); }
      }
      fresh = next;
    }
    return { facts: [...known.values()], derived: [...known.values()].filter(f => f.from), conflicts, get: (rel, a, b) => known.get(key({ rel, a, b })) };
  }

  function say(f) {
    const n = f.neg;
    if (f.rel === 'isa') return `${f.a} ${f.b} ${n ? 'نیست' : 'است'}`;
    if (f.rel === 'cause') return `${f.a} ${n ? 'باعث ' + f.b + ' نمی‌شود' : 'باعث ' + f.b + ' می‌شود'}`;
    if (f.rel === 'part') return `${f.a} بخشی از ${f.b} ${n ? 'نیست' : 'است'}`;
    if (f.rel === 'in') return `${f.a} در ${f.b} ${n ? 'نیست' : 'است'}`;
    if (f.rel === 'has') return `${f.a} ${f.b} ${n ? 'ندارد' : 'دارد'}`;
    if (f.rel === 'does') return `${f.a} ${n ? f.b.replace(/می(?=\S+$)/, 'نمی') : f.b}`;
    return `${f.a} از ${f.b} ${f.rel.slice(4)} ${n ? 'نیست' : 'است'}`;
  }
  /** برگ‌های صریح و گام‌های اثبات */
  function proof(f) {
    const given = new Map(), steps = [];
    (function walk(x) {
      if (!x.from) return void given.set(key(x), x);
      x.from.forEach(walk);
      const line = `${x.rule}: ${x.from.map(y => '«' + say(y) + '»').join(' + ')} ⇒ «${say(x)}»`;
      if (!steps.includes(line)) steps.push(line);
    })(f);
    return { given: [...given.values()], steps, sources: [...new Set([...given.values()].map(x => x.src))] };
  }

  /* ───────── گردآوری از همه‌ی منابع ───────── */
  const split = text => String(text || '').split(/(?<=[؟?])|[.!؛](?!\d)|\n+/).map(x => x.trim()).filter(Boolean);
  function collect(data = {}, extra = '') {
    const facts = [];
    let budget = 6000;
    const add = (text, src) => { for (const s of split(text)) { if (--budget < 0) return; for (const f of parse(s)) facts.push({ ...f, src }); } };
    add(extra, 'همین پیام');
    for (const m of data.history || []) if (m.me && !/^\s*(کشف|فرمول)\s*[:：]/.test(m.text)) add(m.text, 'گفته‌ی تو');
    for (const t of data.taught || []) add(t.a, 'آموخته');
    for (const d of data.sources || []) add(d.text, 'منبع: ' + d.name);
    for (const d of data.books || []) add(d.text, 'کتاب: ' + d.name);
    return facts;
  }

  /* ───────── پرسش ───────── */
  const about = (world, t) => world.facts.filter(f => f.a === t || f.b === t);
  function explain(f) {
    const p = proof(f);
    return {
      lines: p.given.map(x => `• ${say(x)} — ${x.src}`),
      steps: p.steps,
      note: f.soft ? '\n(زنجیره‌ی علّی یا «معمولاً» در کار است؛ نتیجه محتمل است، نه قطعی.)' : '',
      sources: p.sources
    };
  }
  function reply(text, steps) { return { text, src: 'استنتاج ترکیبی', steps }; }

  /** پرسش بله/خیر، «کجاست» و «علت». فقط وقتی جواب دارد چیزی برمی‌گرداند */
  function ask(question, world) {
    const q = norm(question).replace(/[؟?.!]+$/, '').replace(/^(?:آیا|پس آیا|حالا آیا) /, '').replace(/(\S+) تر(?= |$)/g, '$1تر');
    let m;
    if ((m = /^(.+?) (?:کجاست|کجا است|کجا قرار دارد)$/.exec(q))) {
      const list = world.facts.filter(f => f.rel === 'in' && !f.neg && f.a === term(m[1]));
      return list.length ? answerList(`${term(m[1])} در:`, list, f => f.b) : null;
    }
    if ((m = /^(?:علت|دلیل) (.+?) (?:چیست|چیه)$/.exec(q) || /^(?:چه چیزی|چی) (?:باعث|موجب|سبب) (.+?) (?:میشود|است)$/.exec(q))) {
      const list = world.facts.filter(f => f.rel === 'cause' && !f.neg && f.b === term(m[1]));
      return list.length ? answerList(`علت‌های «${term(m[1])}»:`, list, f => f.a) : null;
    }
    for (const g of parse(q)) {
      const f = world.get(g.rel, g.a, g.b);
      let hit = f, yes = f && f.neg === g.neg;
      /* مقایسه‌ی وارونه: اگر B از A بزرگتر است، «A از B بزرگتر» نادرست است */
      if (!hit && g.rel.startsWith('cmp:')) { const r = world.get(g.rel, g.b, g.a); if (r && !r.neg) { hit = r; yes = g.neg; } }
      if (!hit) continue;
      const e = explain(hit);
      return reply(`**${yes ? 'بله' : 'نه'}.** ${say(hit)}${hit.from ? ' — نتیجه‌ی تازه از کنار هم گذاشتن این‌ها' : ' (مستقیم گفته شده)'}:\n${e.lines.join('\n')}${e.note}`,
        [`ترکیب ${fa(world.facts.length - world.derived.length)} گزاره از ${fa(e.sources.length)} منبع در اثبات`, ...e.steps]);
    }
    return null;
  }
  function answerList(head, list, show) {
    const shown = list.slice(0, 12).map(f => { const e = explain(f); return `• ${show(f)}${f.from ? ' (استنتاج از: ' + e.sources.join('، ') + ')' : ' — ' + f.src}`; });
    return reply(head + '\n' + shown.join('\n'), list.slice(0, 6).flatMap(f => proof(f).steps));
  }
  function report(world, topic) {
    const pool = topic ? about(world, topic) : world.facts;
    const derived = pool.filter(f => f.from).sort((a, b) => a.depth - b.depth);
    const given = topic ? pool.filter(f => !f.from) : [];
    const parts = [];
    if (given.length) parts.push('گفته‌شده:\n' + given.slice(0, 12).map(f => `• ${say(f)} — ${f.src}`).join('\n'));
    if (derived.length) parts.push(`نتیجه‌های تازه (${fa(derived.length)}):\n` + derived.slice(0, 15).map(f => `• ${say(f)}${f.soft ? ' (محتمل)' : ''} ← ${proof(f).given.map(say).join(' + ')}`).join('\n'));
    if (world.conflicts.length) parts.push('⚠️ تناقض:\n' + world.conflicts.slice(0, 5).map(([x, y]) => `• «${say(x)}» (${x.src}) با «${say(y)}» (${y.src})`).join('\n'));
    if (!parts.length) return null;
    return reply(parts.join('\n\n'), [`${fa(world.facts.length - world.derived.length)} گزاره‌ی صریح خوانده شد`, `${fa(world.derived.length)} گزاره‌ی تازه ساخته شد (تعدی، ارث‌بری، طرد، رفع تالی)`]);
  }

  /* ───────── رابطه‌ها و فرمول‌ها ───────── */
  const BUILTIN = ['مسافت = سرعت * زمان', 'مساحت = طول * عرض', 'محیط = 2 * (طول + عرض)', 'حجم = طول * عرض * ارتفاع', 'چگالی = جرم / حجم', 'نیرو = جرم * شتاب', 'کار = نیرو * جابجایی', 'توان = کار / زمان', 'ولتاژ = جریان * مقاومت', 'سود = فروش - هزینه', 'مساحت دایره = پی * شعاع ^ 2', 'محیط دایره = 2 * پی * شعاع'];
  function expression(src) {
    const toks = norm(src).replace(/×|ضربدر|ضرب در/g, '*').replace(/÷|تقسیم بر/g, '/').replace(/به علاوه|بعلاوه/g, '+').replace(/منهای/g, '-')
      .match(/\d+(?:\.\d+)?|[()+\-*/^]|[^\d()+\-*/^=]+/g)?.map(x => x.trim()).filter(Boolean) || [];
    let i = 0;
    const bin = (ops, sub) => () => { let v = sub(); while (ops.includes(toks[i])) v = [toks[i++], v, sub()]; return v; };
    const atom = () => {
      const t = toks[i++];
      if (t === '(') { const v = sum(); if (toks[i++] !== ')') throw Error('paren'); return v; }
      if (t === '-') return ['-', 0, atom()];
      if (t === undefined || /^[()+*/^]$/.test(t)) throw Error('expr');
      return /^\d/.test(t) ? +t : t === 'پی' ? Math.PI : t;
    };
    const pow = () => { const v = atom(); return toks[i] === '^' ? (i++, ['^', v, pow()]) : v; };
    const product = bin(['*', '/'], pow), sum = bin(['+', '-'], product);
    const tree = sum();
    if (i !== toks.length) throw Error('expr');
    return tree;
  }
  const varsOf = (t, out = new Set()) => { if (typeof t === 'string') out.add(t); else if (Array.isArray(t)) { varsOf(t[1], out); varsOf(t[2], out); } return out; };
  const uses = (t, v) => typeof t === 'string' ? +(t === v) : Array.isArray(t) ? uses(t[1], v) + uses(t[2], v) : 0;
  const OPS = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '^': (a, b) => Math.pow(a, b) };
  const value = (t, env) => typeof t === 'number' ? t : typeof t === 'string' ? env[t] : OPS[t[0]](value(t[1], env), value(t[2], env));
  /** معادله‌ی lhs = rhs را برای v حل می‌کند (وارون‌سازی؛ برای تکرارِ خطی، دو نقطه). در توان زوج ریشه‌ی مثبت */
  function solveFor(eq, v, env) {
    const inL = uses(eq.lhs, v), inR = uses(eq.rhs, v);
    if (inL + inR === 1) {
      let tree = inL ? eq.lhs : eq.rhs, target = value(inL ? eq.rhs : eq.lhs, env);
      while (tree !== v) {
        const [op, l, r] = tree, left = uses(l, v) === 1, other = value(left ? r : l, env);
        if (op === '+') target -= other;
        else if (op === '-') target = left ? target + other : other - target;
        else if (op === '*') target /= other;
        else if (op === '/') target = left ? target * other : other / target;
        else target = left ? Math.pow(target, 1 / other) : Math.log(target) / Math.log(other);
        tree = left ? l : r;
      }
      return Number.isFinite(target) ? target : null;
    }
    const f = x => value(eq.lhs, { ...env, [v]: x }) - value(eq.rhs, { ...env, [v]: x });
    const f0 = f(0), x = -f0 / (f(1) - f0);
    return Number.isFinite(x) && Math.abs(f(x)) < 1e-7 && Math.abs(f(2) - 2 * f(1) + f0) < 1e-7 ? x : null;
  }
  const equation = text => {
    const m = /^([^=]+)=([^=]+)$/.exec(norm(text));
    if (!m) return null;
    try { const lhs = expression(m[1]), rhs = expression(m[2]), vars = [...varsOf(rhs, varsOf(lhs))]; return vars.length ? { lhs, rhs, vars, text: text.trim() } : null; } catch { return null; }
  };

  const STORE = 'aylm.formulas';
  let memory = [];
  const userFormulas = () => { try { return JSON.parse(root.localStorage.getItem(STORE)) || []; } catch { return memory; } };
  const saveFormulas = list => { memory = list; try { root.localStorage.setItem(STORE, JSON.stringify(list)); } catch {} };
  function formulas() {
    const mine = userFormulas().map(equation).filter(Boolean), owned = new Set(mine.map(e => String(e.lhs)));
    return [...mine, ...BUILTIN.map(equation).filter(e => !owned.has(String(e.lhs)))];
  }

  /** مقدارها و خواسته‌ها را از متن برمی‌دارد؛ فقط نام متغیرهای شناخته‌شده */
  function readValues(text, names) {
    let t = ' ' + norm(text).replace(/(\d)[,٬](?=\d{3})/g, '$1') + ' ';
    const given = {}, asked = [];
    for (const name of [...names].sort((a, b) => b.length - a.length)) {
      const n = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const at = new RegExp(`(?<![\\u0621-\\u06CC])${n}(?![\\u0621-\\u06CC])( ?(?:=|:|برابر با|برابر|هست|است)? ?)(-?\\d+(?:\\.\\d+)?|[؟?]|چقدر|چند)?`, 'g');
      t = t.replace(at, (all, sep, val) => {
        if (val !== undefined && /\d/.test(val)) given[name] = +val;
        else if (!asked.includes(name)) asked.push(name);
        return ' ¤ ';
      });
    }
    return { given, asked: asked.filter(a => !(a in given)) };
  }
  const num = x => fa(+x.toPrecision(10));
  function solveQuantities(given, asked, list = formulas(), origin = {}) {
    const env = { ...given }, steps = [], clash = [];
    for (let grew = true; grew;) {
      grew = false;
      for (const eq of list) {
        const missing = eq.vars.filter(v => !(v in env));
        if (missing.length !== 1) continue;
        const v = missing[0], x = solveFor(eq, v, env);
        if (x === null) continue;
        env[v] = x; grew = true;
        steps.push({ v, x, line: `از «${eq.text}» با ${eq.vars.filter(u => u !== v).map(u => `${u}=${num(env[u])}`).join('، ')} ⇒ ${v} = ${num(x)}` });
      }
    }
    for (const eq of list) if (eq.vars.every(v => v in env)) {
      const a = value(eq.lhs, env), b = value(eq.rhs, env);
      if (Math.abs(a - b) > 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))) clash.push(`«${eq.text}»: دو طرف ${num(a)} و ${num(b)}`);
    }
    const missing = asked.filter(v => !(v in env));
    if (!steps.length && !clash.length) return null;
    const show = asked.filter(v => v in env);
    const head = show.length ? show.map(v => `**${v} = ${num(env[v])}**`).join('\n') : 'نتیجه‌های تازه:\n' + steps.map(s => `• ${s.v} = ${num(s.x)}`).join('\n');
    const text = head + (missing.length ? `\nبرای «${missing.join('، ')}» داده کافی نیست.` : '') + (clash.length ? '\n⚠️ داده‌ها با هم نمی‌خوانند: ' + clash.join(' ؛ ') : '');
    return { text, src: 'ریاضی', steps: [`داده‌ها: ${Object.entries(given).map(([k, v]) => `${k}=${num(v)}${origin[k] ? ' (' + origin[k] + ')' : ''}`).join('، ')}`, ...steps.map(s => s.line)] };
  }

  /* ───────── ورودی ───────── */
  const COMMAND = /^\s*(کشف|فرمول)(?:\s*[:：]\s*|\s*$)([\s\S]*)$/;
  function quantities(body, history, useHistory) {
    const list = formulas(), names = new Set(list.flatMap(e => e.vars));
    const now = readValues(body, names), given = {}, origin = {};
    if (useHistory) for (const m of (history || []).filter(m => m.me && !COMMAND.test(m.text)).slice(-6)) {
      for (const [k, v] of Object.entries(readValues(m.text, names).given)) { given[k] = v; origin[k] = 'از گفتگو'; }
    }
    for (const [k, v] of Object.entries(now.given)) { given[k] = v; delete origin[k]; }
    return { list, given, origin, asked: now.asked.filter(a => !(a in given)), here: Object.keys(now.given).length };
  }
  function command(raw, data = {}) {
    const m = COMMAND.exec(raw);
    if (!m) return null;
    const [, kind, body] = m;
    if (kind === 'فرمول') {
      const eq = equation(body);
      if (!eq) return { text: 'این فرمول را نفهمیدم. نمونه: «فرمول: سود = فروش - هزینه»', src: 'استنتاج ترکیبی', steps: ['خواندن فرمول'] };
      saveFormulas([body.trim(), ...userFormulas().filter(f => String(equation(f)?.lhs) !== String(eq.lhs))].slice(0, 100));
      return { text: `فرمول ثبت شد ✅ ${eq.text}\nمتغیرها: ${eq.vars.join('، ')}. با «کشف: …» هر کدام را از بقیه حساب می‌کنم.`, src: 'استنتاج ترکیبی', steps: ['ذخیره در همین دستگاه'] };
    }
    const q = quantities(body, data.history, true);
    /* حالت عددی: مقدار در همین پیام، یا پرسیدنِ متغیری که مقدارهای قبلی گفتگو آن را می‌سازند */
    if (q.here || q.asked.length && Object.keys(q.given).length) {
      const r = solveQuantities(q.given, q.asked, q.list, q.origin);
      if (r) return r;
    }
    const sentences = split(body), isQ = s => /[؟?]$|^\s*(آیا|ایا)\s|(کجاست|چیست|چیه)$/.test(s);
    const questions = sentences.filter(isQ), world = infer(collect(data, sentences.filter(s => !isQ(s)).join('\n')));
    if (questions.length) {
      const r = ask(questions[questions.length - 1], world);
      if (r) return r;
      return reply('از داده‌های موجود **نمی‌شود نتیجه گرفت**؛ حدس نمی‌زنم.', [`${fa(world.facts.length)} گزاره (با استنتاج‌ها) بررسی شد`]);
    }
    const only = sentences.length === 1 && !parse(sentences[0]).length ? term(norm(sentences[0]).replace(/^(?:درباره|در مورد) /, '')) : null;
    return report(world, only) || reply(only ? `درباره‌ی «${only}» گزاره‌ای پیدا نکردم.` : 'هنوز نتیجه‌ی تازه‌ای به دست نیامد. چند جمله‌ی ساده بده، مثل «تهران در ایران است. ایران در آسیا است.»', [`${fa(world.facts.length)} گزاره خوانده شد`]);
  }
  /** بدون دستور: فقط وقتی باقی سیستم جوابی ندارد، و فقط جواب قطعی */
  function fallback(raw, data = {}) {
    if (!/[؟?]|^\s*(آیا|ایا)\s|چقدر|چند است|کجاست/.test(raw)) return null;
    const q = quantities(raw, data.history, false);
    if (q.here >= 2 && q.asked.length) {
      const r = solveQuantities(q.given, q.asked, q.list);
      if (r && q.asked.some(a => r.text.includes(`**${a} = `))) return r;
    }
    const sentences = split(raw), question = sentences.pop() || '';
    return ask(question, infer(collect(data, sentences.join('\n'))));
  }

  const api = { parse, infer, collect, ask, say, proof, command, fallback, expression, equation, solveFor, solveQuantities, readValues, norm };
  if (node) module.exports = api; else root.Derive = api;
})(typeof window !== 'undefined' ? window : globalThis);
