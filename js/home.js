/* الصفحة الرئيسية: الشجرة تنمو وحدها أول مرة في اليوم حين تصل إليها الشاشة، ثم الدائرة والأخبار والعيد من البيانات. */
(async function () {
  "use strict";
  const F = window.FZ, { kept, family, closed, visit, door, fontReady, treePeople } = window.FzUI;
  const $ = (id) => document.getElementById(id), clamp = (v) => Math.max(0, Math.min(1, v)), calm = matchMedia("(prefers-reduced-motion:reduce)");

  /* ---------- الدائرة والأخبار والعيد، وما لا شيء فيه يبقى مخفيًا ---------- */
  window.FzCircleCard($("home-circle"));
  for (const [id, fill] of [["home-news", (n) => window.FzNewsCard(n, 3)], ["home-eid", window.FzEidCard]]) {
    const got = fill($(id).querySelector("[data-fill]")); if (got) $(id).hidden = false;
    if (got === "door") for (const a of $(id).querySelectorAll(".home-top a")) a.remove(); /* باب الأخبار تحت عنوانها يكفي */
  }
  /* من لم يدخل يجد في آخر الصفحة باب الأسرة */
  if (!family) document.querySelector("#main>section:last-child .call__in").replaceChildren(window.FzUI.el("h2", {}, "أنت من الأسرة؟"), door("plain"));

  const watch = "IntersectionObserver" in window, hero = $("hero"), head = document.querySelector(".head"), land = $("land"), sky = $("sky"), earth = $("earth"), tip = $("tip");
  /* الرأس أخضر مع الشعار الكبير حتى تمر خلفه قمم حدّه، وبعدها يأخذ لون الصفحة وفيه الشعار الصغير */
  const past = (yes) => { head.classList.toggle("fz-inverse", !yes); head.classList.toggle("is-past", yes); };
  const crest = hero.nextElementSibling.querySelector(".fz-peaks");
  if (watch) new IntersectionObserver((list) => { const e = list.at(-1); past(!e.isIntersecting && e.boundingClientRect.top < innerHeight / 2); }, { rootMargin: "-" + head.offsetHeight + "px 0px 0px 0px" }).observe(crest); else past(true);
  /* بقية الأقسام تظهر مرة واحدة حين يصل إليها النزول */
  if (watch && !calm.matches) {
    const eye = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { e.target.classList.add("is-in"); eye.unobserve(e.target); } }, { rootMargin: "0px 0px -14% 0px" });
    for (const s of document.querySelectorAll("#main>section:not([hidden],.hero,.land)")) if (s.getBoundingClientRect().top > innerHeight) { s.classList.add("is-late"); eye.observe(s); }
  }

  /* ---------- الشجرة في وسط الصفحة: الأرض عند الحد بين القسمين تمامًا والجذور في القسم الغامق ---------- */
  await fontReady();
  const View = window.FzTreeView, wide = matchMedia("(min-width:700px)"), touch = matchMedia("(pointer:coarse)");
  const TOP = 60, WIDE = 2540, DEEP = 4520; /* أعلى ورقة وعرض الأوراق وآخر الجذور بوحدات الرسم */
  /* هل تمس الأوراق العنوان أو الزر بهذا الحجم؟ لكل ثلاث وحدات من ارتفاع التاج سطر فيه أول الأوراق وآخرها */
  function clash(z, w, ground) {
    const at = land.getBoundingClientRect();
    return [...sky.firstElementChild.children].some((e) => {
      const b = e.getBoundingClientRect(), row = (y) => Math.max(0, Math.floor((View.GROUND - (ground - (y - at.top)) / z) / 3)), right = b.left - at.left > w / 2;
      const free = (right ? b.left - at.left - w / 2 : w / 2 - (b.right - at.left)) - 32;
      return window.FZ_ART.crown.slice(row(b.top - 12), row(b.bottom + 12) + 1).some((r) => r.length && (right ? r.at(-1) - View.W / 2 : View.W / 2 - r[0]) * z > free);
    });
  }
  function frame(w, h) {
    /* على الشاشة الواسعة ترتفع الشجرة بين العنوان والزر، وفي الجوال تحتهما */
    const ground = earth.offsetTop, above = wide.matches ? 20 : sky.firstElementChild.getBoundingClientRect().bottom - land.getBoundingClientRect().top + 8;
    let z = Math.min((ground - above) / (View.GROUND - TOP), w / WIDE);
    if (wide.matches) for (let n = 0; n < 30 && clash(z, w, ground); n++) z *= 0.985;
    land.style.setProperty("--roots", Math.ceil((DEEP - View.GROUND) * z) + "px");
    return { x: View.W / 2, y: View.GROUND - (ground - h / 2) / z, z };
  }
  const nameless = closed("tree.html"); /* أوراق بلا أسماء، وكل ضغطة عليها باب */
  const view = new View($("tree"), {
    people: treePeople(), pan: false, frame,
    edge: () => sky.firstElementChild.getBoundingClientRect().right - parseFloat(getComputedStyle(sky.firstElementChild).paddingInlineStart) - land.getBoundingClientRect().left, /* البيت تحت العنوان وعلى حدّه */
    /* الأسماء صغيرة تحت الإصبع فتُفتح الشجرة كلها، وللفأرة يُفتح الاسم الذي ضُغط. ومن ضغط وهي تنمو اكتملت له في الحال */
    onPick(id) { if (up < 1 && !(id && rise && rise.shows(id))) hurry = true; else if (touch.matches || (id && nameless)) visit("tree.html"); else if (id) location.href = "tree.html" + F.link(typeof id === "string" ? F.daughter(id.slice(1)) : F.get(id)); },
    onRoot() { visit("tree.html#roots"); },
    onHover(id, at) {
      const [dad, n] = typeof id === "string" ? id.slice(1).split("-") : [], p = id && !nameless && F.get(dad || id); tip.hidden = !p; if (!p) return;
      tip.textContent = dad ? p.daughters[n] + " بنت " + F.names(p, 2) : F.names(p, 3);
      const w = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(land.clientWidth - w - 8, at[0] - w / 2)) + "px"; tip.style.top = (at[1] > 60 ? at[1] - 48 : at[1] + 24) + "px";
    },
  });
  wide.addEventListener("change", () => view.home(0));

  /* ---------- النمو مرة واحدة في اليوم ---------- */
  /* يبدأ حين تظهر الأرض التي تطلع منها، أو حين يقف الزائر وأكثر القسم أمامه، ثم يكمل وحده ولو نزل. والجذور تمتد بعد أن يبدأ */
  const today = window.FzDates.today(), QUICK = 350, ROOTS = 1700;
  let rise = null, up = 1, down = 1, hurry = false, last = 0;
  const show = () => land.classList.add("is-drawn");
  if (calm.matches || !watch || kept.get("fz-grown") === today) { view.board.ready.then(show); return; }
  rise = window.FzTreeRise(view); up = down = 0; rise.set(0, 0, true);
  await view.board.ready;
  /* أجزاء النمو لا تؤخر الشجرة: إذا طال وصولها ظهرت كاملة، ونمت في زيارة أخرى */
  const come = await Promise.race([rise.ready.then(() => !rise.lost), new Promise((ok) => setTimeout(ok, 4000))]);
  if (!come) { up = down = 1; rise.set(1, 1, true); show(); return; }
  show();
  const seen = () => { const at = land.getBoundingClientRect(), ground = at.top + sky.offsetHeight; return at.bottom < head.offsetHeight ? 2 : ground < innerHeight - 24 ? 1 : 0; };
  await new Promise((go) => {
    let still = 0;
    const look = () => { clearTimeout(still); if (seen()) return done(); if (land.getBoundingClientRect().top < innerHeight * 0.45) still = setTimeout(done, 450); };
    const done = () => { removeEventListener("scroll", look); go(); };
    addEventListener("scroll", look, { passive: true }); look();
  });
  kept.set("fz-grown", today);
  requestAnimationFrame(function step(t) {
    const dt = last ? Math.min(64, t - last) : 0; last = t;
    if (seen() === 2) up = down = 1; /* نزل عنها فلا يُرسم ما لا يُرى */
    up = clamp(up + dt / (hurry ? QUICK : rise.time * 1000)); if (up > 0.12) down = clamp(down + dt / (hurry ? QUICK : ROOTS));
    rise.set(up, down, true);
    if (up < 1 || down < 1) requestAnimationFrame(step);
  });
})();
