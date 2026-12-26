/* ما صار بالاسم الذي أُرسل من هذا الجهاز. يُسأل عنه الخادم حتى تردّ اللجنة، ثم يُقال لصاحبه وحده في نافذة صغيرة كإشعار الجوال أنه أُضيف إلى الشجرة، أو أُغلق طلبه دون إضافة، وتبقى حتى يضغط أحد زريها.
   يحمّله js/site.js لمن عنده اسم ينتظر، ولا يحمّله غيره. والأسماء في الجهاز: fz-kids لمن أرسل أبناء رجل (js/send.js)، و fz-wait لمن أرسل اسمه هو (js/gate.js).
     FzHeard()   يسأل الآن، لمن أرسل اسمًا والصفحة مفتوحة
   والحدث fz-known لمن عُرف اسمه الآن، فتفتح له صفحة الشجرة مكانه */
(function () {
  "use strict";
  if (window.FzHeard) return; /* التطبيق يعيد ملفات كل صفحة يفتحها */
  const D = document, { el, kept, api, busy } = window.FzUI, GO = window.FzGo, later = (GO && GO.of().setTimeout) || window.setTimeout.bind(window); /* مؤقت لا ينام مع صفحة */
  const KIDS = "fz-kids", OWN = "fz-wait", read = (k) => { try { return JSON.parse(kept.get(k)); } catch (e) { return null; } }, put = (k, v) => kept.set(k, v && JSON.stringify(v));
  const letters = () => { const own = read(OWN); return [...(own ? [Object.assign(own, { own: true })] : []), ...(read(KIDS) || [])]; };
  const drop = (x) => { if (x.own) return put(OWN, null); const L = (read(KIDS) || []).filter((y) => y.id !== x.id); put(KIDS, L.length ? L : null); };
  /* قُبل وشجرة هذه الصفحة من قبله: يُنتظر حتى تصل الجديدة، ولا يُنتظر من أُزيل من الشجرة بعد قبوله إلى الأبد */
  const waits = (x) => { if (Date.now() - (x.since || Date.now()) > 30 * 864e5) return drop(x); if (x.since) return; x.since = Date.now(); if (x.own) put(OWN, x); else put(KIDS, read(KIDS).map((y) => (y.id === x.id ? x : y))); };

  /* ---------- الكلام ---------- */
  /* [ابن فلان، ابنك] وهو مرفوع بعد «أُضيف»، ثم مجرور بعد «إضافة» */
  const ONE = { son: ["ابن", "ابنك", "ابن", "ابنك"], girl: ["بنت", "ابنتك", "بنت", "ابنتك"] }, TWO = { son: ["ابنا", "ابناك", "ابني", "ابنيك"], girl: ["بنتا", "ابنتاك", "بنتي", "ابنتيك"] }, MANY = { son: ["أبناء", "أبناؤك", "أبناء", "أبنائك"], girl: ["بنات", "بناتك", "بنات", "بناتك"] };
  function whose(p, n, at) { const k = n.son + n.girl, w = (k === 1 ? ONE : k === 2 ? TWO : MANY)[n.son ? "son" : "girl"]; return window.FzUI.me.get() === p ? w[at + 1] : w[at] + " " + window.FZ.names(p, 3); }
  function words({ x, p }) {
    const dad = x.own ? null : window.FZ.get(x.p) || p;
    if (p) return { say: x.own ? "أُضيف اسمك إلى الشجرة" : (x.n.son ? "أُضيف " : "أُضيفت ") + whose(dad, x.n, 0) + " إلى الشجرة", to: x.own ? "عرض مكانك" : "عرض الشجرة", href: "tree.html#p=" + p.id };
    return { of: x.own ? "طلب إضافة اسمك" : dad ? "طلب إضافة " + whose(dad, x.n, 2) : "", say: x.own || dad ? "أُغلق دون إضافة" : "أُغلق طلبك دون إضافة", to: "مراسلة اللجنة", href: "share.html#t=other" };
  }

  /* ---------- النافذة ---------- */
  const news = [], place = el("div", { class: "heard", role: "status" }); let box = null;
  function show() {
    if (box || !news.length || busy() || (GO && (GO.busy || GO.idle < 1200))) return; /* ولا تحت إصبع */
    const x = news[0], w = words(x), end = () => { drop(x.x); news.shift(); const b = box; box = null; b.classList.add("is-away"); later(() => b.remove(), 400); later(show, 1500); };
    box = el("section", { class: "pop is-away", "aria-label": "رد اللجنة" }, el("img", { src: "img/icon-180.png?v=efd4fa0263", alt: "", width: 56, height: 56, draggable: "false" }), el("div", {}, w.of ? el("span", {}, w.of) : null, el("p", {}, w.say)),
      el("div", { class: "row" }, el("a", { class: "fz-btn", href: w.href, onclick: end }, w.to), el("button", { class: "fz-btn fz-btn--secondary", type: "button", onclick: end }, "إغلاق")));
    if (!place.isConnected) D.body.append(place); const b = box; later(() => { place.append(b); b.offsetWidth; b.classList.remove("is-away"); }, 60); /* المنطقة أولًا ثم كلامها، فيقوله قارئ الشاشة */
  }

  /* ---------- السؤال ---------- */
  async function ask(x) {
    let r; try { r = await api("sent/" + encodeURIComponent(x.id) + "?key=" + encodeURIComponent(x.key)); } catch (e) { if (e.status === 404) drop(x); return; } /* حذفته اللجنة */
    if (r.status === "new" || news.some((y) => y.x.id === x.id)) return;
    const { me } = window.FzUI, p = (r.status === "done" && r.person && window.FZ.get(r.person)) || null; if (r.status === "done" && r.person && !p) return waits(x);
    news.push({ x, p }); if (p && x.own && !me.get()) { me.set(p); D.dispatchEvent(new CustomEvent("fz-known", { detail: p })); }
  }
  const EVERY = 30000; let at = 0, on = false;
  async function turn() {
    const L = letters().filter((x) => !news.some((y) => y.x.id === x.id));
    if (L.length && !D.hidden && Date.now() - at > EVERY) { at = Date.now(); await Promise.race([Promise.all(L.map(ask)), new Promise((ok) => later(ok, 15000))]); }
    show(); if (L.length || news.length) later(turn, news.length && !box ? 1000 : 10000); else on = false;
  }
  window.FzHeard = () => { at = 0; if (!on) { on = true; turn(); } };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", window.FzHeard); else window.FzHeard();
})();
