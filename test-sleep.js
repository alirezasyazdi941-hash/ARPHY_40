const assert = require('assert'), S = require('./sleep.js'), H = require('./dialog-hub.js');
assert.strictEqual(S.score(), 8, 'امتحان پایه');
let out; for (let i = 0; i < 30; i++) out = H.after('پرسش ' + i, 'پرسش ' + i, H.before('پرسش ' + i).reply || { text: 'ج', src: 'گفتگو' });
assert(/😴/.test(out.text), 'خواب خودکار');
H.before('قطاره بازم نیومد'); H.before('برچسب: گلایه');
assert(/۱ نمونه/.test(H.before('بخواب').reply.text));
console.log('sleep: OK');
