/* یییا، دستیار اینترنت: ویکی‌پدیای فارسی و انگلیسی + Crossref ← رتبه‌بندی ← نقل جمله با منبع.
   دستورها: «یییا: پرسش» یا «تحقیق: پرسش». متن اینترنت فقط «داده» است و اجرا نمی‌شود. */
(function (root) {
  const STOP = new Set('و در به از که را با این آن است هست برای یا تا هم بر می ها های یک شود شده چیست چیه کیست کجاست چقدر چند چگونه چطور چرا آیا درباره توضیح بده بگو لطفا the a an of in on to and or is are was for with by as at be how what who why'.split(' '));
  const norm = s => String(s).toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\u200c/g, ' ');
  const words = s => (norm(s).match(/[\p{L}\p{N}]+/gu) || []).filter(w => !STOP.has(w));

  function bm25(query, texts) {
    const docs = texts.map(words), avg = docs.reduce((n, d) => n + d.length, 0) / (docs.length || 1) || 1;
    const terms = [...new Set(words(query))];
    const sets = docs.map(d => new Set(d));
    const idf = terms.map(t => { const n = sets.filter(s => s.has(t)).length; return Math.log(1 + (docs.length - n + .5) / (n + .5)); });
    return docs.map(d => terms.reduce((score, t, i) => {
      const f = d.filter(w => w === t).length;
      return f ? score + idf[i] * f * 2.5 / (f + 1.5 * (.25 + .75 * d.length / avg)) : score;
    }, 0));
  }

  /* جمله‌هایی که دست‌کم نیمی از کلیدواژه‌ها را (همراه عنوان) دارند */
  function evidence(topic, docs, limit = 3) {
    const keys = [...new Set(words(topic))], need = Math.ceil(keys.length / 2);
    const all = docs.flatMap(d => d.text.split(/(?<=[.!؟?])\s+|\n+/).map(s => s.trim())
      .filter(s => s.length > 30 && s.length < 400).map(sentence => ({ sentence, doc: d })));
    const hits = all.filter(x => { const have = new Set(words(x.doc.name + ' ' + x.sentence)); return need && keys.filter(k => have.has(k)).length >= need; });
    const scores = bm25(topic, hits.map(x => x.doc.name + ' ' + x.sentence)), seen = new Set();
    return hits.map((x, i) => [scores[i], x]).sort((a, b) => b[0] - a[0]).map(p => p[1])
      .filter(x => !seen.has(norm(x.sentence)) && seen.add(norm(x.sentence))).slice(0, limit);
  }

  async function wiki(get, lang, topic) {
    const api = `https://${lang}.wikipedia.org/w/api.php?origin=*&format=json&action=query&`;
    const data = await get(api + new URLSearchParams({ generator: 'search', gsrsearch: topic, gsrlimit: 5, prop: 'extracts|info', exintro: 1, explaintext: 1, exlimit: 'max', inprop: 'url' }), 'json');
    const docs = Object.values(data.query?.pages || {}).sort((a, b) => a.index - b.index)
      .filter(p => p.extract).map(p => ({ name: p.title, url: p.fullurl, text: p.extract }));
    if (docs[0]) try {   // متن کامل‌تر نخستین مقاله
      const full = await get(api + new URLSearchParams({ prop: 'extracts', explaintext: 1, titles: docs[0].name }), 'json');
      const text = Object.values(full.query?.pages || {})[0]?.extract;
      if (text) docs[0].text = text.replace(/^=+.*=+$/gm, '').slice(0, 20000);
    } catch { /* همان خلاصه */ }
    return docs;
  }

  async function papers(get, topic) {
    const data = await get('https://api.crossref.org/works?' + new URLSearchParams({ query: topic, rows: 5, select: 'title,URL,issued' }), 'json');
    return (data.message?.items || []).map(w => ({
      title: String(w.title?.[0] || '').replace(/<[^>]*>/g, ''), url: w.URL, year: w.issued?.['date-parts']?.[0]?.[0]
    })).filter(p => p.title && /^https?:\/\//.test(p.url));
  }

  async function research(topic, get) {
    const fa = /[\u0600-\u06FF]/.test(topic);
    const jobs = [['ویکی‌پدیای فارسی', fa ? wiki(get, 'fa', topic) : Promise.resolve([])], ['ویکی‌پدیای انگلیسی', wiki(get, 'en', topic)], ['Crossref', papers(get, topic)]];
    const settled = await Promise.allSettled(jobs.map(j => j[1]));
    const failed = jobs.filter((_, i) => settled[i].status === 'rejected').map(j => j[0]);
    const [faDocs, enDocs, found] = settled.map(s => s.status === 'fulfilled' ? s.value : []);
    if (!faDocs.length && !enDocs.length && !found.length) {
      if (failed.length) throw Error('ارتباط با منابع برقرار نشد (' + failed.join('، ') + ')');
      return { text: 'نمی‌دانم: در هیچ منبعی نتیجه‌ای پیدا نشد.', docs: [], links: [], failed };
    }
    const docs = [...faDocs, ...enDocs], best = evidence(topic, docs);
    // مقالهٔ نامربوط نشان داده نمی‌شود: عنوان باید دست‌کم نیمی از کلیدواژه‌ها را داشته باشد
    const keys = [...new Set(words(topic))];
    const related = found.filter(p => { const t = new Set(words(p.title)); return keys.length && keys.filter(k => t.has(k)).length >= Math.ceil(keys.length / 2); }).slice(0, 3);
    const quote = best.map((x, i) => `«${x.sentence}» [${i + 1}] ${x.doc.name}`).join('\n\n');
    const list = related.map(p => `• ${p.title}${p.year ? ` (${p.year})` : ''}`).join('\n');
    const text = [quote || 'نمی‌دانم: جملهٔ مرتبطی در منابع پیدا نشد.', list && 'مقاله‌های مرتبط (فقط عنوان، خوانده نشده‌اند):\n' + list].filter(Boolean).join('\n\n');
    const links = [...new Map([...best.map(x => [x.doc.url, x.doc.name]), ...related.map(p => [p.url, p.title])]).entries()].map(([url, title]) => ({ url, title }));
    return { text, docs: best.length ? [...new Set(best.map(x => x.doc))] : [], links, failed };
  }

  const api = { research, evidence };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.YIIA = api;
})(typeof window !== 'undefined' ? window : globalThis);
