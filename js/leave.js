/* «الخروج من موقع الأسرة» في هذا الجهاز وحده: يُنسى الدخول واسم صاحبه وما كتبه أو سجّله ولم يرسله، وتقف إشعاراته، ومن كان من اللجنة خرج من اللوحة أيضًا.
   يحمّله js/site.js حين يُضغط زره.   FzLeave.ask() يسأل أولًا */
(function () {
  "use strict";
  if (window.FzLeave) return; /* التطبيق يعيد ملفات كل صفحة يفتحها */
  const { el, api, inside } = window.FzUI, APP = "fz-app"; /* الموقع هنا تطبيق أو متصفح: ليس فيه شيء من الأسرة ويحتاج إليه من يبقى */

  /* ---------- ما في الجهاز ---------- */
  const mine = (box) => { try { return Object.keys(box()).filter((k) => /^fz-/.test(k) && k !== APP); } catch (e) { return []; } }, wipe = (box) => { for (const k of mine(box)) box().removeItem(k); };
  const words = () => localStorage, visit = () => sessionStorage;
  /* الملفات والتسجيلات التي في js/send.js: يُقرأ مخزنها ولا يُنشأ لمن ليس عنده */
  const store = (mode, work) => new Promise((ok) => {
    let r; try { r = indexedDB.open("fz-send"); } catch (e) { return ok(null); }
    r.onupgradeneeded = () => r.transaction.abort(); r.onerror = (e) => { e.preventDefault(); ok(null); };
    r.onsuccess = () => { const d = r.result; try { const t = d.transaction(["files", "bits"], mode), q = work(t.objectStore("files"), t.objectStore("bits")); t.oncomplete = () => { d.close(); ok(q.map((x) => x.result)); }; t.onabort = () => { d.close(); ok(null); }; } catch (e) { d.close(); ok(null); } };
  });
  async function waiting() {
    const typed = mine(words).filter((k) => k.startsWith("fz-send-")).some((k) => { try { const d = JSON.parse(localStorage.getItem(k)); return !!(d.text || d.ticket || (d.kids || []).some((x) => x.name.trim())); } catch (e) { return false; } });
    if (typed) return true; const got = await store("readonly", (files, bits) => [files.getAll(), bits.count()]); return !!got && (got[0].some((f) => !f.gone) || got[1] > 0);
  }

  /* ---------- الخروج ---------- */
  const phone = async () => { const reg = "serviceWorker" in navigator && (await navigator.serviceWorker.getRegistration("./")); return (reg && reg.pushManager && (await reg.pushManager.getSubscription())) || null; };
  /* الخادم أولًا: إن لم يصله الطلب بقي كل شيء كما هو. ثم ما في الجهاز */
  async function go() {
    const sub = await phone().catch(() => null), out = () => api("leave", sub ? { endpoint: sub.endpoint } : {}); await out();
    if (sub) await sub.unsubscribe().catch(() => { /* لا يصله شيء بعد اليوم */ });
    await store("readwrite", (files, bits) => [files.clear(), bits.clear()]); if (window.FzKeep) window.FzKeep.off = true; if (window.caches) for (const k of ["fz-tree", "fz-keep"]) await caches.delete(k).catch(() => { /* لم تُحفظ */ });
    /* بعض المتصفحات تبقى تفتح ملفي الأسرة مما حفظته بالاسم نفسه، فيُكتب فوقهما ما يصل من خرج. ومن كان يُجدَّد له الدخول في اللحظة نفسها يخرج مرة أخرى */
    const names = new Set([...document.scripts].map((s) => s.src).concat(performance.getEntriesByType("resource").map((e) => e.name)).filter((u) => /\/data\/(people|live)\.js/.test(u))), files = [...names].map((u) => fetch(u, { cache: "reload", credentials: "same-origin" }).then((r) => r.text()).catch(() => { /* لا شبكة */ }));
    await Promise.race([Promise.all(files), new Promise((ok) => setTimeout(ok, 4000))]); if (inside()) await out().catch(() => { /* لا شبكة */ });
    wipe(words); wipe(visit); location.replace(document.documentElement.classList.contains("is-app") ? "app.html" : "/");
  }

  let box = null;
  async function ask() {
    if (box) return; box = el("dialog", { class: "gate is-up door", "aria-labelledby": "leave-h" }); const left = await waiting(), said = el("p", { class: "fz-error", role: "alert", hidden: true });
    let busy = false, down = null; const shut = () => { if (busy || !box) return; const b = box; box = null; if (b.open) b.close(); b.remove(); };
    const stay = el("button", { type: "button", class: "fz-btn fz-btn--secondary", onclick: shut }, "البقاء"), yes = el("button", { type: "button", class: "fz-btn", async onclick() {
      if (busy) return; busy = true; yes.textContent = "جارٍ الخروج"; stay.disabled = true; said.hidden = true;
      try { await go(); } catch (e) { busy = false; yes.textContent = "خروج"; stay.disabled = false; said.textContent = "تنبيه: " + e.message; said.hidden = false; }
    } }, "خروج");
    box.append(el("div", { class: "gate__in" }, el("h2", { id: "leave-h", tabindex: "-1", autofocus: true }, "هل تخرج من موقع الأسرة في هذا الجهاز؟"), left ? el("p", { class: "door__warn" }, "عندك مشاركة لم تُرسل، وتُحذف بالخروج") : null, said, el("div", { class: "row" }, yes, stay)));
    box.addEventListener("cancel", (e) => { e.preventDefault(); shut(); }); box.addEventListener("close", shut);
    box.addEventListener("pointerdown", (e) => { down = e.target; }); box.addEventListener("click", (e) => { if (e.target === box && down === box) shut(); }); addEventListener("pagehide", shut, { once: true });
    document.body.append(box); box.showModal();
  }
  window.FzLeave = { ask };
})();
