/* سهم الرجوع في الرأس: من ضغط اسمًا أو بطاقة أو زرًا نقله إلى صفحة أخرى يرجع به إلى الموضع نفسه من الصفحة التي جاء منها، ولو بعد خطوات (تاريخنا ثم الشجرة ثم ديرتنا).
   روابط الأقسام في الرأس والتذييل وشريط التطبيق بداية جديدة بلا سهم، وكذلك النافذة الجديدة والعنوان المكتوب.
   window.FzBack: { to: {name, url} أو null، go()، anew() تبدأ من هذه الصفحة بلا سهم، away(رابط) ما يأتي بعده من ضغطة عليه ولو تأخر } ومنه يأخذ شريط التطبيق سهمه، ويصل الحدث fz-back حين يتغير.
   يعمل في أول الصفحة قبل أن يُرسم منها شيء، فيظهر السهم مع الرأس لا بعده، ولا يحتاج إلى أي ملف آخر. واسم الصفحة في <html data-page>

   كيف يعمل: لكل موضع في سجل المتصفح رقمه وطريقه في history.state.fz = {i, trail}، والطريق صفحات {u عنوانها, n اسمها, i رقمها}.
   وعند ترك أي صفحة يُكتب في sessionStorage أين وقف الزائر وهل خرج بضغطة، فتقرؤه الصفحة التالية. والرجوع في سجل المتصفح نفسه، فإن تعذّر فُتح العنوان من جديد.
   والتطبيق يبدّل الصفحة ولا يتركها (js/app-go.js)، فيكتب ويقرأ من هنا الشيء نفسه عبر FzBack.steps */
