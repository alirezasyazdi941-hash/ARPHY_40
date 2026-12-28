// node test-state20.js  — ۲۰ آزمون سخت زنجیره‌ی پیامد و حافظه‌ی وضعیت
const C = require('./composer.js'), S = require('./statelog.js');
const t0 = Date.parse('2026-01-01T08:00:00Z');
const reset = () => S.handle('ثبت پاک کن', t0);
const rec = (...l) => { reset(); l.forEach((x, i) => S.handle('ثبت: ' + x, t0 + i * 1000)); };
const ask = q => S.handle(q, t0 + 60000)?.text || '';
const st = who => [...S.statesOf(who).active.keys()].sort().join(',');
const chain = x => C.handle('زنجیره: ' + x).text;
const T = [
  ['نفی: نخوردن تشنگی را برطرف نمی‌کند', () => { rec('علی دوید', 'علی آب نخورد'); return st('علی') === 'تشنه,خسته' && S.statesOf('علی').active.size === 2 && !/نفهمیدم/.test(S.handle('ثبت: علی نان نخورد', t0).text); }],
  ['نفیِ دویدن حالتی نمی‌سازد', () => { rec('علی ندوید'); return st('علی') === ''; }],
  ['«دیگر تشنه نیست»', () => { rec('علی تشنه است', 'علی دیگر تشنه نیست'); return st('علی') === '' && /احتمالاً نه/.test(ask('علی تشنه است؟')); }],
  ['حالت متضاد: «سیر است»', () => { rec('علی گرسنه است', 'علی سیر است'); return st('علی') === ''; }],
  ['پرسش درباره‌ی حالت متضاد', () => { rec('علی دوید', 'علی آب خورد'); return /احتمالاً بله/.test(ask('علی سیراب است؟')); }],
  ['عطف «و» با کننده‌ی محذوف', () => { rec('علی دوید و آب خورد'); return st('علی') === 'خسته'; }],
  ['کننده‌ی محذوف بعد از «،»', () => { rec('علی دوید، آب خورد'); return st('علی') === 'خسته'; }],
  ['کننده‌ی محذوف بعد از «سپس»', () => /رفع تشنگی/.test(chain('علی دوید سپس آب نوشید'))],
  ['قید زمان مفعول نیست', () => { rec('علی دوید', 'علی دیروز آب خورد'); return st('علی') === 'خسته'; }],
  ['ابزار/ظرف مفعول نیست', () => { rec('علی دوید', 'علی یک لیوان آب خورد'); return st('علی') === 'خسته'; }],
  ['تردید ثبت نمی‌شود', () => { rec('علی تشنه است', 'علی شاید آب خورد'); return st('علی') === 'تشنه'; }],
  ['پرسش در زنجیره رویداد نیست', () => !/رفع تشنگی/.test(chain('علی تشنه است، علی آب خورد؟'))],
  ['آینده رخداد نیست', () => { rec('علی تشنه است', 'علی آب خواهد خورد'); return st('علی') === 'تشنه'; }],
  ['جدایی افراد', () => { rec('علی دوید', 'سارا آب خورد'); return st('علی') === 'تشنه,خسته' && st('سارا') === ''; }],
  ['مفعول نامناسب رفع نمی‌کند', () => { rec('علی تشنه است', 'علی نان خورد'); return st('علی') === 'تشنه'; }],
  ['نام ناشناس پس از اعلام حالت', () => { rec('امیر تشنه است', 'امیر آب خورد'); return st('امیر') === ''; }],
  ['بی‌جان کننده نمی‌شود', () => { rec('ماشین رفت', 'باران آمد'); return S.statesOf('ماشین').active.size === 0 && /نمی|^$/.test(ask('وضعیت باران') || ''); }],
  ['نقل‌قول منبعش را حفظ می‌کند', () => { rec('سارا گفت علی دوید و آب خورد'); return (ask('تاریخچه علی').match(/به گفته‌ی سارا/g) || []).length === 2; }],
  ['ترتیب مهم است', () => { rec('علی آب خورد', 'علی دوید'); return st('علی') === 'تشنه,خسته'; }],
  ['حذف آخرین ثبت (اصلاح خطا)', () => { rec('علی تشنه است', 'علی آب خورد'); S.handle('ثبت حذف آخر', t0); return st('علی') === 'تشنه'; }],
];
let ok = 0;
T.forEach(([n, f], i) => { let r = false; try { r = !!f(); } catch {} ok += r; console.log(`${r ? '✓' : '✗'} ${i + 1}. ${n}`); });
reset();
console.log(`${ok}/${T.length}`);
if (ok !== T.length) process.exitCode = 1;

/* ماژول خودکارسازی */
const assert = require('assert'), A = require('./state-auto.js');
reset();
assert.deepEqual(A.selfCheck().failed, []);
assert.equal(A.handle('علی دوید'), null, 'پیش‌فرض خاموش');
A.handle('ثبت خودکار روشن');
assert(/ثبت خودکار/.test(A.handle('علی دوید و آب خورد').text) && st('علی') === 'خسته');
for (const q of ['علی تشنه است؟', 'علی شاید آب خورد', 'امتحان دارم', 'هوا خوب است', 'علی کتاب خواند']) assert.equal(A.handle(q), null, q);
A.handle('ثبت خودکار خاموش'); reset();
console.log('state-auto: OK', A.selfCheck().total);

/* واژگان گسترده */
const X = require('./state-lex.js');
rec('علی خسته شد', 'علی کار کرد'); assert.equal(st('علی'), 'خسته');
rec('سارا غمگین است', 'سارا خوشحال شد'); assert.equal(st('سارا'), 'خوشحال');
rec('علی گزارش داد', 'علی آشپزی نکرد'); assert(/ثبت شده/.test(ask('آیا علی گزارش داده است؟')));
rec('سارا نگران نشد'); assert.equal(st('سارا'), ''); reset();
assert.equal(A.handle('هوا خوب است'), null);
console.log('lex: OK | حالت', X.STATES.length, '| فعل مرکب', X.VERBS.size);

/* زنجیره‌ی پیامد */
const Z = require('./state-chains.js');
assert.deepEqual(X.STATES.filter(s => !Z.state(s)), []);
assert([...X.VERBS].every(v => Z.forVerb(v)?.steps.length >= 3));
assert(/زنجیره‌ی محتمل: رفع نقص/.test(chain('علی تعمیر کرد')));
assert(!/زنجیره|پیامد/.test(chain('علی تعمیر نکرد')));
rec('علی خسته است', 'علی استراحت کرد'); assert.equal(st('علی'), '');
rec('سارا کار کرد'); assert.equal(st('سارا'), 'خسته');
assert(/کار کردن|پیشرفت/.test(C.handle('پیامد: کار کردن').text));
console.log('chains: OK');

/* حالت‌های مشتق */
assert(X.STATES.length >= 3230, String(X.STATES.length));
assert(X.STATES.every(s => Z.state(s)?.length >= 3));
rec('ماشین تعمیرنشده است', 'ماشین تعمیر شده است'); assert.equal(st('ماشین'), 'تعمیر‌شده'.replace('‌', '‌'));
assert(/امکان/.test(C.handle('پیامد: قابل‌تعمیر').text));
assert(/زنجیره‌ی محتمل: رفع نقص/.test(chain('ماشین تعمیرشده است')));
reset();
console.log('derived: OK | حالت', X.STATES.length, '| عمومی', X.STATES.filter(s => Z.generic(s)).length);
