// node test-agent48.js — ایجنت کد، فهم عمومی و هماهنگ‌کننده
const assert = require('assert');
const A = require('./code-agent.js'), U = require('./understand.js'), K = require('./coordinator.js');
const lines = fs => fs.reduce((n, f) => n + f.code.split('\n').length, 0);

const small = A.handle('پروژه: فروشگاه\nمشتریان: نام، تلفن:تلفن، ایمیل:ایمیل\nفاکتورها: شماره، مشتری:مرجع(مشتریان)، مبلغ:عدد، وضعیت:انتخاب(باز|بسته)');
assert(small.art && /ارجاع‌ها درست/.test(small.text), small.text);
assert.equal(A.parseSpec('یک سیستم مدیریت کتابخانه با کتاب‌ها، اعضا و امانت‌ها بساز').sections.length, 3);
assert.equal(A.parseSpec('سایت فروشگاه بساز'), null);

const big = n => 'پروژه: بزرگ\n' + Array.from({ length: n }, (_, i) => `بخش ${i}: نام، مبلغ:عدد، تاریخ:تاریخ، فعال:بله خیر، ایمیل:ایمیل، تلفن:تلفن، نوع:انتخاب(a|b)، توضیح:متن بلند`).join('\n');
const n = Math.max(...Array.from({ length: 60 }, (_, i) => i + 1).filter(i => lines(A.generate(A.parseSpec(big(i)))) <= A.MAX_LINES));
const max = A.handle(big(n));
assert(lines(max.art.files) > 12000 && lines(max.art.files) <= 15000, String(lines(max.art.files)));
assert.equal(A.inspect(max.art.files).errors, 0);
assert(!A.handle(big(60)).art, 'بیش از سقف ساخته نشود');
console.log('بزرگ‌ترین پروژه:', n, 'بخش،', lines(max.art.files), 'خط');

const bad = A.inspect([{ name: 'index.html', lang: 'html', code: '<div id="a"><span id="a"></div>\n<script>document.getElementById("zz")</script>' }]);
assert(bad.errors >= 3, JSON.stringify(bad));
assert(A.inspect([{ name: 'a.css', lang: 'css', code: 'a { color: red;' }]).errors === 1);
assert(/خطای نحوی/.test(A.handle('تحلیل کد: const a = [1,;;').text));

assert.equal(U.tasks('۲+۲ را حساب کن و یک ماشین حساب بساز').length, 2);
assert.equal(U.tasks('علی و رضا کیستند؟').length, 1);
assert(U.handle('فهم: تا 1405/02/03 بدون سبد خرید سایت بساز').text.includes('بدون سبد'));
assert.equal(K.plan('یک سایت بساز'), null);
const plan = K.plan('یک لیست کار بساز؛ تحلیلش کن');
assert.equal(plan.tasks.length, 2);
assert(K.followUp(plan.tasks[1], small.art).text.includes('خط'));
const rep = K.report(plan, [small, { text: '؟', src: 'نمی‌دانم', unknown: true }]);
assert(rep.text.includes('۱ از ۲') && rep.confidence < 0.5);
console.log('agent48: OK');
