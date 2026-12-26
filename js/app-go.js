/* التنقل بين صفحات التطبيق بلا تحميل: الشريطان لا يغادران الشاشة ولا يتبدّل إلا ما بينهما. يكتبه js/app.js في التطبيق وحده، فمن يفتح الموقع في المتصفح لا يحمّله.

   الصفحة المطلوبة تُجلب وتُقرأ وتبدأ ملفاتها كأنها فُتحت وحدها والسابقة ما زالت على الشاشة، ثم يُسدل ستار بلون الورق لحظة تُرفع فيها عناصر السابقة وتحل هذه مكانها تامة.
   والسابقة تنام كما هي بموضعها وما فُتح فيها وما كُتب: لا تسمع حدثًا ولا يعمل لها مؤقت حتى يُرجع إليها. وتصلها pagehide وpageshow كما يرسلهما المتصفح حين يحفظ صفحة.
   وإذا هدأت الصفحة جُهز ما يصل إليه الزائر منها بضغطة، وسُئل عن جديد ما مضت عليه دقائق، ثم حُفظت نسخة يُفتح بها التطبيق بلا إنترنت (js/keep.js).
   وما لم يكن كما ينبغي (خادم يطلب كلمة المرور، ملف لم يصل أو تعطّل) يُنتقل إليه كما ينتقل المتصفح، فلا زر بلا جواب.
   وإن لم يكن من الموقع جواب أصلًا بقي الزائر في صفحته وقيل له ذلك، فما يعرضه المتصفح عندها شاشة لا رجوع منها إلى التطبيق.

     FzGo.open(موضع)   صفحة من طريق الرجوع في موضعها، وترد false إن لم تكن من صفحات التطبيق       FzGo.busy   الصفحة المطلوبة لم تصل بعد
     FzGo.of(صفحة)     مؤقتاتها { setTimeout, requestAnimationFrame }، وبلا صفحة ما لا ينام منها                   FzGo.idle   كم مضى منذ آخر لمسة، وصفر ما دام الإصبع على الشاشة
   ويلزم كل صفحة في التطبيق أن تجد عناصرها عند بدئها، وأن توقف الصوت عند pagehide، وأن تجدد ما تغيّر عند pageshow، وألا تنتقل إلا بالروابط أو location.hash.
   والمؤقت لصاحبة الشاشة ساعة طُلب. فما يكمل بعد انتظار (صورة تُفك أو جواب يصل) وقد تكون صفحته تُركت يأخذ مؤقته من FzGo.of */
