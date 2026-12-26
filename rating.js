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
    const small = 'font:inherit;font-size:.8em;background:transparent;color:inherit;border:1px solid #ffffff30;border-radius:10px;padding:5px 12px';
    const toggle = document.createElement('button'); toggle.type = 'button'; toggle.textContent = '📝 توضیحات'; toggle.style.cssText = small + ';display:block;margin:6px auto';
    const panel = document.createElement('div'); panel.hidden = true;
    const field = text => { const a = document.createElement('textarea'); a.rows = 2; a.placeholder = text; a.dir = 'auto'; a.style.cssText = small + ';font-size:16px;width:100%;box-sizing:border-box;margin-bottom:6px'; return a; };
    const why = field('چرا این نمره را دادی؟'), right = field('جواب درست چه بود؟ (اختیاری)');
    const keep = document.createElement('button'); keep.type = 'button'; keep.textContent = 'ذخیره'; keep.style.cssText = small;
    const d = root.DialogHub.detail(ask); why.value = d.note || ''; right.value = d.fix || '';
    keep.onclick = () => { keep.textContent = root.DialogHub.explain(ask, why.value, right.value, src) ? '✓ ذخیره شد' : 'حافظه پر است'; };
    why.oninput = right.oninput = () => { keep.textContent = 'ذخیره'; };
    toggle.onclick = () => { panel.hidden = !panel.hidden; };
    panel.append(why, right, keep);
    box.append(r, out, toggle, panel);
    return box;
  }
  root.Rating = { widget };
})(window);
