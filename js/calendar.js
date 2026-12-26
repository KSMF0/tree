/* تقويم الأسرة لاختيار يوم، هجري أو ميلادي، بتقويم أم القرى من js/dates.js. اليوم نص مثل "2027-01-02".
     FzCalendar.open({ value, min, max, title, clear }) ← Promise باليوم أو null لمن أغلقه، و clear زر يزيل التاريخ فيرجع ""
     FzCalendar.field(o, { field, narrow })             حقل ctx.day في لوحة الأسرة
   واللوح الذي يفتح فيه يأخذه من admin/core.js في FzCalendar.panel */
(function () {
  "use strict";
  const D = window.FzDates, { el, icon, kept } = window.FzUI, KEY = "fz-calendar";
  const two = (n) => String(n).padStart(2, "0"), cut = (day, min, max) => (min && day < min ? min : max && day > max ? max : day);
  /* لكل تقويم: شهر اليوم، وأول الشهر، والانتقال بين الأشهر، واسمه، ورقم اليوم فيه */
  const HIJRI = { of: D.monthOf, first: D.first, move: D.moveMonth, name: D.monthName, n: (d) => D.hijri(d).d };
  const SOLAR = { of: (d) => d.slice(0, 7), first: (k) => k + "-01", n: (d) => +d.slice(8),
    move: (k, n) => { const i = +k.slice(0, 4) * 12 + +k.slice(5) - 1 + n; return String(Math.floor(i / 12)).padStart(4, "0") + "-" + two((i % 12) + 1); },
    name: (k) => D.SOLAR[+k.slice(5) - 1] + " " + D.num(+k.slice(0, 4)) + "م" };
  const words = (day) => D.full(day) + " الموافق " + D.solar(day);

  /* الشهر وأيامه. pick(day) عند الاختيار */
  function board(o, pick) {
    let C = kept.get(KEY) === "solar" ? SOLAR : HIJRI, at = cut(o.value || D.today(), o.min, o.max), month = C.of(at);
    const today = D.today(), ok = (d) => (!o.min || d >= o.min) && (!o.max || d <= o.max);
    const name = el("b", { "aria-live": "polite" }), also = el("small"), days = el("div", { class: "cal__days", role: "grid" });
    const tab = (cal, t, k) => el("button", { type: "button", onclick: () => { kept.set(KEY, k); C = cal; month = C.of(at); draw(); } }, t);
    const tabs = [[HIJRI, tab(HIJRI, "هجري", "hijri")], [SOLAR, tab(SOLAR, "ميلادي", "solar")]];
    const step = (n, i, label) => el("button", { type: "button", class: "cal__step", "aria-label": label, onclick: (e) => { turn(n); if (e.currentTarget.disabled) focus(); } }, icon(i));
    const back = step(-1, "M9 5l7 7-7 7", "الشهر الذي قبله"), on = step(1, "M15 5l-7 7 7 7", "الشهر الذي بعده");
    const node = el("div", { class: "cal" }, el("div", { class: "cal__kind", role: "group", "aria-label": "نوع التقويم" }, tabs.map((t) => t[1])),
      el("div", { class: "cal__top" }, back, el("p", {}, name, also), on),
      el("div", { class: "cal__week", "aria-hidden": "true" }, D.WEEK.map((d) => el("span", {}, d.replace(/^ال/, "")))), days,
      o.clear ? el("button", { type: "button", class: "fz-btn fz-btn--secondary cal__clear", onclick: () => pick("") }, "إزالة التاريخ") : null);
    const focus = () => { const b = days.querySelector('[tabindex="0"]'); if (b) b.focus({ preventScroll: true }); };
    const end = (k) => D.add(C.first(C.move(k, 1)), -1);

    function draw() {
      const from = C.first(month), to = end(month), other = C === HIJRI ? SOLAR : HIJRI, a = other.of(from), b = other.of(to);
      for (const [cal, t] of tabs) t.setAttribute("aria-pressed", String(cal === C));
      name.textContent = C.name(month);
      also.textContent = a === b ? other.name(a) : (a.slice(0, 4) === b.slice(0, 4) ? other.name(a).replace(/ [^ ]+$/, "") : other.name(a)) + " و" + other.name(b);
      back.disabled = !!o.min && from <= o.min; on.disabled = !!o.max && to >= o.max;
      const L = Array.from({ length: D.weekday(from) }, () => el("span", { role: "gridcell" }));
      for (let d = from; d <= to; d = D.add(d, 1)) L.push(el("button", { type: "button", role: "gridcell", "data-day": d, disabled: !ok(d), tabindex: d === at ? "0" : "-1", "aria-selected": String(d === o.value), "aria-current": d === today ? "date" : null,
        "aria-label": C === HIJRI ? words(d) : D.day(d) + " " + D.solar(d) + " الموافق " + D.say(d) }, el("b", {}, D.num(C.n(d))), el("small", {}, D.num(other.n(d)))));
      days.setAttribute("aria-label", C.name(month));
      days.replaceChildren(...Array.from({ length: Math.ceil(L.length / 7) }, (x, i) => el("div", { role: "row" }, L.slice(i * 7, i * 7 + 7))));
    }
    /* رقم اليوم نفسه في الشهر الآخر، وآخر الشهر إن كان أقصر */
    function turn(n) {
      const k = C.move(month, n), last = end(k), same = D.add(C.first(k), C.n(at) - 1);
      at = cut(same > last ? last : same, o.min, o.max); month = C.of(at); draw();
    }
    days.addEventListener("click", (e) => { const b = e.target.closest("[data-day]"); if (b && !b.disabled) pick(b.dataset.day); });
    days.addEventListener("keydown", (e) => {
      const w = D.weekday(at), by = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 7, ArrowUp: -7, Home: -w, End: 6 - w }[e.key], page = { PageDown: 1, PageUp: -1 }[e.key];
      if (by === undefined && !page) return;
      e.preventDefault();
      if (page) turn(e.shiftKey ? page * 12 : page); else { at = cut(D.add(at, by), o.min, o.max); month = C.of(at); draw(); }
      focus();
    });
    draw();
    return { node, focus };
  }

  async function open(o = {}) {
    let box; const b = board(o, (d) => box.close(d));
    box = window.FzCalendar.panel(o.title || "اختر اليوم", b.node); box.node.classList.add("cal-panel"); b.focus();
    const got = await box.done;
    return got === undefined ? null : got;
  }

  function field(o, core) {
    let value = o.value || "", shut = null;
    const said = el("span", { class: "cal-field__say" }), b = el("button", { type: "button", class: "fz-input cal-field", "aria-haspopup": "dialog", onclick: ask }, said, icon("M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"));
    const n = core.field(o.label, b, o.hint), label = n.querySelector("label"), wrong = n.wrong, texts = [...n.querySelectorAll(".fz-hint,.fz-error")];
    b.id = "cal-" + texts[texts.length - 1].id; label.id = b.id + "-t"; said.id = b.id + "-v"; label.htmlFor = b.id;
    b.setAttribute("aria-labelledby", label.id + " " + said.id); b.setAttribute("aria-describedby", texts.map((t) => t.id).join(" "));
    n.classList.add("cal-holder"); n.input = b;
    n.wrong = (t) => { wrong(t); if (t) { b.setAttribute("aria-invalid", "true"); if (b.isConnected) b.focus(); } else b.removeAttribute("aria-invalid"); return !t; };
    function draw() { b.value = value; b.classList.toggle("is-empty", !value); said.replaceChildren(...(value ? [el("span", {}, D.full(value)), " ", el("span", {}, "الموافق " + D.solar(value))] : ["اختر اليوم"])); }
    function set(d) { if (d === value) return; value = d; draw(); n.wrong(""); if (o.onInput) o.onInput(d); }
    async function ask() {
      if (shut) return shut(true);
      b.focus({ preventScroll: true }); /* سفاري لا يضع التركيز على زر ضُغط بالإصبع، وإليه يرجع بعد الإغلاق */
      const w = { value, min: o.min, max: o.max, title: o.label, clear: !o.must && !!value };
      if (core.narrow()) { const d = await open(w); if (d !== null) set(d); return; }
      /* في الشاشة الواسعة تحت الحقل نفسه، ويُغلق بالضغط خارجه أو بزر الخروج */
      const c = board(w, (d) => { set(d); shut(true); }), pop = el("div", { class: "cal-pop", role: "dialog", "aria-label": o.label }, c.node);
      const out = (e) => { if (!n.isConnected || !(pop.contains(e.target) || b.contains(e.target))) shut(); };
      pop.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(true); } });
      shut = (back) => { shut = null; pop.remove(); b.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", out, true); document.removeEventListener("focusin", out, true); if (back) b.focus({ preventScroll: true }); };
      b.after(pop); b.setAttribute("aria-expanded", "true"); c.focus(); pop.scrollIntoView({ block: "nearest" });
      document.addEventListener("pointerdown", out, true); document.addEventListener("focusin", out, true);
    }
    draw();
    Object.defineProperty(n, "value", { configurable: true, get: () => value, set: (d) => { value = d || ""; draw(); } });
    return n;
  }
  window.FzCalendar = { open, field, words, panel: null };
})();
