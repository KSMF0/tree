/* أول الأدوات وأصغرها: بناء العناصر والأيقونة وزرّا التنقل وخيارات الزر الواحد. لا تحتاج إلى أسماء الأسرة، فتعمل بها الصفحات المفتوحة للجميع أيضًا.
   وبقية الأدوات تُضاف إليها في site.js */
(function () {
  "use strict";
  /* el("a", {href:"…"}, "نص", عنصر …) والنص دائمًا نص لا HTML */
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k === "class") n.className = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c);
    return n;
  }

  /* أيقونة خطية من مسار واحد */
  function icon(d) {
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("class", "icon"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.append(p);
    return s;
  }
  /* زرّا السابق والتالي لما يُعرض أفقيًا: go(-1) و go(1). والناتج {box, set(في أوله، في آخره)} */
  function arrows(back, next, go) {
    const key = (d, label, by) => el("button", { type: "button", "aria-label": label, onclick: () => go(by) }, icon(d));
    const a = key("M9 5l7 7-7 7", back, -1), b = key("M15 5l-7 7 7 7", next, 1);
    return { box: el("div", { class: "arrows" }, a, b), set(first, last) { a.disabled = first; b.disabled = last; } };
  }

  /* ---------- زر واحد بدل صف من الأزرار ---------- */
  /* تُفتح خياراته في لوح يصعد من أسفل الجوال، ويقف عند الزر على الشاشة الواسعة. ويُغلق بالاختيار وبزره وبالضغط خارجه وبسحبه إلى أسفل.
     list: [{ text, d: أيقونته, href: رابط, out: إلى نافذة أخرى, on: هو المختار الآن, go: عمله في الصفحة }]
     وما له انتظار تُكتب كلمة wait مكانه حتى ينتهي ثم الكلمة التي يرجع بها go، وبعدها يُغلق اللوح */
  const beside = matchMedia("(min-width:600px)"), calm = matchMedia("(prefers-reduced-motion:reduce)");
  function choices(from, title, list) {
    let gone = false, busy = false, hold = null, slid = 0;
    const head = el("h2", { id: "opts-h", tabindex: "-1", autofocus: true }, title), near = beside.matches && from;
    const box = el("dialog", { class: "opts fz-inverse" + (near ? " opts--near" : ""), "aria-labelledby": "opts-h" }, el("div", { class: "opts__in" },
      el("div", { class: "opts__top" }, head, el("button", { type: "button", class: "card__close", "aria-label": "إغلاق", onclick: () => end() }, icon("M6 6l12 12M18 6L6 18"))),
      list.filter(Boolean).map((it) => {
        const say = el("span", { "aria-live": it.wait === undefined ? null : "polite" }, it.text);
        return el(it.href ? "a" : "button", { class: "opts__row", type: it.href ? null : "button", href: it.href, target: it.out ? "_blank" : null, rel: it.out ? "noopener" : null, "aria-current": it.on ? "true" : null, async onclick() {
          if (busy) return;
          if (it.wait === undefined) { end(); if (it.go) it.go(); return; }
          busy = true; box.setAttribute("aria-busy", "true");
          const work = it.go(); if (it.wait) say.textContent = it.wait; /* يبدأ في لحظة الضغط، فالآيفون لا يأذن بالنسخ والمشاركة بعدها */
          const word = await work; if (word) say.textContent = word;
          setTimeout(end, word ? 1200 : 0);
        } }, it.d ? icon(it.d) : null, say);
      })));
    /* يخرج من الصفحة قبل أن ينزل، فما يُفتح باختياره يستقبل القراءة في الحال */
    function end() {
      if (gone) return; gone = true;
      box.classList.add("is-shut"); box.inert = true; if (box.open) box.close();
      if (calm.matches) return box.remove();
      box.getBoundingClientRect(); box.classList.remove("is-held"); box.classList.add("is-away"); box.style.transform = ""; setTimeout(() => box.remove(), 300);
    }
    box.addEventListener("cancel", (e) => { e.preventDefault(); end(); });
    box.addEventListener("close", end);
    box.addEventListener("pointerdown", (e) => { slid = 0; hold = { out: e.target === box, y: e.clientY, at: e.timeStamp, id: e.pointerId, slides: !near && e.pointerType !== "mouse" && box.scrollHeight <= box.clientHeight + 1 }; });
    box.addEventListener("pointermove", (e) => {
      if (!hold || !hold.slides || hold.out || e.pointerId !== hold.id) return;
      const y = Math.max(0, e.clientY - hold.y); if (!slid && y < 8) return;
      slid = y; box.classList.add("is-held"); box.style.transform = "translateY(" + y + "px)";
    });
    const drop = (e) => { if (!hold || e.pointerId !== hold.id || !slid) return; if (e.type === "pointerup" && (slid > 80 || slid / (e.timeStamp - hold.at) > .6)) return end(); box.classList.remove("is-held"); box.style.transform = ""; };
    box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop);
    box.addEventListener("click", (e) => { if (slid) { e.preventDefault(); e.stopPropagation(); slid = 0; } else if (e.target === box && hold && hold.out) end(); }, true);
    document.body.append(box); box.showModal();
    if (near) {
      const r = from.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, up = r.top - h - 8;
      box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + "px"; box.style.top = Math.max(8, up > 8 ? up : Math.min(r.bottom + 8, innerHeight - h - 8)) + "px";
    }
  }
  /* علامات ما يتكرر من الخيارات في الصفحات واللوحة */
  const SIGN = { chat: "M4.3 19.7l1.2-4.2a8.3 8.3 0 113.1 3zM9.3 8.3c-.6 3.5 2.9 7 6.4 6.4l.7-1.9-2.1-1-1 1a4.5 4.5 0 01-2.1-2.1l1-1-1-2.1z", copy: "M9 9h11v11H9zM15 9V4H4v11h5", picture: "M4 5h16v14H4zM4 16l4.5-4.5 4.5 4.5 2.5-2.5L20 18M15.5 8.5h.01",
    bell: "M5 17.5h14l-1.5-2.5v-4a5.5 5.5 0 00-11 0v4zM10 20.5h4", out: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" };
  /* الزر نفسه. list دالة تُسأل عند الضغط */
  const menu = (text, title, list, cls) => el("button", { type: "button", class: cls || "fz-btn fz-btn--secondary", "aria-haspopup": "dialog", onclick: (e) => choices(e.currentTarget, title, list()) }, text);

  /* محفوظات جهاز الزائر وحده */
  const kept = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { v === null || v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* التخزين مقفل */ } },
  };

  /* علامتان بجانب بطاقة الدخول تقرؤهما الصفحات: fz_in دخل هذا الجهاز موقع الأسرة، يكتبها الخادم (server/src/lock.js)، و fz_look أحد اللجنة ينظر إليه كما يراه الجميع، تكتبها اللوحة.
     لا تفتحان شيئًا، فما يُرسل يقرره الخادم وحده */
  const sign = (k) => document.cookie.split("; ").includes(k + "=1"), unsign = (k) => { document.cookie = k + "=; Max-Age=0; Path=/; SameSite=Lax"; }, inside = () => sign("fz_in") && !sign("fz_look");

  /* الآيفون لا يُظهر أثر الضغط على الأزرار إلا في صفحة تستمع للمس */
  document.addEventListener("touchstart", () => {}, { passive: true });
  /* قائمة الرأس تُغلق كقوائم الجوال: بلمس ما حولها أو بالاختيار منها أو بزر Escape، فمن رجع إلى الصفحة لا يجدها مفتوحة */
  const opened = () => document.querySelector("details.menu[open]"), shut = (m) => { if (m) m.open = false; };
  document.addEventListener("pointerdown", (e) => { const m = opened(); if (m && !m.contains(e.target)) shut(m); });
  document.addEventListener("click", (e) => { if (e.target.closest(".menu__list a")) shut(opened()); });
  document.addEventListener("keydown", (e) => { const m = e.key === "Escape" && opened(); if (m) { shut(m); m.firstElementChild.focus(); } });

  /* ما يقصده العنوان بعد # من الصفحة. والرابط الذي نقص آخره عند نسخه لا يوقفها */
  const spot = () => { try { return (location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)))) || null; } catch (e) { return null; } };

  window.FzUI = { el, icon, arrows, choices, menu, SIGN, kept, sign, unsign, inside, spot };
})();
