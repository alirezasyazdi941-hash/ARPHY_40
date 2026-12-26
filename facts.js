/* حافظه‌ی واقعیت کاربر: منبع، زمان، تاریخچه‌ی تناقض و پاک‌سازی. فقط روی همین دستگاه. */
(function (root) {
  const T = typeof module !== 'undefined' && module.exports ? require('./tools.js') : root.Tools;
  const KEY = 'aylm.facts';
  const load = () => { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = m => { try { root.localStorage.setItem(KEY, JSON.stringify(m)); return true; } catch { return false; } };
  const F = [
    { k: 'city', label: 'شهر', set: /^(?:من )?(?:الان |حالا )?(?:در|تو|توی) (.{2,30}?) زندگی می ?کنم[.!]?$/, get: /^(?:من )?(?:الان )?کجا زندگی می ?کنم ?[؟?]?$/, del: /^فراموش کن (?:که )?(?:شهرم|شهر من)(?: را| رو)?[.!]?$/ },
    { k: 'job', label: 'شغل', set: /^شغل(?: من|م) (.{2,30}?) است[.!]?$/, get: /^شغل(?: من|م) چیست ?[؟?]?$/, del: /^فراموش کن (?:شغلم|شغل من)(?: را| رو)?[.!]?$/ }
  ];
  const day = t => new Date(t).toLocaleDateString('fa-IR');
  const act = q => { for (const f of F) for (const op of ['get', 'del', 'set']) { const m = f[op].exec(q); if (m) return { f, op, v: m[1] }; } return /^فراموش کن (?:اسم من|اسمم)(?: را| رو)?[.!]?$/.test(q) ? { op: 'name' } : null; };
  T.register({
    id: 'حافظه‌ی واقعیت', canHandle: q => !!act(q),
    run: q => {
      const { f, op, v } = act(q), m = load(), out = text => ({ value: op, text, src: 'حافظه گفتگو' });
      if (op === 'name') { try { root.localStorage.removeItem('aylm.name'); } catch {} root.Natural?.forget?.(); return out('اسمت را فراموش کردم. پیام‌های قبلی هنوز در تاریخچه‌اند؛ دکمه‌ی گفتگوی تازه آن‌ها را پاک می‌کند.'); }
      const h = m[f.k] || [], now = h.at(-1);
      if (op === 'del') { delete m[f.k]; save(m); return out(`${f.label} از حافظه‌ی واقعیت‌ها پاک شد.`); }
      if (op === 'set') {
        if (/[؟?]|کجا/.test(v)) return null;
        if (now?.v !== v) m[f.k] = [...h, { v, src: q, at: Date.now() }].slice(-5);
        if (!save(m)) return out('نتوانستم ذخیره کنم.');
        return out(now && now.v !== v ? `${f.label} را از «${now.v}» به «${v}» به‌روز کردم.` : `${f.label} تو «${v}» ذخیره شد.`);
      }
      if (!now) return out(`هنوز ${f.label} تو را نمی‌دانم.`);
      return out(`${f.label}: **${now.v}**\nمنبع: «${now.src}» (${day(now.at)})` + (h.length > 1 ? `\nپیش‌تر: ${h.slice(0, -1).map(x => x.v).join('، ')}` : ''));
    },
    verify: () => true
  });
})(typeof window !== 'undefined' ? window : globalThis);
