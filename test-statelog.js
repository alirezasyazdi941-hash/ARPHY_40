// node test-statelog.js
const assert = require('assert'), S = require('./statelog.js');
const t0 = Date.parse('2026-01-01T08:00:00Z');
const has = (q, re, now = t0 + 60000) => { const r = S.handle(q, now); assert(r && re.test(r.text), q + ' => ' + r?.text); return r.text; };
assert.equal(S.handle('علی تشنه است؟'), null);
has('ثبت: علی دوید', /ثبت شد/, t0);
has('الان علی تشنه است؟', /احتمالاً بله/);
has('ثبت: سارا گفت علی آب نوشید', /ثبت شد/);
has('علی تشنه است؟', /احتمالاً نه.*به گفته‌ی سارا/s);
has('علی هنوز خسته است؟', /احتمالاً بله.*قدیمی/s, t0 + 7 * 36e5);
has('علی گرسنه است؟', /نمی‌دانم/);
has('آیا علی آب نوشیده است؟', /به گفته‌ی سارا.*نه تأیید/s);
has('آیا علی نان خورده است؟', /نمی‌دانم/);
console.log(has('وضعیت علی', /خسته/)); has('تاریخچه علی', /دوید/);
has('ثبت: هوا ابری بود', /ثبت نکردم/);
has('ثبت پاک کن', /خالی/);
assert.equal(S.handle('وضعیت علی'), null);
console.log('statelog: OK');
