/* حافظه‌ی وضعیت: «ثبت: …» رویداد یا حالت را با زمان و گوینده نگه می‌دارد.
   وضعیت ذخیره نمی‌شود؛ هر بار از روی دفتر رویدادها دوباره استنتاج می‌شود. گفته، تأیید نیست. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const C = () => root.Composer || require('./composer.js');
  const KEY = 'aylm.statelog', MAX = 300, STALE = 6 * 36e5;
  let mem = [];
  const load = () => { try { return JSON.parse(root.localStorage.getItem(KEY)) || []; } catch { return mem; } };
  const save = l => { mem = l.slice(-MAX); try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  const norm = s => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[ \t]+/g, ' ').trim();
  const when = at => new Date(at).toLocaleString('fa-IR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const by = e => e.source ? `به گفته‌ی ${e.source}` : 'ثبتِ تو';

  function record(text, now = Date.now()) {
    const log = load(), ok = [], bad = [];
    for (const { part, body, source, step } of C().readClauses(text, new Set(log.map(e => e.step.who)))) {
      if (!step) { bad.push(part); continue; }
      log.push({ at: now, source, text: step.elided ? `${step.who} ${body}` : body, step });
      ok.push(part);
    }
    save(log);
    return { ok, bad };
  }

  /** وضعیت‌های کنونی یک نفر، هر کدام با رویدادی که آن را ساخته یا برطرف کرده */
  function statesOf(who, log = load()) {
    const active = new Map(), resolved = new Map();
    for (const e of log.filter(e => e.step.who === who)) {
      const { added, removed } = C().apply(new Set(active.keys()), e.step);
      for (const { state, after } of removed) { active.delete(state); resolved.set(state, { e, after }); }
      for (const state of added) { active.set(state, e); resolved.delete(state); }
    }
    return { active, resolved };
  }

  const line = e => `«${e.text}» (${by(e)}، ${when(e.at)})`;
  function describe(who, now) {
    const { active, resolved } = statesOf(who);
    const rows = [...active].map(([s, e]) => `• ${s} (${e.step.state ? 'گفته‌شده' : 'استنتاج'}) از ${line(e)}${now - e.at > STALE ? '، قدیمی است و شاید عوض شده' : ''}`)
      .concat([...resolved].map(([s, r]) => `• ${s} برطرف شده، احتمالاً ${r.after}، با ${line(r.e)}`));
    return `**وضعیت ${who}**\n` + (rows.join('\n') || 'حالتی از ثبت‌ها به دست نمی‌آید.');
  }

  function handle(raw, now = Date.now()) {
    const text = norm(raw), out = t => ({ text: t, src: 'حافظه وضعیت', steps: ['خواندن دفتر رویدادها', 'استنتاج دوباره‌ی حالت‌ها'] });
    let m;
    if ((m = /^ثبت\s*[:：]\s*([\s\S]+)$/.exec(String(raw).trim()))) {
      const r = record(m[1], now);
      return out([r.ok.length ? 'ثبت شد: ' + r.ok.join('، ') : '', r.bad.length ? 'نفهمیدم و ثبت نکردم: ' + r.bad.join('، ') : ''].filter(Boolean).join('\n'));
    }
    if (/^ثبت (?:پاک کن|خالی کن)$/.test(text)) { save([]); return out('دفتر رویدادها خالی شد.'); }
    if (/^ثبت (?:حذف آخر|آخری را حذف کن)$/.test(text)) {
      const l = load(), e = l.pop();
      if (!e) return out('دفتر رویدادها خالی است.');
      save(l); return out(`حذف شد: ${line(e)}`);
    }
    const log = load();
    if (!log.length) return null;
    const has = who => log.some(e => e.step.who === who);
    if ((m = /^(وضعیت|تاریخچه)(?:‌ی| ی)? (\S+?)[؟?]?$/.exec(text)) && has(m[2])) {
      return out(m[1] === 'وضعیت' ? describe(m[2], now) : `**تاریخچه‌ی ${m[2]}**\n` + log.filter(e => e.step.who === m[2]).slice(-20).map(e => '• ' + line(e)).join('\n'));
    }
    /* «الان علی تشنه است؟» */
    if ((m = /^(?:آیا )?(?:الان |حالا )?(\S+?) (?:الان |هنوز )?(\S+) (?:است|هست)[؟?]$/.exec(text)) && has(m[1]) && (C().NEEDS[m[2]] || C().AFTERS[m[2]])) {
      const [, who, asked] = m, state = C().AFTERS[asked] || asked, { active, resolved } = statesOf(who), e = active.get(state), r = resolved.get(state);
      if (C().AFTERS[asked]) {
        if (r) return out(`احتمالاً بله؛ از ${line(r.e)}.`);
        if (e) return out(`احتمالاً نه؛ ${line(e)}.`);
        return out(`نمی‌دانم؛ در ثبت‌ها چیزی درباره‌ی «${asked}» بودن ${who} نیست.`);
      }
      if (e) return out(`احتمالاً بله. ${e.step.state ? 'گفته شده' : 'از این نتیجه گرفتم'}: ${line(e)}.${now - e.at > STALE ? ' این قدیمی است و شاید عوض شده باشد.' : ''}`);
      if (r) return out(`احتمالاً نه؛ با ${line(r.e)} برطرف شده است.`);
      return out(`نمی‌دانم؛ در ثبت‌ها چیزی درباره‌ی «${state}» بودن ${who} نیست.`);
    }
    /* «آیا علی آب خورده است؟» : فقط آنچه ثبت شده */
    if ((m = /^(?:آیا )?(\S+) (?:(\S+) )?(\S+)ه است[؟?]$/.exec(text)) && has(m[1])) {
      const [, who, object, past] = m, verb = past + 'ن';
      const found = log.filter(e => e.step.who === who && (e.step.verb === verb && (!object || e.step.object === object) || object && e.step.verb === `${object} ${verb}`)).at(-1);
      if (found?.step.neg) return out(`ثبت شده که رخ نداده: ${line(found)}. این یک گزارش است، نه تأیید مشاهده‌ای.`);
      return out(found ? `ثبت شده: ${line(found)}. این یک گزارش است، نه تأیید مشاهده‌ای.` : 'نمی‌دانم؛ چنین رویدادی ثبت نشده و ثبت نشدن به معنی رخ ندادن نیست.');
    }
    return null;
  }
  const api = { handle, record, statesOf };
  if (node) module.exports = api; else root.StateLog = api;
})(typeof window !== 'undefined' ? window : globalThis);
