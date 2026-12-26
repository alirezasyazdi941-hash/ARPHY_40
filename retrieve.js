/* «جست‌وجو: …» ← ویکی‌پدیا و ویکی‌کتاب (بی‌کلید) ← BM25 ← جمله‌ی شاهد ← کش یک‌روزه */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const T = node ? require('./tools.js') : root.Tools, S = node ? require('./bm25.js') : root.FaSearch;
  const SITES = ['fa.wikipedia.org', 'fa.wikibooks.org'], KEY = 'aylm.search', CMD = /^(?:جست ?و ?جو|جستجو) ?: ?(.{2,200})$/;
  const STOP = new Set('و در به از که را است آن این با برای چیست کیست کجاست چه یک'.split(' '));
  const tok = s => T.norm(s).split(/[^\p{L}\p{N}]+/u).filter(w => w && !STOP.has(w));
  function best(q, docs) {
    const sents = docs.flatMap(d => d.text.split(/(?<=[.!؟\n])\s+/).filter(s => s.trim().length > 10).map(s => ({ ...d, s: s.trim() })));
    const want = [...new Set(tok(q))]; if (!sents.length || !want.length) return null;
    const sc = new S.BM25(sents, d => tok(typeof d === 'string' ? d : d.title + ' ' + d.s)).scores(q);
    const i = sents.map((_, j) => j).sort((a, b) => sc[b] - sc[a])[0], have = new Set(tok(sents[i].title + ' ' + sents[i].s));
    const cover = want.filter(w => have.has(w)).length / want.length;
    return sc[i] > 0 && cover >= 0.6 ? { ...sents[i], cover } : null;
  }
  async function get(site, q) {
    const u = `https://${site}/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=3&gsrsearch=${encodeURIComponent(q)}&prop=extracts&exintro=1&explaintext=1&exlimit=3`;
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    try {
      const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Error('HTTP ' + r.status);
      return Object.values((await r.json()).query?.pages || {}).map(p => ({ title: p.title, text: p.extract || '', url: `https://${site}/wiki/${encodeURIComponent(p.title)}` }));
    } finally { clearTimeout(t); }
  }
  T.register({
    id: 'جست‌وجوی شاهددار', canHandle: q => CMD.test(q),
    run: async q => {
      const term = CMD.exec(q)[1]; let cache = {};
      try { cache = JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch {}
      const hit = cache[term]; if (hit && Date.now() - hit.at < 864e5) return hit.r;
      const res = await Promise.allSettled(SITES.map(s => get(s, term)));
      const docs = res.flatMap(x => x.value || []), b = best(term, docs);
      if (!docs.length && res.every(x => x.status === 'rejected')) return { value: null, text: 'به منابع وصل نشدم؛ اینترنت را بررسی کن.', src: 'خطا', confidence: 0 };
      if (!b) return { value: null, text: 'شاهد کافی در ویکی‌پدیا و ویکی‌کتاب پیدا نکردم؛ نمی‌دانم.', src: 'نمی‌دانم', confidence: 0 };
      const r = { value: b.s, text: `شاهد از «${b.title}»:\n«${b.s}»\n${b.url}`, src: 'اینترنت', confidence: +(0.5 + 0.4 * b.cover).toFixed(2) };
      try { root.localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries({ ...cache, [term]: { r, at: Date.now() } }).slice(-30)))); } catch {}
      return r;
    },
    verify: () => true
  });
  if (node) module.exports = { best };
})(typeof window !== 'undefined' ? window : globalThis);
