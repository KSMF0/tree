/* عيد الفوزان: أرشيف الأعياد من الأحدث إلى الأقدم، والقادم قبلها بسطر هادئ.
   الكلام في البداية والفيديو في النهاية، وفي الجوال الكلام فوقه. يصدّر FzEidCard(مكان) للرئيسية و FzEid.edition(عيد, o) و coming(عيد, o) للوحة التحكم.
   o.holes = { مفتاح: { t: "المكان", opt: true } } لوحة التحكم وحدها: الخانة الفارغة تظهر بمكانها، وكل خانة لها data-f بمفتاحها */
(function () {
  "use strict";
  const F = window.FZ, D = window.FzDates, { el, live, family, door, rich, bare } = window.FzUI;
  /* film ما يُشغّل، و filmed هو أو بابه لمن لم يدخل */
  const film = (e) => (e.video && window.FzPlayer.read(e.video.url) ? e.video : null), filmed = (e) => film(e) || e.door === "film", poster = (e) => (e.video || {}).poster;
  /* القادم يصير من الأعياد السابقة إذا مضى يومه ولو لم تغيّر اللجنة حاله، وما لم يُكتب فيه شيء لا يظهر بعد يومه */
  const all = ((live.eids && live.eids.items) || []).filter((e) => !e.off).sort((a, b) => b.year - a.year), held = (e) => !e.soon || D.eidOver(e.year);
  const past = all.filter((e) => held(e) && (!e.soon || e.door || e.when || e.place || e.text || film(e) || (e.links || []).length || (e.program || []).length)), soon = all.filter((e) => !held(e)).reverse();

  const out = (href, text, cls) => el("a", { class: cls || "fz-btn", href, target: "_blank", rel: "noopener" }, text, el("span", { class: "sr-only" }, " يفتح في نافذة جديدة"));
  const links = (e) => (e.links || []).filter((l) => l.t && /^https?:\/\//i.test(l.u)).map((l, i) => out(l.u, l.t, i ? "fz-btn fz-btn--secondary" : ""));
  const year = (e) => [el("span", { class: "sr-only" }, "عيد "), F.num(e.year), el("span", { class: "sr-only" }, "هـ")];
  const name = (e) => bare(e.title) || "عيد الفوزان " + F.num(e.year) + "هـ", inline = (t) => rich(t).flatMap((p) => (p.tagName === "P" ? [...p.childNodes] : [p]));
  /* العنوان المعتاد يقوله الرقم الكبير وحده، ولا يُكتب إلا ما اختلف عنه */
  const special = (e) => { const t = bare(e.title).trim(); return t && t !== "عيد الفوزان " + F.num(e.year) + "هـ" ? el("p", { class: "eid__title", "data-f": "title" }, t) : null; };
  function spot(o, k, tag, cls, value) {
    if (value && (!Array.isArray(value) || value.length)) return el(tag, { class: cls || null, "data-f": k }, value);
    const h = o.holes && o.holes[k];
    return h ? el(tag, { class: ((cls || "") + " is-empty").trim(), "data-f": k }, h.t, h.opt ? el("small", {}, " " + (h.opt === true ? "اختياري" : h.opt)) : null) : null;
  }

  const place = (e, o) => [spot(o, "when", "p", "", e.when && inline(e.when)), spot(o, "place", "p", "", e.place)];
  const facts = (e, o) => el("div", { class: "eid__facts" }, special(e), place(e, o));
  function ways(e, o) {
    const L = links(e), map = /^https?:\/\//i.test(e.map || "") ? out(e.map, "الموقع", "fz-btn fz-btn--secondary") : null;
    if (map) map.dataset.f = "map";
    for (const l of L) l.dataset.f = "links";
    const shut = e.door && !(e.door === "film" && poster(e)) ? door(e.door) : null; /* وباب الفيديو على صورته */
    const all = [shut, ...(L.length ? L : [spot(o, "links", "span", "fz-btn")]), map || spot(o, "map", "span", "fz-btn fz-btn--secondary")].filter(Boolean);
    return all.length ? el("div", { class: "row eid__links" }, all) : null;
  }
  function show(e, o) {
    const v = film(e), usual = "فيديو عيد الفوزان " + F.num(e.year) + "هـ";
    if (!filmed(e)) return spot(o, "video", "div", "eid__film", null);
    const f = window.FzPlayer.make(v ? { url: v.url, title: v.title || usual, poster: v.poster, caption: !!v.title && v.title !== usual } : { door: true, title: usual, poster: poster(e), caption: false });
    if (f) f.dataset.f = "video"; return f;
  }
  function words(e, o) {
    const program = (e.program || []).filter((t) => t.trim()), list = spot(o, "program", program.length ? "ol" : "p", "", program.map((t) => el("li", {}, inline(t)))), text = spot(o, "text", "div", "story", e.text && rich(e.text));
    const all = [text, list && el("div", { class: "eid__program" }, el("h3", {}, "البرنامج"), list)].filter(Boolean);
    return all.length ? el("div", { class: "eid__words" + (all.length > 1 ? " eid__words--two" : "") }, all) : null;
  }
  /* head فارغ للأعياد المطوية لأن رقمها في سطرها */
  function body(e, o, head) {
    const f = show(e, o);
    return [el("div", { class: "eid__top" + (f ? " eid__top--film" : "") }, el("div", { class: "eid__say" }, head, facts(e, o)), f, ways(e, o)), words(e, o)];
  }
  const edition = (e, o = {}) => el("article", { class: "eid", id: o.holes ? null : "y" + e.year }, body(e, o, el("h2", { class: "eid__year", tabindex: "-1", "data-f": "year" }, year(e))));
  /* الأعياد الأقدم مطوية ولا يُبنى ما فيها إلا عند فتحها */
  function older(e) {
    const v = filmed(e), d = el("details", { class: "eid eid--old", id: "y" + e.year }, el("summary", {},
      el("h2", { class: "eid__year" }, year(e)), el("span", { class: "eid__brief" }, bare(e.place || e.when || (v ? "فيديو العيد" : ""))), el("span", { class: "eid__open", "aria-hidden": "true" })));
    d.addEventListener("toggle", () => { if (d.open && d.children.length === 1) d.append(el("div", { class: "eid__in" }, body(e, {}))); });
    return d;
  }
  /* القادم: اسمه والعبارة فقط ومعهما ما كتبته اللجنة له إن وُجد، أو بابه */
  const coming = (e, o = {}) => el("div", { class: "eid-soon", id: o.holes ? null : "y" + e.year }, el("h2", { "data-f": "year" }, "عيد " + F.num(e.year) + "هـ"),
    el("div", { class: "stack" }, e.text ? el("div", { "data-f": "text" }, rich(e.text)) : [el("p", {}, "الاستعداد له جارٍ" + (family ? " وتُعلن تفاصيله هنا" : "")), spot(o, "text", "p")], ways(Object.assign({}, e, { map: "" }), o.holes ? { holes: { links: o.holes.links } } : {})));

  /* في الرئيسية: آخر عيد له فيديو بموعده ومكانه، أو لا شيء */
  function card(root) {
    const e = past.find(filmed), v = e && film(e);
    if (root && !all.length && (live.eids || {}).door) { root.replaceChildren(el("div", { class: "home-top" }, el("h2", {}, "عيد الفوزان")), door("rest", "العيد للأسرة")); return "door"; } /* أبقاه المالك للأسرة */
    if (!root || !e) return false;
    root.replaceChildren(el("div", { class: "eid-card" },
      el("div", { class: "eid-card__text" }, el("h2", {}, name(e)), el("div", { class: "eid__facts" }, place(e, {})), el("a", { class: "fz-btn", href: "eid.html" }, "كل الأعياد")),
      window.FzPlayer.make(v ? { url: v.url, title: v.title || name(e), poster: v.poster, caption: false } : { door: true, title: name(e), poster: poster(e), caption: false })));
    return true;
  }
  window.FzEid = { edition, coming };
  window.FzEidCard = card;

  /* ---------- الصفحة نفسها ---------- */
  const box = document.getElementById("eids");
  if (!box) return;
  document.getElementById("eid-soon").append(...soon.map((e) => coming(e)));
  if (!soon.length) document.querySelector("main h1").classList.add("app-h"); /* في التطبيق لا يبقى الأخضر فارغًا حين لا يكون عيد قادم */
  /* ما بعد آخر فيديو يبقى مفتوحًا حتى لا يختفي الفيديو حين يُعلن عيد جديد بلا فيديو */
  const cut = Math.max(1, past.findIndex(filmed) + 1), old = past.slice(cut);
  if (past.length > 3) box.append(el("nav", { class: "chips eid-years", "aria-label": "الأعياد بالسنوات" }, past.map((e) => el("a", { class: "chip", href: "#y" + e.year }, F.num(e.year)))));
  box.append(...past.slice(0, cut).map((e) => edition(e)));
  if (old.length) box.append(el("section", { class: "eid-olds", "aria-label": "أعياد سابقة" }, old.map(older)));
  if (!past.length) box.append(el("p", { class: "lead" }, "تُجمع هنا أعياد الأسرة عامًا بعد عام"));

  /* #y1446 يفتح العيد ويقف عنده */
  function jump() {
    const at = /^#y\d{4}$/.test(location.hash) && document.getElementById(location.hash.slice(1));
    if (!at) return;
    if (at.tagName === "DETAILS") at.open = true;
    at.scrollIntoView();
    (at.querySelector("summary") || at.querySelector("[tabindex]") || at).focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", jump);
  box.addEventListener("click", (e) => { const a = e.target.closest(".eid-years a"); if (a && a.hash === location.hash) jump(); }); /* السنة نفسها مرة أخرى */
  document.fonts.ready.then(jump);
})();
