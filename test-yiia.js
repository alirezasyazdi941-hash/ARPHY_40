// node test-yiia.js — با اینترنتِ ساختگی
global.window = global;
const W = require('./web.js'); let f = 0;
const ok = (c, m, x) => { f += !c; console.log(c ? '✓' : '✗', m, c ? '' : '→ ' + JSON.stringify(x)); };
const PAGE = 'تهران پایتخت ایران و پرجمعیت‌ترین شهر این کشور است. گربه جانوری پستاندار و گوشت‌خوار است.';
const json = o => ({ ok: true, json: async () => o });
let down = false;
W.setup({ fetch: async u => {
  if (down) throw Error('Failed to fetch');
  if (u.includes('crossref')) return json({ message: { items: [{ title: ['Urban growth of تهران'], URL: 'https://doi.org/10.1/x', issued: { 'date-parts': [[2024]] } }, { title: ['Unrelated cats'], URL: 'https://doi.org/10.1/y' }] } });
  return json({ query: { pages: { 1: { index: 1, title: 'تهران', fullurl: 'https://fa.wikipedia.org/wiki/T', extract: PAGE } } } });
} });
(async () => {
  let r = await W.run('یییا: تهران چیست؟');
  ok(/«تهران پایتخت ایران/.test(r.text) && r.text.indexOf('پایتخت') < 40 && r.links.length, 'نقل مستقیم با منبع', r.text);
  ok(/Urban growth/.test(r.text) && !/Unrelated/.test(r.text), 'فقط مقالهٔ مرتبط', r.text);
  r = await W.run('تحقیق: زرافه بنفش');
  ok(/نمی‌دانم/.test(r.text) && !r.links.length, 'بدون شاهد، حدس نمی‌زند', r.text);
  down = true; r = await W.run('یییا: اصفهان');
  ok(/^نشد/.test(r.text), 'قطعی شبکه', r.text);
  ok(W.match('یییا: ایران') && !W.match('یییا چیست'), 'تشخیص دستور');
  process.exit(f ? 1 : 0);
})();