(function () {
  "use strict";
  const W = window, D = document, A = W.FzApp, root = D.documentElement, can = D.createElement("link").relList;
  const base = location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, ""), files = new Set(Object.keys(A.pages).filter((f) => f !== "form.html")); /* الاستبيان يُفتح بلا كلمة مرور، فهو صفحة وحده */
  const reader = () => (W.FZ_LIVE || {}).kind, behind = (f) => (f === "share.html" && reader() === "all") || ((W.FZ_LIVE || {}).shut || []).includes(f); /* لمن كُتبت هذه النسخة (js/kinds.js)، وما وراء باب الأسرة: «شاركنا» وما أبقاه لها المالك (js/door.js) */
  const fileOf = (address) => { const u = new URL(address, base), at = u.origin + u.pathname, f = at.slice(base.length); return !u.search && at.startsWith(base) && files.has(f) && !behind(f) ? f : null; };
  if (!/^https?:$/.test(location.protocol) || !fileOf(location.href) || !W.PageTransitionEvent || !root.animate || !can || !can.supports("preload")) return;

  /* ما يستعمله هذا الملف هو ما في المتصفح نفسه، لا ما يُبدَّل للصفحات بعد قليل */
  const { addEventListener: listen, removeEventListener: unlisten } = EventTarget.prototype, get = W.fetch, later = W.setTimeout.bind(W), frame = W.requestAnimationFrame.bind(W), spare = W.requestIdleCallback && W.requestIdleCallback.bind(W);
  const hear = (t, type, fn, how) => listen.call(t, type, fn, how), wait = (ms) => new Promise((ok) => later(ok, ms)), now = () => performance.now();
  const beat = () => Promise.race([new Promise((ok) => frame(ok)), wait(120)]).then(() => wait(0)); /* بعد أن تُرسم اللحظة التالية. والتطبيق في الخلفية لا تأتيه لحظات الرسم */
  const late = (ms) => wait(ms).then(() => { throw new Error("late"); });

  /* ---------- لكل صفحة ما تسمعه وما تنتظره ---------- */
  let edition = 0; /* يزيد كلما جدّ في الموقع شيء */
  const today = () => (W.FzDates ? W.FzDates.today() : ""), aged = (p) => p.edition !== edition || (p.day !== today() && p.file !== TREE); /* العدّاد بالأيام، فصفحة أمس قديمة وإن لم يجدّ شيء. ولا أيام في الشجرة */
  const born = (file) => ({ file, edition, day: today(), away: false, dark: false, ears: [], held: new Map(), ticks: new Map(), eyes: new Set(), moved: new Set(), nodes: [], still: [], asks: [], seen: [], css: [], js: [], cls: "", look: "", title: "", name: "", url: "", focus: null, mine: null });
  const pages = new Map(); let shown = born(fileOf(location.href)), hides = 0, lines = 0; pages.set(shown.file, shown); shown.url = location.href;
  const common = (t) => t === W || t === D || t === W.visualViewport || t === D.fonts || (W.MediaQueryList && t instanceof W.MediaQueryList);
  const cut = (ear) => { unlisten.call(ear.t, ear.type, ear.hear, ear.how); ear.who.ears = ear.who.ears.filter((e) => e !== ear); };
  const tell = (p, t, e) => { for (const ear of p.ears) if (ear.t === t && ear.type === e.type) try { ear.hear(e); } catch (x) { later(() => { throw x; }); } };

  const timers = {}, stops = {}; /* في held كل مؤقت لم ينته، والذي حان وصفحته نائمة معه عمله */
  function share() {
    const find = (p, t, type, fn, how) => p.ears.find((e) => e.t === t && e.type === type && e.fn === fn && e.how.capture === !!(how && typeof how === "object" ? how.capture : how));
    EventTarget.prototype.addEventListener = function (type, fn, how) {
      const t = this || W, who = shown, o = how && typeof how === "object" ? how : { capture: !!how }; if (!fn || !common(t)) return listen.call(t, type, fn, how);
      if (find(who, t, type, fn, how)) return;
      const ear = { who, t, type, fn, how: { capture: !!o.capture, passive: o.passive }, hear(e) { if (o.once) cut(ear); return typeof fn === "function" ? fn.call(t, e) : fn.handleEvent(e); } };
      who.ears = [...who.ears, ear]; if (!who.away) hear(t, type, ear.hear, ear.how);
      if (o.signal) hear(o.signal, "abort", () => cut(ear), { once: true });
    };
    EventTarget.prototype.removeEventListener = function (type, fn, how) {
      const t = this || W; if (fn && common(t)) for (const p of [shown, ...pages.values()]) { const ear = find(p, t, type, fn, how); if (ear) return cut(ear); }
      return unlisten.call(t, type, fn, how);
    };
    /* المؤقت الذي حان والصفحة نائمة ينتظر رجوعها، وما يتحرك فيها ينتظر حتى تُرى (dark) */
    for (const [ask, end, kind] of [["setTimeout", "clearTimeout", "t"], ["requestAnimationFrame", "cancelAnimationFrame", "f"], ["requestIdleCallback", "cancelIdleCallback", "i"]]) {
      const start = W[ask], stop = W[end]; if (!start) continue; stops[kind] = stop;
      timers[ask] = (who, fn, how, ...more) => {
        if (!who || typeof fn !== "function") return start.call(W, fn, how, ...more);
        const asleep = who.away && how > 0, id = start.call(W, (...now) => {
          const run = (...then) => fn(...(then.length ? then : now), ...more); if (who.away || (who.dark && kind === "f")) who.held.set(kind + id, asleep ? () => timers[ask](who, fn, how, ...more) : run); else { who.held.delete(kind + id); run(); } /* وما طُلب لها وهي نائمة يبدأ وقته حين ترجع */
        }, how); who.held.set(kind + id, null); return id;
      };
      W[ask] = (...a) => timers[ask](shown, ...a);
      W[end] = (id) => { stop.call(W, id); for (const p of pages.values()) p.held.delete(kind + id); };
    }
    /* وما يدق كل حين يقف معها ويعود معها */
    const { setInterval: tick, clearInterval: hush } = W;
    W.setInterval = (...a) => { const who = shown, t = { on() { t.id = tick.apply(W, a); }, off() { hush.call(W, t.id); } }; t.on(); const { id } = t; who.ticks.set(id, t); if (who.away) t.off(); return id; };
    W.clearInterval = (id) => { for (const p of pages.values()) { const t = p.ticks.get(id); if (t) { t.off(); p.ticks.delete(id); return; } } hush.call(W, id); };
    /* وما سألت عنه الخادم يصلها جوابه حين ترجع. أما ما تُرسله إليه فيمضي */
    W.fetch = (what, how) => { const who = shown, got = get.call(W, what, how); return /^(get|head)$/i.test((how && how.method) || (what && what.method) || "get") ? got.finally(() => (who.away ? new Promise((ok) => who.held.set(Symbol("fetch"), ok)) : null)) : got; };
    /* والعنصر المرفوع من المستند مقاسه صفر، فلا يُقال لها ذلك. وإذا رجعت لا يُقال لها إلا ما تغيّر عما تعرفه */
    for (const kind of ["ResizeObserver", "IntersectionObserver"]) {
      const Eye = W[kind], size = (e) => (kind[0] === "R" ? [e.contentRect.width, e.contentRect.height, ...[...(e.borderBoxSize || [])].flatMap((b) => [b.inlineSize, b.blockSize])].join() : e); if (!Eye) continue;
      W[kind] = class extends Eye {
        constructor(fn, how) {
          const who = shown, eye = { missed: new Map(), tell: (L) => fn.call(this, L, this), shut: () => this.disconnect() }, known = new WeakMap();
          super((L) => {
            if (who.away) { for (const e of L) eye.missed.set(e.target, e); return; }
            const news = L.filter((e) => { const was = known.get(e.target), back = eye.missed.delete(e.target); known.set(e.target, size(e)); return !back || was !== size(e); }); if (news.length) eye.tell(news);
          }, how);
          who.eyes.add(eye);
        }
      };
    }
  }

  const free = (p) => { for (const [key, run] of p.held) if (run) { const go = (...at) => { if (!p.away && p.held.delete(key)) run(...at); }; if (/^f/.test(String(key))) frame(go); else later(go); } };
  const around = () => ({ size: innerWidth + " " + innerHeight, line: navigator.onLine, lines, hides });
  function sleep(p) {
    if (p.away) return;
    tell(p, W, new PageTransitionEvent("pagehide", { persisted: true })); p.away = true; p.around = around(); for (const t of p.ticks.values()) t.off();
    for (const ear of p.ears) { ear.was = ear.t.matches; if (ear.type !== "beforeunload") unlisten.call(ear.t, ear.type, ear.hear, ear.how); } /* من أغلق التطبيق وفي صفحة نائمة ما لم يُحفظ يُسأل */
  }
  function wake(p) {
    const was = p.around, here = around(); p.away = false; for (const t of p.ticks.values()) t.on(); for (const ear of p.ears) if (ear.type !== "beforeunload") hear(ear.t, ear.type, ear.hear, ear.how);
    if (D.body.classList.contains("is-full")) tell(p, D, new Event("fullscreenchange")); /* لا ترجع وقد ملأت الشاشة */
    if (was.size !== here.size) for (const t of [W, W.visualViewport]) tell(p, t, new Event("resize"));
    for (const ear of p.ears) if (ear.type === "change" && ear.was !== ear.t.matches) ear.hear(new MediaQueryListEvent("change", { matches: ear.t.matches, media: ear.t.media }));
    if (was.line !== here.line || was.lines !== here.lines) tell(p, W, new Event(here.line ? "online" : "offline"));
    if (was.hides !== hides) tell(p, D, new Event("visibilitychange"));
    free(p); tell(p, W, new PageTransitionEvent("pageshow", { persisted: true }));
    beat().then(beat).then(() => { if (!p.away) for (const eye of p.eyes) if (eye.missed.size) { const L = [...eye.missed.values()]; eye.missed.clear(); eye.tell(L); } });
  }

  /* ---------- رفع الصفحة ووضعها ---------- */
  const dress = (look) => { if ((root.getAttribute("style") || "") === look) return; if (look) root.setAttribute("style", look); else root.removeAttribute("style"); };
  const FRAME = ".skip,.head,.foot,noscript,script,style,.app-top,.app-tabs,.app-veil,.app-under,.app-note,.opts,.ask,.look,.heard", instant = (y) => scrollTo({ top: y, behavior: "instant" }), here = () => [...D.body.children].filter((n) => !n.matches(FRAME));
  function lift(p) {
    const b = D.body; Object.assign(p, { cls: b.className, look: root.getAttribute("style") || "", title: D.title, name: root.dataset.page });
    p.nodes = here(); for (const n of p.nodes) n.remove(); for (const l of p.css) l.sheet.disabled = true;
    for (const n of b.querySelectorAll(":scope>.opts")) if (n.matches(".is-away")) later(() => n.remove(), 300); else n.remove(); /* لوح الخيارات لا يرجع مع صفحته، والذي ينزل يكمل نزوله */
  }
  const seat = (n) => { const foot = D.querySelector("body>.foot"); if (foot) foot.before(n); else D.body.append(n); }; /* صفحة الشجرة بلا تذييل */
  function put(p) {
    shown = p; W.FzBack.steps.named(p.name);
    for (const l of p.css) l.sheet.disabled = false; if (D.body.className !== p.cls) D.body.className = p.cls;
    dress(p.look); root.dataset.page = p.name; D.title = p.title;
    for (const n of p.nodes) { n.classList.remove("app-under"); if (!n.isConnected) seat(n); }
    for (const [e, x, y] of p.still) e.scrollTo({ left: x, top: y, behavior: "instant" });
    for (const d of p.asks) if (d.isConnected) { d.removeAttribute("open"); d.showModal(); }
  }
  /* صفحة حلّت مكانها أحدث منها: لا يبقى منها شيء، ولا ما في ذاكرة رقاقة الرسوم */
  function drop(p) {
    for (const ear of [...p.ears]) cut(ear); p.away = true; for (const eye of p.eyes) eye.shut(); for (const t of p.ticks.values()) t.off(); for (const key of p.held.keys()) if (stops[key[0]]) stops[key[0]].call(W, key.slice(1)); for (const k of ["eyes", "ticks", "held"]) p[k].clear(); for (const l of p.css) l.remove(); for (const s of p.js) if (!FAMILY.test(bare(s))) ran.delete(bare(s));
    if (p.file === TREE && W.fzTree) W.fzTree.view.constructor.close();
    const box = D.implementation.createHTMLDocument("").createElement("div"); box.append(...p.nodes); /* إلى مستند آخر، فلا يبقى لصورها ذكر في هذا */ hear(box, "webglcontextlost", (e) => e.stopImmediatePropagation(), true);
    for (const c of box.querySelectorAll("canvas")) { const gl = c.getContext("webgl2"), end = gl && gl.getExtension("WEBGL_lose_context"); if (end) end.loseContext(); c.width = 0; }
  }

  /* ---------- جلب الصفحة ---------- */
  /* ما لا يفعل إلا أن يعرّف شيئًا يعمل مرة واحدة ولو احتاجت إليه صفحات. وما عداه يعمل مع كل صفحة تبدأ (tests/steps.mjs يتأكد من ذلك) */
  const ONCE = /^(data\/(config|people|live|tree-art)|js\/(dates|family|tree-(view|grow|glass|move|ink)|logo-path|share-image|poster))\.js$/, FAMILY = /^(data\/(config|people|live)|js\/(dates|family))\.js$/;
  const bare = (a) => a.replace(/\?.*/, ""), ran = new Map(), done = (a) => ran.get(bare(a)) === a, sources = (d) => [...d.querySelectorAll("body script[src]")].map((s) => s.getAttribute("src"));
  /* ما بقي أن يعمل للصفحة. وملفات الأسرة يُبنى بعضها على بعض: إذا تغيّر واحد منها عملت كلها */
  const due = (js) => { const anew = js.some((s) => FAMILY.test(bare(s)) && !done(s)); return js.filter((s) => !done(s) || (anew && FAMILY.test(bare(s)))); };
  /* الملفات التي تعمل الآن وتبقى: إن كانت الصفحة لنسخة أحدث منها فتحها المتصفح */
  const FIXED = /^(js\/(app|back)|css\/(fz|site|app))\.(js|css)$/, sheets = (d) => [...d.querySelectorAll('head link[rel="stylesheet"]')], fixed = (d) => [...d.querySelectorAll("head script[src]"), ...sheets(d)].map((n) => n.getAttribute("src") || n.getAttribute("href")).filter((a) => FIXED.test(bare(a))).join();
  const TREE = "tree.html", got = new Map(), loads = new Map(), said = new Map(); let barred = false, turned = false; /* said: آخر ما قاله الخادم عن كل عنوان ومتى. و barred: كل ضغطة بعد الآن تصل إلى الخادم، لأنه يطلب كلمة المرور أو لأن في الموقع نسخة أحدث. و turned: صار القارئ غير من كُتبت له هذه الصفحات، دخل أو خرج أو أُخرج */
  /* ملفا الأسرة كما سمّاهما الخادم في آخر صفحة منه، ومتى كان ذلك. وفي الاسم نسخة الموقع وما حُفظ فيه ومن يقرؤه (server/src/live.js)، فصفحة حفظها الجوال من النسخة نفسها هي التي في الخادم:
     لا يُسأل عنها، ويُؤخذ لها الاسمان الجديدان. وحين لا بصمة في الاسمين يُسأل عن كل صفحة */
  let names = [], asked = 0; const told = (d) => sources(d).filter((s) => /^data\/(people|live)\.js\?/.test(s)), kin = (a, b) => a.map((s) => s.replace(/-\w+(?=-)/, "")).join() === b.map((s) => s.replace(/-\w+(?=-)/, "")).join(), whose = (L) => (/-(\w+)$/.exec(L[0] || "") || [])[1];
  const parted = () => { barred = turned = true; throw new Error("another reader"); };

  async function read(address, cache) {
    const r = await get.call(W, address, { credentials: "same-origin", cache }); if (r.redirected || r.status === 401) barred = true;
    if (!r.ok || r.redirected) throw new Error(address + " " + r.status); const t = await r.text(); if (!names.length) said.set(address, { t, at: Date.now() }); return t;
  }
  const whole = (d) => d.getElementById("main") && d.documentElement.dataset.page;
  async function page(file, cache) {
    const d = new DOMParser().parseFromString(await read(file, cache), "text/html"), L = told(d);
    if (L.length && whole(d) && cache !== "force-cache") { asked = Date.now(); if (names.length && whose(L) !== whose(names)) parted(); if (L.join() !== names.join()) renew(L, file); } return d;
  }
  /* جدّ في الموقع شيء: يُترك ما جُهز إلا الصفحة التي تُجلب أو تُفتح الآن، وتعمل ملفات الأسرة من جديد */
  function renew(L, file) {
    edition++; names = L; for (const [f, g] of got) if (f !== file && !(moving && f === going.file)) { if (g.done) for (const l of g.done.css) l.remove(); got.delete(f); }
    for (const a of [...ran.keys()]) if (FAMILY.test(a)) ran.delete(a);
  }
  const made = (tag, props, where) => new Promise((ok, no) => { const n = Object.assign(D.createElement(tag), props); hear(n, "load", () => ok(n), { once: true }); hear(n, "error", () => { n.remove(); no(new Error(props.href || props.src)); }, { once: true }); where(n); });
  /* وما لم يصل يُطلب من جديد في المرة التي بعدها */
  const ahead = (src) => { if (!loads.has(src)) { const l = made("link", { rel: "preload", as: "script", href: src }, (n) => D.head.append(n)); loads.set(src, l); l.catch(() => { if (loads.get(src) === l) loads.delete(src); }); } return loads.get(src); };
  /* أنماط الصفحة لها وحدها: تُجلب موقوفة وتقع قبل app.css كما هي في صفحتها */
  const sheet = (href) => made("link", { rel: "stylesheet", media: "not all", href }, (n) => sheets(D).find((l) => /css\/app\.css/.test(l.getAttribute("href"))).before(n)).then((l) => { l.sheet.disabled = true; l.sheet.media.mediaText = "all"; return l; });
  const run = (list) => Promise.all(list.map((src) => made("script", { src, async: false }, (n) => D.head.append(n)).then((n) => { n.remove(); if (ONCE.test(bare(src))) ran.set(bare(src), src); const l = loads.get(src); loads.delete(src); if (l) l.then((n) => n.remove(), () => {}); })));

  /* الناتج كل ما تحتاج إليه الصفحة لتبدأ. وما تستعمله صفحتان من الملفات يُجلب لكل منهما */
  async function prepare(file) {
    if (!got.has(file)) { const g = bring(file); got.set(file, g); g.then((r) => { g.done = r; }, () => { if (got.get(file) === g) got.delete(file); }); }
    const r = await got.get(file); await Promise.all(due(r.js).map(ahead)); return r;
  }
  async function bring(file) {
    let d = await page(file, names.length ? "force-cache" : "default"); if (fixed(d) !== fixed(D) || !kin(told(d), names)) d = await page(file, "reload");
    if (!whole(d)) throw new Error(file + " is not a page");
    if (fixed(d) !== fixed(D)) { if (file === shown.file || fixed(await page(shown.file, "reload")) !== fixed(D)) barred = true; throw new Error(file + " is of another version"); } /* إن كانت النسخة الأحدث هي التي في الخادم فكل ما في هذا المستند قديم، وإلا فهذه الصفحة وحدها */
    const js = sources(d).map((s) => names.find((n) => bare(n) === bare(s)) || s), as = edition, [css] = await Promise.all([Promise.all(sheets(d).map((l) => l.getAttribute("href")).filter((a) => !FIXED.test(bare(a))).map(sheet)), ...due(js).map(ahead)]);
    const me = reader(); await run(due(js).filter((s) => ONCE.test(bare(s)))); if (reader() !== me) parted(); if (file === TREE && !W.fzTree && !thrift()) W.FzTreeView.ahead(); return { d, js, css, edition: as };
  }

  /* ---------- بدء صفحة لأول مرة ---------- */
  function build(file, { d, js, css, edition }) {
    const p = Object.assign(born(file), { js, css, edition, cls: d.body.className, look: d.documentElement.getAttribute("style") || "", title: d.title, name: d.documentElement.dataset.page, url: location.href });
    p.nodes = [...d.body.children].filter((n) => !n.matches(FRAME)).map((n) => D.adoptNode(n)); got.delete(file); pages.set(file, p); return p;
  }
  /* بعض الصفحات تكمل بدءها حين يصل الخط. ولا يُنتقل من الأولى هكذا قبل أن يصل، فلا يُحسب ما تكمله بعده على غيرها */
  const font = async (most) => { await Promise.race([W.FzUI && W.FzUI.fontReady ? W.FzUI.fontReady() : null, ...(most ? [wait(most)] : [])]); await wait(0); };
  async function start(p) {
    const mine = new Set(p.js.map((s) => new URL(s, base).href)); let bad = null;
    const oops = (e) => { if (e.type === "error" ? mine.has(e.filename) : e.reason instanceof Error) bad = e.error || e.reason; }; hear(W, "error", oops); hear(W, "unhandledrejection", oops);
    try {
      await Promise.race([run(due(p.js)), late(9000)]); p.live = W.FZ_LIVE;
      tell(p, D, new Event("DOMContentLoaded")); tell(p, W, new Event("load")); tell(p, W, new PageTransitionEvent("pageshow")); await font(1500);
    } catch (e) { bad = bad || e; }
    for (const t of ["error", "unhandledrejection"]) unlisten.call(W, t, oops); if (bad) { pages.delete(p.file); throw bad; }
  }
  /* لا يُرفع الستار عن شيء ينقصه ما يُرى منه من الصور */
  const pictures = (y = 0) => [...D.querySelectorAll("#main img")].filter((i) => { const r = i.getBoundingClientRect(); return r.width && r.top - y < innerHeight && r.bottom - y > 0; });
  /* y: ستظهر بلا ستار وهي نازلة بهذا القدر، فتُفك صورها كلها قبل ذلك */
  async function calm(y) {
    const slow = pictures(y).filter((i) => y !== undefined || !i.complete); for (const i of slow) i.loading = "eager";
    if (slow.length) await Promise.race([Promise.all(slow.map((i) => i.decode().catch(() => {}))), wait(300)]); await beat();
  }
  /* والصفحة التي تُفتح أول مرة تبدأ من تحت السابقة، وهذه باقية على الشاشة لا يتغيّر فيها شيء، ثم تحل مكانها تامة. ومن طلب غيرها قبل أن تظهر تنام له جاهزة.
     ولذلك لا يصيب شيءٌ في أنماط صفحة ما في الصفحات التي توصل إليها (tests/steps.mjs يتأكد من ذلك) */
  let under = null; const { querySelectorAll: every } = Document.prototype, E = Element.prototype, { scrollTo: roll } = W, { scrollIntoView: reach } = E;
  /* وما تبحث عنه ملفاتها في المستند لا يصلها منه ما في السابقة حتى تغادر، ولا تُنزل به ما على الشاشة */
  function blind(old) {
    if (!old) { for (const k of ["querySelectorAll", "querySelector", "getElementById"]) delete D[k]; W.scrollTo = roll; E.scrollIntoView = reach; return; }
    const all = (s) => [...every.call(D, s)].filter((n) => !old.some((o) => o.contains(n))), one = (s) => all(s)[0] || null; Object.assign(D, { querySelectorAll: all, querySelector: one, getElementById: (id) => one("#" + CSS.escape(id)) }); W.scrollTo = E.scrollIntoView = () => {};
  }
  async function beneath(from, p, y) {
    const look = root.getAttribute("style") || "", tree = p.file === TREE, marks = [...D.querySelectorAll("#main input:checked")]; blind(here()); shown = p; under = { p, from, marks };
    for (const n of p.nodes) { n.classList.add("app-under"); seat(n); } for (const l of p.css) l.sheet.disabled = false; p.dark = !tree;
    try { await start(p); await Promise.race([tree ? W.fzTree.view.board.ready : calm(y), newer(), wait(1000)]); } finally { p.look = root.getAttribute("style") || ""; dress(look); }
  }
  function aside() {
    const { p, from, marks } = under; under = null; mark(p); sleep(p); p.dark = false; blind(); for (const n of p.nodes) n.remove(); for (const l of p.css) l.sheet.disabled = true; shown = from;
    for (const i of marks) i.checked = true; /* نسختان من الصفحة في مستند واحد لا يُختار فيهما إلا زر واحد، وقد أخذته الجديدة */
    if (p.file === from.file) { pages.set(from.file, from); drop(p); }
  }
  /* ما تقوله الصفحة وإلى أين تصل روابطها وصورها. ومعه قسمها كما حُفظ في اللوحة، وأول التطبيق من الأقسام كلها: فيه ما لا يظهر قبل الضغط، كفيديو العيد وما في العيد المطوي وبقية الخبر */
  const PART = { "news.html": "news", "eid.html": "eids", "circle.html": "circle", "history.html": "history", "aunts.html": "aunts" };
  const says = (p, nodes) => nodes.map((n) => n.textContent + [...n.querySelectorAll("[href],[src]")].map((e) => e.getAttribute("href") || e.getAttribute("src"))).join() + JSON.stringify(p.file === "app.html" ? p.live : (p.live || {})[PART[p.file]]);

  /* ---------- الستار ---------- */
  /* يُسدل على السابقة في لحظات ويُرفع عن الجديدة على مهل. ولا يُقاس على الشاشة شيء، فكم غطّى يُعرف من حركته */
  const OUT = 70, IN = 200, veil = D.createElement("div"), quiet = matchMedia("(prefers-reduced-motion:reduce)"); let tide = null, level = 0; veil.className = "app-veil"; veil.hidden = true;
  function cover(to, from = tide ? tide.from + (level - tide.from) * A.past(tide.a) : level) {
    if (tide) tide.a.cancel(); const a = from === to ? null : A.move(veil, { opacity: [from, to] }, to ? OUT * (1 - from) : IN, to ? { easing: "linear" } : null);
    level = to; tide = a && { a, from }; veil.hidden = !a && !to; veil.classList.toggle("is-down", !!to);
    if (a) a.finished.then(() => { if (tide && tide.a === a) { tide = null; veil.hidden = !level; } }, () => {});
  }

  /* ---------- الانتقال ---------- */
  /* goal ما طُلب آخر مرة: الضغطة الثانية تغلب الأولى في أي لحظة. و fresh من أين خرج، ما دامت الصفحة المكتوبة في العنوان لم تظهر بعد */
  let goal = null, going = null, moving = false, nudge = () => {}, fresh = null, at = shown.file, deeper = null, out = false, pace = 0, first;
  const newer = () => new Promise((ok) => { if (goal) ok(); else nudge = ok; });
  function aim(g) { if (moving && !goal && !g.pop && going.bar === g.bar && going.url === g.url) return; goal = g; if (moving) { A.mark(g.file); nudge(); } else travel(); }
  async function travel() {
    moving = true; round++;
    while (goal) { let bad = null; going = goal; goal = null; try { await turn(going); } catch (e) { bad = e; } if (under) aside(); if (bad && !goal && !(await leave(going))) return; }
    moving = false; rest();
  }
  /* كما ينتقل المتصفح. وتُطلب الصفحة من الخادم أولًا فلا يفتح المتصفح ما حفظه من نسخة سابقة، ويُعرف هل في الموقع من يجيب: فإن لم يكن بقي في صفحته، وترد true */
  async function leave(g) {
    const r = await Promise.race([get.call(W, g.file, { credentials: "same-origin", cache: "reload" }).catch(() => null), wait(3000)]); if (goal) return true;
    if ((!r || r.status > 499) && !g.pop && at === shown.file && !shown.away) { A.mark(at); if (r) warn("الموقع لا يستجيب الآن", "حاول بعد قليل"); else warn("تعذّر الاتصال", "تأكد من الإنترنت ثم حاول مرة أخرى"); return true; }
    out = true; later(() => { out = moving = false; }, 8000);
    if (g.back) try { sessionStorage.setItem("fz-return", JSON.stringify(g.back)); } catch (e) { /* التخزين مقفل */ }
    if (at === g.file) location.reload(); else location.href = g.url;
  }
  /* ما حدث وما يُفعل، فوق شريط الأقسام. ويذهب مع أول ضغطة بعده أو بعد ثوان */
  let note = null; const clear = () => { if (note) note.remove(); note = null; };
  function warn(what, then) { clear(); const n = note = Object.assign(D.createElement("p"), { className: "app-note" }); n.setAttribute("role", "alert"); n.append(Object.assign(D.createElement("b"), { textContent: "تنبيه: " + what }), then); D.body.append(n); A.move(n, { opacity: [0, 1] }, 200); later(() => { if (note === n) clear(); }, 7000); }

  async function turn(g) {
    const B = W.FzBack.steps, from = shown, t = now(); let p = pages.get(g.file), old = null;
    if (first !== true) { A.mark(g.file); if (!(await Promise.race([first, wait(500)]))) throw new Error("still loading"); } if (barred) throw new Error("locked");
    if (p === from && at === g.file && !g.anew && !g.pop) { A.mark(g.file); if (p.away) wake(p); if (g.link) location.href = g.url; return; } /* رجع عما طلبه قبل أن يصل */
    /* ما جدّ فيه شيء يُبنى من جديد. ومن رجع يجد ما تركه في الحال، ثم يُجدد حين تهدأ */
    if (p && (g.anew || (aged(p) && !written(p) && (!g.pop || (got.get(g.file) || {}).done)))) { old = p; p = null; }
    let ready = null;
    if (!p) {
      A.mark(g.file); ready = prepare(g.file); if (g.quick) cover(1, 1);
      try { await Promise.race([ready, newer(), late(old ? 1000 : 9000)]); if (goal) return; ready = await ready; } catch (e) { if (!old || barred) throw e; p = old; old = null; } /* لم تصل الجديدة: القديمة خير من لا شيء */
      if (!g.quick) { await beat(); if (goal) return; } /* تُرسم الضغطة وتبدأ العلامة انزلاقها، ثم يبدأ ما يشغل الجهاز */
    }
    const anew = !p; let begun = !anew;
    /* ما يُقاس يُقاس أولًا ثم يُكتب، فلا تُحسب الصفحة مرتين في لحظة الضغط. والسجل يُكتب والسابقة كاملة على الشاشة: هذه الصورة يعرضها الآيفون لمن يرجع بسحب الحافة */
    const was = fresh || B.here; if (!from.away) { if (!g.pop) { B.note(); keep(from, g, was); } mark(from); sleep(from); }
    if (!g.pop && !g.anew) { B.push(g.url, g.trail || (g.nav ? [] : [...was.trail, { u: was.u, n: was.n, i: was.i }]), !!(fresh && fresh.pushed), (p || old || {}).kept); fresh = Object.assign({}, was, { pushed: true }); at = g.file; }
    A.mark(g.file); if (anew) p = build(g.file, ready); else for (const i of p.seen) i.decode().catch(() => {}); /* تُفك صورها والستار ينزل */
    if (old && old !== from) { drop(old); old = null; } /* قبل أن تبدأ التي بعدها، فلا يجتمع في الذاكرة رسمان للشجرة */
    if (anew && !g.quick && !(old && g.file === TREE)) {
      /* والتي تُجدَّد وهي على الشاشة تبدأ من تحتها أيضًا، فلا يتحرك فيها إلا ما تغيّر. وإن لم يتغيّر شيء أو تعذّرت الجديدة بقيت كما هي */
      const said = old && says(from, here()); let same = false;
      try { await beneath(from, p, old ? scrollY : undefined); same = old && says(p, p.nodes) === said; } catch (e) { if (!old) throw e; same = true; } if (goal) return;
      if (same) { aside(); from.edition = p.edition; from.day = today(); wake(from); return; } begun = true;
    }
    A.head(g.file, g.way);
    if (p !== from) {
      /* الجهاز البطيء يبدأ وضع الصفحة قبل أن يكتمل الستار، بقدر ما أخذ منه ذلك آخر مرة، فيصلان معًا */
      if (!g.quick && !quiet.matches && !(old && begun)) { cover(1); const since = begun && !anew ? t : now(); await Promise.race([beat().then(() => wait(OUT - (begun ? p.cost || pace : 0) - (now() - since))), newer()]); if (goal) return; }
      const begin = now(); if (under) { blind(); p.dark = false; free(p); under = null; } lift(from); if (old) drop(old); put(p); if (g.file === TREE && W.fzTree) W.fzTree.view.draw(); /* ما على رقاقة الرسوم يُمحى إذا رُفعت لوحتها */
      if (begun) beat().then(() => { p.cost = pace = Math.min(OUT, now() - begin); }); else cover(1, 1);
    }
    const last = p.url; fresh = null; p.url = location.href;
    if (!begun) { await start(p); stand(p, g); await calm(); if (!goal) stand(p, g); }
    else {
      if (p !== from) stand(p, g); if (p.away) wake(p);
      if (!anew && (g.link ? location.hash || last.includes("#") : last.split("#")[1] !== location.href.split("#")[1])) { tell(p, W, Object.assign(new HashChangeEvent("hashchange", { oldURL: last, newURL: p.url }), { arrived: true })); if (g.link) stand(p, g); }
      if (anew && scrollY) { await calm(); if (!goal) stand(p, g); } /* الموضع المقصود بعد أولها، وصوره لم تكن مما انتُظر */
    }
    look(p, g); if (g.quick) cover(0, 0); else if (level) cover(0, p === from ? undefined : 1);
  }
  /* ما تتذكره الصفحة لمن يرجع إليها من شريط الأقسام. ومن مرّ بها في طريقه ثم رجع بالسهم لم يغيّر ما كانت عليه */
  function keep(p, g, was) {
    const { strips, news } = history.state || {}; if (g.file) p.kept = { strips, news }; /* ومن رجع بسجل المتصفح فالحالة الآن لغيرها */
    if (g.bar || !was.trail.length) p.mine = { url: was.u, y: scrollY };
    if (A.tab(p.file) === "more.html") deeper = g.bar && g.file !== "more.html" ? p.file : null;
  }
  /* وما سُحب فيها من شرائط، وما كان مفتوحًا فوقها من نوافذ، وما كان يُرى من صورها */
  function mark(p) { p.seen = pictures(); p.still = [...p.moved].filter((e) => e.isConnected && (e.scrollTop || e.scrollLeft)).map((e) => [e, e.scrollLeft, e.scrollTop]); p.asks = [...D.querySelectorAll("dialog:modal:not(.ask)")]; }
  function stand(p, g) {
    if (g.place && g.place.open) D.querySelectorAll("#main details").forEach((d, k) => { if (g.place.open[k] !== undefined) d.open = !!g.place.open[k]; });
    const n = !g.place && meant(); if (n) n.scrollIntoView({ block: "start", behavior: "instant" }); else instant(g.place ? g.place.y : 0);
  }
  /* ما يقصده العنوان من الصفحة */
  function meant() { try { return (location.hash && D.getElementById(decodeURIComponent(location.hash.slice(1)))) || null; } catch (e) { return null; /* عنوان لا يُقرأ */ } }
  /* قارئ الشاشة يعرف أين هو: عنوان الصفحة أو ما قُصد منها، ومن رجع فالرابط الذي خرج منه. وسفاري يرسم حلقة حول ما يُركَّز عليه من هنا ولو كان الانتقال باللمس، فلا تظهر إلا لمن يستعمل لوحة المفاتيح */
  let keys = false, plain = null; const seen = (n) => n && n.getClientRects().length, ring = () => { if (plain) plain.style.removeProperty("outline"); plain = null; };
  function look(p, g) {
    if (g.anew || (D.activeElement && D.activeElement.closest("#main"))) return;
    const to = !g.place && meant(), n = (g.pop && seen(p.focus) && p.focus) || (seen(to) && (to.querySelector("summary,h2,h3") || to)) || [...D.querySelectorAll("#main h1,#main h2")].find(seen) || D.getElementById("main"); /* والخبر المفتوح يُخفي عنوان القائمة */ if (!n.matches("a,button,summary,[tabindex]")) n.tabIndex = -1;
    ring(); if (!keys) { plain = n; n.style.outline = "0"; } n.focus({ preventScroll: true });
  }
  hear(D, "keydown", () => { keys = true; ring(); clear(); }, true); hear(D, "pointerdown", () => { keys = false; clear(); }, true);

  /* ---------- الضغط والرجوع ---------- */
  const place = (n) => Object.keys(A.pages).indexOf(A.tab(n)), linked = (e) => { const a = e.target.closest && e.target.closest("a[href]"); return a && !(a.target && a.target !== "_self") && !a.hasAttribute("download") ? a : null; };
  hear(W, "click", (e) => {
    const a = linked(e); if (out || !a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const file = fileOf(a.href), bar = !!a.closest(".app-tabs"), up = !!a.closest(".app-top"); if (!file || (file === at && !moving)) return;
    e.preventDefault(); shown.focus = bar || up ? null : a;
    const f = bar && file === "more.html" && deeper && deeper !== shown.file ? deeper : file, p = pages.get(f), mine = (bar || up) && p ? p.mine : null;
    aim({ file: f, url: bar || up ? (mine ? mine.url : f) : a.href, place: mine, bar, nav: bar || up, link: !bar && !up, way: up ? -1 : bar ? Math.sign(place(f) - place(shown.file)) || -1 : 1 });
  });
  hear(W, "popstate", (e) => {
    const f = fileOf(location.href), B = W.FzBack.steps, swiped = e.hasUAVisualTransition || A.apple; if (out || !f) return;
    for (const n of D.querySelectorAll("body>.opts:not(.is-away)")) if (swiped) n.remove(); else n.dispatchEvent(new Event("cancel", { cancelable: true }));
    if (f === at) { const y = B.spot(); if (y !== undefined && !moving) instant(y); return; }
    const was = fresh || Object.assign({}, B.here, { u: shown.url }); if (!shown.away) { B.note(); keep(shown, {}, was); }
    const r = B.pop(); at = f; fresh = Object.assign({}, was, { pushed: false }); if (r.lost) { W.FzGo.open(r.lost); return; }
    aim({ file: f, url: location.href, pop: true, place: r.place, way: B.here.i < was.i ? -1 : 1, quick: e.hasUAVisualTransition || (A.apple && !r.asked) });
  });
  hear(W, "hashchange", () => { shown.url = location.href; }); hear(W, "online", () => { lines++; until = 0; if (!asked && first === true && !moving && !out) rest(); }); /* والذي فُتح بلا إنترنت يُسأل عن جديده في الحال */
  /* رجع إلى المستند كله من صفحة خارجه وقد حفظه المتصفح */
  hear(W, "pageshow", (e) => { if (e.persisted && out) { out = moving = false; goal = null; A.mark(shown.file, true); A.head(shown.file, 0); } });

  /* ---------- حين تهدأ الصفحة ---------- */
  /* يُجهز ما يصل إليه منها بضغطة والجوال بلا عمل، فيُفتح أول مرة كما يُفتح كل مرة. ومن يوفّر بياناته يُجهز له ما يضغطه وحده */
  let touched = 0, held = false, round = 0; const OLD = 4 * 60000, thrift = () => { const c = navigator.connection || {}; return c.saveData || /2g/.test(c.effectiveType); };
  for (const e of ["pointerdown", "pointerup", "pointercancel", "keydown", "scroll"]) hear(D, e, () => { touched = Date.now(); if (e[0] === "p") held = e === "pointerdown"; }, { capture: true, passive: true });
  hear(D, "scroll", (e) => { if (e.target !== D) shown.moved.add(e.target); }, { capture: true, passive: true });
  hear(D, "pointerdown", (e) => { const a = linked(e), f = a && fileOf(a.href); if (f && first === true && !out && !barred && !pages.has(f)) prepare(f).catch(() => {}); }, { capture: true, passive: true });
  hear(D, "visibilitychange", () => { if (D.hidden) { hides++; round++; } else if (first === true && !moving && !out) { touched = 0; rest(); } });
  async function lull(n) { do await wait(300); while (n === round && Date.now() - touched < 600); if (spare) await new Promise((ok) => spare(ok, { timeout: 2000 })); if (n !== round) throw new Error("busy"); }
  async function breath(n) { await (spare ? new Promise((ok) => spare(ok, { timeout: 500 })) : wait(30)); if (n !== round) throw new Error("busy"); }
  async function rest() {
    const n = ++round;
    if (!barred) try {
      if (shown.day === today()) await lull(n); await news(n);
      const near = thrift() ? [] : new Set([...files].filter((f) => A.tab(f) === f).concat([...D.querySelectorAll("#main a[href]")].map((a) => fileOf(a.href)).filter(Boolean)));
      for (const f of near) { const p = pages.get(f); if (!p || (p !== shown && aged(p))) { await lull(n); await prepare(f).catch((e) => { if (barred || !navigator.onLine) throw e; }); } }
      await store(n);
    } catch (e) { /* ضُغط شيء أو انقطعت الشبكة: يُجهز ما بقي حين تهدأ مرة أخرى */ }
    /* صفحة أمس ولا تُجدَّد من هنا: يفتحها المتصفح لمن رجع إليها ولم يلمس شيئًا بعد. والتي صار قارئها غيره تُفتح في الحال */
    if (barred && n === round && (turned || (!touched && (shown.day !== today() || root.dataset.kept))) && navigator.onLine && ![...pages.values()].some(written)) location.reload();
  }
  /* النسخة التي تُفتح بلا إنترنت. ولا يُعاد النظر فيها ما لم يجدّ شيء أو يُرَ شيء، ولا يكتبها من ينظر إلى الموقع كما يراه الجميع */
  let stored = "", until = 0;
  async function store(n) {
    const sum = names.join() + performance.getEntriesByType("resource").length; if (!names.length || !(W.FZ_LIVE || {}).server || !W.caches || !navigator.serviceWorker || thrift() || root.classList.contains("is-look") || sum === stored || Date.now() < until) return;
    await lull(n); if (!W.FzKeep) (await made("script", { src: "js/keep.js?v=d0ea5a2450" }, (s) => D.head.append(s))).remove();
    await W.FzKeep({ files: [...files].filter((f) => !behind(f)), names, get, pause: () => (Date.now() - touched < 600 ? lull(n) : breath(n)) }).then(() => { stored = sum; }, (e) => { if (/busy/.test(e.message)) throw e; until = Date.now() + OLD; });
  }
  /* والصفحة التي تبقى حية تعرض أخبار أمس: إذا مضت دقائق سُئل الخادم عنها، وحين لا بصمة في الأسماء عن data/live.js أيضًا. وما جدّ فيه شيء تُبنى صفحاته من جديد حين تُفتح، والتي على الشاشة في الحال ما لم يكن فيها عمل */
  async function news(n) {
    let other = false, lost = null;
    if (names.length) { if (Date.now() - asked > OLD) await page(shown.file, "no-cache"); } else await Promise.all([shown.file, ...shown.js.filter((s) => /^data\/live\.js/.test(s))].map(async (a) => { const was = said.get(a); if (was && Date.now() - was.at < OLD) return; const t = await read(a, was ? "no-cache" : "force-cache"); if (was && was.t !== t) other = true; }).map((r) => r.catch((e) => { lost = e; })));
    if (other) renew([]);
    if (lost) throw lost; if (!aged(shown)) return; await lull(n); await prepare(shown.file);
    /* من رجع في يوم آخر تُجدَّد له الصفحة أينما وقف منها، ولا يُقطع عليه فيديو يعمل. أما في يومه فلا يتبدل ما بدأ يقرؤه أو فتحه */
    const dawn = shown.day !== today(), films = [...D.querySelectorAll("#main :is(video,iframe)")], folds = [...D.querySelectorAll("#main details")].map((d) => +d.open);
    const busy = written(shown) || films.some((f) => !dawn || (f.localName === "video" ? !f.paused : touched)) || D.querySelector("dialog[open],#main :is(input,textarea):focus") || (shown.file === TREE && W.fzTree && !W.fzTree.view.atHome);
    if (n === round && !busy && (dawn || (!location.hash && scrollY < 8 && Date.now() - touched > 3000 && !folds.some(Boolean)))) aim({ file: shown.file, url: location.href, anew: true, way: 0, place: { y: scrollY, open: folds } });
  }
  /* وفيها ما كتبه صاحبها ولم يُرسل، أو ما سجّله بصوته أو أرفقه أو اختاره من الشجرة، أو ما يُرسل الآن */
  const typed = new WeakSet(), written = (p) => (p === shown ? [D.body] : p.nodes).some((n) => n.querySelector("[role=progressbar],[role=timer],.send__item,.chosen") || [...n.querySelectorAll("textarea,input")].some((i) => typed.has(i) && i.type !== "file" && i.value !== i.defaultValue));
  hear(D, "input", (e) => { typed.add(e.target); }, { capture: true, passive: true });

  W.FzGo = {
    get busy() { return moving; },
    get idle() { return held ? 0 : Date.now() - touched; },
    of: (file) => Object.fromEntries(Object.entries(timers).map(([ask, start]) => [ask, (...a) => start(pages.get(file), ...a)])),
    open(back) { const file = !out && fileOf(back.u); if (!file) return false; aim({ file, url: back.u, trail: back.trail, place: back.y === undefined ? null : back, way: -1, back }); return true; },
    begin() {
      const from = (performance.getEntriesByType("navigation")[0] || {}).type; history.scrollRestoration = "manual"; share(); performance.setResourceTimingBufferSize(1000); /* الصفحة تبقى طول اليوم، وما نزل فيها يُحفظ للفتح بلا إنترنت */
      first = new Promise((ok) => hear(D, "DOMContentLoaded", async () => { D.body.append(veil); barred = root.classList.contains("is-short"); /* لم تصل ملفاتها كلها (app.js)، فلا يُبنى على ناقص: ما بعدها يفتحه المتصفح */ shown.day = today(); shown.live = W.FZ_LIVE; shown.js = sources(D); names = told(D); asked = from === "back_forward" || root.dataset.kept ? 0 : Date.now(); /* والذي فتحه المتصفح مما حفظه لا يُعرف كم مضى عليه */ for (const s of shown.js) if (ONCE.test(bare(s))) ran.set(bare(s), s); shown.css = sheets(D).filter((l) => !FIXED.test(bare(l.getAttribute("href")))); await font(); first = true; ok(true); if (D.readyState !== "complete") await new Promise((ok) => hear(W, "load", ok, { once: true })); if (root.dataset.kept) warn("تعذّر الاتصال", "هذا آخر ما وصل إلى جوالك"); if (!moving) rest(); }, { once: true }));
    },
  };
})();
