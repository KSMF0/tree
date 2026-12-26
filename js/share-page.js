/* صفحة شاركنا: اختيار النوع، والنموذج نفسه من send.js. من فتحها بلا نوع يرى في الجوال الأنواع وحدها، فإذا اختار صارت سطرًا واحدًا يُغيّر منه وتحته الحقول
   روابط جاهزة:  #t=add&p=12  إضافة ابن أو بنت لرجل   #t=girls&p=12  إضافة بنت له   #t=fix&p=12  تصحيح اسمه   #t=story   #t=photo   #t=aunt   #t=news */
(function () {
  "use strict";
  const { el, choices } = window.FzUI, { KINDS, form, waiting } = window.FzSend;
  const $ = (id) => document.getElementById(id), narrow = matchMedia("(max-width:899.98px)");
  function read() {
    const q = new URLSearchParams(location.hash.slice(1)), t = q.get("t"), type = t === "girls" ? "add" : KINDS[t] ? t : null, person = +q.get("p") || null;
    return { type, person, first: t === "girls" && person ? "girl" : null }; /* من جاء من بطاقة رجل يجد الأب مكتوبًا وتحته زرا الابن والبنت */
  }

  const first = read(), kind = $("kind"), left = $("left"), kinds = Object.keys(KINDS); let ask = !first.type; /* لم يختر بعد */
  const pick = (k) => { ask = false; sender.open(k, { move: true }).then((ok) => ok || show(sender.type)); };
  const picks = kinds.map((k) => el("input", { type: "radio", name: "type", value: k, onchange: () => pick(k) }));
  $("types").append(...picks.map((i) => el("label", {}, i, el("span", {}, KINDS[i.value].label))));
  kind.addEventListener("click", () => choices(kind, "ماذا تودّ أن ترسل", kinds.map((k) => ({ text: KINDS[k].label, on: k === sender.type, go: () => { if (k !== sender.type) pick(k); } }))));

  function mark(type) {
    const asking = ask && narrow.matches; $("share").classList.toggle("is-asking", asking);
    for (const i of picks) i.checked = !asking && i.value === type;
    kind.firstElementChild.textContent = KINDS[type].label; return asking;
  }
  mark(first.type || "add");
  /* العنوان يحمل النوع فيبقى بعد التحديث وعند إرسال الرابط */
  function show(type, person) {
    if (!$("form")) return; /* تُركت الصفحة قبل أن يُفتح ما طُلب، والعنوان الآن لغيرها */
    if (mark(type)) return;
    const h = "#t=" + type + (person ? "&p=" + person : "");
    if (location.hash !== h) history.replaceState(history.state, "", h);
    remind(type);
  }
  /* مشاركة بدأها الزائر في نوع آخر ولم تُرسل */
  async function remind(type) {
    const rest = await waiting(type);
    if (type !== sender.type) return;
    left.hidden = !rest.length;
    left.replaceChildren(el("b", {}, "لديك مشاركة لم تُرسل بعد"), ...rest.map((k) => el("button", { type: "button", class: "chip", onclick: () => sender.open(k) }, KINDS[k].label)));
  }
  const sender = form($("form"), { type: first.type || "add", person: first.person, first: first.first, onopen: (t, p) => setTimeout(() => show(t, p)), onsent: (t) => remind(t) });
  /* بلا رابط محدد نفتح ما لم يكتمل */
  if (!first.type) sender.ready.then(async () => { const [k] = await waiting(); if (k) { ask = false; if (k !== sender.type) sender.open(k); else show(k, sender.person); } });
  narrow.addEventListener("change", () => show(sender.type, sender.person));
  window.addEventListener("hashchange", () => { const h = read(); if (h.type) ask = false; if (h.type && (h.type !== sender.type || h.person !== sender.person)) sender.open(h.type, { person: h.person, first: h.first }); });
})();