(function () {
  "use strict";
  const page = document.documentElement; let here = location.pathname, name = page.dataset.page || "";
  if (window.FzApp && window.FzApp.gone) return; /* صفحة تتركها الأيقونة إلى أول التطبيق في الحال */
  const box = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* التخزين مقفل */ } } };
  const kind = (performance.getEntriesByType("navigation")[0] || {}).type, bare = (u) => { try { return new URL(u, location.href).pathname; } catch (e) { return ""; } };

  /* ---------- أين نحن ---------- */
  const left = box.get("fz-left"), home = box.get("fz-return"), places = () => box.get("fz-places") || {};
  box.set("fz-left", null); box.set("fz-return", null);
  let now = history.state && history.state.fz;
  if (now && (kind === "navigate" || !Array.isArray(now.trail))) now = null; /* نافذة منسوخة من غيرها، أو موضع كتبته نسخة سابقة */
  if (!now && kind !== "navigate") now = Object.values(places()).filter((p) => p.p === here).map(({ i, trail }) => ({ i, trail })).pop();
  if (!now) {
    const i = left ? left.i + 1 : 0;
    if (home && bare(home.u) === here) now = { i, trail: home.trail };
    else now = { i, trail: left && left.press && Date.now() - left.t < 30000 && bare(left.u) !== here ? left.trail.concat({ u: left.u, n: left.n, i: left.i }).slice(-12) : [] };
  }
  const keep = () => { try { history.replaceState(Object.assign({}, history.state, { fz: now }), ""); } catch (e) { /* يبقى السهم بفتح العنوان */ } };
  keep();
  /* الشجرة تغيّر آخر العنوان مع كل اسم، ولكل تغيير موضع جديد في السجل، والسهم يتجاوزها كلها */
  let fresh = false;
  addEventListener("hashchange", () => { const s = history.state && history.state.fz; if (s && Array.isArray(s.trail)) now = s; else { now = { i: now.i + 1, trail: fresh ? [] : now.trail }; keep(); } fresh = false; draw(); });

  /* ---------- الخروج من الصفحة ---------- */
  const NAV = ".nav,.menu__list,.foot__nav,.head__logo,.foot__logo,.back,.app-tabs,.app-top";
  let press = { t: 0 };
  const pressed = (e) => {
    if (e.type === "keydown" && e.key !== "Enter") return;
    const t = e.target.closest ? e.target : document.body, a = t.closest("a[href]"), away = !!a && !a.target && !e.defaultPrevented && bare(a.href) !== here;
    press = { t: Date.now(), nav: !!t.closest(NAV), wait: away ? 60000 : 8000 }; /* الشبكة البطيئة تتأخر بعد الضغطة */
  };
  for (const t of ["pointerup", "click", "keydown"]) addEventListener(t, pressed, true);
  const away = (a) => { press = { t: Date.now(), nav: !!a && !!a.closest(NAV), wait: 60000 }; }; /* باب الأسرة: يكتب الرقم أولًا ثم ينتقل (js/door.js) */
  const folds = () => [...document.querySelectorAll("#main details")];
  function note() {
    const all = places(); delete all[now.i];
    all[now.i] = { i: now.i, trail: now.trail, p: here, y: scrollY, open: folds().map((d) => +d.open) };
    const last = Object.values(all).sort((a, b) => a.i - b.i).slice(-30); box.set("fz-places", Object.fromEntries(last.map((p) => [p.i, p])));
  }
  addEventListener("pagehide", () => {
    note();
    box.set("fz-left", { u: location.href, n: name, i: now.i, trail: now.trail, t: Date.now(), press: !!name && !press.nav && Date.now() - press.t < press.wait });
  });

  /* ---------- الرجوع إلى الموضع نفسه ---------- */
  /* الخطوط والصور تصل بعد الصفحة، فيُعاد الوقوف في الموضع حتى تستقر أو يلمسها الزائر. ويغلب ما في آخر العنوان من موضع */
  function stand(place) {
    if (!place || place.p !== here) return;
    folds().forEach((d, k) => { if (place.open && place.open[k] !== undefined) d.open = !!place.open[k]; });
    let still = true; const stop = () => { still = false; };
    const go = () => { if (still && Math.abs(scrollY - place.y) > 1) scrollTo({ top: place.y, behavior: "instant" }); };
    for (const e of ["wheel", "touchstart", "pointerdown", "keydown", "popstate"]) addEventListener(e, stop, { once: true, passive: true });
    go(); document.fonts.ready.then(() => { go(); setTimeout(go); requestAnimationFrame(() => requestAnimationFrame(go)); });
    document.addEventListener("load", go, true); addEventListener("load", () => { go(); setTimeout(go, 60); setTimeout(() => { go(); stop(); document.removeEventListener("load", go, true); }, 1500); });
  }
  const place = kind === "back_forward" || (kind === "reload" && window.FzGo) ? places()[now.i] : home && bare(home.u) === here ? home : null;
  if (place) document.addEventListener("DOMContentLoaded", () => stand(place), { once: true });

  let waits = 0;
  function go() {
    const to = now.trail[now.trail.length - 1]; if (!to || (waits && window.FzGo)) return;
    const back = Object.assign({}, places()[to.i], { u: to.u, trail: now.trail.slice(0, -1) }), by = to.i - now.i;
    const anew = () => { waits = 0; if (window.FzGo && window.FzGo.open(back)) return; box.set("fz-return", back); location.href = to.u; };
    box.set("fz-return", back);
    if (by >= 0 || -by >= history.length) return anew();
    /* إن لم يكن في السجل ما نرجع إليه فُتحت الصفحة */
    waits = setTimeout(anew, window.FzGo ? 700 : 4000); addEventListener("pagehide", () => clearTimeout(waits), { once: true });
    history.go(by);
  }
  /* وإن أوصل السجل إلى صفحة غيرها فُتح العنوان نفسه */
  if (home && bare(home.u) !== here) { box.set("fz-return", home); location.replace(home.u); }
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    const was = box.get("fz-return"); box.set("fz-left", null); box.set("fz-return", null); press = { t: 0 };
    if (was && bare(was.u) !== here) { box.set("fz-return", was); location.replace(was.u); }
  });

  /* ---------- السهم ---------- */
  const to = () => now.trail[now.trail.length - 1] || null;
  function anew() { if (!to() && !location.hash) return; fresh = true; if (location.hash) location.hash = ""; else { fresh = false; now = { i: now.i, trail: [] }; keep(); draw(); } }
  window.FzBack = { get to() { const t = to(); return t && { name: t.n, url: t.u }; }, go, anew, away };
  /* ---------- الانتقال داخل التطبيق بلا تحميل ---------- */
  const spots = new Map(); /* أين وقف من كل خطوة في الصفحة نفسها: من فتح خبرًا ثم رجع بزر الجوال يعود إلى موضعه من القائمة */
  if (window.FzGo) addEventListener("scroll", () => { spots.set(now.i, scrollY); }, { passive: true });
  window.FzBack.steps = {
    note, spot: () => spots.get(((history.state || {}).fz || {}).i), named(n) { name = n; },
    get here() { return { u: location.href, n: name, i: now.i, trail: now.trail }; },
    /* خطوة جديدة. again: مكان خطوة كُتبت ولم تُعرض صفحتها، و more ما يُحفظ معها في السجل */
    push(url, trail, again, more) {
      const next = { i: now.i + (again ? 0 : 1), trail: trail.slice(-12) }; history[again ? "replaceState" : "pushState"](Object.assign({}, more, { fz: next }), "", url);
      now = next; here = location.pathname; shown = to(); box.set("fz-return", null);
    },
    /* رجع الزائر في السجل إلى صفحة أخرى: موضعه منها، وإن أوصل السجل إلى غير ما أراده السهم فما أراده */
    pop() {
      const s = (history.state || {}).fz, home = box.get("fz-return"), asked = !!waits; clearTimeout(waits); waits = 0; box.set("fz-return", null);
      here = location.pathname; now = s && Array.isArray(s.trail) ? s : { i: Math.max(0, now.i - 1), trail: [] }; if (now !== s) keep(); shown = to();
      const lost = home && bare(home.u) !== here, place = home && !lost ? home : places()[now.i];
      return { place: place && place.p === here ? place : null, lost: lost ? home : null, asked };
    },
  };
  let head = null, shown = to();
  function draw(first) {
    const t = to(), same = !shown === !t && (!t || t.i === shown.i); if (same && !first) return;
    shown = t; if (!same) document.dispatchEvent(new Event("fz-back"));
    const start = head && head.querySelector(".head__start"); if (!start || page.classList.contains("is-app")) return;
    const old = start.querySelector(".back"); if (old) old.remove(); if (!t) return;
    const a = document.createElement("a"); a.className = "back"; a.href = t.u; a.setAttribute("aria-label", "رجوع إلى " + t.n);
    a.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg><span class="back__word">رجوع<span class="back__to"></span></span>'; a.querySelector(".back__to").textContent = " إلى " + t.n;
    a.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(); });
    start.prepend(a);
  }
  /* الرأس يُكتب سهمه لحظة وصوله. وخطه يظهر حين تمر الصفحة من تحته */
  function meet() {
    head = document.querySelector(".head"); if (!head || !(head.querySelector(".head__in") || {}).nextSibling) { head = null; return false; }
    const over = () => head.classList.toggle("is-over", scrollY > 0);
    addEventListener("scroll", over, { passive: true }); over(); draw(true); return true;
  }
  const eye = new MutationObserver(() => { if (meet()) eye.disconnect(); });
  eye.observe(page, { childList: true, subtree: true }); document.addEventListener("DOMContentLoaded", () => { eye.disconnect(); if (!head) meet(); });
  if (window.FzGo) window.FzGo.begin();
})();
