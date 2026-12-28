/* خودکارسازی حافظه‌ی وضعیت:
   ۱) «ثبت خودکار روشن/خاموش» (پیش‌فرض خاموش): جمله‌ی خبریِ کاملاً فهمیده‌شده بدون «ثبت:» ثبت می‌شود.
   ۲) «خودآزمایی وضعیت»: سناریوها از روی قاعده‌ها ساخته و اجرا می‌شوند؛ به دفتر کاربر دست نمی‌زند. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const C = () => root.Composer || require('./composer.js');
  const S = () => root.StateLog || require('./statelog.js');
  const KEY = 'aylm.stateauto';
  let flag = false;
  const on = () => { try { return root.localStorage.getItem(KEY) === '1'; } catch { return flag; } };
  const set = v => { flag = v; try { root.localStorage.setItem(KEY, v ? '1' : '0'); } catch {} };

  /* کنشِ برطرف‌کننده‌ی هر حالت: [مفعول، گذشته، منفی، آینده] */
  const ACTS = { تشنه: ['آب ', 'خورد', 'نخورد', 'خواهد خورد'], گرسنه: ['نان ', 'خورد', 'نخورد', 'خواهد خورد'], خسته: ['', 'خوابید', 'نخوابید', 'خواهد خوابید'], کثیف: ['', 'شست', 'نشست', 'خواهد شست'], بیمار: ['دارو ', 'خورد', 'نخورد', 'خواهد خورد'] };

  function scenarios() {
    const list = [];
    for (const [state, [obj, past, not, future]] of Object.entries(ACTS)) for (const who of ['علی', 'سارا', 'امیر']) {
      const start = `${who} ${state} است`, after = C().NEEDS[state][3];
      const add = (name, rest, stays) => list.push({ name: `${state}/${who}/${name}`, text: `${start}، ${rest}`, who, state, stays });
      add('کنش', `${who} ${obj}${past}`, false);
      add('کننده‌ی محذوف', `${obj}${past}`, false);
      add('نفی', `${who} ${obj}${not}`, true);
      add('آینده', `${who} ${obj}${future}`, true);
      add('تردید', `${who} شاید ${obj}${past}`, true);
      add('پرسش', `${who} ${obj}${past}؟`, true);
      add('دیگر نیست', `${who} دیگر ${state} نیست`, false);
      add('فرد دیگر', `${who === 'علی' ? 'رضا' : 'علی'} ${obj}${past}`, true);
      if (C().AFTERS[after]) add('متضاد', `${who} ${after} است`, false);
    }
    return list;
  }

  function selfCheck() {
    const failed = [], all = scenarios();
    for (const t of all) {
      const log = C().readClauses(t.text).filter(c => c.step).map(c => ({ at: 0, source: c.source, text: c.body, step: c.step }));
      if (S().statesOf(t.who, log).active.has(t.state) !== t.stays) failed.push(t.name);
    }
    return { total: all.length, failed };
  }

  function handle(raw, now = Date.now()) {
    const text = String(raw).replace(/ي/g, 'ی').replace(/ك/g, 'ک').trim();
    const out = t => ({ text: t, src: 'حافظه وضعیت', steps: ['خودکارسازی حافظه‌ی وضعیت'] });
    let m;
    if ((m = /^ثبت خودکار (روشن|خاموش)$/.exec(text))) {
      set(m[1] === 'روشن');
      return out(on() ? 'ثبت خودکار روشن شد. جمله‌هایی مثل «علی دوید» را خودم ثبت می‌کنم؛ با «ثبت حذف آخر» برگردان.' : 'ثبت خودکار خاموش شد.');
    }
    if (text === 'خودآزمایی وضعیت') {
      const r = selfCheck();
      return out(`${r.total - r.failed.length} از ${r.total} سناریوی خودساخته درست بود.${r.failed.length ? '\nنادرست:\n' + r.failed.slice(0, 10).join('\n') : ''}\nاین فقط سازگاری قاعده‌ها را می‌سنجد، نه فهم جمله‌های آزاد.`);
    }
    if (!on() || /[؟?:：+]/.test(text) || text.length > 200) return null;
    const clauses = C().readClauses(text);
    /* فقط وقتی همه‌ی بندها فهمیده شوند و دست‌کم یکی به حالت‌ها ربط داشته باشد */
    const relevant = s => s.state || ['خوردن', 'نوشیدن', 'خوابیدن', 'نشستن', 'دویدن', 'ورزیدن', 'شستن'].includes(s.verb);
    if (!clauses.length || !clauses.every(c => c.step) || !clauses.some(c => relevant(c.step))) return null;
    const r = S().record(text, now);
    return out('ثبت خودکار: ' + r.ok.join('، '));
  }
  const api = { handle, selfCheck };
  if (node) module.exports = api; else root.StateAuto = api;
})(typeof window !== 'undefined' ? window : globalThis);
