/* نافذة صغيرة كإشعار الجوال تعرض إضافة الموقع إلى شاشته: «إضافة» و«لاحقًا». في الجوال فقط، ولا تظهر في التطبيق ولا في صفحة الشجرة ولا فوق الشجرة وهي تنمو.
   في الأندرويد يفتح زرها سؤال المتصفح نفسه، وفي غيره صفحة الخطوات install.html لأن آبل لا تعطي المواقع زرًا لها.
     FzInstall.ready()   هل عند المتصفح سؤال جاهز، ويصل معه الحدث fz-offer
     FzInstall.ask()     يسأله: "yes" أو "no"، أو "" إن لم يستطع */
(function () {
  "use strict";
  const { el, kept, family } = window.FzUI, { on, android, phone } = window.FzApp || {};
  let offer = null, box = null, shown = false, timer = 0;
  addEventListener("beforeinstallprompt", (e) => { if (!phone) return; e.preventDefault(); offer = e; document.dispatchEvent(new Event("fz-offer")); });
  const DAY = 864e5, STEPS = "install.html";
  const past = () => { try { return JSON.parse(kept.get("fz-add")) || {}; } catch (e) { return {}; } };
  const rest = (days, n = past().n || 0) => kept.set("fz-add", JSON.stringify({ n, until: Date.now() + days * DAY }));
  async function ask() {
    const q = offer; offer = null;
    try {
      if (q) { await q.prompt(); return (await q.userChoice).outcome === "accepted" ? "yes" : "no"; }
      if (navigator.install) { await navigator.install(); return "yes"; } /* وصل إلى الحاسب في Chrome 158، فإذا وصل إلى الأندرويد عمل الزر به */
    } catch (e) { return e.name === "AbortError" ? "no" : ""; }
    return "";
  }
  window.FzInstall = { ready: () => !!offer, ask };
  addEventListener("appinstalled", () => { rest(180); hide(); });

  /* بلا بطاقة التطبيق (النسخة المقفلة) أو من ملفات الجهاز لا شيء يُضاف، والتطبيق للأسرة فلا يُعرض على من لم يدخل */
  if (!phone || on || !family || !/^http/.test(location.protocol) || !document.querySelector('link[rel="manifest"]') || document.querySelector(".page-tree,.steps-page")) return;
  /* رسالة قديمة وصلت الأسرة رابطها ‎/#notify وكانت الخطوات هناك */
  if (location.hash === "#notify") { location.replace(STEPS); return; }
  if (past().until > Date.now()) return;

  /* بعد ثوانٍ من أول صفحة وبعد أول نزول. والوقت يُحسب من أول صفحة فُتحت لا من كل صفحة */
  const WAIT = 8000, DOWN = 160;
  let first = Date.now(), moved = false; try { first = +sessionStorage.getItem("fz-came") || first; moved = sessionStorage.getItem("fz-down") === "1"; sessionStorage.setItem("fz-came", first); } catch (e) { /* التخزين مقفل */ }
  const tree = document.querySelector("canvas"), covers = () => { if (!tree) return false; const r = tree.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
  /* تنتظر ما هو أهم منها، ومنه رد اللجنة على اسم أُرسل من هذا الجهاز (js/heard.js) */
  const busy = () => window.FzUI.busy() || !!document.querySelector(".heard>:not(.is-away)");

  function hide() { shown = false; clearTimeout(timer); removeEventListener("scroll", look); if (box) { box.classList.add("is-away"); const b = box; box = null; setTimeout(() => b.parentNode.remove(), 400); } }
  function later() { const n = (past().n || 0) + 1; rest(n < 3 ? 7 : 60, n); hide(); }
  async function add() {
    if (android && (offer || navigator.install)) { const said = await ask(); if (said === "yes") { rest(180); return hide(); } if (said === "no") return later(); }
    rest(7); hide(); location.href = STEPS;
  }
  function build() {
    /* المنطقة تُكتب أولًا ثم يدخلها الكلام، فيقوله قارئ الشاشة حين يفرغ مما عنده */
    const say = el("div", { role: "status" }); document.body.append(say);
    box = el("section", { class: "pop is-away", "aria-label": "إضافة الموقع إلى جوالك" }, el("img", { src: "img/icon-180.png?v=efd4fa0263", alt: "", width: 56, height: 56, draggable: "false" }), el("p", {}, "أضف الموقع إلى جوالك"),
      el("div", { class: "row" }, el("button", { class: "fz-btn", type: "button", onclick: add }, "إضافة"), el("button", { class: "fz-btn fz-btn--secondary", type: "button", onclick: later }, "لاحقًا")));
    /* تُرمى إلى أعلى بالإصبع كالإشعار */
    let y = null, d = 0; const b = box;
    b.addEventListener("pointerdown", (e) => { if (e.isPrimary) { y = e.clientY; d = 0; } });
    addEventListener("pointermove", (e) => { if (y === null) return; d = Math.min(0, e.clientY - y); if (d < -6) { b.classList.add("is-held"); b.style.transform = "translateY(" + d + "px)"; } });
    const let_go = () => { if (y === null) return; y = null; b.classList.remove("is-held"); b.style.transform = ""; if (d < -36) { later(); addEventListener("click", eat, { capture: true, once: true }); setTimeout(() => removeEventListener("click", eat, true), 300); } };
    const eat = (e) => { e.preventDefault(); e.stopPropagation(); };
    addEventListener("pointerup", let_go); addEventListener("pointercancel", let_go);
    setTimeout(() => { say.append(b); b.offsetWidth; look(); }, 60);
  }
  addEventListener("keydown", (e) => { if (e.key === "Escape" && shown) later(); });
  function look() {
    if (!moved && scrollY > DOWN) { moved = true; try { sessionStorage.setItem("fz-down", "1"); } catch (e) { /* التخزين مقفل */ } }
    clearTimeout(timer); if (!moved) return;
    const left = first + WAIT - Date.now(); if (left > 0) { timer = setTimeout(look, left); return; }
    const wait = busy(); if (box || wait) timer = setTimeout(look, 1000);
    if (!box) { if (!wait && !covers()) build(); return; }
    shown = !wait && !covers(); box.classList.toggle("is-away", !shown);
  }
  addEventListener("scroll", look, { passive: true }); look();
  for (const t of ["focusin", "play"]) document.addEventListener(t, () => { if (shown) look(); }, true);
})();
