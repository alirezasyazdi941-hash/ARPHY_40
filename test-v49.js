// node test-v49.js — ارجاع، بازیابی با مترادف، موضوع اینترنتی
const assert = require('assert'), fs = require('fs');
global.window = global;
const F = require('./fusion.js'), W = require('./web.js');
const hist = [{ me: 1, text: 'ابن سینا کیست؟' }, { text: 'پزشک' }];
for (const q of ['او کجا به دنیا آمد؟', 'وی چه کتابی نوشت؟', 'آنجا چه خبر است؟']) assert(F.understand(q, hist).query.includes('ابن سینا'), q);
assert(!F.understand('من و او رفتیم', hist).pronoun);
for (const [q, t] of [['لطفاً درباره‌ی فتوسنتز توضیح بده', 'فتوسنتز'], ['فتوسنتز چیست؟', 'فتوسنتز'], ['در مورد حافظ برام بگو', 'حافظ'], ['پایتخت ژاپن کجاست', 'پایتخت ژاپن']]) assert.equal(W.topicOf(q), t, q);

/* بازیابی: پرسش با مترادف واژه‌ی متن. آزمون از خود واژه‌نامه ساخته می‌شود */
const entries = JSON.parse(fs.readFileSync('lex-fa-syn.json', 'utf8')).entries;
const pairs = entries.filter(([w, s]) => /^[\u0621-\u06CC]{3,}$/.test(w)).map(([w, s]) => [w, s[0].split(/[،,]/)[0].trim()])
  .filter(([w, x]) => /^[\u0621-\u06CC]{3,}$/.test(x) && w !== x).slice(0, 150);
const corpus = pairs.map(([w], i) => ({ text: `در گزارش شماره${i} واژه‌ی ${w} آمده است.` }));
const run = () => pairs.filter(([, x], i) => F.retrieve(corpus, `${x} شماره${i}`, { min: .7 }).hits[0]?.text === corpus[i].text).length;
F.setSynonyms([]); const before = run();
F.setSynonyms(entries); const after = run();
console.log(`بازیابی با مترادف: ${before} → ${after} از ${pairs.length}`);
assert(after > before + 50);
console.log('v49: OK');
