/* صفحة التاريخ: أول الشجرة إلى رؤوس الفروع وكل اسم يفتح الشجرة عليه، والفصول التي تكتبها اللجنة. */
(function () {
  "use strict";
  const F = window.FZ, { el, live, closed, door, rich, spot } = window.FzUI;
  const name = (p, on) => el("a", { class: "chip" + (on ? " chip--on" : ""), href: "tree.html#p=" + p.id }, F.say(p));
  const drop = () => el("span", { class: "drop" });
  const heads = F.branches.map((b) => b.head), main = F.father(heads[0]);      /* عبدالله */
  const others = heads.filter((h) => F.father(h) !== main);                     /* حسن */
  const trunk = F.line(F.father(main)).reverse();                               /* فوزان ثم عبدالرحمن */
  const side = (p) => el("div", {}, name(p, true), drop(), el("div", { class: "chips" }, p.sons.map((s) => name(s))));
  document.getElementById("trunk").append(el("div", { class: "ladder" },
    el("div", { class: "ladder__top" }, trunk.flatMap((p, i) => (i ? [drop(), name(p, true)] : [name(p, true)]))),
    el("div", { class: "ladder__fork" }), side(main), others.map(side)));
  if (closed("tree.html")) document.getElementById("trunk").closest("section").remove(); /* الشجرة للأسرة وحدها */

  /* الفصول: المكتوب منها يُعرض، وما بقي في قائمة مطوية */
  const doc = live.history || {}, items = (doc.items || []).filter((c) => !c.off && c.title);
  const fill = (id, list, body, more) => {
    const box = document.getElementById(id);
    box.querySelector("[data-fill]").append(...list.map((c) => el("div", { class: "chapter", id: "c-" + c.id }, el("h3", {}, c.title), el("div", { class: "story" }, body(c)))));
    if (more) box.querySelector("[data-fill]").after(more);
    box.hidden = !list.length && !more;
  };
  const told = items.filter((c) => (c.text || "").trim());
  fill("written", told, (c) => rich(c.text), doc.door && door("rest", told.length ? "بقية الفصول للأسرة" : "هذه الفصول للأسرة", "fz-btn fz-btn--secondary"));
  fill("coming", items.filter((c) => !(c.text || "").trim()), (c) => el("p", {}, c.hint || ""));

  /* الأقسام تتأخر حتى تُكتب فيُعاد الوقوف عند العنوان المطلوب بعدها */
  const at = spot();
  if (at) document.fonts.ready.then(() => at.scrollIntoView());
})();
