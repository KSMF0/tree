/* «المزيد»: الزائر ومكانه في الشجرة، والإشعارات، ومن أعدّ الموقع لأن آخر الصفحات لا يظهر في التطبيق */
(function () {
  "use strict";
  const F = window.FZ, { el, who, me, family, door, leave } = window.FzUI, box = document.getElementById("me"), { text, name, p } = window.FZ_CONFIG.credit, [a, b] = text.split(name);
  document.getElementById("credit").append(a, who(p, name), b);
  /* من لم يدخل فباب الأسرة أول ما يراه */
  if (!family) { const [name, more] = box.querySelector(".app-me__say").children; name.textContent = "دخول الأسرة"; more.textContent = ""; box.href = door("plain").href; }
  function mine() {
    const p = me.get(), [name, more] = box.querySelector(".app-me__say").children;
    name.textContent = p ? F.say(p) : "اختر اسمك من الشجرة"; more.textContent = !p ? "ليظهر مكانك فيها وصلة قرابتك" : p.f ? "ابن " + F.names(F.get(p.f), 3) : ""; box.href = "tree.html#" + (p ? "p=" + p.id : "me");
  }
  if (family) { mine(); addEventListener("pageshow", (e) => { if (e.persisted) mine(); }); }
  /* js/notify.js يكتبه js/app.js، ويعمل بعد ملفات أول صفحة وقبل هذا الحدث */
  document.addEventListener("DOMContentLoaded", () => { if (window.FzNotify) window.FzNotify(document.getElementById("app-notify")); });
  if (leave) document.querySelector(".app-end").before(el("div", { class: "app-list" }, leave("app-row")));
})();
