// کیفیت توزیع توکن بعدی روی متن ناآموخته (درسنامه): بیت بر توکن (کمتر بهتر) و درستی حدس اول.
// node eval-nexttoken.js [تعداد متن]
const fs = require('fs'), vm = require('vm');
global.window = global; require('./chunks.js'); const C = global.CHUNKS, NT = require('./next-token.js');
const sb = { postMessage() {}, TextEncoder, TextDecoder, Float32Array, Int8Array, Float64Array, Map, Set, Math, Array, Uint8Array, console, NextToken: NT };
vm.createContext(sb); vm.runInContext(fs.readFileSync('llm-worker.js', 'utf8') + '\nthis.load=load;this.step=step;this.encode=encode;this.info=()=>({bos:M.meta.bos,V:M.T.wte.rows});', sb);
const bin = fs.readFileSync('alireza-yazdi-mini.bin'); sb.load(JSON.parse(fs.readFileSync('alireza-yazdi-mini.json', 'utf8')), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const { bos, V } = sb.info();

const N = +process.argv[2] || 40, step = Math.floor(C.length / N);
const testIdx = new Set(Array.from({ length: N }, (_, i) => i * step + (+process.env.OFFSET || 0)));
/* پیکره‌ی پس‌زمینه‌ی n-gram: همه‌ی متن‌ها جز متن‌های آزمون */
const back = NT.ngram({ order: 3 });
C.forEach((c, i) => { if (!testIdx.has(i)) back.observe([bos, ...sb.encode(c.text)]); });

const names = ['مدل عصبی تنها', '+ حافظه‌ی همین متن (وزن ثابت ۰٫۳)', '+ حافظه‌ی همین متن (تطبیقی)', '+ حافظه + پیکره (تطبیقی)', 'فقط n-gram (بدون مدل عصبی)'];
const res = names.map(() => ({ bits: 0, hit: 0 }));
let total = 0;
for (const i of testIdx) {
  const ids = [bos, ...sb.encode(C[i].text)].slice(0, 200);
  const cache = NT.ngram({ order: 4 }), m2 = NT.mixer(2), m3 = NT.mixer(3), mn = NT.mixer(2);
  const hist = [];
  for (let pos = 0; pos < ids.length - 1; pos++) {
    const nn = NT.softmax(sb.step(ids[pos], pos, true, ids.length));
    cache.add(hist, ids[pos]); hist.push(ids[pos]);
    const ca = cache.dense(hist, V), bg = back.dense(hist, V), y = ids[pos + 1];
    const fixed = nn.map((p, t) => .7 * p + .3 * ca[t]);
    [nn, fixed, m2.mix([nn, ca]), m3.mix([nn, ca, bg]), mn.mix([ca, bg])].forEach((p, j) => {
      res[j].bits -= Math.log2(Math.max(p[y], 1e-12));
      res[j].hit += NT.best(p, 1)[0].token === y;
    });
    m2.update([nn[y], ca[y]]); m3.update([nn[y], ca[y], bg[y]]); mn.update([ca[y], bg[y]]);
    total++;
  }
}
console.log(`N=${N} متن ناآموخته، ${total} پیش‌بینی\nروش | بیت بر توکن | درستی حدس اول٪`);
names.forEach((n, j) => console.log(`${n} | ${(res[j].bits / total).toFixed(2)} | ${(100 * res[j].hit / total).toFixed(1)}`));
