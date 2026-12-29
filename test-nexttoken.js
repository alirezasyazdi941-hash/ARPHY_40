// آزمون توزیع توکن بعدی: node test-nexttoken.js
const NT = require('./next-token.js');
let ok = 0, n = 0;
const t = (name, cond, got) => { n++; if (cond) ok++; else console.log('✗', name, got ?? ''); };
const sum = p => p.reduce((a, b) => a + b, 0), close = (a, b) => Math.abs(a - b) < 1e-9;

const lm = NT.ngram({ order: 2 });
t('بدون داده یکنواخت است', close(lm.dense([], 4)[0], .25));
lm.observe([0, 1, 2, 0, 1, 2, 0, 1, 3]);
for (const h of [[], [0], [0, 1], [3, 3]]) t('جمع احتمال ۱: ' + h, close(sum(lm.dense(h, 5)), 1), sum(lm.dense(h, 5)));
const p = lm.dense([0, 1], 5);
t('ادامه‌ی پرتکرار محتمل‌تر است', p[2] > p[3] && p[3] > p[4], Array.from(p));
t('توکن ندیده صفر نیست', p[4] > 0);

const m = NT.mixer(2);
for (let i = 0; i < 20; i++) m.update([.9, .1]);
t('کارشناس بهتر وزن بیشتر می‌گیرد', m.weights()[0] > .9, m.weights());
for (let i = 0; i < 20; i++) m.update([.1, .9]);
t('با عوض شدن متن، وزن برمی‌گردد', m.weights()[1] > .9, m.weights());
t('آمیزه توزیع است', close(sum(m.mix([NT.softmax([1, 2, 3]), NT.softmax([3, 2, 1])])), 1));
t('تردید', NT.uncertainty([1, 0]) === 0 && close(NT.uncertainty([.5, .5]), 1));

const s = NT.suggester();
s.learn('هوش مصنوعی شاخه‌ای از علوم رایانه است. هوش مصنوعی مفید است. هوش هیجانی مهم است.');
t('واژه‌ی بعدی', s.suggest('هوش ')?.items[0]?.word === 'مصنوعی', JSON.stringify(s.suggest('هوش ')));
t('کامل‌کردن واژه', s.suggest('هوش هی').items[0]?.word === 'هیجانی', JSON.stringify(s.suggest('هوش هی')));
t('نقطه پیشنهاد نمی‌شود', s.suggest('است ').items.every(x => x.word !== '.'));
t('متن خالی', Array.isArray(s.suggest('').items));

console.log(`${ok}/${n}`);
process.exitCode = ok === n ? 0 : 1;
