/* پیشنهاد واژه‌ی بعدی بالای کادر پیام، از توزیع n-gram متن درسنامه و پیام‌های خود کاربر. همه روی همین دستگاه. */
(function (root) {
  function mount({ box, input, base, mine, onFill }) {
    let model = null;
    const build = () => {
      if (model) return model;
      model = root.NextToken.suggester({ order: 3 });
      for (const t of base()) model.learn(t);
      for (const t of mine()) model.learn(t, 4); // زبان خود کاربر وزن بیشتری دارد
      return model;
    };
    const hide = () => { box.hidden = true; box.textContent = ''; };
    function accept(word, prefix) {
      const v = input.value;
      input.value = v.slice(0, v.length - prefix.length) + (prefix || !v || /\s$/.test(v) ? '' : ' ') + word + ' ';
      onFill();
      update();
    }
    function update() {
      const v = input.value;
      /* فقط وقتی مکان‌نما ته متن است و متن فارسی است */
      if (!v.trim() || input.selectionStart !== v.length || v.length > 2000 || !/[\u0621-\u06CC]/.test(v.slice(-40))) return hide();
      const { prefix, items } = build().suggest(v.slice(-200), 3);
      hide();
      for (const { word } of items) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = word;
        b.onpointerdown = e => e.preventDefault(); // صفحه‌کلید گوشی بسته نشود
        b.onclick = () => accept(word, prefix);
        box.appendChild(b);
      }
      box.hidden = !items.length;
    }
    input.addEventListener('input', update);
    return { update, hide, learn: text => model?.learn(text, 4) };
  }
  root.Suggest = { mount };
})(window);
