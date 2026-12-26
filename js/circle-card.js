/* الدائرة في بطاقة واحدة: FzCircleCard(عنصر) في الرئيسية وأول التطبيق، ومع {doc} لمعاينتها في لوحة التحكم.
   وما تشترك فيه مع العجلة: المضيف والأيام الباقية وزر الموقع */
(function () {
  "use strict";
  const { el, who, closed, door } = window.FzUI, C = window.FzCircle, D = window.FzDates;

  /* المضيف رابط إلى الشجرة. من لا يُعرف مكانه بدقة يفتح البحث باسمه ومن هو خارجها نص */
  function host(h, cls) {
    if (h.p && window.FZ.get(h.p)) return who(h.p, h.name, cls);
    return h.find && !closed("tree.html") ? el("a", { class: cls, href: "tree.html#find=" + encodeURIComponent(h.find) }, h.name) : el("span", { class: cls }, h.name);
  }
  const late = (h) => (h.late ? el("span", { class: "late" }, "رحمه الله") : null);

  /* كل رقم في الخط بعرض واحد، فيتباعد ٢١٩ إذا كبر ويتلاصق ٧٨. هنا الفراغ عن يسار كل رقم ويمينه بأجزاء الألف من حجمه، فيُضبط ما بين كل رقمين ويستوي ما حول العدد */
  const AIR = [[141, 146], [156, 162], [94, 100], [47, 53], [109, 100], [78, 68], [63, 53], [0, -10], [0, 6], [78, 84]], BETWEEN = 90;
  const digits = (t) => el("b", { class: "count__n" }, [...t].map((c, i, all) => {
    const air = (k) => AIR[all[k].charCodeAt(0) - 0x660], e = el("span", {}, c);
    e.style.marginLeft = ((i ? BETWEEN - air(i - 1)[1] : 0) - air(i)[0]) / 1000 + "em"; if (i === all.length - 1) e.style.marginRight = -air(i)[1] / 1000 + "em";
    return e;
  }));
  /* كم يومًا بقي، والعدد أكبر ما فيه */
  function count(days) {
    const t = C.left(days), m = /[٠-٩]+/.exec(t);
    return el("p", { class: "count" }, m ? [el("span", {}, t.slice(0, m.index).trim()), " ", digits(m[0]), " ", el("span", {}, t.slice(m.index + m[0].length).trim())] : el("b", { class: "count__word" }, t));
  }
  /* الأيام تتغير عند منتصف الليل وبانتهاء مساء الدائرة، والمتصفح يوقف الوقت حين تختفي الصفحة. redraw مرة واحدة، والناتج دالة تلغيه */
  function watch(meet, redraw) {
    const day = D.today(); let timer = 0;
    const wake = () => { if (!document.hidden) run(); }, stop = () => { clearTimeout(timer); document.removeEventListener("visibilitychange", wake); };
    function run() {
      clearTimeout(timer);
      if (D.today() !== day || C.over(meet)) { stop(); return redraw(); }
      timer = setTimeout(run, Math.min(...[D.moment(D.add(day, 1)), C.end(meet)].filter((t) => t > Date.now())) - Date.now() + 500);
    }
    document.addEventListener("visibilitychange", wake); run();
    return stop;
  }
  /* زر الموقع أو بابه لمن لم يدخل، ومن لم يُضف رابطه فمكان الزر سطر خافت بارتفاعه: لا زر لا يعمل، ولا يتحرك ما تحته إذا أُديرت العجلة. وحينها يأخذ الزر الآخر لونه */
  const mapped = (meet) => /^https?:/.test(meet.map);
  const map = (meet) => (meet.door ? door(meet.door) : mapped(meet) ? el("a", { class: "fz-btn", href: meet.map, target: "_blank", rel: "noopener" }, "الموقع")
    : el("p", { class: "circle-none" }, "لم يُحدد الموقع بعد"));
  const other = (meet) => "fz-btn" + (mapped(meet) || meet.door ? " fz-btn--secondary" : "");

  /* السنة وحدها حتى تُترك في بطاقة التطبيق، فالموعد بعد أيام */
  const dated = (t) => { const i = t.lastIndexOf(" "); return el("p", {}, t.slice(0, i), el("span", { class: "circle-card__year" }, t.slice(i))); };

  const stops = new WeakMap();
  function card(root, o = {}) {
    if (!root) return;
    if (stops.has(root)) stops.get(root)();
    const doc = o.doc || window.FzUI.live.circle, meet = doc && C.next(doc), place = meet && C.where(meet);
    root.hidden = !meet && !(doc && doc.door); if (root.hidden) return;
    root.classList.add("circle-card", "fz-inverse");
    if (!meet) return root.replaceChildren(el("div", { class: "circle-card__in circle-card__in--shut" }, el("h2", {}, "دايرة الأسرة"), door("rest", "الدايرة للأسرة"))); /* أبقاها المالك للأسرة */
    stops.set(root, watch(meet, () => card(root, o)));
    root.replaceChildren(el("div", { class: "circle-card__in" },
      el("div", { class: "circle-card__days" }, el("h2", {}, "دايرة الأسرة"), count(C.wait(meet))),
      el("div", { class: "circle-card__text" },
        el("p", { class: "circle-card__host" }, host(meet.host, "circle-card__name"), meet.host.late ? " " : null, late(meet.host)),
        el("div", { class: "circle-card__when" }, dated(C.evening(meet)), dated(D.solar(meet.date)), place ? el("p", {}, place) : null),
        el("div", { class: "circle-card__go" }, map(meet), el("a", { class: other(meet), href: "circle.html#order" }, "جدول الدايرة")))));
  }
  window.FzCircleCard = Object.assign(card, { count, host, late, watch, map, other });
})();
