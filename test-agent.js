const assert = require('assert'), A = require('./agent.js'), S = require('./self-improve.js');
for (const [q, w] of [['۱۲ و ۵ را روی هم بریز', '۱۷'], ['از ۳۰ تا ۸ تا خوردم چند تا مانده', '۲۲'], ['هر جعبه ۶ تا مداد دارد، ۴ جعبه چند مداد', '۲۴'], ['۳۵ شکلات برای ۷ بچه، به هر کدام چند تا می‌رسد', '۵'], ['اختلاف ۴۰ با ۱۵', '۲۵']]) assert(A.math(q)?.text.includes(w), q);
assert.strictEqual(A.math('صفحه ۳ تا ۹ را خلاصه کن'), null);
assert.strictEqual(A.topic('کوه دماوند کجاست؟'), 'کوه دماوند');
assert(!A.relevant('کوه دماوند کجاست', 'الگوریتم ژنتیک'));
console.log('HELD', S.routeScore()); console.log('agent: OK');
