/* ایجنت فهم عمومی (قاعده‌محور): «فهم: متن» نوع پیام، کارها، قیدها، داده‌ها و ابهام را جدا می‌کند.
   معنا را «درک» نمی‌کند؛ فقط نشانه‌های صریح متن را گزارش می‌دهد. هماهنگ‌کننده هم از آن استفاده می‌کند. */
(function (root) {
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const norm = s => String(s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[ \t]+/g, ' ').trim();
  const DO = '(?:بساز|بنویس|طراحی کن|درست کن|حساب کن|حل کن|ترجمه کن|خلاصه کن|بررسی کن|تحلیل کن|رفع کن|توضیح بده|بگو|بده|پیدا کن|جستجو کن|مقایسه کن)(?:ید)?';
  const HAS_DO = new RegExp(DO + '(?![\\u0621-\\u06CC])');

  /* شکستن پیام به کارها: سطرهای شماره‌دار، «؛»، «سپس»، «و بعد»، یا «و» پس از فعل امر */
  function tasks(text) {
    const t = norm(text);
    const listed = t.split('\n').map(l => /^\s*(?:[0-9۰-۹]+\s*[.)\-]|[•*])\s*(.+)$/.exec(l)?.[1]).filter(Boolean);
    if (listed.length > 1 && listed.filter(x => HAS_DO.test(x)).length > 1) return listed;
    if (t.includes('\n')) return [t];
    const cut = new RegExp(`\\s*(?:؛|(?<=\\s)سپس(?=\\s)|(?<=\\s)(?:و )?بعدش?(?=\\s)|(?<=\\s)و بعدش?(?=\\s)|(?<=\\s)و همچنین(?=\\s)|(?<=${DO}) و(?=\\s))\\s*`);
    return t.split(cut).map(x => x.replace(/\s*و$/, '').trim()).filter(x => x.length > 1);
  }
  function kind(t) {
    if (/[؟?]\s*$|^(آیا|چرا|چگونه|چطور|چه |چند|کدام|کی )|چیست|چیه|کیست|کجاست/.test(t)) return 'پرسش';
    if (HAS_DO.test(t) || /می\s?خوا(م|هم)|لازم دارم/.test(t.replace(/\u200c/g, ' '))) return 'درخواست';
    if (/خسته|نگران|استرس|ناراحت|خوشحال|عصبانی|کلافه|می‌?ترسم/.test(t)) return 'بیان احساس';
    if (/^(سلام|درود|ممنون|مرسی|خداحافظ)/.test(t)) return 'احوال‌پرسی';
    return 'خبر';
  }
  const all = (t, re) => [...t.matchAll(re)].map(m => (m[1] || m[0]).trim());
  function analyze(text) {
    const t = norm(text), list = tasks(t);
    const data = {
      نشانی: all(t, /https?:\/\/[^\s]+/g),
      ایمیل: all(t, /[\w.+-]+@[\w-]+\.[\w.]+/g),
      تاریخ: all(t, /[0-9۰-۹]{4}[\/\-][0-9۰-۹]{1,2}[\/\-][0-9۰-۹]{1,2}/g),
      عدد: all(t.replace(/https?:\/\/\S+|[0-9۰-۹]{4}[\/\-][0-9۰-۹]{1,2}[\/\-][0-9۰-۹]{1,2}|^\s*[0-9۰-۹]+[.)]/gm, ''), /[0-9۰-۹]+(?:[.٫][0-9۰-۹]+)?/g)
    };
    const limits = all(t, /(?:بدون|حداکثر|حداقل|فقط|به جز|باید|نباید)(?:\s+(?!(?:یک|یه)(?![\u0621-\u06CC]))[^\s،,.؛]+){1,3}/g);
    const topics = [...new Set(t.replace(/https?:\/\/\S+/g, '').split(/[^\u0621-\u06CC\u200ca-zA-Z]+/).filter(w => w.length > 2 && !STOP.has(w) && !HAS_DO.test(w)))].slice(0, 8);
    let ask = null;
    if (/^(یه |یک )?(چیزی|این|اینو|همونو|کاری) /.test(t) && HAS_DO.test(t)) ask = 'دقیقاً چه چیزی را می‌خواهی؟';
    else if (/^(یه |یک )?(سایت|برنامه|پروژه|اپ) (بساز|بنویس|می ?خوام)\.?$/.test(t)) ask = 'موضوعش چیست و چه بخش‌هایی لازم دارد؟';
    return { kinds: list.map(kind), tasks: list, data, limits, topics, ask };
  }
  const STOP = new Set('این آن است هست باشد برای که را با از به در یک های ها هم اگر ولی اما تا بر شود می کند کنم کنید لطفا سپس بعد همچنین من تو ما بده بگو کن چیست چیه فقط باید نباید بدون حداکثر حداقل'.split(' '));

  function handle(raw) {
    const m = /^\s*(?:فهم|تحلیل پیام)\s*[:：]\s*([\s\S]+)$/.exec(raw);
    if (!m) return null;
    const a = analyze(m[1]);
    const data = Object.entries(a.data).filter(([, v]) => v.length).map(([k, v]) => `${k}: ${v.join('، ')}`);
    const text = [
      `**کارها (${fa(a.tasks.length)}):**\n` + a.tasks.map((x, i) => `${fa(i + 1)}. [${a.kinds[i]}] ${x}`).join('\n'),
      a.limits.length ? '**قیدها:** ' + a.limits.join(' | ') : '',
      data.length ? '**داده‌ها:**\n' + data.join('\n') : '',
      a.topics.length ? '**واژه‌های محوری:** ' + a.topics.join('، ') : '',
      a.ask ? '**مبهم است:** ' + a.ask : ''
    ].filter(Boolean).join('\n\n');
    return { text, src: 'فهم عمومی', steps: ['تحلیل قاعده‌محور نشانه‌های صریح متن'] };
  }
  const api = { analyze, tasks, kind, handle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Understand = api;
})(typeof window !== 'undefined' ? window : globalThis);
