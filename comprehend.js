/* فهم مسئله: استدلال چندجمله‌ای با اثبات، و پاسخ از دانسته‌های پایه.
   قانون اصلی: یا «همه‌ی» جمله‌های پیام فهمیده می‌شود، یا چیزی برنمی‌گردد (نیمه‌خواندن جواب مطمئنِ غلط می‌سازد).
   مرزها: قالب‌های محدود و قاعده‌ای است، نه درک آزاد زبان. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const FACTS = root.BaseFacts || (node ? require('./base-facts.js') : []);
  const fa = x => String(x).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]).replace('.', '٫');
  const fmt = x => fa(+x.toFixed(4));

  /* ───── نرمال‌سازی ───── */
  const UNITS = { یک: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, شیش: 6, هفت: 7, هشت: 8, نه: 9, ده: 10, یازده: 11, دوازده: 12, سیزده: 13, چهارده: 14, پانزده: 15, شانزده: 16, هفده: 17, هجده: 18, نوزده: 19, بیست: 20, سی: 30, چهل: 40, پنجاه: 50, شصت: 60, هفتاد: 70, هشتاد: 80, نود: 90, صد: 100, دویست: 200, سیصد: 300, چهارصد: 400, پانصد: 500, ششصد: 600, هفتصد: 700, هشتصد: 800, نهصد: 900 };
  const norm = s => String(s || '')
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[أإ]/g, 'ا').replace(/ۀ/g, 'ه').replace(/[\u064B-\u065F\u0654\u0640]/g, '')
    .replace(/[\u200c\u200f\u200e]/g, ' ').replace(/(\d)[,٬](?=\d{3})/g, '$1').replace(/(\d)٫(?=\d)/g, '$1.')
    .replace(/(^|\s)(ن?می)\s+/g, '$1$2').replace(/(\S) (تر|ترین)(?=[\s.؟?،]|$)/g, '$1$2').replace(/[ \t]+/g, ' ').trim();
  /* محاوره ← نوشتاری؛ فقط واژه‌های کامل */
  const SPOKEN = { بارون: 'باران', میاد: 'میآید', بیاد: 'بیاید', بخوره: 'بخورد', دارن: 'دارند', رفتن: 'رفتن', میلیونه: 'میلیون است', هزاره: 'هزار است', تاشو: 'تا را', داره: 'دارد', دارن: 'دارند', نداره: 'ندارد', ندارن: 'ندارند', میشه: 'میشود', نمیشه: 'نمیشود', بشه: 'بشود', میره: 'میرود', میرن: 'میروند', میگن: 'میگویند', کیه: 'کیست', چیه: 'چیست', کدومه: 'کدام است', کدوم: 'کدام', چقدره: 'چقدر است', کجاس: 'کجاست', رو: 'را', اگه: 'اگر', یه: 'یک', تومن: 'تومان', تومنه: 'تومان است', خونه: 'خانه', اون: 'آن', توی: 'در', باشه: 'باشد', بده: 'بدهد', استخون: 'استخوان' };
  const formal = s => s.split(' ').map(w => { const m = /^(.*?)([.،؟?!]*)$/.exec(w); return (Object.hasOwn(SPOKEN, m[1]) ? SPOKEN[m[1]] : m[1]) + m[2]; }).join(' ')
    .replace(/ (?:ست|هست)(?=[\s.،؟?!]|$)/g, ' است').replace(/(\S+تر)ه(?=[\s.،؟?!]|$)/g, '$1 است')
    .replace(/(خاموش|روشن|خیس|خشک|باز|بسته)ه(?=[\s.،؟?!]|$)/g, '$1 است').replace(/(\S) تره(?=[\s.،؟?!]|$)/g, '$1تر است');
  /* عدد حرفی ← رقم (فقط در مسئله‌های عددی؛ «نه» تنها منفی است، مگر پیش از شمارنده) */
  const numbers = s => s.split(' ').map((w, i, a) => w in UNITS && (w !== 'نه' || /^(تا|عدد|روز|ساعت)/.test(a[i + 1] || '')) ? String(UNITS[w]) : w).join(' ')
    .replace(/(\d+) هزار/g, (m, n) => String(n * 1000)).replace(/(\d+) میلیون/g, (m, n) => String(n * 1000000)).replace(/(\d+0) و (\d)(?!\d)/g, (m, a, b) => String(+a + +b));
  const sentences = s => s.split(/(?<=[؟?])|[.!؛](?!\d)|\n+/).map(x => x.replace(/[؟?!]+$/, '').trim()).filter(Boolean);
  const out = (text, steps, src = 'استدلال') => ({ text, src, steps });

  /* ───── ۱) روزهای هفته ───── */
  const DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سهشنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  const SHOW = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
  const REL = { پریروز: -2, دیروز: -1, امروز: 0, فردا: 1, پسفردا: 2 };
  function weekday(text) {
    const t = numbers(text).replace(/(یک|دو|سه|چهار|پنج) ?شنبه/g, '$1شنبه').replace(/پس ?فردا/g, 'پسفردا');
    const day = '(' + [...DAYS].sort((a, b) => b.length - a.length).join('|') + ')';
    const m = new RegExp(`(?:^|\\s)(پریروز|دیروز|امروز|فردا|پسفردا) ${day}(?: است| هست| بود| باشد|ه)?(?=[\\s.،؟?]|$)`).exec(t);
    if (!m) return null;
    const rest = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/[.،؟?!]/g, ' ').replace(/\s+/g, ' ').trim();
    const q = /^(?:اگر )?(?:(\d+) (روز|هفته) (بعد|دیگر|دیگه|قبل|پیش)(?: از (امروز|فردا|دیروز))?|(پریروز|دیروز|امروز|فردا|پسفردا))(?: (?:چه|چند) ?(?:روزی?|شنبه)(?: از هفته)?| چندشنبه)(?: است| هست| بود| خواهد بود| میشود| میشه| بوده)?(?: است)?$/.exec(rest.replace(/^(?:پس|آن وقت|آنوقت) /, ''));
    if (!q) return null;
    const today = DAYS.indexOf(m[2]) - REL[m[1]];
    const shift = q[1] ? (q[2] === 'هفته' ? 7 : 1) * +q[1] * (/قبل|پیش/.test(q[3]) ? -1 : 1) + (REL[q[4]] || 0) : REL[q[5]];
    const res = SHOW[((today + shift) % 7 + 7) % 7];
    return out(`**${res}**`, [`امروز ${SHOW[((today % 7) + 7) % 7]} است`, `${fa(Math.abs(shift))} روز ${shift < 0 ? 'به عقب' : 'به جلو'} (هر ۷ روز تکرار می‌شود)`]);
  }

  /* ───── ۲) موجودی: داشت، داد، خرید… ───── */
  const PLUS = /(?:خرید|خریدم|گرفت|گرفتم|پیدا کرد|پیدا کردم|برداشت|اضافه کرد|هدیه گرفت|برد|آورد|آوردم)$/;
  const MINUS = /(?:داد|دادم|خورد|خوردم|فروخت|فروختم|گم کرد|گم کردم|خرج کرد|خرج کردم|مصرف کرد|شکست|شکاند|بخشید|دور انداخت)$/;
  function inventory(text) {
    const ss = sentences(numbers(text));
    if (ss.length < 2) return null;
    const money = /تومان|ریال|دلار|پول/.test(text);
    const q = ss.pop();
    if (!/(?:^|\s)(?:چند|چقدر)(?=\s).*(?:دارد|دارم|ماند|مانده|موند|مونده|باقی|داریم)/.test(q) || /روی هم|مجموع|دو نفر|هر دو/.test(q)) return null;
    const clauses = ss.join(' ، ').split(/،| و (?=بعد|سپس|\d|از |به |خودش )|(?<=(?:داشت|دارد|داد|خرید|گرفت|خورد|فروخت|کرد)) و /).map(x => x.trim().replace(/^(?:و |بعد |سپس |بعدش |پس از آن |خودش )+/, '')).filter(Boolean);
    let total = null, owner = null, item = null;
    const steps = [];
    for (let c of clauses) {
      c = c.replace(/(داد|دادم|بخشید|فروخت) (به \S+)$/, '$2 $1');
      const nums = c.match(/\d+(?:\.\d+)?/g);
      if (!nums || nums.length !== 1 && !(money && nums.length === 2 && /هر کدام|هرکدام|هر یک|دانه ای/.test(c))) return null;
      const n = +nums[0], [before, after] = c.split(nums[0]).map(x => x.trim());
      const noun = /^(?:تا |عدد |دانه )?([\u0621-\u06CC]+)/.exec(after)?.[1];
      if (noun && !/^(?:داشت|داشتم|دارد|دارم|داد|خرید|گرفت|خورد|فروخت|گم|خرج|مصرف|به|از|را|پیدا|هدیه|اضافه|دیگر|برداشت|برد|آورد|شکست|بخشید|دور|دیگه)/.test(noun)) {
        const base = noun.replace(/ها$/, '');
        if (item && base !== item && !(money && /خرید/.test(c))) return null;
        if (!(money && /خرید/.test(c))) item = base;
      }
      if (total === null) {
        if (!/(?:داشت|داشتم|دارد|دارم|بود|است)$/.test(c)) return null;
        owner = before.split(' ')[0] || 'من'; total = n; steps.push(`در آغاز: ${fa(n)}`); continue;
      }
      /* اگر دیگری به صاحب می‌دهد، اضافه می‌شود */
      const incoming = /داد$/.test(c) && (new RegExp(`(?:^| )به ${owner}(?: |$)`).test(c) || /(?:^| )به (?:او|وی|من)(?: |$)/.test(c));
      /* وقتی موجودی پول است، «خریدن» خرج کردن است */
      const buy = money && /(?:خرید|خریدم)$/.test(c);
      const each = buy && /^(\d+) (?:تا |عدد )?[\u0621-\u06CC]+(?: [\u0621-\u06CC]+)? (?:هر کدام|هر یک|هرکدام|دانه ای) (\d+) (?:تومان|ریال|دلار)/.exec(c.slice(c.indexOf(nums[0])));
      if (each) { const cost = each[1] * each[2]; total -= cost; steps.push(`خرج: ${fa(each[1])} × ${fa(each[2])} ⇒ ${fmt(total)}`); continue; }
      if (buy && !/تومان|ریال|دلار/.test(c)) return null;
      const sign = incoming ? 1 : buy ? -1 : PLUS.test(c) ? 1 : MINUS.test(c) ? -1 : 0;
      if (!sign) return null;
      const first = before.split(' ')[0];
      if (!incoming && first && first !== owner && !/^(?:از|به|و|او|وی|بعد|سپس|خودش)$/.test(first)) return null;
      total += sign * n; steps.push(`${c} ⇒ ${sign > 0 ? '+' : '−'}${fa(n)} = ${fmt(total)}`);
    }
    if (steps.length < 2 || total < 0) return null;
    const asked = /چند(?: تا| عدد| دانه)? ([\u0621-\u06CC]+)/.exec(q)?.[1]?.replace(/ها$/, '');
    if (item && asked && !/^(?:دارد|دارم|مانده|مونده|باقی|تا|برایش|برای)$/.test(asked) && asked !== item) return null;
    return out(`**${fmt(total)}**${item ? ' ' + item : money ? ' تومان' : ''}`, steps, 'ریاضی');
  }

  /* ───── ۳) سرعت، تخفیف، قیمت واحد ───── */
  function quantities(text) {
    const t = numbers(text.replace(/(^| )یک (?!ساعت|دقیقه|کیلو|تومان|درصد|میلیون|هزار)/g, '$1')).replace(/(\d+) ساعت و نیم/g, (m, n) => +n + .5 + ' ساعت').replace(/(\d+) ساعت و ربع/g, (m, n) => +n + .25 + ' ساعت').replace(/نیم ساعت/g, '0.5 ساعت');
    const all = (re) => [...t.matchAll(re)].map(m => +m[1]);
    const nums = t.match(/\d+(?:\.\d+)?/g) || [];
    /* حرکت */
    if (/سرعت|کیلومتر|متر/.test(t) && !/دو |برمیگرد|سپس|بقیه|توقف|استراحت|دیگری|مخالف|شتاب/.test(t)) {
      const v = all(/(\d+(?:\.\d+)?) کیلومتر (?:بر|در|هر) ساعت/g);
      const d = [...t.matchAll(/(\d+(?:\.\d+)?) کیلومتر(?! (?:بر|در|هر) ساعت)/g)].map(m => +m[1]);
      const hm = [...t.matchAll(/(\d+(?:\.\d+)?) (ساعت|دقیقه)(?: و (نیم|ربع))?/g)];
      const h = hm.map(m => (m[2] === 'دقیقه' ? +m[1] / 60 : +m[1]) + (m[3] === 'نیم' ? .5 : m[3] === 'ربع' ? .25 : 0));
      if (nums.length === 2 && v.length === 1 && h.length === 1 && /مسافت|چند کیلومتر|چقدر (?:مسافت )?(?:طی|راه)|چقدر (?:راه )?میرود|چه فاصله/.test(t))
        return out(`**${fmt(v[0] * h[0])} کیلومتر**`, [`مسافت = سرعت × زمان = ${fmt(v[0])} × ${fmt(h[0])}`], 'ریاضی');
      if (nums.length === 2 && v.length === 1 && d.length === 1 && /چند ساعت|چقدر (?:زمان|طول)|چه مدت|چند دقیقه/.test(t)) {
        const x = d[0] / v[0], min = /چند دقیقه/.test(t);
        return out(`**${fmt(min ? x * 60 : x)} ${min ? 'دقیقه' : 'ساعت'}**`, [`زمان = مسافت ÷ سرعت = ${fmt(d[0])} ÷ ${fmt(v[0])}`], 'ریاضی');
      }
      if (nums.length === 2 && d.length === 1 && h.length === 1 && !v.length && /سرعت/.test(t))
        return out(`**${fmt(d[0] / h[0])} کیلومتر بر ساعت**`, [`سرعت = مسافت ÷ زمان = ${fmt(d[0])} ÷ ${fmt(h[0])}`], 'ریاضی');
    }
    /* درصد تخفیف یا افزایش: دقیقاً یک قیمت و یک درصد */
    const pct = all(/(\d+(?:\.\d+)?) ?(?:درصد|%|٪)/g), price = all(/(\d+(?:\.\d+)?) (?:تومان|تومن|ریال|دلار)/g);
    const unit = /تومن|تومان/.test(t) ? 'تومان' : /ریال/.test(t) ? 'ریال' : 'دلار';
    if (pct.length === 1 && !price.length && nums.length === 2 && /قیمت|اجاره|حقوق|مبلغ|هزینه/.test(t)) price.push(...nums.map(Number).filter(n => n !== pct[0]));
    if (pct.length === 1 && price.length === 1 && nums.length === 2) {
      const down = /تخفیف|ارزان|کاهش|کم (?:شد|میشود)/.test(t), up = /گران|افزایش|اضافه|مالیات|رشد|بالا رفت|رفته بالا|بالا رفته/.test(t);
      if (down !== up && /(?:چقدر|چند (?:تومان|میلیون|هزار|ریال|دلار|است))[^.]*$/.test(t)) {
        const off = price[0] * pct[0] / 100, final = down ? price[0] - off : price[0] + off;
        const askOff = /(?:مبلغ|مقدار) (?:تخفیف|افزایش)|چقدر تخفیف/.test(t);
        const big = /چند میلیون/.test(t);
        return out(`**${fmt((askOff ? off : final) / (big ? 1e6 : 1))} ${big ? 'میلیون' : unit}**`, [`${fmt(pct[0])}٪ از ${fmt(price[0])} = ${fmt(off)}`, `${fmt(price[0])} ${down ? '−' : '+'} ${fmt(off)} = ${fmt(final)}`], 'ریاضی');
      }
    }
    /* «۱۵ درصد از ۲۶۰ هزار تومان چقدر می‌شود؟»: «هزار» نباید گم شود */
    const part = /^(\d+(?:\.\d+)?) ?(?:درصد|%|٪) (?:از )?(\d+(?:\.\d+)?)( تومان| ریال| دلار)?(?: چقدر| چند)(?: است| میشود)?[.؟?]?$/.exec(t);
    if (part) return out(`**${fmt(part[1] * part[2] / 100)}${part[3] || ''}**`, [`${fmt(+part[1])}٪ × ${fmt(+part[2])}`], 'ریاضی');
    /* قیمت واحد */
    if (!pct.length && price.length === 1 && nums.length <= 3 && !/داشت|مانده|موند/.test(t)) {
      let m = /(?:^|[.؟] ?)(?:قیمت )?هر (?:یک )?([\u0621-\u06CC]+)(?: [\u0621-\u06CC]+)? (\d+) (?:تومان|تومن|ریال|دلار)(?: است)?[.،] ?(?:قیمت )?(\d+) (?:تا |عدد )?([\u0621-\u06CC]+)(?: [\u0621-\u06CC]+)? (?:چقدر|چند)/.exec(t);
      if (m && m[4].replace(/ها$/, '') === m[1] && nums.length === 2) return out(`**${fmt(+m[2] * +m[3])} ${unit}**`, [`${fmt(+m[3])} × ${fmt(+m[2])}`], 'ریاضی');
      m = /^(?:من )?(\d+) (?:تا |عدد )?([\u0621-\u06CC]+) (?:خریدم|خرید|گرفتم)[،]? (?:(?:و )?(?:قیمتش |کلا )?(?:شد )?)?(\d+) تومان(?: شد| دادم)?[.،] ?(?:قیمت )?هر (?:یک )?([\u0621-\u06CC]+) (?:چقدر|چند)/.exec(t);
      if (m && m[2] === m[4] && +m[1] && nums.length === 2) return out(`**${fmt(+m[3] / +m[1])} ${unit}**`, [`${fmt(+m[3])} ÷ ${fmt(+m[1])}`], 'ریاضی');
      m = /^(?:اگر )?(?:قیمت )?هر (?:کیلو|کیلوگرم) ([\u0621-\u06CC]+) (\d+) تومان (?:باشد|است)[،.]? (\d+(?:\.\d+)?) (?:کیلو|کیلوگرم)( و نیم)?(?:ش| آن)? (?:چقدر|چند)/.exec(t);
      if (m) return out(`**${fmt(+m[2] * (+m[3] + (m[4] ? .5 : 0)))} ${unit}**`, [`${fmt(+m[3] + (m[4] ? .5 : 0))} کیلو × ${fmt(+m[2])}`], 'ریاضی');
      m = /(?:^)(?:قیمت )?(\d+) (?:تا |عدد )?[\u0621-\u06CC]+(?: [\u0621-\u06CC]+)? (\d+) (?:تومان|تومن|ریال|دلار)(?: است| شد| میشود)?[.،] ?(?:قیمت )?(?:هر(?: کدام| یک)?|یک|یکی)[\u0621-\u06CC ]* (?:چقدر|چند)/.exec(t);
      if (m && nums.length === 2 && +m[1]) return out(`**${fmt(+m[2] / +m[1])} ${unit}**`, [`${fmt(+m[2])} ÷ ${fmt(+m[1])}`], 'ریاضی');
    }
    return null;
  }

  /* ───── ۴) «یا این یا آن» ───── */
  const COP = '(?:است|هست|باشد|بود)';
  function disjunction(text) {
    const ss = sentences(text);
    if (ss.length < 3) return null;
    const q = ss.pop(), first = ss.shift().replace(/([^\sا])ست(?= یا )/, '$1 است').replace(new RegExp(` ${COP}$`), '');
    const m = /^(.*?)(?:^| )یا (.+)$/.exec(first);
    if (!m) return null;
    let head = m[1].trim(), opts = m[2].split(/(?: است| هست)?(?:،)? (?:و )?یا /).map(x => x.trim().replace(new RegExp(` ${COP}$`), ''));
    if (opts.length < 2) return null;
    if (!head) { /* «یا علی در خانه است یا در مدرسه»: نهاد داخل گزینه‌ی اول */
      const w = opts[0].split(' ');
      if (w.length < 2) return null;
      head = w[0]; opts[0] = w.slice(1).join(' ');
    }
    if (opts.some(o => !o || o.split(' ').length > 4)) return null;
    let left = [...opts];
    const steps = [`یکی از این‌هاست: ${opts.join(' یا ')}`];
    for (const s of ss) {
      const n = /^(.+?) (?:نیست|نیستند|نبود)$/.exec(s.replace(/^(?:و|اما|ولی) /, ''));
      if (!n) return null;
      const hit = left.find(o => n[1] === `${head} ${o}` || n[1] === o);
      if (!hit) return null;
      left = left.filter(o => o !== hit); steps.push(`«${hit}» کنار رفت`);
    }
    if (left.length !== 1) return null;
    const yn = /^آیا (.+?) (?:است|هست)$/.exec(q);
    if (yn) {
      const hit = opts.find(o => yn[1] === `${head} ${o}`);
      return hit ? out(`**${hit === left[0] ? 'بله' : 'نه'}.** ${head} ${left[0]} است.`, steps) : null;
    }
    if (!/(?:کجا|چه|کدام|چی|کی)/.test(q) || !q.split(' ').some(w => head.split(' ').includes(w))) return null;
    return out(`**${head} ${left[0]}** است.`, [...steps, 'تنها گزینه‌ی باقی‌مانده']);
  }

  /* ───── ۵) ترتیب و مقایسه ───── */
  const OPP = { کوچکتر: 'بزرگتر', کوتاهتر: 'بلندتر', کندتر: 'سریعتر', سردتر: 'گرمتر', سبکتر: 'سنگینتر', جوانتر: 'مسنتر', ارزانتر: 'گرانتر', ضعیفتر: 'قویتر', کمتر: 'بیشتر', دیرتر: 'زودتر', پایینتر: 'بالاتر' };
  const ALIAS = { پیرتر: 'مسنتر', قدبلندتر: 'بلندتر', قدکوتاهتر: 'کوتاهتر', تندتر: 'سریعتر', آهستهتر: 'کندتر', };
  const axis = adj => { const a = ALIAS[adj] || adj; return OPP[a] ? { key: OPP[a], flip: true } : { key: a, flip: false }; };
  function ordering(text) {
    const ss = sentences(text);
    if (ss.length < 2) return null;
    const q = ss.pop(), edges = [], items = new Set(), shown = [];
    let key = null;
    for (const raw of ss.join(' ، ').split(/،| و (?=(?:\S+ ){1,3}از )/)) {
      const s = raw.trim();
      const m = /^(?:و |اما |ولی )?(.+?) از (.+?) (\S+تر)(?: است| هست|ند)?$/.exec(s) || (x => x && [x[0], x[1], x[3], x[2]])(/^(.+?) (\S+تر) از (.+?) (?:است|هست)$/.exec(s));
      if (!m) return null;
      const ax = axis(m[3]);
      if (key && ax.key !== key) return null;
      key = ax.key; edges.push(ax.flip ? [m[2], m[1]] : [m[1], m[2]]); items.add(m[1]).add(m[2]); shown.push(s);
    }
    const above = (a, b, seen = new Set()) => edges.some(([x, y]) => x === a && (y === b || !seen.has(y) && (seen.add(y), above(y, b, seen))));
    if ([...items].some(a => above(a, a))) return out('این گفته‌ها با هم **تناقض** دارند.', shown);
    let m = /(\S+?تر(?:ین)?)(?: است| هست)?$/.exec(q);
    const sup = /^(?:(?:چه کسی|کدام(?: یک)?|کی|چه چیزی) از همه (\S+تر)(?: است| هست)?|(\S+تر)ین(?: (?:آنها|نفر))? (?:کیست|کدام است|چه کسی است))$/.exec(q)
      || (x => x && [x[0], x[1], null])(/^(\S+تر)ین \S+ (?:کدام است|کیست)$/.exec(q))
      || (x => x && [x[0], x[2], null])(/^(?:(کدام|چه کسی|کی) )?(\S+تر)ین (?:کیست|کدام است|است)$/.exec(q));
    if (sup) {
      const ax = axis(sup[1] || sup[2]);
      if (ax.key !== key) return null;
      const best = [...items].filter(a => [...items].every(b => a === b || (ax.flip ? above(b, a) : above(a, b))));
      return out(best.length === 1 ? `**${best[0]}**` : 'از این گفته‌ها معلوم نمی‌شود.', [...shown, 'رابطه‌ی ترتیبی تعدی‌پذیر است']);
    }
    m = /^(?:آیا )?(.+?) از (.+?) (\S+تر) (?:است|هست)$/.exec(q);
    if (m && items.has(m[1]) && items.has(m[2])) {
      const ax = axis(m[3]);
      if (ax.key !== key) return null;
      const [a, b] = ax.flip ? [m[2], m[1]] : [m[1], m[2]];
      return out(above(a, b) ? '**بله.**' : above(b, a) ? '**نه.**' : 'از این گفته‌ها نتیجه نمی‌شود.', [...shown, 'رابطه‌ی ترتیبی تعدی‌پذیر است']);
    }
    return null;
  }

  /* ───── ۶) نسبت‌های خانوادگی ───── */
  const KIN = '(پدر|مادر|برادر|خواهر|پسر|دختر|همسر|شوهر|زن)';
  function kinship(text) {
    const ss = sentences(text);
    if (ss.length < 2) return null;
    const q = ss.pop();
    const ask = /^(.+?) (?:چه نسبتی با (.+?) دارد|(?:برای|نسبت به) (.+?) (?:چه نسبتی دارد|کیست|چه کسی است|چه میشود))$/.exec(q)
      || (x => x && [x[0], x[2], x[1]])(/^نسبت (.+?) (?:با|به) (.+?) (?:چیست|چیه)$/.exec(q) && /^نسبت (.+?) (?:با|به) (.+?) (?:چیست|چیه)$/.exec(q));
    if (!ask) return null;
    const A = ask[1], B = ask[2] || ask[3], sex = {}, parent = [], sib = [];
    /* «خواهر مجیده» = «خواهر مجید است»، وقتی «مجید» جای دیگری هم آمده */
    const tokens = (ss.join(' ') + ' ' + q).split(/[\s،]+/);
    const whole = s => s.trim().replace(/(\S+?)(ست|ه)$/, (w, n) => tokens.includes(n) ? n + ' است' : w);
    for (const s of ss.join(' ، ').split(/،| و (?=\S+ (?:پدر|مادر|برادر|خواهر|پسر|دختر) )/).map(whole)) {
      const m = new RegExp(`^(.+?) ${KIN} (.+?) (?:است|هست)$`).exec(s.trim()) || (x => x && [x[0], x[3], x[1], x[2]])(new RegExp(`^${KIN} (.+?) (.+?) (?:است|هست)$`).exec(s.trim()));
      if (!m) return null;
      const [, x, r, y] = m;
      if (/پدر|برادر|پسر|شوهر/.test(r)) sex[x] = 'm'; else sex[x] = 'f';
      if (r === 'پدر' || r === 'مادر') parent.push([x, y]);
      else if (r === 'پسر' || r === 'دختر') parent.push([y, x]);
      else if (r === 'برادر' || r === 'خواهر') sib.push([x, y]);
      else return null;
    }
    const sibs = (a, b) => sib.some(([x, y]) => x === a && y === b || x === b && y === a);
    /* خواهر و برادر، والدِ مشترک فرض می‌شوند */
    for (const [a, b] of [...sib, ...sib.map(([x, y]) => [y, x])]) for (const [p, c] of [...parent]) if (c === a && !parent.some(([p2, c2]) => p2 === p && c2 === b)) parent.push([p, b]);
    const kids = p => parent.filter(e => e[0] === p).map(e => e[1]), folks = c => parent.filter(e => e[1] === c).map(e => e[0]);
    const g = (a, m, f) => sex[a] === 'm' ? m : sex[a] === 'f' ? f : `${m} یا ${f}`;
    let rel = null;
    if (kids(A).includes(B)) rel = g(A, 'پدر', 'مادر');
    else if (folks(A).includes(B)) rel = g(A, 'پسر', 'دختر');
    else if (sibs(A, B)) rel = g(A, 'برادر', 'خواهر');
    else if (kids(A).some(c => kids(c).includes(B))) rel = g(A, 'پدربزرگ', 'مادربزرگ');
    else if (folks(A).some(p => folks(p).includes(B))) rel = 'نوه';
    else {
      const via = folks(B).find(p => sibs(A, p));
      const niece = folks(A).find(p => sibs(B, p));
      if (via && sex[via]) rel = sex[via] === 'm' ? g(A, 'عمو', 'عمه') : g(A, 'دایی', 'خاله');
      else if (niece && sex[niece]) rel = sex[niece] === 'm' ? 'برادرزاده' : 'خواهرزاده';
    }
    return rel ? out(`${A} **${rel}**ِ ${B} است.`, [...ss, 'ترکیب نسبت‌ها (خواهر و برادر دارای والد مشترک فرض شده‌اند)']) : null;
  }

  /* ───── ۷) شرط‌ها و دسته‌ها (قیاس، رفع تالی، مغالطه‌ها) ───── */
  const COLORS = ['سفید', 'سیاه', 'قرمز', 'آبی', 'سبز', 'زرد'];
  const plural = w => w.replace(/ (?:ها|های)$/, '').replace(/(\S{2,}?)(?:ها|های)(?= |$)/g, '$1').replace(/(\S{2,})ندگان(?= |$)/g, '$1نده').replace(/^(?:یک|این|آن) /, '').trim();
  const isneg = v => /^(?:نیست|نیستند|نبود|نباشد|نشد|نشود|نشده|نمیشود|نمیشوند)$/.test(v) || /^(?:نمی|ن(?=بار|رفت|آمد|خوان|تاب|رسید|وز))/.test(v);
  /** بند ← {t: متن بدون زمان و وجه فعل، neg} */
  function clause(s) {
    let w = s.trim().replace(/^(?:(?:و|اما|ولی|حالا|اکنون|الان|امروز|می ?دانیم(?: که)?) )+/, '').replace(/(^| )(?:حتما|دارد(?= می))(?= |$)/g, '').split(' ');
    if (w.length > 1 && w[w.length - 2].endsWith('ه') && /^(?:است|باشد|بود)$/.test(w[w.length - 1])) w.pop(); // شده است ← شده
    if (w.length < 2) return null;
    const v = w.pop();
    let neg = isneg(v), verb;
    if (/^(?:است|هست|هستند|باشد|باشند|بود|نیست|نیستند|نبود|نباشد|اند)$/.test(v)) verb = 'است';
    else if (/^ن?(?:ب?شود|شوند|شده|شد|میشود|میشوند)$/.test(v) || /^نمیشود$/.test(v)) verb = 'است'; // «خاموش می‌شود» و «خاموش است» یک وضعیت‌اند
    else if (/^(?:می|ب|ن)?(?:آید|آیند|اید|ایند|آمده|آمد|یاید|یاد)$/.test(v.replace(/^(?:نمی|می)/, 'می'))) verb = 'آمد';
    else if (/(?:د|ند|ه)$/.test(v)) verb = v.replace(/^(?:نمی|می|ن(?=بار|رفت|آمد|خوان|تاب|رسید|وز|ب)|ب(?=\S{3}))/, '').replace(/^ب(?=بار|رو|خوان|تاب|رس|وز)/, '').replace(/ه$/, '').replace(/(?:ید|ند|د)$/, '');
    else if (v.endsWith('ند')) verb = 'است';
    else return null;
    return { t: plural(w.join(' ')) + ' ' + verb, neg };
  }
  function conditional(text) {
    const ss = sentences(text);
    if (ss.length < 3 || !/(?:^|[.؟] ?)(?:اگر|وقتی|هر وقت) /.test(text)) return null;
    const q = ss.pop().replace(/^(?:آیا|پس آیا|پس|حالا آیا) /, '').replace(/^آیا /, '').replace(/حتما /, '').replace(/(خاموش|روشن) است$/, '$1 است');
    const rules = [], facts = new Map(), given = [];
    for (let s of ss) {
      s = s.replace(/^(?:و )?(?:هر وقت|وقتی(?: که)?) /, 'اگر ').replace(/^(اگر [^،]+? (?:باشد|شود|بشود)) (?!،)/, '$1، ');
      const m = /^(?:و )?اگر (.+?)(?:،| آنگاه| آن گاه| پس) (?:آنگاه |پس |آن وقت )?(.+)$/.exec(s);
      if (m) { const a = clause(m[1]), b = clause(m[2]); if (!a || !b) return null; rules.push({ a, b, s }); continue; }
      const f = clause(s);
      if (!f || facts.has(f.t) && facts.get(f.t).neg !== f.neg) return null;
      facts.set(f.t, { neg: f.neg, why: s });
    }
    const goal = clause(q);
    if (!rules.length || !facts.size || !goal) return null;
    const known = t => rules.some(r => r.a.t === t || r.b.t === t);
    if (![...facts.keys()].every(known) || !known(goal.t)) return null; // حقیقتی که به هیچ شرطی وصل نیست یعنی بد فهمیده‌ایم
    for (let grew = true; grew;) {
      grew = false;
      for (const r of rules) {
        const a = facts.get(r.a.t), b = facts.get(r.b.t);
        if (a && a.neg === r.a.neg && !b) { facts.set(r.b.t, { neg: r.b.neg }); given.push(`${r.s} + مقدمش برقرار است ⇒ تالی برقرار است`); grew = true; }
        else if (b && b.neg !== r.b.neg && !a) { facts.set(r.a.t, { neg: !r.a.neg }); given.push(`${r.s} + تالی‌اش برقرار نیست ⇒ مقدم هم برقرار نیست (رفع تالی)`); grew = true; }
      }
    }
    const hit = facts.get(goal.t);
    if (hit) return out(hit.neg === goal.neg ? '**بله.**' : '**نه.**', given.length ? given : ['مستقیم گفته شده است']);
    return out('**نتیجه قطعی نمی‌شود.** مقدمه‌ها این را نه ثابت می‌کنند و نه رد.', ['از برقرار بودنِ تالی یا برقرار نبودنِ مقدم چیزی نتیجه نمی‌شود']);
  }
  function syllogism(text) {
    const ss = sentences(text);
    if (ss.length < 3) return null;
    const q = ss.pop().replace(/^(?:پس )?آیا /, '');
    /* «ملوس گربه ست» در متن محاوره به «ملوس گربه است» تبدیل شده */
    const pred = x => plural(x.replace(/(\S)(?:اند)$/, '$1').replace(/(\S{4,}ار)ا(?=ن?$| )/g, '$1').trim());
    const read = s => {
      let m;
      s = s.replace(/^(?:و|اما|ولی) /, '');
      const end = '(?: (است|هست|هستند|اند|نیست|نیستند)|(ند|ن))';
      if ((m = new RegExp(`^(?:همه|همه ی|همهی|تمام|هر) ([\\u0621-\\u06CC]+(?: ها)?) (.+?)${end}$`).exec(s))) return { all: true, a: pred(m[1]), b: pred(m[2]), neg: /^نی/.test(m[3] || '') };
      if ((m = /^(?:همه|همه ی|تمام|هر) (\S+(?: ها)?) (.+?) دارند$/.exec(s))) return { all: true, a: pred(m[1]), b: pred(m[2]) + ' دارد', neg: false };
      if ((m = /^هیچ ([\u0621-\u06CC]+) (.+?) (?:نیست|نیستند)$/.exec(s))) return { all: true, a: pred(m[1]), b: pred(m[2]), neg: true };
      if ((m = /^هیچ ([\u0621-\u06CC]+?)(?: ای)? (.+?) ندارد$/.exec(s))) return { all: true, a: pred(m[1]), b: pred(m[2]) + ' دارد', neg: true };
      if ((m = /^(\S+) (.+?) (دارد|ندارد)$/.exec(s)) && !/^(?:هر|همه|تمام|هیچ|بعضی|برخی)$/.test(m[1])) return { x: m[1], b: pred(m[2]) + ' دارد', neg: m[3] === 'ندارد' };
      if (/^(?:بعضی|برخی)(?: از)? .+ (?:است|هستند|اند|نیستند)$|^(?:بعضی|برخی) .+ند$/.test(s)) return { some: true };
      if ((m = /^(\S+) (\S+) دار است$/.exec(s))) return { x: m[1], b: m[2] + ' دار', neg: false };
      if ((m = /^(.+?) (\S+) (است|هست|نیست)$/.exec(s))) return { x: m[1].replace(/ یک$/, ''), b: pred(m[2]), neg: m[3] === 'نیست' };
      return null;
    };
    const rules = [], facts = [];
    for (const s of ss) {
      const r = read(s);
      if (!r) return null;
      if (r.all) rules.push({ ...r, s }); else if (!r.some) facts.push({ ...r, s });
    }
    if (!rules.length || /^(?:بعضی|برخی|هیچ)/.test(q)) return null;
    const goal = read(q);
    if (!goal || goal.some) return null;
    const cls = new Set(rules.flatMap(r => [r.a, r.b]));
    /* «این پرنده سیاه است»: هم عضو پرنده است، هم سیاه */
    const who = new Map(), steps = [];
    const set = (x, c, neg, why) => {
      const k = x + '|' + c;
      if (who.has(k)) return false;
      who.set(k, neg); if (why) steps.push(why);
      if (!neg && COLORS.includes(c)) for (const o of COLORS) if (o !== c && cls.has(o)) set(x, o, true, `${x} ${c} است، پس ${o} نیست`);
      return true;
    };
    if (goal.all) facts.push({ x: 'یک نمونه', b: goal.a, neg: false, s: `فرض: یک ${goal.a}` });
    else {
      const m = /^(?:این|آن) (\S+)$/.exec(goal.x);
      if (m && cls.has(m[1])) set(goal.x, m[1], false);
    }
    for (const f of facts) {
      const m = /^(?:این|آن) (\S+)$/.exec(f.x);
      if (m && cls.has(m[1])) set(f.x, m[1], false);
      if (!cls.has(f.b) && !COLORS.includes(f.b)) return null;
      set(f.x, f.b, f.neg, f.s);
    }
    for (let grew = true; grew;) {
      grew = false;
      for (const [k, neg] of [...who]) {
        const [x, c] = k.split('|');
        for (const r of rules) {
          if (!neg && r.a === c) grew = set(x, r.b, r.neg, `${r.s} ⇒ ${x} ${r.b} ${r.neg ? 'نیست' : 'است'}`) || grew;
          if (r.b === c && neg !== r.neg) grew = set(x, r.a, true, `${r.s} ⇒ ${x} ${r.a} نیست (رفع تالی)`) || grew;
        }
      }
    }
    const x = goal.all ? 'یک نمونه' : goal.x, b = goal.b;
    if (!cls.has(b)) return null;
    const hit = who.get(x + '|' + b);
    if (hit !== undefined) return out(hit === goal.neg ? '**بله.**' : '**نه.**', steps);
    if (!goal.all && ![...who.keys()].some(k => k.startsWith(x + '|'))) return null;
    return out('**نتیجه قطعی نمی‌شود.** از این مقدمه‌ها نمی‌توان آن را ثابت یا رد کرد.', steps);
  }

  /* ───── دانسته‌های پایه ───── */
  const STOP = new Set('چه کسی کی کیست کیه چیست چیه چی کدام کدوم کجا کجاست چند چقدر است هست هستند بود را از در به که و یا آیا میشود میشه شده شد شود یک این آن اسم نام معروف میدانی میدونی بگو لطفا من برای دارد دارند میدهد نامیده اثر کرد کرده میکند چندتا تا عدد حدود برابر کشور کتاب بگویید میگویند است؟ ی ای اش داروی خانمی قسمت کار انجام اسمش میگویند تقریبا دمایی شهر شهره'.split(' '));
  const SYN = [[/^(?:نویسنده|نوشت|نوشته|سرود|سروده|اثر|خالق|شاعر|مولف)$/, 'اثر'], [/^(?:کاشف|کشف)$/, 'کشف'], [/^(?:خانم|زن)$/, 'زن'], [/^(?:آدم|انسان)$/, 'انسان'], [/^(?:بزرگسال|بالغ)$/, 'بالغ'], [/^(?:استخوان)$/, 'استخوان'], [/^(?:تقریبا|حدود)$/, 'حدود'], [/^(?:برق|الکتریکی)$/, 'الکتریکی'], [/^(?:ساخت|ساخته|بنیان|بنا|تاسیس|پایه)$/, 'بنیان'], [/^(?:نخستین|اولین)$/, 'اولین'], [/^(?:بلندترین|مرتفعترین)$/, 'بلندترین'], [/^(?:اندازهگیر|اندازه|سنجید|میسنجد)$/, 'اندازه'], [/^(?:نهاد|گذاشت|نهاده)$/, '']];
  const EXTRA = new Set(['گذار', 'گیری', 'گرفت', 'مربوط', 'عنوان']);
  function words(s) {
    return norm(s).replace(/[^\u0621-\u06CCa-zA-Z0-9\s.]/g, ' ').replace(/\.(?!\d)/g, ' ').split(/\s+/).map(w => {
      if (/^(?:های|ها|هایی)$/.test(w)) return '';
      w = w.replace(/(\S{3,})(?:هایی|های|ها)$/, '$1');
      for (const [r, v] of SYN) if (r.test(w)) return v;
      return w;
    }).filter(Boolean);
  }
  let index = null;
  const build = () => index || (index = FACTS.map(f => ({ f, set: new Set(words(f)) })));
  function lookup(text) {
    const q = formal(norm(text)).replace(/[؟?!.]+$/, '').replace(/مرکز حکومت/g, 'پایتخت').replace(/زمین لرزه/g, 'زلزله').replace(/منجمد میشود/g, 'یخ میزند').replace(/اندازه گیری /g, '').replace(/رصدخانه|رصدخونه/g, 'رصدخانه');
    if (q.length > 90 || /[.؟?\n:]/.test(q.replace(/(\d)\.(\d)/g, '$1$2')) || /(?:^| )(?:چرا|چگونه|چطور|نیست|غیر|بدون|من|تو|ما|امروز|الان|بنویس|بساز|ترجمه)(?: |$)/.test(q)) return null;
    if (!/(?:^| )(?:چیست|چیه|کیست|کیه|کجاست|کجا|کدام|کدوم|چند|چندتا|چقدر|چه|کی|چی)(?: |$)/.test(q)) return null;
    const all = words(q), terms = all.filter(w => !STOP.has(w) && !EXTRA.has(w));
    const verbs = all.filter(w => w === 'اثر');
    const need = [...new Set([...terms, ...verbs])];
    const define = /^(\S+(?: \S+)?) (?:چیست|چیه)$/.exec(q);
    if (need.length < 2 && !(define && need.length === 1)) return null;
    let hits = build().filter(x => need.every(t => x.set.has(t)));
    if (define && need.length === 1) hits = hits.filter(x => words(x.f)[0] === need[0]);
    if (/(?:^| )(?:چند|چندتا|چقدر)(?: |$)/.test(q)) hits = hits.filter(x => /[0-9۰-۹]|(?:^| )(?:یک|دو|سه|چهار|پنج|شش|هفت|هشت|ده|دوازده|شصت|صد|هزار|بیست|هفتاد)(?: |$)/.test(x.f.replace(/\u200c/g, ' ')));
    /* جواب باید چیزی بیش از خودِ پرسش داشته باشد */
    hits = hits.filter(x => [...x.set].some(w => !need.includes(w) && !STOP.has(w)));
    if (!hits.length) return null;
    hits.sort((a, b) => a.set.size - b.set.size);
    const best = hits.filter(x => x.set.size <= hits[0].set.size + 1).slice(0, 3);
    if (hits.length > 4 && need.length < 2) return null;
    return out(best.map(x => x.f + '.').join('\n'), [`همه‌ی واژه‌های کلیدیِ پرسش (${need.join('، ')}) در این گزاره هست`, 'منبع: دانسته‌های پایه (آزمایشگاه YCCA-APCA)؛ درستیِ آن جداگانه بازبینی نشده'], 'دانسته‌ی پایه');
  }

  const SOLVERS = [weekday, inventory, quantities, disjunction, ordering, kinship, conditional, syllogism];
  /** استدلال روی خودِ پیام؛ null یعنی «کار من نیست» */
  function solve(raw) {
    const s = String(raw || '');
    if (s.length > 500 || /^\s*[^.؟?\n]{0,30}[:：]/.test(s) || /```|https?:/.test(s)) return null;
    const t = formal(norm(s));
    for (const f of SOLVERS) { const r = f(t); if (r) return r; }
    return null;
  }
  const api = { solve, lookup, norm };
  if (node) module.exports = api; else root.Comprehend = api;
})(typeof window !== 'undefined' ? window : globalThis);
