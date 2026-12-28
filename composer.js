/* موتور تجزیه و ترکیب: نویسه → واژه → جمله → پیامد معمول.
   تعمیم از «نوع» می‌آید: واژه‌ی تازه فقط به نوعش نیاز دارد («دانش: چای یک مایع است.»).
   خروجی جمله‌سازی است، نه خبرِ رخ‌دادن؛ پیامد هم «معمول» است، نه قطعی. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const KEY = 'aylm.effects';
  const norm = s => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[ \t]+/g, ' ').trim();
  const faWord = /^[\u0621-\u06CC\u200c ]+$/;

  /* نوع‌ها و سلسله‌مراتب */
  const PARENT = { انسان: 'جاندار', حیوان: 'جاندار', مایع: 'ماده', غذا: 'ماده', دارو: 'ماده', کتاب: 'شیء', لباس: 'شیء', ظرف: 'شیء', مکان: 'مکان' };
  const LEX = {};
  for (const [type, words] of Object.entries({
    انسان: 'علی رضا سارا مریم زهرا حسن حسین نادر مادر پدر کودک معلم دانشجو', حیوان: 'گربه سگ اسب پرنده ماهی شیرِجنگل',
    مایع: 'آب شیر چای دوغ قهوه شربت', غذا: 'نان برنج سیب غذا کباب آش موز', دارو: 'دارو قرص',
    کتاب: 'کتاب روزنامه مجله نامه', لباس: 'لباس پیراهن', ظرف: 'بشقاب لیوان', شیء: 'ماشین خانه‌بازی میز توپ', مکان: 'مدرسه خانه بازار پارک تهران کتابخانه بیمارستان'
  })) for (const w of words.split(' ')) LEX[w] = type;

  /* ضمیر ← [پایانه‌ی ماضی، پایانه‌ی مضارع، پایانه‌ی «خواه»] */
  const PERSONS = { من: ['م', 'م', 'م'], تو: ['ی', 'ی', 'ی'], او: ['', 'د', 'د'], ما: ['یم', 'یم', 'یم'], شما: ['ید', 'ید', 'ید'], آنها: ['ند', 'ند', 'ند'], 'آن‌ها': ['ند', 'ند', 'ند'] };
  for (const p of Object.keys(PERSONS)) LEX[p] = 'انسان';

  function userTypes(word) {
    const K = root.Know || (node ? require('./know.js') : null);
    return (K?.facts?.() || []).filter(f => f.t === 'isa' && f.a === word && !f.neg).map(f => f.c);
  }
  function typesOf(word) {
    const out = new Set();
    for (let t of [...userTypes(word), LEX[word]].filter(Boolean)) while (t && !out.has(t)) { out.add(t); t = PARENT[t]; }
    return out;
  }

  /* صرف: ماضی از مصدر، مضارع از جدول یا قاعده‌ی «یدن» */
  const PRESENT = { رفتن: 'رو', آمدن: 'آی', خوردن: 'خور', دیدن: 'بین', گفتن: 'گوی', ساختن: 'ساز', نوشتن: 'نویس', خواندن: 'خوان', خریدن: 'خر', دویدن: 'دو', پختن: 'پز', شستن: 'شوی', کردن: 'کن', دادن: 'ده', زدن: 'زن', بردن: 'بر', شدن: 'شو', نشستن: 'نشین', آوردن: 'آور', گرفتن: 'گیر', فروختن: 'فروش', ریختن: 'ریز', شکستن: 'شکن', ماندن: 'مان', مردن: 'میر', کشیدن: 'کش', دانستن: 'دان', توانستن: 'توان', خواستن: 'خواه', داشتن: 'دار', بستن: 'بند', انداختن: 'انداز', شناختن: 'شناس', گذاشتن: 'گذار', برداشتن: 'بردار', ایستادن: 'ایست', افتادن: 'افت', فرستادن: 'فرست', کشتن: 'کش', سوختن: 'سوز', آموختن: 'آموز' };
  const isVerb = v => /[تد]ن$/.test(v) && (PRESENT[v.split(' ').pop()] !== undefined || /یدن$/.test(v));
  function conjugate(verb, who) {
    const [pe, pr, fu] = PERSONS[who] || PERSONS['او'];
    const parts = verb.split(' '), inf = parts.pop(), pre = parts.length ? parts.join(' ') + ' ' : '';
    const past = inf.slice(0, -1), stem = PRESENT[inf] ?? (/یدن$/.test(inf) ? inf.slice(0, -3) : null);
    return {
      past: pre + past + pe,
      negative: pre + (past.startsWith('آ') ? 'نیا' + past.slice(1) : 'ن' + past) + pe,
      present: stem === null ? '' : pre + (inf === 'داشتن' ? '' : 'می‌') + stem + pr,
      future: pre + 'خواه' + fu + ' ' + past
    };
  }

  const INTRANSITIVE = ['رفتن', 'آمدن', 'خوابیدن', 'دویدن', 'نشستن', 'ماندن', 'خندیدن', 'ایستادن', 'افتادن', 'مردن'];
  const NEEDS_ANIMATE = ['رفتن', 'آمدن', 'خوابیدن', 'دویدن', 'نشستن', 'خندیدن'];
  /* [فعل‌ها، نوعِ مفعول (خالی: خودِ کننده)، پیامد معمول برای کننده یا مفعول] */
  const EFFECTS = [
    [['خوردن', 'نوشیدن'], 'مایع', 'سیراب شدن'], [['خوردن'], 'غذا', 'سیر شدن'],
    [['خواندن'], 'کتاب', 'آگاه شدن از متن'], [['خریدن'], 'شیء', 'مالک شدن'], [['خریدن'], 'ماده', 'مالک شدن'],
    [['شستن'], 'لباس', 'تمیز شدن لباس'], [['شستن'], 'ظرف', 'تمیز شدن ظرف'], [['پختن'], 'غذا', 'آماده‌ی خوردن شدن غذا'],
    [['خوابیدن'], '', 'استراحت کردن'], [['دویدن'], '', 'خسته شدن'], [['رفتن'], '', 'دور شدن از جای قبلی'], [['آمدن'], '', 'رسیدن']
  ];
  const learned = () => { try { return JSON.parse(root.localStorage.getItem(KEY)) || []; } catch { return mem; } };
  let mem = [];
  const teach = (verb, type, result) => {
    mem = [...learned().filter(e => !(e[0][0] === verb && e[1] === type)), [[verb], type, result]];
    try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch {}
  };
  const effectOf = (verb, types) => [...learned(), ...EFFECTS].find(([v, t]) => v.includes(verb) && (t ? types?.has(t) : !types));

  /** parts: مثل ['علی','آب','خوردن'] */
  function compose(parts) {
    parts = parts.map(norm);
    if (parts.every(p => [...p].length === 1)) return { input: parts, word: parts.join(''), notes: [`نویسه‌ها به همین ترتیب پیوستند`] };
    const verb = parts[parts.length - 1], args = parts.slice(0, -1);
    if (!isVerb(verb) || !args.length || args.length > 2) return null;
    const inf = verb.split(' ').pop(), notes = [];
    let agent = null, object = null, place = null;
    for (const a of args) {
      const t = typesOf(a);
      if (t.has('مکان') && NEEDS_ANIMATE.includes(inf)) place = a;
      else if (t.has('جاندار') && !agent) agent = a;
      else if (INTRANSITIVE.includes(inf)) {
        if (t.size && NEEDS_ANIMATE.includes(inf)) return { input: parts, error: `«${a}» جاندار نیست و «${verb}» کننده‌ی جاندار می‌خواهد.` };
        agent = a;
      } else if (!object) object = a;
      else if (!agent) agent = a;
      if (!t.size) notes.push(`نوع «${a}» را نمی‌دانم؛ با «دانش: ${a} یک … است.» یادم بده`);
    }
    if (INTRANSITIVE.includes(inf) && object) return { input: parts, error: `«${verb}» مفعول نمی‌گیرد.` };
    const forms = conjugate(verb, agent);
    const say = form => [agent, place && 'به', place, object, form].filter(Boolean).join(' ');
    const sentence = agent ? say(forms.past) : [place ? 'به ' + place : object, verb].filter(Boolean).join(' ');
    let effect = null;
    if (object) effect = effectOf(inf, typesOf(object)); else if (agent) effect = effectOf(inf, null);
    if (object && effectOf(inf, typesOf(object)) === undefined && typesOf(object).size) notes.push('برای این ترکیب پیامدی نمی‌دانم');
    return { input: parts, roles: { agent, object, place, verb }, sentence, forms: agent ? { گذشته: say(forms.past), منفی: say(forms.negative), حال: forms.present && say(forms.present), آینده: say(forms.future) } : forms.present ? { نمونه: `کسی ${[object, forms.present].filter(Boolean).join(' ')}` } : {}, effect: effect?.[2] || null, notes };
  }

  /* تجزیه‌ی وارونه: «علی آب خورد» → نقش‌ها */
  function analyze(text) {
    const words = norm(text).replace(/[.!؟?]+$/, '').split(' ');
    if (words.length === 1) {
      const t = [...typesOf(words[0])];
      return `**${words[0]}**\nنویسه‌ها: ${[...words[0]].join(' + ')}\nنوع: ${t.join(' ← ') || 'نامعلوم'}`;
    }
    const last = words.at(-1), verb = Object.keys(PRESENT).find(v => v.slice(0, -1) === last) || (last.endsWith('ید') && last + 'ن');
    if (!verb) return null;
    const roles = words.slice(0, -1).filter(w => w !== 'به' && w !== 'را').map(w => { const t = typesOf(w); return `${w}: ${t.has('جاندار') ? 'کننده' : t.has('مکان') ? 'مکان' : t.size ? 'مفعول' : 'نقش نامعلوم'}${t.size ? ` (${[...t][0]})` : ''}`; });
    return `**${words.join(' ')}**\n${roles.join('\n')}\nفعل: ${verb} (گذشته)`;
  }

  /* ───── زنجیره‌ی پیامد: حالت‌ها «محتمل»اند و کنشِ مناسب آن‌ها را برطرف می‌کند ───── */
  const CAUSES = { دویدن: ['خسته', 'تشنه'], رفتن: [], ورزیدن: ['خسته', 'تشنه'], 'ورزش کردن': ['خسته', 'تشنه'], 'کوهنوردی کردن': ['خسته', 'تشنه'], 'پیاده‌روی کردن': ['خسته'], 'کار کردن': ['خسته'] };
  /* حالت: [نام، فعل‌های برطرف‌کننده، نوع مفعول، حالت پس از آن] */
  const NEEDS = { تشنه: ['رفع تشنگی', ['خوردن', 'نوشیدن'], 'مایع', 'سیراب'], گرسنه: ['رفع گرسنگی', ['خوردن'], 'غذا', 'سیر'], خسته: ['رفع خستگی', ['خوابیدن', 'نشستن', 'استراحت کردن'], '', 'سرحال'], کثیف: ['تمیز شدن', ['شستن'], '', 'تمیز'], بیمار: ['درمان', ['خوردن'], 'دارو', 'رو به بهبود'] };

  /* متضادِ هر حالت: «سیر است» یعنی گرسنه نیست */
  const AFTERS = { سیراب: 'تشنه', سیر: 'گرسنه', سرحال: 'خسته', تمیز: 'کثیف' };
  /* تردید، شرط، آینده و استمرار: رخدادِ قطعی نیستند و ثبت نمی‌شوند */
  const UNSURE = /(?:^| )(?:شاید|احتمالا|احتمالاً|ممکن|اگر|باید|کاش|قرار (?:است|بود|شد|باشد)|می‌\S+|نمی‌\S+|خواه(?:م|ی|د|یم|ید|ند))(?= |$)/;
  const FILLER = new Set('را به هم دیروز امروز دیشب امشب الان حالا بعد بعدش کمی قدری یک زیاد خیلی تازه لیوان بشقاب صبح ظهر عصر شب'.split(' '));
  const PRONOUNS = ['من', 'ما', 'تو', 'شما', 'آنها'];
  const VERBS = () => Object.keys(PRESENT).concat('دویدن', 'خوابیدن', 'خریدن', 'نوشیدن', 'ورزیدن');
  const negative = past => past.startsWith('آ') ? 'نیا' + past.slice(1) : 'ن' + past;
  function matchVerb(word, who) {
    for (const v of VERBS()) {
      const p = conjugate(v, who).past;
      if (p === word) return { verb: v };
      if (negative(p) === word) return { verb: v, neg: true };
    }
    return null;
  }

  const X = () => root.StateLex || require('./state-lex.js');
  /* حالت‌های تازه کنشِ برطرف‌کننده ندارند: ثبت، نفی و پرسیده می‌شوند */
  function extend() {
    if (extend.done) return;
    for (const s of X().STATES) if (!AFTERS[s]) NEEDS[s] ||= ['تغییر حالت', [], '', 'غیر ' + s];
    extend.done = true;
  }

  /** «علی دوید» ، «علی آب نخورد» ، «علی دیگر تشنه نیست» → رویداد یا حالت.
      prev: کننده‌ی بندِ قبل (برای ضمیر محذوف) ، names: نام‌هایی که قبلاً دیده شده‌اند */
  function readStep(text, { prev = null, names = null } = {}) {
    if (/[؟?]\s*$/.test(text)) return null;
    let s = norm(text).replace(/[.!]+$/, '');
    /* «تعمیر شده»، «تعمیرشده» و «تعمیر‌شده» یکی‌اند */
    s = s.replace(/(نیمه[ \u200c]?)?([^ \u200c]+(?:\u200c[^ \u200c]+)*?)[ \u200c]?(شده|نشده) (است|هست|نیست)$/, (all, half, n, p, be) => { const f = (half ? 'نیمه\u200c' : '') + n + '\u200c' + p; return X().DERIVED.has(f) ? `${f} ${be}` : all; });
    s = s.replace(/قابل[ \u200c]?([^ ]+) (است|هست|نیست)$/, (all, n, be) => X().DERIVED.has('قابل\u200c' + n) ? `قابل\u200c${n} ${be}` : all);
    if (UNSURE.test(s)) return null;
    extend();
    let m;
    if ((m = /^(?:(\S+) )?(دیگر )?(\S+) (است|هست|نیست)$/.exec(s))) {
      const who = m[1] && m[1] !== 'دیگر' ? m[1] : prev, word = m[3], no = m[4] === 'نیست';
      if (who && NEEDS[word]) return { who, state: word, neg: no, elided: !m[1] };
      if (who && AFTERS[word] && !no) return { who, state: AFTERS[word], neg: true, elided: !m[1] };
    }
    /* «من تشنه‌ام» یا بی‌ضمیر «خسته‌ایم» */
    const ENDS = { ام: 'من', ای: 'تو', ایم: 'ما', اید: 'شما', اند: 'آنها' };
    if ((m = /^(?:(من|تو|ما|شما|آنها) )?(\S+?)[\u200c ](ایم|اید|اند|ام|ای)$/.exec(s)) && NEEDS[m[2]] && (!m[1] || m[1] === ENDS[m[3]])) return { who: ENDS[m[3]], state: m[2], neg: false };
    if (s.includes('+')) {
      const p = s.split('+').map(x => x.trim()), r = p.length > 1 && compose(p);
      return r && r.roles?.agent ? { who: r.roles.agent, verb: p.at(-1), object: r.roles.object, text: r.sentence } : null;
    }
    const words = s.split(' ').filter(Boolean), last = words.pop();
    let who = null, hit = null, elided = false;
    /* فعل مرکب: «کار کرد»، «خسته شد» */
    const light = ['کردن', 'شدن', 'دادن', 'زدن', 'کشیدن', 'گرفتن', 'خوردن', 'داشتن'], part = words.at(-1);
    const compound = w => { for (const v of light) if (X().VERBS.has(`${part} ${v}`)) { const p = conjugate(v, w).past; if (p === last || negative(p) === last) return { verb: `${part} ${v}`, neg: p !== last }; } return null; };
    if (words[0] && (typesOf(words[0]).has('جاندار') || names?.has(words[0]))) who = words.shift();
    const find = p => { const c = words.length && compound(p); if (c) return c; return matchVerb(last, p); };
    if (who) { hit = find(who); if (!hit) return null; }
    /* ضمیر حذف‌شده: «آب خوردم» */
    else for (const p of PRONOUNS) if ((hit = find(p))) { who = p; break; }
    if (!who && prev && (hit = compound(prev))) { who = prev; elided = true; }
    if (hit?.verb.includes(' ')) {
      words.pop();
      const [noun, v] = hit.verb.split(' ');
      /* «خسته شد» یعنی حالت؛ «خسته نشد» فقط رخ‌ندادن است */
      if (v === 'شدن' && NEEDS[noun] && !hit.neg) return { who, state: noun, neg: false, elided };
    }
    const rest = words.filter(w => !FILLER.has(w));
    /* کننده‌ی محذوف: فقط وقتی همه‌ی واژه‌های باقی‌مانده شناخته‌شده و بی‌جان‌اند */
    if (!hit && prev && rest.every(w => { const t = typesOf(w); return t.size && !t.has('جاندار'); }) && (hit = matchVerb(last, prev))) { who = prev; elided = true; }
    if (!hit) return null;
    const things = rest.filter(w => !typesOf(w).has('مکان'));
    const object = things.find(w => typesOf(w).size) || things[0] || null;
    return { who, verb: hit.verb, neg: !!hit.neg, object, text: elided ? `${who} ${s}` : s, elided };
  }

  /** پیام ← بندها، همراه کننده‌ی محذوف و گوینده */
  function readClauses(text, names = new Set()) {
    const out = [];
    let prev = null, source = '';
    const seen = new Set(names);
    for (const piece of norm(text).split(/\s*(?:،|؛|\n|←| سپس | بعد(?:ش)? )\s*/).filter(Boolean)) {
      /* «و» فقط وقتی جداکننده است که سمت چپش خودش یک بندِ کامل باشد («نان و پنیر» نشکند) */
      const subs = [];
      for (const bit of piece.split(' و ')) {
        const left = subs.at(-1)?.replace(/^\S+ گفت(?: که)? /, '');
        if (subs.length && !readStep(left, { prev, names: seen })) subs[subs.length - 1] += ' و ' + bit;
        else subs.push(bit);
      }
      subs.forEach((part, i) => {
        const said = /^(\S+) گفت(?: که)? (.+)$/.exec(part);
        const body = (said ? said[2] : part).replace(/[.!]+$/, '');
        const step = readStep(body, { prev: said ? prev || said[1] : prev, names: seen });
        /* گفته‌ی نقل‌شده تا وقتی کننده محذوف است یا با «و» ادامه دارد همان گوینده را دارد */
        source = said ? said[1] : (i > 0 || step?.elided ? source : '');
        if (step) { prev = step.who; seen.add(step.who); } else prev = null;
        out.push({ part, body, source, step });
      });
    }
    return out;
  }

  const Z = () => root.StateChains || require('./state-chains.js');
  const arrow = (a, generic) => `  ← ${generic ? 'پیامد عمومی' : 'زنجیره‌ی محتمل'}: ${a.join(' ← ')} [قاعده]`;

  function options(state) {
    const [, verbs, type] = NEEDS[state];
    const words = type ? [...new Set([...Object.keys(LEX), ...((root.Know || (node ? require('./know.js') : null))?.facts?.() || []).filter(f => f.t === 'isa').map(f => f.a)])].filter(w => typesOf(w).has(type) && w !== type).slice(0, 4) : [];
    return type ? words.map(w => `${w} ${verbs[0]}`) : verbs;
  }

  /* اثر یک رویداد بر حالت‌های فعلی یک نفر */
  function apply(current, step) {
    const gone = state => ({ state, label: NEEDS[state][0], after: NEEDS[state][3] });
    extend();
    /* حالت تازه، متضادش را برمی‌دارد */
    const against = X().PAIRS.filter(p => p.includes(step.state)).map(p => p[p[0] === step.state ? 1 : 0]);
    if (step.state) return step.neg ? { added: [], removed: [gone(step.state)] } : { added: [step.state], removed: against.map(gone) };
    if (step.neg) return { added: [], removed: [] };
    const types = step.object ? typesOf(step.object) : null;
    const removed = [...current].filter(s => { const [, verbs, type] = NEEDS[s]; /* شستنِ لباس یا ظرف، خودِ آدم را تمیز نمی‌کند */
      if (s === 'کثیف' && (types?.has('لباس') || types?.has('ظرف'))) return false;
      return verbs.includes(step.verb) && (!type || types?.has(type)); }).map(gone);
    return { added: CAUSES[step.verb] || [], removed };
  }

  function chain(text) {
    const states = new Map(), log = [];
    const of = who => states.get(who) || states.set(who, new Set()).get(who);
    for (const { part, step } of readClauses(text)) {
      if (/^چه (کند|کنم|کنی|کنیم|کنید|کنند)[؟?]?$/.test(part)) continue;
      if (!step) { log.push(/[؟?]$/.test(part) ? `✗ «${part}» پرسش است، رویداد حساب نشد` : `✗ «${part}» را رخدادِ قطعی نفهمیدم`); continue; }
      const mine = of(step.who);
      const { added, removed } = apply(mine, step);
      if (step.state) log.push(`حالتِ ${step.who}: ${step.neg ? 'دیگر ' + step.state + ' نیست' : step.state} [گفته‌شده]`);
      else log.push(`${step.text} [گفته‌شده]`);
      for (const { state, label, after } of removed) if (mine.delete(state)) log.push(`  ← ${label}: ${step.who} احتمالاً ${after} است [استنتاج]`);
      for (const state of added) { mine.add(state); if (!step.state) log.push(`  ← ${step.who} احتمالاً ${state} است [استنتاج]`); }
      if (!step.neg) {
        const c = step.state ? Z().state(step.state) : step.verb.includes(' ') ? Z().forVerb(step.verb) : null;
        if (c) log.push(Array.isArray(c) ? arrow(c, Z().generic(step.state)) : arrow(c.steps, c.generic));
      }
    }
    for (const [who, mine] of states) for (const state of mine) { const o = options(state); log.push(`پیشنهاد برای ${who} (${state}): ${o.length ? o.join(' یا ') : 'کنشی نمی‌شناسم'}`); }
    return log.join('\n');
  }

  function render(r) {
    const head = r.input.join(' + ');
    if (r.error) return `**${head}** ← ساخته نشد: ${r.error}`;
    if (r.word) return `**${head}** = ${r.word}`;
    return [`**${head}** = ${r.sentence}${r.effect ? ` ← پیامد معمول: ${r.effect}` : ''}`,
      Object.entries(r.forms).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' | '), ...r.notes.map(n => '• ' + n)].filter(Boolean).join('\n');
  }

  function handle(raw) {
    const text = norm(raw).replace(/[ \t]*\n[ \t]*/g, '\n'), out = t => ({ text: t, src: 'موتور ترکیب', steps: ['تجزیه‌ی ورودی', 'تعیین نوع و نقش', 'صرف فعل و قاعده‌ی پیامد'] });
    let m;
    if ((m = /^اثر\s*[:：]\s*([^+]+)\+([^=]+)=(.+)$/.exec(text))) {
      const [verb, type, result] = m.slice(1).map(x => x.trim());
      if (!isVerb(verb)) return out(`«${verb}» را مصدر شناخته‌شده نمی‌دانم.`);
      teach(verb, type, result); return out(`یاد گرفتم: ${verb} + هر «${type}» ← ${result}`);
    }
    if ((m = /^پیامد\s*[:：]\s*(.+)$/.exec(text))) {
      const q = m[1].trim(), s = Z().state(q), v = !s && Z().forVerb(q);
      return out(s ? `**${q}**\n${arrow(s, Z().generic(q))}` : v ? `**${q}**\n${arrow(v.steps, v.generic)}` : `برای «${q}» زنجیره‌ای ندارم.`);
    }
    if ((m = /^تجزیه\s*[:：]\s*(.+)$/.exec(text))) { const a = analyze(m[1]); return a ? out(a) : out('فعل این جمله را نشناختم.'); }
    if ((m = /^زنجیره\s*[:：]\s*([\s\S]+)$/.exec(text))) return out(chain(m[1]));
    if (/[،,] ?چه (کند|کنم|کنی|کنیم|کنید|کنند)[؟?]?$/.test(text)) {
      const step = readStep(text.split(/[،,]/)[0]);
      if (step?.state) return out(chain(text.split(/[،,]/)[0]));
    }
    if (!text.includes('+')) return null;
    const body = text.replace(/^ترکیب\s*[:：]\s*/, '').replace(/\s*=\s*[?؟]?[^\n+]*$/, '');
    const clauses = body.split(/\n|،|\s+و\s+/).map(c => c.split('+').map(x => x.trim()).filter(Boolean)).filter(c => c.length);
    if (!clauses.every(c => c.length > 1 && c.every(p => faWord.test(p)))) return null;
    const results = clauses.map(compose);
    return results.every(Boolean) ? out(results.map(render).join('\n\n') + '\n\nاین‌ها ترکیب‌اند، نه خبرِ رخ دادن.') : null;
  }
  const api = { handle, compose, analyze, conjugate, typesOf, chain, readStep, readClauses, apply, NEEDS, AFTERS };
  if (node) module.exports = api; else root.Composer = api;
})(typeof window !== 'undefined' ? window : globalThis);
