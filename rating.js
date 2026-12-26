/* نوار امتیاز زیر هر جواب: از ۱۰۰٪- (چپ) تا ۱۰۰٪+ (راست) */
(function (root) {
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const label = v => v === 0 ? 'امتیاز: ۰٪' : `امتیاز: ${v > 0 ? '+' : '−'}${fa(Math.abs(v))}٪`;
  function widget(ask, src) {
    const box = document.createElement('div'); box.className = 'rate'; box.style.cssText = 'margin-top:10px';
    const out = document.createElement('div'); out.style.cssText = 'font-size:.8em;opacity:.75;text-align:center';
    const r = document.createElement('input');
    Object.assign(r, { type: 'range', min: -100, max: 100, step: 10, dir: 'ltr' });
    r.setAttribute('aria-label', 'امتیاز این جواب');
    r.style.cssText = 'width:100%;height:32px;touch-action:pan-y;accent-color:#a855f7';
    const saved = root.DialogHub.rating(ask);
    r.value = saved ?? 0; out.textContent = saved == null ? 'بکش تا امتیاز بدهی' : label(saved) + ' ✓';
    r.oninput = () => { out.textContent = label(+r.value); };
    r.onchange = () => { root.DialogHub.rate(ask, +r.value, src); out.textContent = label(+r.value) + ' ✓ ثبت شد'; };
    box.append(r, out);
    return box;
  }
  root.Rating = { widget };
})(window);
