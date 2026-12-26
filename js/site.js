/* أدوات مشتركة بين الصفحات فوق ما في ui.js: روابط الأسماء إلى الشجرة، خانة البحث، «هذا أنا»، ومخاطبة الخادم، والأبواب لمن لم يدخل والخروج لمن دخل. */
(function () {
  "use strict";
  const F = window.FZ, live = window.FZ_LIVE || {}, page = document.documentElement, { el, kept, sign, unsign, inside } = window.FzUI;

  /* رابط الدخول المباشر #k=الكلمة يصل إلى الصفحة نفسها في جهاز دخل من قبل: تُمحى الكلمة من العنوان حتى لا تُرسل معه */
  const hash = location.hash.slice(1), clean = hash.replace(/(?:^|&)k=[^&]*/g, "").replace(/^&/, "");
  if (clean !== hash) history.replaceState(history.state, "", location.pathname + location.search + (clean ? "#" + clean : ""));

  /* صفحة أبقاها المالك للأسرة (FzKinds.SHOWS) ومن يقرأ ليس منها: كل رابط إليها باب، والأسماء حولها نص */
  const closed = (file) => (live.shut || []).includes(file), visit = (href) => { const u = new URL(href, location.href); if (closed(u.pathname.split("/").pop()) && window.FzDoor) window.FzDoor.open(u.pathname + u.search + u.hash); else location.href = u.href; };

  /* «هذا أنا»: الاسم الذي اختاره الزائر عند دخول الشجرة، أو أنه من خارج الأسرة */
  const me = {
    get: () => (!closed("tree.html") && F.get(kept.get("fz-me"))) || null,
    set(p) { kept.set("fz-me", p ? p.id : null); if (p) kept.set("fz-guest", null); },
    guest: () => kept.get("fz-guest") === "1",
    visit() { kept.set("fz-me", null); kept.set("fz-guest", "1"); },
    forget() { kept.set("fz-me", null); kept.set("fz-guest", null); },
  };

  /* ---------- الأبواب ---------- */
  /* نسخة الجميع (js/kinds.js) فيها مكان ما بقي للأسرة door، فيُرسم هناك باب يقول ما وراءه. وهو رابط إلى صفحة الدخول يعمل وحده، و js/door.js يفتحه ورقة فوق الصفحة نفسها ولا يحمّله من دخل */
  const family = live.kind !== "all", DOORS = { place: "المكان للأسرة", film: "الفيديو للأسرة", details: "تفاصيل العيد للأسرة" };
  const door = (what, text, cls) => el("a", { class: cls || "fz-btn", href: "enter.html?to=" + encodeURIComponent(location.pathname + location.search + location.hash) }, text || DOORS[what] || "دخول الأسرة");
  if (!family && !window.FzDoor) document.head.append(el("script", { src: "js/door.js?v=08400644ae" }));

  /* «الخروج من موقع الأسرة» آخر روابط الصفحة، وفي التطبيق آخر «المزيد» (more-page.js). ولا يظهر قبل أن يكون للأسرة رقم يدخل به من خرج. وعمله في js/leave.js ولا يُحمّل إلا بالضغط */
  const leave = !family || !live.number ? null : (cls) => {
    const say = el("span", {}, "الخروج من موقع الأسرة"), ask = () => window.FzLeave.ask(), b = el("button", { type: "button", class: cls, onclick() {
      if (window.FzLeave) return ask(); b.disabled = true;
      const s = el("script", { src: "js/leave.js?v=ec0d84a133", onload() { b.disabled = false; ask(); }, onerror() { s.remove(); const was = say.textContent; say.textContent = "تعذّر الاتصال. تأكد من الإنترنت"; setTimeout(() => { say.textContent = was; b.disabled = false; }, 3000); } }); document.head.append(s);
    } }, say); return b;
  };
  const last = document.querySelector(".foot__nav"); if (leave && last && !page.classList.contains("is-app")) last.append(leave("foot__leave"));

  const whatsapp = (text) => "https://wa.me/?text=" + encodeURIComponent(text);

  /* ---------- كل اسم من الأسرة يفتح مكانه في الشجرة ---------- */
  /* p: شخص أو رقمه. و "r0" لاسم على الجذور يُكتب نصًا بلا رابط، فالأجداد الكبار لا تُربط أسماؤهم بالشجرة */
  function who(p, text, cls) {
    const root = typeof p === "string" && /^r\d+$/.test(p) ? F.roots[+p.slice(1)] || "" : null, q = root === null && p ? (p.id ? p : F.get(p)) : null;
    return q && !closed("tree.html") ? el("a", { class: cls || "who", href: "tree.html#p=" + q.id }, text || F.say(q)) : el("span", { class: q && cls ? cls : null }, text || root || (q ? F.say(q) : ""));
  }
  /* رابط مكتوب داخل نص: يظهر عنوان الموقع كاملًا حتى يُعرف إلى أين يذهب ويُختصر ما بعده. وما فيه اسم قبل @ يبقى نصًا لأنه يُكتب للخداع */
  function link(t) {
    let u; try { u = new URL(t); } catch (e) { return t; }
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || !u.hostname.includes(".")) return t;
    let rest = u.pathname + u.search; try { rest = decodeURI(rest); } catch (e) { /* يبقى كما هو */ }
    rest = rest.replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, "").replace(/\/$/, "");
    return el("a", { class: "who", href: u.href, target: "_blank", rel: "noopener noreferrer", dir: "ltr" }, u.host.replace(/^www\./, "") + (rest.length > 24 ? rest.slice(0, 23) + "…" : rest));
  }
  /* نص فيه أسماء مثل [[رقم الرجل|اسمه]] يتحول إلى فقرات وروابط.
     وللشعر وكلام الكتّاب لون واحد في الموقع كله: سطر بين شطريه *** بيت، وسطر كله بين « » كلام منقول، ومثله ما جاء بين « » بعد نقطتين داخل السطر */
  const VERSE = /^(.*[^\s*])\s*\*{2,}\s*([^\s*].*)$/, SAID = /^«[^«»]+»[.،]?$/;
  function rich(text) {
    const bits = (t) => t.split(/(\[\[[^\]]+\]\]|https?:\/\/[^\s<>"]*[^\s<>".,،؛;:!؟?)\]»])/).map((bit) => {
      const m = /^\[\[(r?\d+)(?:\|([^\]]+))?\]\]$/.exec(bit);
      return m ? who(m[1], m[2]) : /^https?:/.test(bit) ? link(bit) : bit;
    });
    const line = (t) => t.split(/(«[^«»]*»)/).flatMap((bit, i, all) => (i % 2 && /:\s*$/.test(all[i - 1]) ? el("q", {}, bits(bit)) : bits(bit)));
    const out = [];
    for (const para of String(text || "").trim().split(/\n\s*\n/).filter(Boolean)) {
      let at = null, kind = "";
      const into = (k, make) => { if (kind !== k) { out.push(at = make()); kind = k; return true; } return false; };
      for (const row of para.split("\n")) {
        const v = VERSE.exec(row.trim());
        if (v) { into("verse", () => el("blockquote", { class: "verse" })); at.append(el("p", {}, el("span", {}, bits(v[1])), " ", el("span", {}, bits(v[2])))); }
        else if (SAID.test(row.trim())) { kind = ""; out.push(el("blockquote", { class: "cite" }, bits(row.trim()))); }
        else { if (!into("p", () => el("p"))) at.append(el("br")); at.append(...line(row)); }
      }
    }
    return out;
  }
  /* النص نفسه بلا روابط */
  const bare = (text) => String(text || "").replace(/\[\[(r?\d+)(?:\|([^\]]+))?\]\]/g, (x, id, t) => t || (id[0] === "r" ? F.roots[+id.slice(1)] : F.get(id) ? F.say(F.get(id)) : ""));

  /* ---------- الخادم ---------- */
  /* يرسل ويستقبل JSON، والملف يُرسل كما هو. الخطأ نصه عربي جاهز للعرض */
  async function api(path, body, o = {}) {
    if (!live.server) throw Object.assign(new Error("يعمل الإرسال بعد نشر الموقع"), { code: "static" });
    const raw = body instanceof Blob || body instanceof ArrayBuffer || ArrayBuffer.isView(body);
    let r;
    try {
      r = await fetch("/api/" + path, { method: o.method || (body === undefined ? "GET" : "POST"), credentials: "same-origin",
        headers: Object.assign({ "x-fz": "1" }, body !== undefined && !raw ? { "content-type": "application/json" } : null, o.headers), body: body === undefined || raw ? body : JSON.stringify(body) });
    } catch (e) { throw Object.assign(new Error("تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة أخرى"), { code: "offline" }); }
    const got = await r.json().catch(() => null), out = got || {};
    if (r.ok && !got) throw Object.assign(new Error("انقطع الاتصال قبل أن يصل الجواب. حاول مرة أخرى"), { code: "offline" });
    if (!r.ok) throw Object.assign(new Error(out.text || "حدث خطأ. حاول مرة أخرى"), { code: out.error, status: r.status, data: out });
    return out;
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const t = el("textarea", { class: "sr-only", readonly: true });
      t.value = text; (document.querySelector("dialog[open]") || document.body).append(t); t.select(); /* ما خارج النافذة المفتوحة لا يُحدد */
      let ok = false; try { ok = document.execCommand("copy"); } catch (e2) { /* غير مدعوم */ }
      t.remove(); return ok;
    }
  }

  /* موعد يُضاف إلى تقويم الجوال: text من FzDates.event */
  function toCalendar(text, file) {
    const a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" })), download: file + ".ics" });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000); /* الآيفون يسأل قبل أن يفتح الملف */
  }

  /* أسماء الشجرة والدائرة تُرسم وتُقاس بخط الأسرة فيُنتظر حتى يصل. وإن انقطعت الشبكة عنه طُلب مرة أخرى، وإن لم يصل كُتبت بخط الجهاز فلا تبقى الشاشة بلا شجرة */
  const font = (w, name) => document.fonts.load(w + ' 20px "XB Shafigh"', "فوزان").catch(() => new FontFace("XB Shafigh", 'url("fonts/XBShafigh-' + name + '.woff2?again")', { weight: w }).load().then((f) => document.fonts.add(f))).catch(() => {});
  const fontReady = () => Promise.race([Promise.all([font("700", "Bold"), font("400", "Regular")]), new Promise((ok) => setTimeout(ok, 10000))]);

  /* خانة بحث بقائمة نتائج. o: {input, list, onPick(p), onResults(list, q), onPreview(p)}، ومع everybody يظهر من كُتبت أسماؤهن من البنات أيضًا */
  function finder(o) {
    const { input, list } = o, MAX = 30, box = input.closest(".finder") || input.parentNode, bar = document.querySelector(".head");
    let rows = [], at = -1, held = null, wrote = null;
    const mark = (i) => {
      at = i;
      rows.forEach((r, k) => r.li.setAttribute("aria-selected", k === i));
      if (i >= 0) { input.setAttribute("aria-activedescendant", rows[i].li.id); rows[i].li.scrollIntoView({ block: "nearest" }); if (o.onPreview) o.onPreview(rows[i].p); }
      else input.removeAttribute("aria-activedescendant");
    };
    const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); at = -1; wrote = null; };
    /* في الجوال تنتهي القائمة فوق لوحة المفاتيح حتى يُرى آخرها. والخانة التي في وسط الصفحة ترتفع أولًا حتى تتسع الشاشة لنتائجها */
    const eye = window.visualViewport, free = () => eye.offsetTop + eye.height - list.getBoundingClientRect().top - 8;
    const room = () => { if (list.hidden || !eye) return; const n = free(); list.style.maxBlockSize = n > 130 ? "min(24rem," + Math.round(n) + "px)" : ""; };
    const lift = () => {
      if (!eye || eye.scale > 1.01 || innerHeight - eye.height < 120 || free() > 240) return;
      const up = (input.labels[0] || input).getBoundingClientRect().top - Math.max(eye.offsetTop, bar ? bar.getBoundingClientRect().bottom : 0) - 12; /* تحت الرأس الثابت */
      if (up > 0) scrollBy({ top: up, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    if (eye) { for (const e of ["resize", "scroll"]) eye.addEventListener(e, room); addEventListener("scroll", room, { passive: true }); }
    const pick = (p) => { input.value = ""; close(); input.blur(); o.onPick(p); };

    function run() {
      const q = input.value; if (q === wrote && !list.hidden) return; /* لوحة المفاتيح قد تعيد كتابة الكلمة نفسها */
      const found = F.search(q, o.everybody); wrote = q;
      list.replaceChildren(); rows = []; at = -1;
      if (o.onResults) o.onResults(found, q);
      if (!F.plain(q)) return close();
      const shown = found.slice(0, MAX), brief = (p, n) => F.names(p, n), seen = {};
      for (const p of shown) seen[brief(p, 4)] = (seen[brief(p, 4)] || 0) + 1;
      shown.forEach((p, i) => {
        const branch = F.branchOf(p), n = seen[brief(p, 4)] > 1 ? 5 : 3; /* المتشابهون نزيد لهم جدًا */
        const li = el("li", { role: "option", id: list.id + "-" + i, class: "finder__row", "aria-selected": "false" },
          el("b", {}, F.say(p)),
          el("span", {}, p.f ? (p.girl ? "بنت " : "بن ") + F.names(F.father(p), n) : "الجد الأول"),
          p.blur && p.guess ? el("small", {}, "قد يكون " + p.guess[0]) : branch && branch !== p ? el("small", {}, F.clan(branch)) : null);
        li.addEventListener("click", () => { if (!list.hidden) pick(p); });
        li.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && at !== i) mark(i); });
        rows.push({ li, p }); list.append(li);
      });
      if (!found.length) list.append(el("li", { class: "finder__none", role: "presentation" }, "لم نجد هذا الاسم. جرّب كتابته مع اسم الأب"));
      else {
        const full = F.plain(q).split(" ").filter((w) => !/^ا?بن$/.test(w)).length > 2, more = found.length > MAX; /* من كتب ثلاثة أسماء كتب أباه وجده */
        if (more || (found.length > 1 && !full)) list.append(el("li", { class: "finder__none", role: "presentation" }, (more ? "النتائج " + F.num(found.length) + " · " : "") + (full ? "أضف اسمًا آخر لتصل أسرع" : "أضف اسم الأب والجد لتصل أسرع")));
      }
      list.hidden = false; list.scrollTop = 0; lift(); room();
      input.setAttribute("aria-expanded", "true");
    }
    /* الاختيار برفع الإصبع لا بحدث click وحده: لوحة مفاتيح الآيفون تثبّت آخر كلمة لحظة اللمس فتُكتب النتائج من جديد تحت الإصبع، فيلغي المتصفح الضغطة ولا يحدث شيء */
    list.addEventListener("pointerdown", (e) => {
      e.preventDefault(); /* تبقى الخانة على حالها */
      const li = e.target.closest("[role=option]"), r = li && rows.find((q) => q.li === li); held = r && e.isPrimary && !e.button ? { p: r.p, x: e.clientX, y: e.clientY, top: list.scrollTop } : null;
    });
    addEventListener("pointercancel", () => { held = null; }, true); /* سحب القائمة ليس اختيارًا */
    addEventListener("pointerup", (e) => {
      const h = held; held = null; if (!h || list.hidden || Math.hypot(e.clientX - h.x, e.clientY - h.y) > 12 || Math.abs(list.scrollTop - h.top) > 4) return;
      /* الضغطة نفسها لا تصل إلى ما كان تحت القائمة بعد أن أُغلقت */
      const eat = (c) => { c.preventDefault(); c.stopPropagation(); }; addEventListener("click", eat, { capture: true, once: true }); setTimeout(() => removeEventListener("click", eat, true), 400);
      pick(h.p);
    }, true);
    input.addEventListener("input", run);
    input.addEventListener("focus", () => { if (F.plain(input.value)) run(); });
    /* من أغلق لوحة المفاتيح تبقى له النتائج حتى يختار، وتُغلق بلمس ما حولها أو بالانتقال إلى غيرها */
    for (const e of ["pointerdown", "focusin"]) document.addEventListener(e, (x) => { if (!list.hidden && !box.contains(x.target)) close(); }, true);
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!rows.length) return;
        e.preventDefault();
        mark(e.key === "ArrowDown" ? (at + 1) % rows.length : (at <= 0 ? rows.length : at) - 1);
      } else if (e.key === "Enter") { e.preventDefault(); if (rows.length) pick(rows[Math.max(0, at)].p); }
      else if (e.key === "Escape") { if (!list.hidden) { e.stopPropagation(); e.preventDefault(); } input.value = ""; run(); } /* تُغلق النتائج وحدها، لا النافذة التي هي فيها */
    });
    return { run, close };
  }

  /* خانة بحث تُبنى هنا لا في HTML. o: {id, label, placeholder} مع خيارات finder، والناتج {box, input, run, close} */
  function seek(o) {
    const list = el("ul", { class: "finder__list", id: o.id + "-list", role: "listbox", "aria-label": "نتائج البحث", hidden: true });
    const input = el("input", { class: "fz-input", id: o.id, type: "search", placeholder: o.placeholder || "مثال: محمد بن عبدالله", autocomplete: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "search",
      role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": o.id + "-list" });
    const box = el("div", { class: "fz-field finder" }, el("label", { for: o.id }, o.label), input, list);
    return Object.assign({ box, input }, finder(Object.assign({}, o, { input, list })));
  }

  /* بيانات الأشخاص التي تحتاجها الشجرة المرسومة */
  /* ومن كُتب اسمها من البنات لها ورقة مثل إخوتها، ورقمها من رقم أبيها وترتيبها. وإن كانت الشجرة للأسرة وحدها فهي لغيرها أوراق بلا أسماء */
  function treePeople() {
    const all = new Map([...F.people].map(([id, p]) => [id, { id, f: p.f, name: closed("tree.html") ? "" : p.name, gen: p.gen }]));
    for (const { id, f, name, gen } of F.girls([...F.people.values()])) all.set(id, { id, f, name, gen, girl: true });
    return all;
  }
  const ids = (list) => new Set(list.map((p) => p.id));

  /* أعمدة أفقية: كل صف اسم وعمود وعدد. rows: [{name, size, href أو onclick أو بلا ضغط, label}] */
  function bars(rows) {
    const max = Math.max(...rows.map((r) => r.size));
    return el("div", { class: "bars" }, rows.map((r) => el(r.href ? "a" : r.onclick ? "button" : "div", { href: r.href, type: r.onclick ? "button" : null, onclick: r.onclick, "aria-label": r.label },
      el("span", { class: "bars__name" }, r.name),
      el("span", { class: "bars__track" }, el("i", { style: "inline-size:" + Math.max(1, (r.size / max) * 100) + "%" }), el("b", {}, F.num(r.size))))));
  }

  /* في الآيفون يطفو شريط سفاري فوق الصفحة، وما بعد آخرها تحته يأخذ لون html: لون التذييل حين يظهر، ولون الورق قبله. ولا يتغيّر في أول الصفحة لأنه وراء الرأس أيضًا */
  const foot = document.querySelector(".foot");
  if (foot && "IntersectionObserver" in window) {
    let seen = false, was = false;
    const paint = () => { const on = seen && scrollY > 0; if (on !== was) { was = on; document.documentElement.style.backgroundColor = on ? getComputedStyle(foot).backgroundColor : ""; } };
    new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; paint(); }).observe(foot);
    addEventListener("scroll", paint, { passive: true });
  }

  /* الموقع المضاف إلى الشاشة الرئيسية يبقى مفتوحًا أيامًا: من عاد إليه في يوم آخر تُعاد له الصفحة بأخبارها ومواعيدها، إلا في صفحة يكتب فيها. والتطبيق يجدّد صفحاته بنفسه بلا تحميل (app-go.js) */
  const day = window.FzDates.today(); /* بتوقيت الرياض أينما كان */
  if (!window.FzGo) document.addEventListener("visibilitychange", () => { if (!document.hidden && navigator.onLine && window.FzDates.today() !== day && !document.querySelector("main form")) location.reload(); });

  /* ---------- الصفحة لمن هو هنا الآن ---------- */
  /* المتصفح يعيد من ذاكرته صفحة كما كانت قبل الدخول أو قبل الخروج، وقد يكون ذلك في نافذة أخرى: تُخفى في الحال وتُفتح من جديد. ولا يُسأل عنها في لوحة التحكم */
  if (live.server && live.kind !== "staff") {
    const had = inside(), check = () => { if (family ? had && !inside() : inside()) { page.style.visibility = "hidden"; location.reload(); } };
    addEventListener("pageshow", (e) => { if (e.persisted) check(); }); document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    /* fz-in: آخر ما عُرض هنا كان للأسرة. فإن صار للجميع مُحيت الشجرة المحفوظة في الجهاز (tree-view.js) والنسخة التي تُفتح بلا إنترنت (keep.js) */
    if (family) kept.set("fz-in", "1"); else if (kept.get("fz-in")) { kept.set("fz-in", null); if (window.caches) for (const k of ["fz-tree", "fz-keep"]) caches.delete(k).catch(() => { /* لم تُحفظ */ }); }
    /* أحد اللجنة ينظر إليه كما يراه الجميع: شريط تحت كل شيء يرجعه إلى حيث كان من اللوحة. واحد للتطبيق كله */
    if (sign("fz_look") && !document.querySelector(".look")) {
      page.classList.add("is-look");
      document.body.append(el("div", { class: "look fz-inverse" }, el("span", {}, "هكذا يراه الجميع"), el("button", { type: "button", onclick() {
        let to = null; try { to = sessionStorage.getItem("fz-look"); sessionStorage.removeItem("fz-look"); } catch (e) { /* التخزين مقفل */ }
        unsign("fz_look"); if (/^\/(?![/\\])/.test(to || "")) location.href = to; else location.reload();
      } }, "رجوع")));
    }
  }

  /* ما لا تقاطعه نافذة تظهر وحدها: كتابة أو تسجيل أو إرسال أو مقطع يعمل أو نافذة مفتوحة أو شجرة تنمو */
  const busy = () => document.hidden || !!document.querySelector("dialog[open],.cal-pop,:is(input,textarea,select):focus,[role=timer],[role=progressbar],.player iframe") || [...document.querySelectorAll("video,audio")].some((m) => !m.paused) || !!(window.fzTree && window.fzTree.view.rising);
  /* من أرسل اسمًا من هذا الجهاز يُقال له ما صار به، ولا يُحمّل ذلك لغيره. وبعد أن تكتمل الصفحة: إن لم يصل فليست ناقصة (js/app.js) */
  const heed = () => { if (window.FzHeard) window.FzHeard(); else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", heed, { once: true }); else document.head.append(el("script", { src: "js/heard.js?v=6bc03cc544" })); };

  Object.assign(window.FzUI, { live, family, closed, visit, door, leave, me, whatsapp, who, rich, bare, api, copy, toCalendar, fontReady, finder, seek, treePeople, ids, bars, busy, heed });
  if (live.server && family && (kept.get("fz-kids") || kept.get("fz-wait"))) heed();
})();
