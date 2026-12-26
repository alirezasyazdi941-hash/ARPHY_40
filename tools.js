/* ثبت‌کننده‌ی مشترک ابزارها. قرارداد: { id, canHandle(q), run(q) → {value,text}|null, verify(value,q) → bool } */
(function (root) {
  const list = [];
  const norm = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').replace(/\s+/g, ' ').trim();
  const register = t => { if (!t.id || !t.canHandle || !t.run || !t.verify) throw Error('قرارداد ابزار ناقص است'); list.push(t); };
  async function handle(raw) {
    const q = norm(raw);
    for (const t of list) {
      try {
        if (!t.canHandle(q, raw)) continue;
        const r = await t.run(q, raw);
        if (r && t.verify(r.value, q)) return { text: r.text, src: r.src || 'ابزار', steps: ['ابزار: ' + t.id, 'راستی‌آزمایی شد'], confidence: r.confidence ?? 0.99, links: r.links };
      } catch (e) { console.warn('tool', t.id, e.message); }
    }
    return null;
  }
  /* حساب دقیق عدد صحیح با BigInt: + - * ^ و پرانتز */
  const expr = q => q.replace(/ضربدر|ضرب در|×/g, '*').replace(/به ?علاوه/g, '+').replace(/منهای|−/g, '-').replace(/به توان/g, '^')
    .replace(/(حاصل|حساب کن|چند می ?شود|چقدر می ?شود|چند است|چنده|برابر است با چند)|[=؟?٬,]/g, '').trim();
  function big(s, mod) {
    const k = s.replace(/ /g, '').match(/\d+|[-+*^()]/g) || []; let i = 0;
    const M = x => mod ? ((x % mod) + mod) % mod : x;
    const atom = () => { const t = k[i++]; if (t === '-') return M(-power()); if (t === '(') { const v = sum(); if (k[i++] !== ')') throw Error('پرانتز'); return v; } if (!/^\d+$/.test(t || '')) throw Error('عبارت'); return M(BigInt(t)); };
    const power = () => { const b = atom(); if (k[i] !== '^') return b; i++; const at = i, e = mod ? exact(at) : power();
      if (e < 0n || e > 5000n || String(b).length * Number(e) > 20000) throw Error('خیلی بزرگ'); let r = 1n, x = b, n = e; while (n) { if (n & 1n) r = M(r * x); x = M(x * x); n >>= 1n; } return r; };
    const exact = () => { const m = mod; mod = 0n; const v = power(); mod = m; return v; };
    const prod = () => { let v = power(); while (k[i] === '*') { i++; v = M(v * power()); } return v; };
    function sum() { let v = prod(); while (k[i] === '+' || k[i] === '-') v = M(k[i++] === '+' ? v + prod() : v - prod()); return v; }
    const v = sum(); if (i !== k.length) throw Error('عبارت'); return v;
  }
  register({
    id: 'حساب دقیق',
    canHandle: q => { const e = expr(q); return /^[\d\s()+\-*^]+$/.test(e) && /\d\s*\)*\s*[-+*^]/.test(e); },
    run: q => { const v = big(expr(q)); return { value: v, text: `جواب: **${v}**`, src: 'ریاضی' }; },
    /* بررسی مستقل: همان عبارت به پیمانه‌ی یک عدد اول */
    verify: (v, q) => { const p = 1000000007n; return ((v % p) + p) % p === big(expr(q), p); }
  });
  const UNITS = { طول: { 'کیلومتر': 1e6, 'متر': 1e3, 'سانتیمتر': 10, 'سانتی متر': 10, 'میلیمتر': 1, 'میلی متر': 1 }, جرم: { 'تن': 1e6, 'کیلوگرم': 1e3, 'کیلو': 1e3, 'گرم': 1 }, زمان: { 'روز': 86400, 'ساعت': 3600, 'دقیقه': 60, 'ثانیه': 1 } };
  const U = Object.values(UNITS).flatMap(Object.keys).sort((a, b) => b.length - a.length).join('|');
  const UR = new RegExp(`^(\\d+(?:[.٫]\\d+)?) (${U}) (?:چند|برابر چند) (${U})(?: است| می ?شود)? ?[؟?]?$`);
  const conv = q => { const m = UR.exec(q); if (!m) return null; const g = Object.values(UNITS).find(x => m[2] in x); return g && m[3] in g ? { n: +m[1].replace('٫', '.'), a: g[m[2]], b: g[m[3]], from: m[2], to: m[3] } : null; };
  register({
    id: 'تبدیل واحد', canHandle: q => !!conv(q),
    run: q => { const c = conv(q), v = +(c.n * c.a / c.b).toPrecision(12); return { value: v, text: `${c.n} ${c.from} = **${v}** ${c.to}`, src: 'ریاضی' }; },
    verify: (v, q) => { const c = conv(q); return Math.abs(v * c.b / c.a - c.n) <= 1e-9 * Math.max(1, c.n); }
  });
  const api = { register, handle, norm, list };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; root.Tools = api; } else root.Tools = api;
})(typeof window !== 'undefined' ? window : globalThis);
