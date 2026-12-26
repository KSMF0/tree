/* خطوات إضافة الموقع إلى الجوال: لكل جوال ومتصفح خطواته وحده، بالعربية دائمًا. ومن لغة جهازه الإنجليزية تُكتب له أسماء الأزرار بها بين قوسين.
   وفي سفاري على الآيفون سهم يقف فوق زر سفاري نفسه، وبعده صور ما يظهر له بلغة جهازه وموضع الضغط فيها ذهبي: Apple لا تعطي الموقع زرًا يفتح قائمتها.
   الأسماء العربية في سفاري كما ظهرت في تجربتنا على iOS 26، والإنجليزية من دليل الآيفون من Apple ومن مساعدة Chrome من Google */
(function () {
  "use strict";
  const { el, icon, copy } = window.FzUI, { apple, android } = window.FzApp, I = window.FzInstall, ua = navigator.userAgent, box = document.getElementById("steps"), lang = document.getElementById("lang");
  let english = !/^ar/i.test((navigator.languages && navigator.languages[0]) || navigator.language || "ar");
  /* رقم سفاري هو الدليل، لأن رقم النظام الذي يذكره توقف عند 18 */
  const v = +(/Version\/(\d+)\S* .*Safari/.exec(ua) || [])[1] || 0, pad = apple && !/iPhone|iPod/.test(ua);
  /* صفحة مفتوحة داخل تطبيق آخر لا تُضاف منها أيقونة */
  const inside = /Instagram|FBA[NV]|Snapchat|Twitter|WhatsApp|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(ua) || (apple && !/Safari\//.test(ua));

  const alien = /CriOS|FxiOS|EdgiOS/.test(ua); /* متصفح غير سفاري على الآيفون */

  const PIC = { page: "M4 7h16M4 12h16M4 17h11", sheets: "M9 4h9v12H9zM6 8v12h9", mark: "M7 4h10v16l-5-4.5L7 20z", glasses: "M10 13.5a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0zM21 13.5a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0zM10 13q2-1.8 4 0", down: "M6 9.5l6 6 6-6", x: "M6 6l12 12M18 6L6 18", share: "M12 15V4M8 7.5L12 3.5l4 4M8 10.5H6V20.5h12V10.5h-2", dots: "M5.5 12h.01M12 12h.01M18.5 12h.01", up: "M12 5.5h.01M12 12h.01M12 18.5h.01", lines: "M4 7h16M4 12h16M11 17h9", bars: "M4 7h16M4 12h16M4 17h16", plus: "M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM12 8v8M8 12h8", put: "M12 4v10M8 10.5l4 4 4-4M5 19.5h14", compass: "M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17M15.5 8.5l-2 5-5 2 2-5z" };
  const pic = (d) => el("span", { class: "steps__pic" + (/^(dots|up)$/.test(d) ? " steps__pic--dots" : ""), "aria-hidden": "true" }, d === "icon" ? el("img", { src: "img/icon-180.png?v=efd4fa0263", alt: "", width: 56, height: 56 }) : d === "switch" ? el("span", { class: "steps__switch" }) : icon(PIC[d]));
  /* اسم الزر كما يراه صاحب الجهاز */
  const key = (ar, en) => [el("b", {}, ar), english && en ? [" ", el("bdi", { dir: "ltr", lang: "en" }, "(" + en + ")")] : ""].flat();
  const li = (d, words, note) => el("li", {}, el("div", { class: "steps__say" }, el("p", {}, words.flat()), note ? el("p", { class: "fz-muted" }, note.flat()) : null), pic(d));

  const HOME = () => key("إضافة إلى الصفحة الرئيسية", "Add to Home Screen"), SHARE = () => key("مشاركة", "Share"), OPEN = () => li("icon", ["افتح الموقع من أيقونته الجديدة"]);

  /* ---------- الآيفون ---------- */
  /* الزر الذي تبدأ منه الإضافة في شريط سفاري ومكانه من يسار الشاشة. الشريط المدمج (iOS 26 وما بعده) فيه القائمة، والكامل زر المشاركة في وسطه، ويُعرف أيهما مما يأخذه من طول الشاشة.
     والنسب مقيسة من صور الشاشة في iOS 26 و27، وتنعكس في الجهاز العربي. والجوال المعروض بالعرض شريطه في أعلاه فلا سهم له */
  function button() {
    if (!v || pad || alien || inside || innerWidth > innerHeight) return null;
    const { width: a, height: b } = screen, tall = Math.max(a, b), wide = Math.min(a, b), bars = tall - (innerHeight * wide) / innerWidth;
    if (v < 26 || bars > (tall / wide > 2 ? 176 : 100)) return { d: "share", at: 0.5 };
    const at = v === 26 ? 0.868 : 0.736; return { d: v === 26 ? "dots" : "page", at: english ? at : 1 - at };
  }
  /* الصورة كما تظهر في الجهاز بلغته وبخطه، وموضع الضغط فيها ذهبي. ومن جهازه بالإنجليزية يُكتب له معناها فوقها */
  const own = (ar, en) => (english ? en : ar), on = (tag, more, ...kids) => el(tag, { class: "ph__on " + more }, ...kids), ghost = () => el("div", { class: "ph__row ph__row--ghost" }, el("i"));
  const shot = (kind, ar, en, kids, note) => el("li", { class: "steps__shot" }, el("div", { class: "steps__say" }, english ? el("p", {}, ar) : null,
    el("div", { class: "ph ph--" + kind, dir: own("rtl", "ltr"), role: "img", "aria-label": "اضغط " + ar + (english ? " (" + en + ")" : "") }, kids(own(ar, en))), note ? el("p", { class: "fz-muted" }, note) : null));
  const list = (d) => (word) => [ghost(), on("div", "ph__row", icon(PIC[d]), el("b", {}, word)), ghost()], round = (d) => el("span", { class: "ph__round" }, icon(PIC[d]));
  const MORE = () => shot("rounds", "عرض المزيد", "View More", (word) => [...["sheets", "mark", "glasses"].map((d) => el("span", {}, round(d), el("i"))), el("span", {}, on("span", "ph__round", icon(PIC.down)), el("b", {}, word))]);
  /* آخر ما يظهر: الزر في أعلاه، وتحته أيقونة الموقع واسمه. ومن iOS 26 مفتاح يفتحه تطبيقًا، وهو مفتوح من نفسه */
  const FORM = (late) => shot("form", "إضافة", "Add", (word) => [round("x"), el("span", {}, own("إضافة إلى الصفحة الرئيسية", "Add to Home Screen")), on("b", "ph__pill", word), el("div", { class: "ph__site" }, el("img", { src: "img/icon-180.png?v=efd4fa0263", alt: "", width: 40, height: 40 }), "الفوزان"), late ? el("div", { class: "ph__site" }, own("فتح كتطبيق ويب", "Open as Web App"), el("span", { class: "ph__switch" })) : null]);
  function safari(b) {
    const late = v >= 26 || (!v && +(/OS (\d+)/.exec(ua) || [])[1] >= 26);
    const first = !b ? li("share", ["اضغط زر ", ...SHARE(), alien ? " بجانب عنوان الموقع" : " أعلى الشاشة"]) : b.d !== "share" ? shot("list", "مشاركة", "Share", list("share")) : null;
    return [first, v === 26 ? MORE() : null, shot("list", "إضافة إلى الصفحة الرئيسية", "Add to Home Screen", list("plus"), v === 26 ? null : !v && late ? ["إن لم تظهر فاضغط ", ...key("عرض المزيد", "View More")] : "انزل في القائمة حتى تراها"), FORM(late)];
  }
  /* السهم فوق الزر. والصفحة لا تنزل كلها بل ما فوق السهم وحده، فلا يطوي سفاري شريطه ويبقى الزر في مكانه */
  let hand = null;
  function aim(b) {
    if (hand) hand.remove(); hand = null; document.body.classList.toggle("is-aimed", !!b); if (!b) return;
    const pic = icon(PIC[b.d]); pic.classList.add("aim__key"); if (b.d === "dots") pic.classList.add("aim__key--dots"); if (b.d === "page" && !english) pic.classList.add("is-turned");
    const mid = b.at === 0.5, arrow = icon(mid ? "M20 0v41M4 25l16 17 16-17" : "M20 0v83M4 67l16 17 16-17"); arrow.setAttribute("viewBox", mid ? "0 0 40 46" : "0 0 40 88");
    hand = el("div", { class: "aim fz-inverse" + (mid ? " aim--mid" : b.at > 0.5 ? " aim--end" : ""), style: place(b), role: "img", "aria-label": "اضغط زر " + own(...{ share: ["مشاركة", "مشاركة (Share)"], dots: ["المزيد", "المزيد (More)"], page: ["قائمة الصفحة", "قائمة الصفحة (Page Menu)"] }[b.d]) + " في شريط سفاري أسفل الشاشة", onclick: jump }, el("p", {}, "اضغط ", pic, " هنا"), el("span", { class: "aim__way" }, el("span", { class: "aim__arrow" }, arrow)));
    document.body.append(hand);
  }
  const place = (b) => "--at:" + (b.at * 100).toFixed(1) + "%";
  /* من ضغط الصورة أو السهم نفسه يقفز السهم إلى الزر الذي تحته */
  const jump = () => { if (hand && !matchMedia("(prefers-reduced-motion:reduce)").matches) hand.querySelector(".aim__way").animate([{ transform: "none" }, { transform: "translateY(-1.5rem)" }, { transform: "none" }], { duration: 420, iterations: 2, easing: "ease-in-out" }); };
  box.addEventListener("click", (e) => { if (e.target.closest(".ph")) jump(); });

  /* ---------- بقية المتصفحات ---------- */
  function chrome() {
    return [li("up", ["اضغط زر ", ...key("المزيد", "More"), " بجانب عنوان الموقع"]), li("plus", ["اختر ", ...key("التثبيت وإنشاء اختصار", "Install and create shortcut")], ["أو ", ...key("الإضافة إلى الشاشة الرئيسية", "Add to Home screen")]), li("put", ["اضغط ", ...key("تثبيت", "Install")]), OPEN()];
  }
  const samsung = () => [li("bars", ["افتح قائمة المتصفح أسفل الشاشة"]), li("plus", ["اختر ", ...key("إضافة الصفحة إلى", "Add page to")]), li("put", ["اختر ", ...key("الشاشة الرئيسية", "Home screen"), " ثم ", ...key("إضافة", "Add")]), OPEN()];
  const other = () => [li("up", ["افتح قائمة المتصفح"]), li("plus", ["اختر ", ...key("الإضافة إلى الشاشة الرئيسية", "Add to Home screen")]), OPEN()];
  /* صفحة مفتوحة داخل الواتساب أو غيره: تُفتح في المتصفح أولًا. اسم الزر يختلف من تطبيق إلى آخر، والرابط المنسوخ يعمل فيها كلها */
  const out = () => [li(apple ? "dots" : "up", ["اضغط زر ", ...key("المزيد", "More")], ["ثلاث نقاط في طرف الشاشة"]), li("compass", ["اختر ", ...key("فتح في المتصفح", "Open in browser")], apple ? ["أو ", ...key("فتح في سفاري", "Open in Safari")] : ["أو ", ...key("فتح في Chrome", "Open in Chrome")]), li("plus", ["تظهر لك هناك بقية الخطوات"])];
  /* من فتحها من تطبيق لا يُعرف قد لا يجد الأزرار */
  function lost() {
    const b = el("button", { class: "fz-btn fz-btn--secondary", type: "button", onclick: async () => { b.textContent = (await copy(location.href.split("#")[0])) ? "نُسخ الرابط" : "تعذّر النسخ"; } }, "نسخ الرابط");
    return el("div", { class: "steps__else" }, el("p", {}, (inside ? "إن لم تجد الزر" : "إن فتحت الصفحة من الواتساب ولم تجد هذه الأزرار") + " فانسخ الرابط وألصقه في " + (apple ? "سفاري" : "متصفح جوالك")), b);
  }
  /* الحاسب: الكاميرا تفتح الصفحة في الجوال. ومن ملفات الجهاز لا رابط يُفتح */
  function code() {
    const say = el("p", { class: "lead" }, "افتح هذه الصفحة من جوالك لتظهر لك الخطوات"); box.replaceChildren(say);
    if (!/^http/.test(location.protocol)) return;
    const s = el("script", { src: "js/qr.js?v=e12ca454bf", onload: async () => {
      const c = await window.FzQr.png(location.href.split("#")[0], { size: 720, type: "canvas" }).catch(() => null); if (!c) return;
      c.setAttribute("role", "img"); c.setAttribute("aria-label", "رمز رابط هذه الصفحة"); say.textContent = "وجّه كاميرا جوالك إلى هذا الرمز لتظهر لك الخطوات في الجوال"; box.replaceChildren(el("div", { class: "steps__code" }, c, say));
    } }); document.head.append(s);
  }

  let was = "";
  /* الشريط يتبدل إذا أدار الجوال أو كبّر الصفحة */
  if (apple) addEventListener("resize", () => { const b = button(); if ((b ? b.d : "") !== was) draw(); });
  function draw() {
    for (const b of lang.children) { const on = (b.dataset.lang === "en") === english; b.classList.toggle("chip--on", on); b.setAttribute("aria-pressed", on); }
    lang.hidden = !(apple || android); const b = apple ? button() : null; aim(b); was = b ? b.d : "";
    if (lang.hidden) return code();
    /* الأندرويد: إذا كان سؤال المتصفح جاهزًا كفى زر واحد عن الخطوات */
    if (android && !inside && I.ready()) {
      lang.hidden = true; const b = el("button", { class: "fz-btn", type: "button", onclick: async () => { if ((await I.ask()) === "yes") done(); else draw(); } }, "إضافة");
      return box.replaceChildren(el("div", { class: "steps__one" }, el("img", { src: "img/icon-180.png?v=efd4fa0263", alt: "", width: 112, height: 112 }), b));
    }
    if (apple && !inside) return box.replaceChildren(...(b ? [el("p", { class: "lead" }, "ابدأ من السهم، ثم كما في الصور")] : []), el("ol", { class: "steps" }, safari(b).filter(Boolean)), el("p", { class: "steps__end" }, el("img", { src: "img/icon-180.png?v=efd4fa0263", alt: "", width: 56, height: 56 }), "ثم افتح الموقع من أيقونته"), lost());
    const L = inside ? out() : /SamsungBrowser/.test(ua) ? samsung() : /Chrome\//.test(ua) && !/EdgA|OPR/.test(ua) ? chrome() : other();
    box.replaceChildren(el("ol", { class: "steps" }, L), lost());
  }
  function done() { lang.hidden = true; box.replaceChildren(el("div", { class: "steps__one" }, el("img", { src: "img/icon-180.png?v=efd4fa0263", alt: "", width: 112, height: 112 }), el("p", { class: "lead", role: "status" }, "أُضيف الموقع إلى جوالك وتجده بين تطبيقاتك"))); }
  lang.addEventListener("click", (e) => { const b = e.target.closest("[data-lang]"); if (b) { english = b.dataset.lang === "en"; draw(); } });
  document.addEventListener("fz-offer", draw); addEventListener("appinstalled", done);
  draw();
})();
