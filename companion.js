/* هم‌صحبت: زمینه‌ی کوتاه گفتگو (نام، حال، پیام قبل)، پاسخ صادقانه درباره‌ی خود، و مهار متن بی‌ربط درسنامه.
   وانمود به آدم بودن یا داشتن خاطره و احساس نمی‌کند. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const Hub = node ? require('./dialog-hub.js') : root.DialogHub;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const WORDS = { یک: 1, یه: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, شیش: 6, هفت: 7, هشت: 8, نه: 9, ده: 10 };
  const norm = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u064B-\u065F]/g, ' ').replace(/[؟?!.،,]+/g, ' ').replace(/\s+/g, ' ').trim();
  let S;
  const reset = () => { S = { name: '', last: '', topic: '', why: '' }; };
  reset();
  function count(t) { // «۷ تا کتاب داشتم دو تاشو دادم»
    const x = t.replace(/(^| )(یک|یه|دو|سه|چهار|پنج|شش|شیش|هفت|هشت|نه|ده)(?= تا)/g, (_, s, w) => s + WORDS[w]);
    const m = /(\d+) تا .*?داشت/.exec(x); if (!m || !/چند/.test(x)) return null;
    let v = +m[1], hit = false;
    for (const k of x.slice(m.index + m[0].length).matchAll(/(\d+) تا(?:ش(?:و| رو)?)? .*?(دادم|داد|خوردم|خورد|فروختم|گم کردم|خریدم|خرید|گرفتم)/g)) { v += /خرید|گرفت/.test(k[2]) ? +k[1] : -k[1]; hit = true; }
    return hit && v >= 0 ? v : null;
  }
  function reply(raw) {
    const t = norm(raw); let m;
    if ((m = /^(?:من |اسم من |اسمم )(\S{2,15}) (?:هستم|است|ه)(?: |$)/.exec(t)) && !/خسته|ناراحت|خوب|دانشجو|مهندس|خیلی/.test(m[1])) { S.name = m[1]; return `خوشبختم ${S.name}! ${/دانشجو/.test(t) ? 'درس‌ها چطور پیش می‌ره؟' : 'از خودت بیشتر بگو.'}`; }
    if (S.name && /^اسم من (چی|چیه|چه)( بود| است)?$/.test(t)) return `گفتی اسمت ${S.name} است.`;
    if (/(قبل از این|قبلش|الان) چی گفتم|چی گفتم قبل/.test(t)) return S.last ? `پیام قبلی‌ات این بود: «${S.last}»` : 'این اولین پیامت است.';
    if (/^(?:تو|خودت) .*(خسته|ناراحت|خوشحال|گرسنه|می خوابی|خواب می)/.test(t)) return 'نه، من خسته یا ناراحت نمی‌شوم؛ برنامه‌ام و احساس ندارم. ولی خستگی تو واقعی است.';
    if (/(خاطره|بچگی|کودکی).*(تعریف|بگو)|بچگیت/.test(t)) return 'خاطره‌ی بچگی ندارم، چون بچه نبوده‌ام و ساختنش دروغ می‌شد. اگر دوست داری تو یکی تعریف کن، یا بگو «یک داستان بگو».';
    if (/^(به نظرت )?(کدوم|کدام) .*?(\S+) یا (\S+)$/.test(t)) { m = /(\S+) یا (\S+)$/.exec(t); S.why = `هر دو طرف‌دار دارند؛ «قشنگ‌تر» سلیقه‌ای است و من چشیدن و دیدن ندارم که سلیقه‌ی واقعی داشته باشم.`; return `من سلیقه‌ی واقعی ندارم، ولی کنجکاوم: تو ${m[1]} را بیشتر دوست داری یا ${m[2]}؟`; }
    if (/^(چرا|برای چی)$/.test(t) && S.why) return S.why;
    if (/^چون .*(درس|کار|امتحان|خواب|بیدار)/.test(t)) return `پس خستگی‌ات از ${/درس|امتحان/.test(t) ? 'درس خواندن' : /کار/.test(t) ? 'کار' : 'کم‌خوابی'} است. اگر بشود امشب زودتر بخواب؛ مغز مطالب را در خواب بهتر جا می‌اندازد.`;
    const c = count(t); if (c != null) return `${fa(c)} تا می‌ماند.`;
    if (/فیل.*یخچال/.test(t)) { S.topic = 'فیل'; return 'معمای قدیمی است: در یخچال را باز کن، فیل را بگذار تو، در را ببند 🙂 اگر جدی بپرسی، فیل در یخچال خانگی جا نمی‌شود.'; }
    if (S.topic === 'فیل' && /جا (می ?شه|می شود)/.test(t)) return 'نه، واقعاً جا نمی‌شود؛ فیل بالغ چند تُن وزن دارد و از یخچال خانگی خیلی بزرگ‌تر است.';
    if (/(امتحان|کنکور).*(خراب|گند|افتادم|رد شدم)/.test(t)) { S.topic = 'امتحان'; return null; }
    if (S.topic === 'امتحان' && /(چیکار|چه کار|چکار) کنم/.test(t)) return 'اول امروز کمی به خودت مهلت بده. بعد سؤال‌هایی را که اشتباه زدی بنویس و ببین مشکل از بلد نبودن بود، کمبود وقت یا استرس. اگر راه جبران دارد (میان‌ترم، پروژه، صحبت با استاد)، همین هفته پیگیرش شو.';
    return null;
  }
  const before = Hub.before, after = Hub.after;
  Hub.before = raw => {
    const out = reply(raw); S.last = String(raw).slice(0, 200);
    if (out == null) return before(raw);
    const note = root.Meaning?.collect?.(raw) || '';
    return { reply: { text: out + note, src: 'هم‌صحبت', steps: ['زمینه‌ی گفتگو'] } };
  };
  /* تکه‌ی درسنامه یا «مدل خودم» که واژه‌های پرسش را ندارد، جواب نیست */
  const related = (q, a) => { const w = norm(q).split(' ').filter(x => x.length > 2 && !/^(چیست|چیه|بگو|کنم|است|بود|اصلا|منظورم|این|یعنی)$/.test(x)), n = norm(a); return w.length > 0 && w.filter(x => n.includes(x)).length / w.length >= .6; };
  Hub.after = (raw, q, done, note) => after(raw, q, /^(درسنامه|مدل خودم)/.test(done.src) && !related(raw, done.text) ? { text: 'راستش منظورت را نفهمیدم و نمی‌خواهم چیز بی‌ربط بگویم. یک جور دیگر می‌گویی؟', src: 'نمی‌دانم', steps: ['مهار متن بی‌ربط'] } : done, note);
  if (node) module.exports = { reply, reset, count, related };
})(typeof window !== 'undefined' ? window : globalThis);
