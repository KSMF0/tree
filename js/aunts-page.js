/* صفحة عمّاتنا: ما كتبته اللجنة مطويًا، ثم الإرسال من الصفحة نفسها. ولمن لم يدخل باب لما بقي منه للأسرة، وباب مكان الإرسال */
(function () {
  "use strict";
  const { el, icon, rich, bare, live, family, door, spot } = window.FzUI;
  const doc = live.aunts || {}, L = (doc.items || []).filter((c) => (c.text || "").trim()), send = document.getElementById("send");
  if (L.length || doc.door) {
    document.getElementById("written").hidden = false;
    document.getElementById("chapters").append(...L.map((c) => el("details", { class: "more fold", id: "c-" + c.id }, el("summary", {}, el("h3", {}, bare(c.title)), icon("M6 9l6 6 6-6")), el("div", { class: "story" }, rich(c.text)))));
    if (doc.door) document.getElementById("chapters").after(door("rest", L.length ? "بقية القصص للأسرة" : "قصص الجدات والعمّات للأسرة", "fz-btn fz-btn--secondary"));
    /* #c-رقم القصة من أول التطبيق يفتحها */
    const jump = () => { const at = spot(); if (at && at.matches("details.fold")) { at.open = true; document.fonts.ready.then(() => at.scrollIntoView()); } };
    jump(); addEventListener("hashchange", jump);
  }
  if (family) window.FzSend.form(send, { type: "aunt" }); else send.append(door("plain", "شاركنا"));
})();
