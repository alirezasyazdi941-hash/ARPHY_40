/* معنا: ۱) قاب «کنش، موضوع، جزئیات»  ۲) حافظه‌ی واقعیت و استنتاج  ۳) پرسیدن هنگام ابهام  ۴) گردآوری ۱۰۰ پیام واقعی */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const Hub = node ? require('./dialog-hub.js') : root.DialogHub;
  const Agent = () => node ? require('./agent.js') : root.Agent;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u064B-\u065F؟?!،,]/g, ' ').replace(/\.+$/, '').replace(/\s+/g, ' ').trim();
  const REL = 'پدر|مادر|برادر|خواهر|پسر|دختر|همسر|دوست|معلم|استاد|رئیس|همکار';
  const Q = /(^| )(کی|کیست|چیست|کجا|چه|چند|آیا|کدام|چرا|چطور)( |$)/;
  const KEY = 'aylm-meaning';
  let ram, mem, pending = null;
  const fresh = () => ({ facts: [], learned: [], log: [], hidden: [], frozen: false });
  function load() { if (mem) return mem; try { mem = JSON.parse(root.localStorage.getItem(KEY)); } catch {} return mem ||= ram || fresh(); }
  const save = () => { ram = mem; try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  const frame = (act, topic, details) => ({ act, topic, details });
  /* جمله ← قاب */
  function parse(raw) {
    const t = norm(raw); let m;
    if (/\./.test(t)) return frame('دیگر');
    if ((m = new RegExp(`^(?:اسم )?(${REL})م (\\S+) است$`).exec(t)) && !Q.test(t)) return frame('بگو', m[2], { r: m[1], of: 'من' });
    if ((m = new RegExp(`^(${REL}) (\\S+) (\\S+) است$`).exec(t)) && !Q.test(t)) return frame('بگو', m[3], { r: m[1], of: m[2] });
    if ((m = new RegExp(`^(\\S+) (${REL}) (\\S+) است$`).exec(t)) && !Q.test(t)) return frame('بگو', m[1], { r: m[2], of: m[3] });
    if ((m = /^(\S+) در (\S+) زندگی می کند$/.exec(t)) && !Q.test(t)) return frame('بگو', m[1], { r: 'خانه', of: m[2] });
    if ((m = /^(\S+) یک (\S+) است$/.exec(t) || /^هر (\S+) (?:نوعی )?(\S+) است$/.exec(t)) && !Q.test(t)) return frame('بگو', m[1], { r: 'نوع', of: m[2] });
    if ((m = new RegExp(`^(?:اسم )?(${REL})(م| \\S+) (?:کیست|کیه|چیست|چیه)$`).exec(t))) return frame('بپرس', m[2] === 'م' ? 'من' : m[2].trim(), { r: m[1] });
    if ((m = /^(\S+) کجا زندگی می کند$/.exec(t))) return frame('بپرس', m[1], { r: 'خانه' });
    if ((m = /^آیا (\S+) (?:یک )?(\S+) است$/.exec(t))) return frame('آیا', m[1], { kind: m[2] });
    if ((m = /^درباره (\S+) چه می دانی$/.exec(t))) return frame('مرور', m[1]);
    const n = (t.match(/\d+/g) || []).map(Number);
    if (n.length === 2) return frame('عدد', '', { n, t });
    return frame('دیگر');
  }
  const show = f => f.r === 'خانه' ? `${f.a} در ${f.b} زندگی می‌کند` : f.r === 'نوع' ? `${f.a} از نوع ${f.b} است` : `${f.a}، ${f.r} ${f.b} است`;
  /* واقعیت: a رابطه b */
  function tell(x) {
    const M = load(), { r, of } = x.details, home = r === 'خانه', f = { r, a: x.topic, b: of };
    const single = home || r === 'پدر' || r === 'مادر';
    const old = M.facts.find(g => g.r === r && (home ? g.a === f.a : single ? g.b === f.b : g.a === f.a && g.b === f.b));
    if (old) M.facts.splice(M.facts.indexOf(old), 1);
    M.facts.push(f); M.facts = M.facts.slice(-1000); save();
    return `فهمیدم: ${show(f)}.${old && show(old) !== show(f) ? `\n(قبلاً گفته بودی «${show(old)}»؛ با حرف تازه جایگزین شد.)` : ''}`;
  }
  const siblings = x => load().facts.filter(f => /برادر|خواهر/.test(f.r) && (f.a === x || f.b === x)).map(f => ({ who: f.a === x ? f.b : f.a, f }));
  function ask(x) {
    const F = load().facts, { r } = x.details, who = x.topic;
    if (r === 'خانه') { const f = F.find(g => g.r === r && g.a === who); return f && show(f); }
    const direct = F.filter(g => g.r === r && g.b === who);
    if (direct.length) return direct.map(show).join('\n');
    if (r === 'پدر' || r === 'مادر') for (const s of siblings(who)) { const g = F.find(h => h.r === r && h.b === s.who); if (g) return `احتمالاً **${g.a}**.\nچون ${show(s.f)} و ${show(g)} (اگر خواهر و برادر تنی باشند).`; }
    if (r === 'برادر' || r === 'خواهر') { const s = F.filter(g => g.r === r && g.a === who); if (s.length) return `درباره‌ی ${r} ${who} فقط می‌دانم: ${s.map(show).join('، ')}.`; }
    return null;
  }
  function isa(x) {
    const F = load().facts.filter(f => f.r === 'نوع'), goal = x.details.kind;
    const walk = (at, path, seen) => { for (const f of F.filter(f => f.a === at && !seen.has(f.b))) { const p = [...path, f]; if (f.b === goal) return p; seen.add(f.b); const d = walk(f.b, p, seen); if (d) return d; } };
    const p = walk(x.topic, [], new Set());
    if (p) return `بله.\nچون ${p.map(show).join(' و ')}.`;
    return F.some(f => f.a === x.topic) ? 'از آنچه گفته‌ای نتیجه نمی‌شود.' : null;
  }
  const OPS = [['جمع', (a, b) => a + b], ['تفریق', (a, b) => Math.abs(a - b)], ['ضرب', (a, b) => a * b], ['تقسیم', (a, b) => b ? a / b : NaN]];
  const shape = t => t.replace(/\d+/g, 'N');
  const solve = (i, n) => `**${fa(Math.round(OPS[i][1](...n) * 1000) / 1000)}** (${OPS[i][0]} ${fa(n[0])} و ${fa(n[1])})`;
  /* عددهای مبهم: یا از انتخاب قبلی، یا پرسیدن */
  function numbers(raw, { n, t }) {
    const known = load().learned.find(l => l.s === shape(t));
    if (known) return solve(known.op, n) + '\n(از انتخاب قبلی‌ات یاد گرفته‌ام.)';
    if (!/(^| )چند(ه| |$)/.test(t) || /درصد|توان|میانگین|معدل|ساعت|صفحه|فصل|سال |ضربدر|[-+*/×÷^=]/.test(t) || Agent()?.math(raw)) return null;
    pending = { s: shape(t), n };
    return `مطمئن نیستم با ${fa(n[0])} و ${fa(n[1])} چه کنم. عدد گزینه را بفرست:\n۱) جمع\n۲) تفریق\n۳) ضرب\n۴) تقسیم\n۵) هیچ‌کدام`;
  }
  /* ۴) صد پیام واقعی: هر پنجمی کنار گذاشته می‌شود و دیگر دیده نمی‌شود */
  function collect(raw) {
    const M = load();
    if (M.frozen) return '';
    M.log.push(raw.slice(0, 300));
    if (M.log.length < 100) { save(); return ''; }
    M.hidden = M.log.filter((_, i) => i % 5 === 4); M.log = M.log.filter((_, i) => i % 5 !== 4); M.frozen = true; save();
    return '\n\n📦 ۱۰۰ پیام واقعی جمع شد: ۸۰ تا برای تمرین، ۲۰ تا امتحان پنهان. بنویس «خروجی پیام‌ها».';
  }
  function handle(raw) {
    const t = norm(raw), M = load();
    if (/^خروجی پیام ?ها$/.test(t)) return `${fa(M.log.length + M.hidden.length)} پیام از ۱۰۰.\nفقط این‌ها را برای اصلاح بفرست${M.frozen ? ' (۲۰ پیام پنهان در آن نیست)' : ''}:\n\n\`\`\`\n${M.log.join('\n')}\n\`\`\``;
    if (/^پاک کن واقعیت ?ها$/.test(t)) { M.facts = []; M.learned = []; save(); return 'واقعیت‌ها و انتخاب‌ها پاک شد.'; }
    if (pending) {
      const p = pending, k = +t; pending = null;
      if (k >= 1 && k <= 4) { M.learned.push({ s: p.s, op: k - 1 }); M.learned = M.learned.slice(-500); save(); return solve(k - 1, p.n) + '\nیاد گرفتم.'; }
      if (k === 5) return 'باشد. جور دیگری بگو منظورت چیست.';
    }
    const x = parse(raw);
    return x.act === 'بگو' ? tell(x) : x.act === 'بپرس' ? ask(x) : x.act === 'آیا' ? isa(x)
      : x.act === 'مرور' ? M.facts.filter(f => f.a === x.topic || f.b === x.topic).map(show).join('\n') || null
      : x.act === 'عدد' && !/ترتیب|حالت|چید|انتخاب/.test(t) ? numbers(raw, x.details) : null;
  }
  const before = Hub.before;
  Hub.before = raw => {
    const command = /^(خروجی|پاک|تمرین|کارنامه|بخواب|دانش|گزارش|وضعیت|[0-9۰-۹]$|👍|👎)/u.test(norm(raw));
    const note = command ? '' : collect(raw), out = handle(raw);
    const r = out ? { reply: { text: out, src: 'معنا', steps: [`قاب: ${JSON.stringify(parse(raw).act)}`] } } : before(raw);
    return note && r.reply ? { ...r, reply: { ...r.reply, text: r.reply.text + note } } : r;
  };
  const api = { parse, handle, collect, reset: () => { mem = fresh(); pending = null; save(); } };
  if (node) module.exports = api; else root.Meaning = api;
})(typeof window !== 'undefined' ? window : globalThis);
