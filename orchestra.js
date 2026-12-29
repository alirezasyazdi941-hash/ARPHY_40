/* ارکستر ایجنت‌ها: هر ایجنت = نمونه‌جمله + ابزار. شباهت = کسینوسِ واژه و سه‌حرفی (tf-idf) پس از یکی‌کردن هم‌معنی‌ها.
   این «شباهت معنایی» تقریبی است، نه فهم معنا. اگر مطمئن نباشد یا ابزار جواب ندهد، مسیر قبلی برنامه ادامه می‌دهد. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const norm = s => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u064B-\u065F]/g, ' ').replace(/[؟?!.،,«»:]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const SYN = [[/هم ?معنی|هم معنا|مشابه معنایی/g, 'مترادف'], [/برعکس|مخالف|ضد/g, 'متضاد'], [/چی میشه|چی می شه|چه می شود/g, 'چیست'], [/کدوم/g, 'کدام'], [/چیه/g, 'چیست'], [/کیه/g, 'کیست'], [/برگردان|ترجمه اش|ترجمه کن/g, 'ترجمه'], [/چکیده|کوتاهش|جمع بندی/g, 'خلاصه'], [/حاصل|مجموع|جمعش/g, 'حساب'], [/اسکریپت|کدی|برنامه ای/g, 'کد']];
  const canon = s => SYN.reduce((t, [re, w]) => t.replace(re, w), norm(s)).replace(/[0-9۰-۹]+/g, 'عدد');
  const feats = s => canon(s).split(' ').flatMap(w => { const p = `^${w}$`, g = [w, w]; for (let i = 0; i + 3 <= p.length; i++) g.push(p.slice(i, i + 3)); return g; });
  const after = (t, re) => norm(t).replace(re, ' ').replace(/\s+/g, ' ').trim();
  const AGENTS = {
    'ریاضی': { ex: 'عدد ضربدر عدد|عدد بعلاوه عدد چند می شود|حساب عدد و عدد|عدد تقسیم بر عدد|از عدد تا عدد تا خوردم چند ماند|هر جعبه عدد تا دارد چند تا می شود|عدد درصد عدد را حساب کن',
      run: q => root.Agent?.math(q) || root.Hub?.dispatch(q) || root.AYLM?.tryMath?.(q) },
    'زبان': { ex: 'مترادف شاد چیست|متضاد بزرگ چیست|معنی واژه رخسار|یک کلمه مترادف برای زیبا بگو|املای درست سپاسگزار|نقش دستوری این جمله|دستور زبان این جمله را بگو',
      run: q => { const m = /(مترادف|متضاد|معنی)/.exec(canon(q)); if (!m) return root.FaGrammar?.solve(q); const w = after(SYN.reduce((t, [re, x]) => t.replace(re, x), norm(q)), /(?<=^| )(مترادف|متضاد|معنی|واژه|کلمه|یک|برای|بگو|چیست|بده|را)(?= |$)/g); return w ? { rewrite: `${m[1]} ${w}` } : null; } },
    'دانش': { ex: 'پایتخت فرانسه کجاست|کوه دماوند کجاست|ابن سینا کیست|سعدی شیرازی کیست|فتوسنتز چیست|درباره کوروش بگو|بلندترین کوه دنیا کدام است|جمعیت ژاپن چقدر است',
      run: async q => { if (!root.Agent?.topic(q)) return null; const r = await root.Agent.improve(q, { src: 'نمی‌دانم', text: '' }); return r.src === 'ایجنت دانش' ? r : null; } },
    'خلاصه و سند': { ex: 'این فایل را خلاصه کن|خلاصه متن|از فایل بگو|نکات اصلی جزوه|موضوع این فایل چیست|در متن درباره عدد چه گفته',
      run: q => root.Reader?.handle(/خلاصه/.test(canon(q)) ? 'خلاصه فایل' : q) },
    'حافظه': { ex: 'اسم برادرم علی است|علی برادر سارا است|پدر سارا کیست|برادرم کیست|علی کجا زندگی می کند',
      run: q => { const t = root.Meaning?.handle(q); return t && { text: t }; } }
  };
  let model;
  function build() {
    const docs = Object.entries(AGENTS).flatMap(([a, v]) => v.ex.split('|').map(e => ({ a, f: feats(e) })));
    const df = new Map(); for (const d of docs) new Set(d.f).forEach(f => df.set(f, (df.get(f) || 0) + 1));
    const vec = f => { const v = new Map(); for (const x of f) if (df.has(x)) v.set(x, (v.get(x) || 0) + Math.log(1 + docs.length / df.get(x))); const n = Math.hypot(...v.values()) || 1; for (const [k, w] of v) v.set(k, w / n); return v; };
    return { vec, docs: docs.map(d => ({ a: d.a, v: vec(d.f) })) };
  }
  function route(q) {
    model ||= build();
    const v = model.vec(feats(q)), best = {};
    for (const d of model.docs) { let s = 0; for (const [k, w] of v) s += w * (d.v.get(k) || 0); if (s > (best[d.a] || 0)) best[d.a] = s; }
    const [a, b] = Object.entries(best).sort((x, y) => y[1] - x[1]);
    return a && a[1] >= .28 && a[1] - (b?.[1] || 0) >= .04 ? { agent: a[0], score: a[1] } : null;
  }
  async function handle(q) {
    if (q.length > 160 || /\n/.test(q) || /^(وب|دستور|ویرایش|توکن|پاراگراف)\s*:/.test(q)) return null;
    const r = route(q); if (!r) return null;
    let out = null; try { out = await AGENTS[r.agent].run(q); } catch {}
    if (out?.rewrite) return out;
    if (!out?.text || out.unknown || out.src === 'نمی‌دانم') return null;
    return { ...out, src: 'ایجنت ' + r.agent, steps: [...(out.steps || []), `مسیریابی: ${r.agent} (شباهت ${Math.round(r.score * 100)}٪)`] };
  }
  const api = { route, handle, AGENTS };
  if (node) module.exports = api; else root.Orchestra = api;
})(typeof window !== 'undefined' ? window : globalThis);
