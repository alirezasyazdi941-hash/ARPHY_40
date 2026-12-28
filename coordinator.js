/* هماهنگ‌کننده: پیام چندکاره را می‌شکند، هر کار را به ترتیب اجرا می‌کند، کدِ ساخته‌شده را راستی‌آزمایی می‌کند،
   خروجی یک کار را به کار بعدی می‌دهد و وضعیت هر کار را صادقانه گزارش می‌کند. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const need = (g, f) => root[g] || (node ? require('./' + f + '.js') : null);
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const MAX = 8;

  /** null یعنی پیام تک‌کاره است و مسیر معمول کافی است */
  function plan(q) {
    const t = String(q || '');
    if (t.length > 2000 || /```|^\s*(رفع|بررسی|فیکس|دیباگ|debug|fix|پاراگراف|متن\s*:|یاد|به ?خاطر|ابزار|ترجمه|تحلیل|فهم|پروژه)|\nاگر |^\s*اگر /.test(t)) return null;
    const list = need('Understand', 'understand').tasks(t);
    return list.length > 1 ? { tasks: list.slice(0, MAX), dropped: list.slice(MAX) } : null;
  }

  /** کاری که به خروجی کار قبل ارجاع دارد («تحلیلش کن») */
  function followUp(part, previousArt) {
    if (!previousArt || !/(تحلیل|بررسی|تست|آزمایش)(ش| ?(کد|آن|اون)( را| رو)?)? ?(کن)/.test(part)) return null;
    const A = need('CodeAgent', 'code-agent');
    const files = previousArt.files || [{ name: 'code.' + previousArt.lang, lang: previousArt.lang, code: previousArt.code }];
    return { text: A.summary(A.inspect(files)), src: 'کدنویسی', steps: ['هماهنگ‌کننده: تحلیل خروجی کار قبل'] };
  }

  /* راستی‌آزمایی مستقل خروجی کد */
  function verify(reply) {
    const art = reply?.art;
    if (!art) return null;
    const files = art.files || [{ name: 'code.' + art.lang, lang: art.lang, code: art.code }];
    const checkable = files.filter(f => ['html', 'css', 'js'].includes(f.lang));
    if (!checkable.length) return { ok: null, note: 'این زبان را راستی‌آزمایی نمی‌کنم' };
    const res = need('CodeAgent', 'code-agent').inspect(checkable);
    return res.errors ? { ok: false, note: `${fa(res.errors)} خطای ساختاری` } : { ok: true, note: 'نحو درست' };
  }

  /* چند خروجی کد در یک کنواس؛ با چند پروژه هر کدام پوشه‌ی خودش */
  function mergeArts(replies) {
    const arts = replies.map((r, i) => r?.art && { i, art: r.art }).filter(Boolean);
    if (arts.length < 2) return arts[0]?.art || null;
    const files = arts.flatMap(({ i, art }) => (art.files || [{ name: 'code.' + art.lang, lang: art.lang, code: art.code }]).map(f => ({ ...f, name: `task${i + 1}/${f.name}` })));
    return { title: 'خروجی همه‌ی کارها', lang: files[0].lang, files };
  }

  function report(plan, replies) {
    const rows = plan.tasks.map((task, i) => {
      const r = replies[i], v = verify(r);
      const failed = !r || r.unknown || r.src === 'نمی‌دانم' || r.src === 'خطا' || v?.ok === false;
      return { task, r, failed, note: v?.note };
    });
    const done = rows.filter(x => !x.failed).length;
    const head = `**هماهنگ‌کننده:** ${fa(done)} از ${fa(rows.length)} کار انجام شد\n` +
      rows.map((x, i) => `${x.failed ? '✗' : '✓'} ${fa(i + 1)}. ${x.task}${x.note ? ` (${x.note})` : ''}`).join('\n');
    const body = rows.map((x, i) => `**کار ${fa(i + 1)}**\n${x.r?.text || 'جوابی نداشتم.'}`).join('\n\n');
    const left = plan.dropped.length ? `\n\nاجرا نشد (بیش از ${fa(MAX)} کار): ${plan.dropped.join('؛ ')}` : '';
    return {
      text: head + '\n\n' + body + left, src: 'هماهنگ‌کننده',
      confidence: Math.min(...rows.map(x => x.failed ? 0.3 : x.r.confidence ?? 0.7)),
      steps: [`تقسیم به ${fa(rows.length)} کار`, ...rows.flatMap((x, i) => (x.r?.steps || []).map(s => `${fa(i + 1)}: ${s}`))],
      links: rows.flatMap(x => x.r?.links || [])
    };
  }

  const api = { plan, followUp, verify, mergeArts, report };
  if (node) module.exports = api; else root.Coordinator = api;
})(typeof window !== 'undefined' ? window : globalThis);
