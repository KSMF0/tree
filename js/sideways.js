/* ما يطول في الجوال يُعرض أفقيًا: عناوين الأقسام شريط يُسحب، ويُعرض منها قسم واحد يتبدل بالضغط أو بسحب الصفحة يمينًا ويسارًا.
   وعلى الشاشة الواسعة تبقى الأقسام متتابعة كلها، والشكل في site.css.
   FzSideways(عنصر أبناؤه الأقسام، {label, at, onpick}) وما فيه data-strip يعمل وحده.
   للأقسام القصيرة المستقلة مثل ما قالته الكتب. أما القصة المتصلة فتبقى عمودية ولا تُقطع في شريط */
(function () {
  "use strict";
  const { el, spot } = window.FzUI, narrow = matchMedia("(max-width:899.98px)"), calm = matchMedia("(prefers-reduced-motion:reduce)");

  function sideways(box, o = {}) {
    const parts = [...box.children], n = parts.length;
    if (n < 2) return null;
    const names = parts.map((p) => p.querySelector("h2,h3").textContent);
    let on = -1;
    const chips = names.map((t, i) => el("button", { type: "button", class: "chip", onclick: () => pick(i) }, t));
    const strip = el("div", { class: "strip rail", role: "group", "aria-label": o.label }, chips);
    box.classList.add("has-strip"); box.prepend(strip);

    const top = () => strip.scrollIntoView({ block: "start" });
    /* العنوان المختار يقف في وسط الشريط ما أمكن */
    function middle(quick) {
      const a = chips[on].getBoundingClientRect(), b = strip.getBoundingClientRect();
      strip.scrollBy({ left: (a.left + a.right - b.left - b.right) / 2, behavior: quick || calm.matches ? "auto" : "smooth" });
    }
    /* ما خفي يبقى يصل إليه بحث المتصفح والرابط القادم من نتائج البحث إلى جملة بعينها، وعندها يُفتح قسمه (beforematch) */
    const hide = () => parts.forEach((p, k) => { if (narrow.matches && k !== on) p.setAttribute("hidden", "onbeforematch" in p ? "until-found" : ""); else p.removeAttribute("hidden"); });
    parts.forEach((p, k) => p.addEventListener("beforematch", () => pick(k)));
    function show(i, quick) {
      on = Math.max(0, Math.min(n - 1, i));
      parts.forEach((p, k) => p.classList.toggle("is-on", k === on)); hide();
      chips.forEach((c, k) => { c.classList.toggle("chip--on", k === on); c.setAttribute("aria-pressed", k === on); });
      middle(quick);
    }
    function pick(i) { show(i); if (o.onpick) o.onpick(on); }

    /* السحب على الشاشة: إلى اليمين يأتي بالتالي لأن الأقسام مرتبة من اليمين إلى اليسار. وطرفا الشاشة للرجوع في المتصفح. ومن كبّر الصفحة بإصبعيه فسحبه تنقّل فيها */
    let x = 0, y = 0, live = false;
    box.addEventListener("touchstart", (e) => { const t = e.touches[0]; x = t.clientX; y = t.clientY; live = narrow.matches && e.touches.length === 1 && !(window.visualViewport && visualViewport.scale > 1.01) && x > 24 && x < innerWidth - 24 && !e.target.closest(".strip"); }, { passive: true });
    box.addEventListener("touchend", (e) => {
      const t = e.changedTouches[0], dx = t.clientX - x, dy = t.clientY - y, to = on + (dx > 0 ? 1 : -1);
      if (!live || Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy) || to < 0 || to >= n) return;
      pick(to); if (strip.getBoundingClientRect().top < parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)) top(); /* خلف الرأس الثابت */
    }, { passive: true });
    narrow.addEventListener("change", () => { hide(); middle(true); });
    document.fonts.ready.then(() => middle(true));
    show(o.at || 0, true);
    return { show, top, find: (node) => parts.findIndex((p) => p.contains(node)) };
  }
  window.FzSideways = sideways;

  /* ما فُتح يبقى مفتوحًا عند الرجوع من صفحة أخرى */
  const was = (history.state && history.state.strips) || {};
  const all = [...document.querySelectorAll("[data-strip]")].map((box, k) => sideways(box, { label: box.dataset.strip, at: was[k], onpick(i) { was[k] = i; history.replaceState(Object.assign({}, history.state, { strips: was }), ""); } })).filter(Boolean);
  /* رابط إلى عنوان داخل قسم مطوي يفتح قسمه ويقف عند أوله */
  function jump() {
    const at = spot();
    if (!at || !narrow.matches) return;
    for (const s of all) { const i = s.find(at); if (i >= 0) { s.show(i, true); s.top(); return; } }
  }
  window.addEventListener("hashchange", jump);
  if (!Object.keys(was).length) document.fonts.ready.then(jump);
})();
