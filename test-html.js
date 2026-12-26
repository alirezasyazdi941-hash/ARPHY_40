const assert = require('assert'), S = require('./sources.js');
const t = S.htmlText('<!DOCTYPE html><head><style>body{a:b}</style></head><body><h1>عنوان جزوه‌ی هوش مصنوعی</h1><script>const a="body { margin: 0; } /* تنظیم ظاهر صفحه برای موبایل */", b="if (a) { return document.body; } // برگشت مقدار بدنه صفحه", c="در مسئله ارضای محدودیت به هر متغیر مقدار داده می‌شود.";</script></body>');
assert(!/body|DOCTYPE|return/i.test(t), t); assert(/ارضای محدودیت/.test(t) && /عنوان جزوه/.test(t));
console.log('html: OK');
