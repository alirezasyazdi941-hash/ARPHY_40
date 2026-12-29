// پیشنهاد واژه‌ی بعدی روی متن ناآموخته: چند درصد وقت واژه‌ی درست در ۱ یا ۳ پیشنهاد است: node eval-suggest.js
global.window = global; require('./chunks.js'); const C = global.CHUNKS, NT = require('./next-token.js');
for (const off of [0, 5]) {
  const test = new Set(Array.from({ length: 40 }, (_, i) => i * Math.floor(C.length / 40) + off));
  const s = NT.suggester();
  C.forEach((c, i) => { if (!test.has(i)) s.learn(c.text); });
  let n = 0, one = 0, three = 0, chars = 0, saved = 0;
  for (const i of test) {
    const w = NT.words(C[i].text).slice(0, 80);
    for (let j = 1; j < w.length; j++) {
      if (w[j] === '.') continue;
      const before = w.slice(0, j).join(' ') + ' ', items = s.suggest(before).items.map(x => x.word);
      n++; one += items[0] === w[j]; three += items.includes(w[j]);
      /* چند نویسه لازم نیست تایپ شود */
      chars += w[j].length + 1;
      for (let k = 0; k < w[j].length; k++) if (s.suggest(before + w[j].slice(0, k)).items.some(x => x.word === w[j])) { saved += w[j].length - k; break; }
    }
  }
  console.log(`دسته ${off}: ${n} واژه | حدس اول ${(100 * one / n).toFixed(1)}٪ | در سه پیشنهاد ${(100 * three / n).toFixed(1)}٪ | صرفه‌جویی تایپ ${(100 * saved / chars).toFixed(1)}٪`);
}
