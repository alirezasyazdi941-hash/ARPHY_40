// آزمون رمزگشایی تقویت‌شده با حافظه روی متن‌های ناآموخته (درسنامه، نه اطلس): node eval-decoding.js [N]
const fs = require('fs'), vm = require('vm');
global.window = global; require('./chunks.js'); const C = global.CHUNKS, H = require('./hybrid.js');
const ctx = { postMessage() {}, TextEncoder, TextDecoder, Float32Array, Int8Array, Float64Array, Map, Set, Math, Array, Uint8Array, console, NextToken: require('./next-token.js') };
vm.createContext(ctx); vm.runInContext(fs.readFileSync('llm-worker.js', 'utf8') + '\nthis.load=load;this.generate=generate;this.setBackground=setBackground;', ctx);
const bin = fs.readFileSync('alireza-yazdi-mini.bin'); ctx.load(JSON.parse(fs.readFileSync('alireza-yazdi-mini.json', 'utf8')), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
/* پیکره‌ی پس‌زمینه بدون متن‌های آزمون. BG=0 برای رفتار قبلی، OFFSET برای دسته‌ی آزمون دیگر */
const OFF = +process.env.OFFSET || 0;
if (process.env.BG !== '0') {
  const n = +process.argv[2] || 80, st = Math.floor(C.length / n), test = new Set(Array.from({ length: n }, (_, i) => i * st + OFF));
  ctx.setBackground(C.filter((_, i) => !test.has(i)).map(c => c.text));
}
const W = s => H.norm(s).split(/\s+/).filter(w => w.length > 1);
const N = +process.argv[2] || 80, step = Math.floor(C.length / N), rows = {};
for (const lam of [0, .4, .8, 1.2]) rows[lam] = { unsup: 0, words: 0, cov: 0, empty: 0 };
for (let i = 0; i < N; i++) {
  const c = C[i * step + OFF], pass = c.text.slice(0, 700), q = c.title.replace(/\(.*\)/, '').trim() + ' چیست؟';
  const ref = new Set(W(c.text.split(/[.؟!]/)[0])), sup = new Set(W(pass));
  for (const lam of Object.keys(rows)) {
    const g = ctx.generate('منبع: ' + pass.slice(0, 320) + '\nپرسش: ' + q + '\nپاسخ:', 60, 0, () => {}, pass, +lam), ws = W(g.text ?? g), r = rows[lam];
    if (!ws.length) r.empty++; r.words += ws.length; r.unsup += ws.filter(w => !sup.has(w)).length; r.cov += [...ref].filter(w => ws.includes(w)).length / Math.max(1, ref.size);
  }
}
console.log(`N=${N} متن ناآموخته، حریصانه (greedy)، حداکثر ۶۰ توکن\nλ | واژهٔ بی‌پشتوانه٪ | پوشش جملهٔ اول٪ | خروجی خالی`);
for (const [l, r] of Object.entries(rows)) console.log(`${l} | ${(100 * r.unsup / Math.max(1, r.words)).toFixed(1)} | ${(100 * r.cov / N).toFixed(1)} | ${r.empty}`);
