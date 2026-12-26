/* من فتح الموقع من أيقونته على شاشة جواله يجده تطبيقًا: شريط أقسام في الأسفل وشريط فيه عنوان الشاشة في الأعلى، والمحتوى هو المحتوى.
   يعمل في أول الصفحة قبل أن يُرسم منها شيء، فلا يحتاج إلا إلى js/back.js الذي يأخذ منه سهمه. وكل شكله في css/app.css تحت الصنف is-app.
     FzApp.on             هل هذا تطبيق           FzApp.apple / android / phone   نوع الجهاز
     FzApp.gone           هذه الصفحة تُترك إلى أول التطبيق
   والانتقال بين صفحاته بلا تحميل في js/app-go.js، ومن هنا يأخذ:
     FzApp.pages          الصفحات وعناوينها       FzApp.tab(صفحة)                قسمها في الأسفل
     FzApp.mark(صفحة)     العلامة الذهبية تنزلق إلى قسمها
     FzApp.head(صفحة، اتجاه)  عنوانها وسهمها: 1 إلى الداخل، و-1 إلى الخارج، و0 بلا اتجاه
   وللتجربة في أي متصفح: localStorage.setItem("fz-app", "1") و"0" يوقفه */
(function () {
  "use strict";
  const page = document.documentElement, ua = navigator.userAgent, NS = "http://www.w3.org/2000/svg";
  const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  let told = null; try { told = localStorage.getItem("fz-app"); } catch (e) { /* التخزين مقفل */ }
  const on = told === "1" || (told !== "0" && (navigator.standalone === true || matchMedia("(display-mode:standalone)").matches));
  window.FzApp = { on, apple, android, phone: apple || android };

  /* نص الموقع لا يصغر عن نص الآيفون: من كبّر خط جواله من الإعدادات حتى زاد على خط الموقع كبر الموقع معه، إلى مرة ونصف.
     سفاري لا يخبر الصفحة بالمقاس إلا في خط آبل، ونص الموقع ٢٠ */
  if (apple) {
    const fit = () => {
      const i = page.appendChild(document.createElement("i")); i.style.font = "-apple-system-body";
      const k = Math.min(1.5, parseFloat(getComputedStyle(i).fontSize) / 20); i.remove(); page.style.fontSize = k > 1 ? 16 * k + "px" : "";
    };
    fit(); document.addEventListener("visibilitychange", fit); /* ومن غيّره والموقع مفتوح يجده حين يرجع إليه */
  }

  /* ما لم يصل من ملفات الصفحة يُقال في أولها ومعه زر يعيد فتحها، فلا يُظن أن ما غاب منها لا يوجد (is-short) */
  let short = false; const miss = (e) => { if (e.target.tagName === "SCRIPT") short = true; };
  addEventListener("error", miss, true);
  document.addEventListener("DOMContentLoaded", () => {
    removeEventListener("error", miss, true); const main = document.getElementById("main");
    if (!main || !(short || (!window.FZ_LIVE && document.querySelector('script[src^="data/live.js"]')))) return;
    const again = make("button", { class: "fz-btn", type: "button" }, "المحاولة مرة أخرى"); again.addEventListener("click", () => location.reload());
    page.classList.add("is-short"); main.prepend(make("div", { class: "short", role: "alert" }, make("p", {}, "تنبيه: لم تصل الصفحة كاملة. " + (navigator.onLine === false ? "تأكد من الإنترنت" : "حاول بعد قليل")), again));
  });
  if (!on) return;
  page.classList.add("is-app");

  /* الصفحة وعنوانها في الشريط وقسمها في الأسفل. وما بلا قسم فهو من «المزيد» */
  const PAGES = { "app.html": "الرئيسية", "tree.html": "شجرتنا", "circle.html": "الدايرة", "news.html": "أخبارنا", "more.html": "المزيد", "history.html": "تاريخنا", "homeland.html": "ديرتنا", "eid.html": "عيدنا", "aunts.html": "عمّاتنا", "share.html": "شاركنا", "sources.html": "المصادر", "form.html": "الاستبيان" };
  const TABS = {
    "app.html": "M4 11.5L12 4.5l8 7M6 10v10h4.5v-6h3v6H18V10", "tree.html": "M11.01 1.02A1.2 1.2 0 0 0 8.92 1.52A1.2 1.2 0 0 0 6.99 2.43A1.2 1.2 0 0 0 5.32 3.71A1.2 1.2 0 0 0 4 5.47A1.2 1.2 0 0 0 3.15 7.4A1.2 1.2 0 0 0 2.74 9.5A1.2 1.2 0 0 0 2.73 11.58A1.2 1.2 0 0 0 3.21 13.69A1.2 1.2 0 0 0 4.67 15.14A1.2 1.2 0 0 0 6.64 16A1.2 1.2 0 0 0 8.76 16.29A1.2 1.2 0 0 0 10.87 16.44A1.2 1.2 0 0 0 13.06 16.44A1.2 1.2 0 0 0 15.16 16.3A1.2 1.2 0 0 0 17.27 16.02A1.2 1.2 0 0 0 19.26 15.19A1.2 1.2 0 0 0 20.75 13.75A1.2 1.2 0 0 0 21.26 11.66A1.2 1.2 0 0 0 21.27 9.59A1.2 1.2 0 0 0 20.88 7.49A1.2 1.2 0 0 0 20.04 5.55A1.2 1.2 0 0 0 18.74 3.78A1.2 1.2 0 0 0 17.09 2.48A1.2 1.2 0 0 0 15.17 1.56A1.2 1.2 0 0 0 13.09 1.03A1.2 1.2 0 0 0 11.01 1.02zM11.13 17.6L11.19 14.23L9.12 13.13L6.11 13.15A.3 .3 0 0 0 6.09 13.75L8.88 13.97L11.17 15.27L11.24 11.46L8.62 9.71L5.32 8.43A.3 .3 0 0 0 5.08 8.97L8.18 10.49L11.22 12.68L11.25 11L11.39 8.71L9.72 6.52L8.86 3.93A.28 .28 0 0 0 8.34 4.07L8.98 6.88L11.3 10.14L11.55 6L11.73 3.1A.28 .28 0 0 1 12.27 3.1L12.55 6L12.61 7.46L14.89 6.21L16.05 4.08A.28 .28 0 0 1 16.55 4.32L15.51 6.79L12.65 8.44L12.75 11L12.78 12.66L15.13 11.34L18.39 8.38A.3 .3 0 0 1 18.81 8.82L15.67 12.06L12.8 13.82L12.88 17.6C13.050 19.600 13.900 21 16.900 22.100L16.600 22.900C15.200 22.900 14.200 22.600 13.300 22C13.400 22.600 13.600 23 14 23.350H12.700C12.400 23 12.150 22.600 12 22.100C11.850 22.600 11.600 23 11.300 23.350H10C10.400 23 10.600 22.600 10.700 22C9.800 22.600 8.800 22.900 7.400 22.900L7.100 22.100C10.100 21 10.950 19.600 11.13 17.6z",
    "circle.html": "M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17M12 7.5V12l-3 2", "news.html": "M5 5h14v14H5zM8.5 9h7M8.5 12h7M8.5 15H12", "more.html": "M5 7h14M5 12h14M5 17h14",
  }, ORDER = Object.keys(TABS), tab = (f) => (TABS[f] || f === "form.html" ? f : "more.html");
  let file = /^\/f\//.test(location.pathname) ? "form.html" : location.pathname.split("/").pop() || "index.html"; /* عنوان الاستبيان /f/… */
  /* من أضاف الموقع قبل أن يصير تطبيقًا تفتح أيقونته الصفحة الأولى، ومن أضافه من صفحة الخطوات قد تفتح عليها: كلاهما إلى أول التطبيق بلا خطوة في الرجوع */
  if (/^(index|install)(\.html)?$/.test(file)) { window.FzApp.gone = true; page.style.visibility = "hidden"; location.replace("app.html" + location.hash); return; }

  function make(tag, props, ...kids) { const n = document.createElement(tag); for (const k in props) if (props[k] !== null) n.setAttribute(k, props[k]); n.append(...kids); return n; }
  function icon(d) { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); for (const [k, v] of [["class", "icon"], ["viewBox", "0 0 24 24"], ["aria-hidden", "true"]]) s.setAttribute(k, v); p.setAttribute("d", d); s.append(p); return s; }
  const still = matchMedia("(prefers-reduced-motion:reduce)"); let ease = "ease";
  const move = (n, frames, ms, more) => (still.matches ? null : n.animate(frames, Object.assign({ duration: ms, easing: ease, fill: "backwards" }, more)));
  const past = (a) => { const { progress } = a ? a.effect.getComputedTiming() : {}; return progress === null || progress === undefined ? 1 : progress; }; /* كم مضى من حركة، بلا قياس على الشاشة */

  /* ---------- شريط الأقسام ---------- */
  const word = (f) => make("span", { class: "app-tabs__word", "data-word": PAGES[f] }, make("span", {}, PAGES[f])); /* العادي وفوقه العريض (css)، يظهر أحدهما ويخفى الآخر فلا يتحرك شيء */
  const sign = (f) => { const s = icon(TABS[f]); if (f === "tree.html") s.classList.add("icon--tree"); return s; }; /* شجرتنا نفسها لا شجرة أخرى، ومرسومها tree-studio/tree-sign.mjs */
  const links = ORDER.map((f, i) => make("a", { href: f, "aria-label": PAGES[f], style: "grid-column:" + (i + 1) }, make("span", { class: "app-tabs__mark" }, sign(f)), word(f)));
  /* العلامة الذهبية قطعة واحدة تنزلق من قسم إلى قسم. وفي داخلها الأيقونات بلون غامق تتحرك عكسها فتبقى في أماكنها، فلا يغمق من الأيقونة إلا ما تمر عليه */
  const inks = make("span", { class: "app-tabs__inks" }, ...ORDER.map(sign)), gold = make("span", { class: "app-tabs__mark app-tabs__gold" }, inks), at = make("span", { class: "app-tabs__at", "aria-hidden": "true" }, gold);
  let here = -1, spots = null, glide = null; const slide = (x) => `translateX(${x}px)`;
  /* مواضع الأيقونات تُقاس بعد رسم الشريط وكلما تغيّر عرضه، فلا يُقاس شيء ساعة الضغط. وقبلها لا تظهر في العلامة إلا أيقونة قسمها */
  function measure() {
    spots = links.map((a) => a.firstChild.getBoundingClientRect().left); ease = getComputedStyle(page).getPropertyValue("--fz-ease").trim() || ease;
    [...inks.children].forEach((s, n) => { s.style.transform = slide(spots[n]); }); if (here >= 0) inks.style.transform = slide(-spots[here]);
  }
  function mark(f, quick) {
    const i = ORDER.indexOf(tab(f)), was = here; here = i;
    links.forEach((a, n) => { if (n === i) a.setAttribute("aria-current", f === ORDER[n] ? "page" : "true"); else a.removeAttribute("aria-current"); });
    at.hidden = i < 0; if (i < 0 || i === was) return;
    at.classList.add("is-new"); /* الضغطة التي جاءت بها لا تغمّقها */
    if (was < 0) inks.children[i].style.transform = "none"; else if (!spots) measure();
    const from = was < 0 || quick ? null : spots[was] + (glide ? glide.by * (1 - past(glide.gold)) : 0); if (glide) for (const a of [glide.gold, glide.inks]) a.cancel(); glide = null;
    at.style.gridColumn = i + 1; at.replaceChildren(gold, word(ORDER[i])); if (spots) inks.style.transform = slide(-spots[i]);
    if (from !== null && !still.matches) glide = { by: from - spots[i], gold: move(gold, { transform: [slide(from - spots[i]), "none"] }, 280), inks: move(inks, { transform: [slide(-from), slide(-spots[i])] }, 280) };
  }

  /* ---------- الشريط العلوي ---------- */
  /* السهم من js/back.js. ومن وصل إلى خبر من قائمته يرجع إليها في مكانها، وما تحت «المزيد» إن لم يأت من رابط يرجع إليها */
  const bar = make("div", { class: "app-top" }), story = () => file === "news.html" && /[#&]n=/.test(location.hash);
  let name = null, back = null, give = null;
  /* ما يُقرأ يُرسل من طرف الشريط، فالتطبيق بلا عنوان يُنسخ منه: تاريخنا وما معه والخبر المفتوح. ويفتح لوح المشاركة الذي في الجوال نفسه، وما لا لوح له تُفتح له خيارات الموقع */
  const READ = /^(history|homeland|eid|aunts)\.html$/, GIVE = apple ? "M12 15V3.5M8 7.5l4-4 4 4M7.5 10.5h-2v10h13v-10h-2" : "M18 3a2.3 2.3 0 100 4.6A2.3 2.3 0 0018 3M6 9.7a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6M18 16.4a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6M8 10.85l8-4.4M8 13.15l8 4.4";
  function share(e) {
    const U = window.FzUI, N = window.FzNews, b = e.currentTarget, id = story() && new URLSearchParams(location.hash.slice(1)).get("n"), n = id && N && N.shown().find((x) => x.id === id);
    const text = (n ? U.bare(N.title(n)) : document.title) + "\n" + new URL(file + (n ? "#n=" + encodeURIComponent(id) : ""), document.baseURI).href;
    const sheet = () => U.choices(b, "مشاركة", [{ text: "واتساب", d: U.SIGN.chat, href: U.whatsapp(text), out: true }, { text: "نسخ", d: U.SIGN.copy, wait: "", go: async () => ((await U.copy(text)) ? "نُسخ" : "تعذّر النسخ") }]);
    if (navigator.share) navigator.share({ text }).catch((x) => { if (x.name !== "AbortError") sheet(); }); else sheet(); /* يُطلب في لحظة الضغط، فالآيفون لا يأذن به بعدها */
  }
  function step() {
    const B = window.FzBack, to = B.to;
    return to ? { name: to.name, href: to.url, go: B.go } : story() ? { name: PAGES[file], href: file, go: () => { if (history.state && history.state.list) history.back(); else location.hash = ""; } }
      : TABS[file] ? null : { href: file === "form.html" ? "app.html" : "more.html" };
  }
  /* القديم يخرج ثم يدخل الجديد، مع الصفحة التي بينهما. وما لم يتغيّر يبقى مكانه */
  function change(old, now, way) {
    if (old && now && old.textContent === now.textContent && old.className === now.className) { old.replaceWith(now); return now; }
    if (old) { const seen = past(old.come); old.remove(); if (!still.matches && seen) { const was = old.cloneNode(true); was.classList.remove("app-back", "app-top__title"); for (const a of ["href", "aria-label"]) was.removeAttribute(a); was.setAttribute("aria-hidden", "true"); bar.append(was); move(was, { opacity: [seen, 0] }, 80, { fill: "forwards" }).finished.then(() => was.remove()); } }
    if (now) { bar.prepend(now); if (name) now.come = move(now, Object.assign({ opacity: [0, 1] }, !now.matches(".app-top__logo") && { transform: [slide(-12 * way), "none"] }), 200, { delay: 70 }); }
    return now;
  }
  function head(way) {
    const s = step(), a = s && make("a", { class: "app-back app-step", href: s.href, "aria-label": "رجوع إلى " + (s.name || PAGES[s.href]) }, icon("M9 5l7 7-7 7"), make("span", {}, s.name || PAGES[s.href]));
    if (s && s.go) a.addEventListener("click", (e) => { e.preventDefault(); s.go(); });
    const g = READ.test(file) || story() ? make("button", { class: "app-give app-step", type: "button" }, make("span", {}, "مشاركة"), icon(GIVE)) : null; if (g) g.addEventListener("click", share);
    give = change(give, g, way);
    back = change(back, a, way);
    name = change(name, file === "app.html" ? make("span", { class: "fz-logo fz-logo--ar app-top__logo" }, make("img", { src: "img/alfozan-logo-ar-dark.svg?v=1a7442b3e1", alt: "الفوزان" })) : make("span", { class: "app-top__title app-name", "aria-hidden": "true" }, story() && !window.FzBack.to ? "الخبر" : PAGES[file] || document.title), way);
  }

  /* الرجوع في سجل المتصفح إلى صفحة أخرى يغيّر آخر العنوان أيضًا، وليس هذا تنقلًا داخل الصفحة */
  addEventListener("hashchange", (e) => { if (e.oldURL.split("#")[0] !== e.newURL.split("#")[0]) e.stopImmediatePropagation(); }, true);
  addEventListener("hashchange", (e) => { if (story() && !/[#&]n=/.test(e.oldURL)) history.replaceState(Object.assign({}, history.state, { list: true }), ""); if (name) head(story() ? 1 : -1); });
  document.addEventListener("fz-back", () => { if (name) head(-1); });

  function build() {
    const tabs = make("nav", { class: "app-tabs", "aria-label": "أقسام التطبيق" }, ...links, at);
    tabs.addEventListener("pointerdown", () => at.classList.remove("is-new"));
    /* ضغط القسم المفتوح يرجع إلى أوله بلا سهم: يغلق ما فُتح من الشجرة والخبر المفتوح */
    tabs.addEventListener("click", (e) => {
      const a = e.target.closest("a"); if (!a || a.getAttribute("href") !== file) return;
      if (window.FzGo && window.FzGo.busy) return; /* قسم آخر في الطريق: الضغطة رجوع عنه */
      e.preventDefault();
      const shut = !!location.hash, up = () => scrollTo({ top: 0, behavior: still.matches ? "auto" : "smooth" }); window.FzBack.anew(); if (shut) setTimeout(up, 60); else up();
    });
    head(0); mark(file, true); document.body.prepend(bar, tabs); requestAnimationFrame(() => setTimeout(measure)); addEventListener("resize", () => { spots = null; setTimeout(() => { if (!spots) measure(); }, 300); });
  }
  Object.assign(window.FzApp, { pages: PAGES, tab, mark, move, past, head(f, way) { file = f; head(way); } });

  /* ما يُفتح بالطريقة المعتادة ينتقل إليه بتلاشٍ هادئ والشريطان ثابتان. هنا لا في css لأن القاعدة لا تُحصر في صنف، والموقع في المتصفح لا يأخذها.
     وفي كروم وأخواته فقط: محرك سفاري تتوقف فيه الصفحة كلها أحيانًا عند الانتقال به إلى أول التطبيق (tests/app.mjs)، وهو يُبقي الصفحة السابقة حتى تجهز التالية */
  if (/Chrome\//.test(navigator.userAgent)) document.head.append(make("style", {}, "@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}"));
  /* يُكتب من هنا فلا يحمّله من يفتح الموقع في المتصفح، ويعمل قبل بقية ملفات الصفحة */
  const GO = "js/app-go.js?v=8a8b7f1812", ASK = "js/notify.js?v=49de829646"; if (document.readyState === "loading") document.write('<script src="' + GO + '"><\/script><script defer src="' + ASK + '"><\/script>');
  if (document.body) build(); else new MutationObserver((l, eye) => { if (document.body) { eye.disconnect(); build(); } }).observe(page, { childList: true });
})();
