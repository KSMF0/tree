/* إشعارات الأسرة: يكتبه js/app.js في التطبيق وحده، فمن يفتح الموقع في المتصفح لا يحمّله ولا يُسأل. وفيه شيئان:
     نافذة لمن لم يفعّلها، في أي صفحة كان: تقف أمامه حتى يضغط «تفعيل» أو «لاحقًا»، وتعود بعد ثلاث دقائق من «لاحقًا» حتى يفعّلها. ومن فعّلها مرة لا تعود إليه
     وسطر له مفتاح يرسمه FzNotify(مكان) في «المزيد»، ومنه تُوقف
   يرسلها من له صلاحيتها في لوحة التحكم، وتحتاج إلى خادم. والآيفون لا يسمح بها إلا للتطبيق */
(function () {
  "use strict";
  if (!window.FzUI || !window.FzApp) return; /* صفحة بلا هذه الملفات، كالاستبيان */
  const { el, live, family, kept, api } = window.FzUI, { apple: APPLE, android: ANDROID } = window.FzApp, D = document;
  const CAN = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const [, major, minor] = /OS (\d+)_(\d+)/.exec(navigator.userAgent) || [], OLD = APPLE && (+major < 16 || (+major === 16 && +minor < 4)); /* الإشعارات في الآيفون من iOS 16.4 */

  /* ---------- الاشتراك ---------- */
  const have = async () => { const reg = await navigator.serviceWorker.getRegistration("./"); return reg ? reg.pushManager.getSubscription() : null; };
  const card = (sub) => { const j = sub.toJSON(); return { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }; };
  const text = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  /* مفتاح الموقع لا يتغير إلا إذا انتقل إلى خادم جديد، وحينها يشترك الجوال من جديد دون أن يُسأل صاحبه */
  let told = false, renewed = Promise.resolve(), redraw = () => {}; /* told: عرف الموقع هذا الجوال، وتبقى علامته fz-push في الجوال. و fz-push-own ما اختاره صاحبه: on أو off. و renewed: التجديد الذي يعمل وحده عند فتح التطبيق. و redraw: سطر «المزيد» إن كان مفتوحًا */
  const ROUND = String(live.round || 0); /* يزيد كلما أُخرج الجميع، ومع ذلك يُمحى من الموقع كل جوال (server/src/live.js). ومع كل علامة وقتها ورقمه حينها */
  async function join() {
    const { key } = await api("push");
    await navigator.serviceWorker.register("push-sw.js", { scope: "./", updateViaCache: "none" });
    const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options.applicationServerKey && text(sub.options.applicationServerKey) !== key) { await sub.unsubscribe(); sub = null; }
    sub = sub || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
    await api("push", card(sub));
    told = true; kept.set("fz-push", Date.now() + " " + ROUND); kept.set("fz-push-own", "on");
  }
  async function state() {
    if (!live.server || !family) return "";
    if (!CAN) return OLD ? "old" : "";
    if (Notification.permission === "denied") return "denied";
    if (Notification.permission !== "granted" || !(await have().catch(() => null))) return "ask";
    /* قد يشترك المتصفح ولا يصل اشتراكه إلى الموقع. فلا يُقال إنها تعمل قبل جوابه */
    const known = () => told || !!kept.get("fz-push"); if (!known()) await renewed;
    return known() ? "on" : "ask";
  }
  /* السؤال أولًا: المتصفح لا يقبله إلا في لحظة الضغط نفسها. والناتج ما تعذّر */
  async function allow(begun) {
    try { if ((await Notification.requestPermission()) === "granted") { begun(); await join(); } return ""; }
    catch (e) { return "تنبيه: " + (e.code ? e.message : "تعذّر تفعيل الإشعارات. حاول مرة أخرى"); }
  }
  const OLDER = "تحتاج إلى تحديث الآيفون إلى الإصدار 16.4 أو أحدث", OFF = ["الإشعارات موقوفة", APPLE ? "افتح إعدادات الآيفون ثم الإشعارات ثم الفوزان واسمح بها" : ANDROID ? "افتح إعدادات الجوال ثم التطبيقات ثم الفوزان واسمح بالإشعارات" : "اضغط العلامة التي بجانب عنوان الموقع في المتصفح واسمح بالإشعارات"];

  /* ---------- سطر «المزيد» ---------- */
  /* السطر كله مفتاح كما في إعدادات الجوال. وما لا يُفتح من هنا يُكتب مكانه كيف يُفتح */
  function row(box) {
    const said = el("p", { class: "fz-error", role: "status" }); let seen = "", at = 0;
    const line = (on, ...more) => { const say = el("span", { class: "app-row__say" }, el("span", {}, "إشعارات الأسرة"), more.map((t) => el("span", { class: "app-row__more" }, t)));
      return on === null ? el("div", { class: "app-row", tabindex: "-1" }, say) : el("button", { class: "app-row", type: "button", role: "switch", "aria-checked": String(on), onclick: (e) => press(e.currentTarget, on) }, say, el("span", { class: "app-switch", "aria-hidden": "true" })); };
    async function press(b, on) {
      said.textContent = ""; b.disabled = true;
      if (!on) said.textContent = await allow(() => { b.querySelector(".app-row__more").textContent = "جارٍ التفعيل"; });
      else try { const sub = await have(); if (sub) { const { endpoint } = sub; await sub.unsubscribe(); told = false; kept.set("fz-push", null); kept.set("fz-push-own", "off"); await api("push", { endpoint }, { method: "DELETE" }); } } catch (e) { /* الجوال توقف، وأول إشعار بعده يمحوه من الموقع */ }
      await draw(); box.querySelector(".app-row").focus({ preventScroll: true });
    }
    async function draw() {
      const n = ++at; seen = CAN ? Notification.permission : ""; const now = await state(); if (n !== at) return;
      const show = { old: () => line(null, OLDER), denied: () => line(null, ...OFF), ask: () => line(false, "موعد الدايرة والعيد والأخبار"), on: () => line(true) }[now];
      box.hidden = !show; if (show) box.replaceChildren(show(), said);
    }
    redraw = draw;
    /* من سمح بها أو أوقفها في إعدادات الجوال ثم عاد يجد السطر كما صار */
    D.addEventListener("visibilitychange", () => { if (!D.hidden && CAN && seen && Notification.permission !== seen && !box.querySelector("button:disabled")) { said.textContent = ""; draw(); } });
    return draw();
  }
  window.FzNotify = row;

  /* من فعّلها يُجدَّد اشتراكه مرة في اليوم: يصلح ما نُسي في الموقع. ومن بقي داخلًا بعد إخراج الجميع، أو ضاع اشتراكه من المتصفح، يُجدَّد له في الحال */
  const [at, round] = (kept.get("fz-push") || "").split(" "), old = Date.now() - (+at || 0) > 864e5 || round !== ROUND;
  renewed = (async () => { const own = kept.get("fz-push-own"); if (live.server && family && CAN && Notification.permission === "granted" && own !== "off" && ((await have()) ? old : own)) { await join(); redraw(); } })().catch(() => { /* يُعاد في المرة القادمة */ });

  /* ---------- النافذة ---------- */
  /* مؤقتها لا ينام مع صفحة (FzGo.of)، والتطبيق كله مستند واحد فتبقى فيه وإن تبدلت الصفحات */
  const GO = window.FzGo, AGAIN = 3 * 60000; if (!GO || !live.server || !family || !CAN) return;
  const later = GO.of().setTimeout || window.setTimeout, wanted = async () => { const own = kept.get("fz-push-own"); return own !== "off" && (!own || Notification.permission === "default") && (await state()) === "ask"; }; /* ومن فعّلها ثم نسي الجوال إذنه، كمن انتقل إلى تطبيق المتجر، يُسأل من جديد */
  const left = () => Math.min(AGAIN, (+kept.get("fz-push-later") || 0) + AGAIN - Date.now());
  /* لا تُقاطع كتابة ولا تسجيلًا ولا إرسالًا ولا فيديو يعمل ولا نافذة مفتوحة ولا إصبعًا على الشاشة ولا شجرة تنمو، ولا تُسأل بلا إنترنت، وتظهر حين يفرغ. واسم الزائر يُسأل عنه في الشجرة قبلها */
  const busy = () => !navigator.onLine || window.FzUI.busy() || GO.busy || GO.idle < 1200 || (D.documentElement.dataset.page === "tree" && window.FzGate && window.FzGate.fresh());
  async function guard() {
    const ms = left(); if (ms > 0 || busy()) return later(guard, ms > 0 ? Math.min(ms, 15000) : 1000); /* التطبيق في الخلفية تقف ساعته، فلا يُنتظر الوقت كله دفعة واحدة */
    if (await wanted()) ask();
  }
  function ask() {
    const said = el("p", { class: "fz-error", role: "status" }), h = el("h2", { id: "ask-h", tabindex: "-1", autofocus: "" }, "إشعارات الأسرة"), say = el("p", {}, "يصلك موعد الدايرة والعيد وأخبار الأسرة على جوالك");
    const btn = (t, run, cls = "") => el("button", { class: "fz-btn" + cls, type: "button", onclick: run }, t), no = btn("لاحقًا", () => box.close(), " fz-btn--secondary"), yes = btn("تفعيل", on), ways = el("div", { class: "ask__ways" }, yes, no);
    const box = el("dialog", { class: "ask", "aria-labelledby": "ask-h" }, el("div", { class: "ask__in fz-inverse" }, h, say, ways, said));
    async function on() {
      said.textContent = ""; yes.disabled = no.disabled = true;
      const lost = await allow(() => { yes.textContent = "جارٍ التفعيل"; }), now = await state(); redraw();
      if (now === "on") return box.close();
      if (now === "denied") { h.textContent = OFF[0]; say.textContent = OFF[1]; ways.replaceChildren(btn("إغلاق", () => box.close())); return h.focus(); }
      said.textContent = lost; yes.textContent = "تفعيل"; yes.disabled = no.disabled = false; yes.focus();
    }
    /* زر الرجوع في الأندرويد يغلقها، وهو كمن قال «لاحقًا» */
    box.addEventListener("cancel", (e) => e.preventDefault());
    box.addEventListener("close", () => { box.remove(); kept.set("fz-push-later", String(Date.now())); later(async () => { if (await wanted()) guard(); }, 1000); });
    D.body.append(box); box.showModal();
  }
  wanted().then((yes) => { if (yes) later(guard, 1500); });
})();
