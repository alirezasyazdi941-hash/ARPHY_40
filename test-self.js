const assert = require('assert'), S = require('./self-improve.js'), H = require('./router-hub.js');
assert(/دور ۱/.test(H.handle('تمرین کن').text)); assert(/کارنامه/.test(H.handle('کارنامه').text));
assert(S.pattern('پایتخت فرانسه کجاست', 'مرکز آلمان کدام شهره'));
assert.strictEqual(S.canon('مرکز آلمان'), 'پایتخت آلمان');
console.log('self: OK');
