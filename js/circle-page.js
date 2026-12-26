/* صفحة الدائرة: العجلة من js/circle-wheel.js، وتحتها الجدول يبدأ بأقرب مضيف */
(function () {
  "use strict";
  const { el, arrows, live, fontReady } = window.FzUI, C = window.FzCircle, D = window.FzDates, { host, late } = window.FzCircleCard;
  const doc = live.circle || {}, $ = (k) => document.querySelector("[data-" + k + "]"), order = $("order"), LIST = matchMedia("(min-width:900px)");

  /* الأشهر المؤجلة في آخر سنة وما بعدها، وكل متتابعين لسبب واحد في جملة. وقبلها ملاحظة الدائرة الأولى إن كُتبت */
  function off(note) {
    const from = D.moveMonth(D.monthOf(D.today()), -11), L = (doc.skips || []).filter((s) => s.month >= from), sets = [];
    for (const s of L) {
      const last = sets[sets.length - 1];
      if (last && last.why === s.why && D.gap(last.months[last.months.length - 1], s.month) === 1) last.months.push(s.month); else sets.push({ why: s.why, months: [s.month] });
    }
    const year = (k) => k.split("-")[0];
    const said = (M) => M.map((k, i) => (i ? "و" : "") + (i < M.length - 1 && year(k) === year(M[i + 1]) ? C.month(k) : D.monthName(k))).join(" ");
    $("off").replaceChildren(...[note && el("p", { class: "circle__note" }, note), ...sets.map((s) => el("p", { class: "fz-muted" }, "أُجّلت " + (s.months.length > 2 ? "دواير " : s.months.length > 1 ? "دايرتا " : "دايرة ") + said(s.months) + (s.why ? " بسبب " + s.why : "")))].filter(Boolean));
  }
  function table() {
    const list = C.turns(doc);
    off(list.length && list[0].meet.note);
    order.replaceChildren(...list.map((x) => el("li", { class: "order__row" + (x.next ? " order__row--next" : "") },
      el("span", { class: "order__n" }, D.num(x.index + 1)),
      el("span", { class: "order__who" }, host(x.host, "order__name"), late(x.host)),
      el("span", { class: "order__days" }, C.left(x.days)),
      el("small", { class: "order__note" }, D.full(x.meet.date)))));
    ends();
  }
  /* في الجوال يُسحب الجدول أفقيًا، والزران ينتقلان عمودًا عمودًا */
  const move = arrows("من قبلهم في الجدول", "من بعدهم في الجدول", (by) => order.scrollBy({ left: -by * column(), behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }));
  /* عرض العمود من ثاني الأسماء، لأن الأول كتلة ملونة تخرج عن حد العمود */
  const column = () => { const [, a, ...rest] = order.children, b = a && rest.find((li) => li.offsetLeft !== a.offsetLeft); return b ? a.offsetLeft - b.offsetLeft : 0; };
  function ends() {
    const x = Math.abs(order.scrollLeft), max = order.scrollWidth - order.clientWidth;
    move.box.hidden = LIST.matches || max < 2; move.set(x < 4, x > max - 4);
  }
  $("top").append(move.box);
  order.addEventListener("scroll", ends, { passive: true });

  if (D.WEEK[doc.day]) $("day").textContent = D.WEEK[doc.day].replace(/^ال/, "");
  window.FzCircleWheel($("wheel"), { onDay: table }); table();
  new ResizeObserver(ends).observe(order); fontReady().then(ends);
})();
