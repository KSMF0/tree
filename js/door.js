/* باب الأسرة لمن لم يدخل: يضغط «المكان للأسرة» أو بابًا غيره فيكتب الرقم السري في ورقة فوق الصفحة نفسها، ثم تُفتح له في موضعها وفيها ما كان وراء الباب.
   يكتبه js/site.js لمن لم يدخل وحده. وكل باب رابط إلى صفحة الدخول، فإن لم يصل هذا الملف فُتحت مكان الورقة.
     FzDoor.open(إلى، الرابط، تنبيه)  الورقة، في لحظة الضغط نفسها لأن الآيفون لا يرفع لوحة الأرقام بعدها
     FzDoor.form({ to, go, back })  الخانة وزرها وحدهما: go بعد الدخول، و back لزر الرجوع إن كان. ومنها صفحة الدخول نفسها (js/enter-page.js)
     FzDoor.known()                 هل دخل هذا الجهاز كما يعرفه الخادم: true أو false، أو null إذا لم يجب
     FzDoor.once()                  مرة في الدقيقة لما يفتح الصفحة من جديد وحده، فلا تدور إذا لم يتفق خادمان لحظة تغيّر الرقم */
(function () {
  "use strict";
  if (window.FzDoor) return; /* التطبيق يعيد ملفات كل صفحة يفتحها */
  const { el, kept, door, closed, inside, unsign } = window.FzUI, page = document.documentElement, SIZE = 6, SHORT = "الرقم السري ستة أرقام", OUT = "تغيّر الرقم السري للأسرة. اطلبه من أحد أقاربك";

  /* ---------- الرقم ---------- */
  /* ما يُكتب يصير ‎0-9. ومن لصق رسالة المجموعة كلها يؤخذ منها، بعد حذف روابطها، الرقم الوحيد الذي من ستة */
  function number(text) {
    const t = text.replace(/[٠-٩۰-۹]/g, (d) => d.charCodeAt(0) & 15).replace(/\S*(?:\/\/|www\.|\.[a-z]{2,}\/)\S*/gi, " "), runs = new Set(t.split(/\D+/).filter((n) => n.length === SIZE)), all = t.replace(/\D/g, "");
    if (runs.size === 1) return [...runs][0];
    return all.length <= SIZE || !/[^\d\s.\-\u2010-\u2015\u200b-\u200f\u202a-\u202e\u2060-\u2069]/.test(t) ? all.slice(0, SIZE) : ""; /* كلام فيه أرقام غيره */
  }
  const ask = (body) => fetch("/api/enter", { method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", headers: Object.assign({ "x-fz": "1" }, body && { "content-type": "application/json" }), body: body && JSON.stringify(body) });
  const known = () => ask().then((r) => (r.ok ? r.json() : {})).then((a) => (typeof a.in === "boolean" ? a.in : null)).catch(() => null);
  const once = () => { try { const was = +sessionStorage.getItem("fz-again") || 0; sessionStorage.setItem("fz-again", Date.now()); return Date.now() - was > 6e4; } catch (e) { return false; } };

  function form(o) {
    let busy = false, tried = "";
    const say = el("p", { class: "fz-error", id: "door-say", role: "alert", hidden: true }), hint = el("p", { class: "fz-hint", id: "door-hint" }, "تجده في مجموعة الأسرة أو عند أحد أقاربك"), go = el("button", { class: "fz-btn" }, "دخول");
    const input = el("input", { class: "fz-input door__n", id: "door-n", type: "text", inputmode: "numeric", dir: "ltr", autocomplete: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "go", "aria-describedby": "door-hint door-say" });
    /* التنبيه يقف مكان السطر الذي تحت الخانة */
    const tell = (t, bad) => { say.textContent = t ? "تنبيه: " + t : ""; say.hidden = !t; hint.hidden = !!t; if (bad) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid"); };

    async function send() {
      const n = number(input.value); if (busy) return; if (n.length < SIZE) { tell(SHORT, true); return input.focus(); }
      busy = true; tried = n; tell(""); go.textContent = "جارٍ الفتح"; box.setAttribute("aria-busy", "true"); let wrong = "", bad = false;
      try {
        const r = await ask({ n, to: o.to }), out = await r.json().catch(() => ({}));
        if (!r.ok) { bad = out.error === "wrong"; wrong = bad ? "الرقم غير صحيح. راجعه ثم حاول مرة أخرى" : out.text || "الموقع لا يستجيب الآن. حاول بعد قليل"; }
        else {
          if (inside() || (await known()) !== false) { kept.set("fz-push", null); return o.go(out.to); } /* والإشعارات يُجدَّد اشتراكها في أول صفحة بعد الدخول (notify.js) */
          wrong = "افتح الموقع من متصفح جوالك مثل سفاري أو كروم"; /* المتصفحات التي داخل بعض التطبيقات لا تحفظ الدخول */
        }
      } catch (e) { wrong = "تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة أخرى"; }
      busy = false; go.textContent = "دخول"; box.removeAttribute("aria-busy"); tell(wrong, bad); if (!bad) tried = ""; if (!input.isConnected) return;
      input.focus({ preventScroll: true }); input.select(); /* أرقامه باقية ليراجعها، وأول رقم يكتبه بعدها يحل محلها */
    }
    input.addEventListener("input", () => {
      const was = input.value, n = busy ? tried : number(was);
      if (n !== was) { const at = Math.min(n.length, was.slice(0, input.selectionStart).replace(/[^\d٠-٩۰-۹]/g, "").length); input.value = n; input.setSelectionRange(at, at); }
      if (busy) return; if (!n && was.length > SIZE) return tell(SHORT, true); if (!say.hidden) tell(""); if (n.length === SIZE && n !== tried) send(); /* السادس يُدخله بلا زر */
    });
    const box = el("form", { class: "gate__form", novalidate: true, onsubmit(e) { e.preventDefault(); send(); } }, el("div", { class: "fz-field" }, el("label", { for: "door-n" }, "الرقم السري للأسرة"), input, hint, say),
      el("div", { class: "row" }, go, o.back ? el("button", { type: "button", class: "fz-btn fz-btn--secondary", onclick: o.back }, "رجوع") : null));
    return { box, input, tell };
  }

  /* ---------- الورقة ---------- */
  let sheet = null;
  function shut() { const one = sheet; sheet = null; if (!one) return; if (one.open) one.close(); one.remove(); }
  function open(to, from, said) {
    if (sheet) return; let down = null;
    const f = form({ to, back: shut, go() {
      const u = new URL(to, location.href); if (u.pathname + u.search === location.pathname + location.search) return location.reload();
      if (window.FzBack) window.FzBack.away(from); location.href = u.href; /* وفي الصفحة التي أرادها سهم يرجع إلى هذه */
    } });
    const one = sheet = el("dialog", { class: "gate is-up door", "aria-labelledby": "door-h" }, el("div", { class: "gate__in" }, el("h2", { id: "door-h" }, "دخول الأسرة"), f.box));
    /* تُغلق بزرها وبالضغط بجانبها وبمفتاح Esc وبزر الرجوع في الجوال، ومع صفحتها إذا تُركت */
    one.addEventListener("pointerdown", (e) => { down = e.target; }); one.addEventListener("click", (e) => { if (e.target === one && down === one) shut(); });
    one.addEventListener("close", () => { if (sheet === one) shut(); }); addEventListener("pagehide", shut, { once: true });
    document.body.append(one); one.showModal(); if (said) f.tell(said); f.input.focus({ preventScroll: true });
  }

  /* ---------- الأبواب ---------- */
  /* على المستند كله لا على window، فالتطبيق يُسكت ما يُسمع عليها حين تُترك الصفحة. و«شاركنا» و«إضافة اسم» في مكانهما وبابهما قبل أول حرف يُكتب. وكذلك كل صفحة أبقاها المالك للأسرة */
  page.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]"); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (a.target && a.target !== "_self")) return;
    const here = location.pathname + location.search + location.hash, u = new URL(a.href, location.href), file = u.origin === location.origin && u.pathname.split("/").pop(); let to = null;
    if (file === "share.html" || closed(file)) to = u.pathname + u.search + u.hash;
    else if (file === "enter.html") { const t = u.searchParams.get("to") || "/"; to = t.split(/[?#]/)[0] === location.pathname ? here : /^\/(?![/\\])/.test(t) ? t : "/"; } /* كُتب الباب قبل أن يُفتح خبر أو يُختار اسم */
    if (to !== null) { e.preventDefault(); open(to, a); }
  });
  /* ومن يبحث عن الدخول يجده في طرف الرأس وآخر القائمة وآخر الروابط. ومكانه في التطبيق أول الرئيسية وأول «المزيد» */
  if (door && !page.classList.contains("is-app")) for (const [at, cls] of [[".head__in", "head__door"], [".menu__list .fz-container", "menu__door"], [".foot__nav", "foot__door"]]) { const box = document.querySelector(at); if (box) box.append(door("plain", "", cls)); }

  /* في الجهاز علامة الدخول والصفحة للجميع: إن أُخرجت الأسرة كلها قيل له ذلك مرة واحدة ومعه الورقة، وإن كان داخلًا فهذه صفحة حفظها المتصفح قبل دخوله */
  if (door && inside()) known().then((yes) => {
    if (yes === false) { unsign("fz_in"); open(location.pathname + location.search + location.hash, null, OUT); } else if (yes && once()) location.reload();
  });

  window.FzDoor = { open, form, ask, known, once, OUT };
})();
