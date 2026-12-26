/* عجلة الدائرة: FzCircleWheel(عنصر, {doc}) ترسمها في صفحة الدائرة وفي معاينة لوحة التحكم، ومقاساتها من عرض مكانها.
   نصف دائرة من طرف الشاشة، والمختار كبير في وسطها ومعه كم يومًا بقي وموعده وموقعه. تُدار بسحب الدائرة أو الأسماء أو بالضغط على اسم أو بأسهم لوحة المفاتيح،
   وما بعد آخر الاسم للصفحة تنزل منه حرة. وتدور وحدها مرة في اليوم حين تُفتح الصفحة، فيُعرف أنها تُدار */
(function () {
  "use strict";
  const { el, toCalendar, fontReady, kept } = window.FzUI, C = window.FzCircle, D = window.FzDates, { count, host, late, watch, map, other } = window.FzCircleCard;
  const CALM = matchMedia("(prefers-reduced-motion:reduce)"), GLIDE = 325, SOFT = 110, FAR = 12, STAY = 700; /* بالملّي ثانية: الانزلاق بعد الرمي، والوقوف، وكم تبقى الأسماء واضحة بعده. وأبعد ما تبلغه رمية */
  const HAND = 12, SHAKE = 5; /* بالنقاط: ما بعد آخر الاسم مما يبقى له، ورعشة الإصبع التي ليست سحبًا */
  const clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t, mod = (a, n) => ((a % n) + n) % n;
  /* «أبناء العم فلان» في سطر واحد، وأوله أخف من الاسم */
  const KIN = /^((?:(?:أبناء|ابن|بنات)\s+)?(?:العم|الخال)\s+)(?=\S)/;
  const written = (p) => { const t = document.createRange(); t.selectNodeContents(p); return t.getBoundingClientRect().width; }; /* عرض المكتوب لا عرض سطره */

  function wheel(root, o = {}) {
    const doc = o.doc || window.FzUI.live.circle || {};
    /* من وقفت عنده يبقى مع الصفحة في سجل المتصفح يومها ذاك: من خرج إلى اسم ورجع، أو دخل من باب الأسرة، يجده في الوسط */
    const note = (x) => { try { history.replaceState(Object.assign({}, history.state, { host: { id: x.host.id, day: D.today() } }), ""); } catch (e) { /* تبدأ من القادم */ } };
    let spot = (!o.doc && (history.state || {}).host) || null;
    let list = [], rows = [], G = null, at = 0, mid = -1, laid = "", stop = () => {};
    let asked = 0, before = 0, goal = 0, tau = SOFT, turning = false, opening = false, rested = 0, light = 0, hold = null, slid = -1e4; /* light: وضوح الأسماء كلها، و slid: متى انتهى آخر سحب */

    const title = root.querySelector(".wheel__title") || el("p", { class: "wheel__title" }, "الدايرة"), disc = el("div", { class: "wheel__disc", "aria-hidden": "true" });
    const box = el("div", { class: "wheel__names", role: "group", "aria-label": "المضيفون بترتيبهم" }), facts = el("div", { class: "wheel__facts" }), said = el("p", { class: "sr-only", "aria-live": "polite" });
    const grip = el("div", { class: "wheel__grip", tabindex: "0", role: "slider", "aria-label": "إدارة الدايرة", "aria-orientation": "vertical" }), piece = () => el("div", { class: "wheel__reach" }), under = piece();
    const stage = el("div", { class: "wheel__stage" }, disc, box, grip, title, facts, said);
    root.classList.add("wheel"); root.replaceChildren(stage);

    /* ---------- الأسماء ---------- */
    function row(x) {
      const m = KIN.exec(x.host.name), place = C.where(x.meet), name = el("span", { class: "wheel__name" }, m ? [el("span", { class: "wheel__kin" }, m[1]), x.host.name.slice(m[1].length)] : x.host.name);
      const link = host(x.host, "wheel__who"), n = el("span", { class: "wheel__n" }, D.num(x.index + 1)); link.replaceChildren(name); link.draggable = false;
      const say = el("div", { class: "wheel__say" }, x.host.late ? el("p", {}, late(x.host)) : null, el("p", {}, el("b", {}, C.evening(x.meet))), el("p", { class: "wheel__more" }, D.solar(x.meet.date)), place ? el("p", { class: "wheel__more wheel__place" }, place) : null);
      const node = el("div", { class: "wheel__row" }, n, link, say); node.inert = true;
      return { x, node, n, name, say, reach: piece(), y: null };
    }
    /* ما تحت المختار: كم يومًا بقي وموقعه وإضافته إلى التقويم، لكل مضيف */
    function tell(x) {
      facts.replaceChildren(count(x.days), el("div", { class: "wheel__go" }, map(x.meet),
        el("button", { class: other(x.meet), type: "button", onclick: () => toCalendar(C.calendar(x.meet, Date.now(), location.protocol.startsWith("http") && location.origin + location.pathname), "circle-" + x.meet.month) }, "إضافة إلى التقويم")));
      grip.setAttribute("aria-valuenow", mid + 1); grip.setAttribute("aria-valuetext", x.host.name + " " + C.left(x.days));
    }

    /* ---------- الشكل ---------- */
    /* المقاسات من عرض المكان وارتفاعه: ما بين الأسماء يتسع بقدر ما بقي من الشاشة. وفي الجوال أقل من نصف الدائرة حتى تتسع الشاشة للأسماء */
    function lay() {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), W = stage.clientWidth, half = W >= 37.5 * rem, low = half && stage.clientHeight < 26 * rem, wide = !low && W >= 68.75 * rem; /* low: جوال على جنبه */
      stage.classList.toggle("is-half", half); stage.classList.toggle("is-low", low); stage.classList.toggle("is-wide", wide);
      const H = box.clientHeight, gut = parseFloat(getComputedStyle(box).paddingInlineStart);
      if (!W || !H || !rows.length) { G = null; return; }
      const side = Math.max(gut, (W - 72 * rem) / 2 + gut);
      G = wide ? { bead: 18, big: 40, gap: 22, size: 24, name: 60, up: 104 } : low ? { bead: 13, big: 23, gap: 12, size: 17, name: 32, up: 62 } : half ? { bead: 18, big: 36, gap: 18, size: 22, name: 44, up: 92 } : { bead: 14, big: 23, gap: W < 400 ? 8 : 10, size: 17, name: 32, up: 66 };
      const r0 = low ? H * 0.47 : half ? Math.max(180, Math.min(H * 0.44, wide ? 620 : W * 0.42)) : 0, rim = W - (half ? r0 : W < 360 ? 26 : W < 400 ? 32 : 40), room = rim - G.big - G.gap - side - (wide ? 20.5 : low ? 12.75 : 0) * rem;
      box.style.setProperty("--size", G.size + "px"); box.style.setProperty("--room", room + "px"); box.style.setProperty("--bead", 2 * G.big + "px");
      for (const b of rows) { b.name.style.transform = ""; b.wn = b.name.offsetWidth; b.fs = Math.min(G.name, (room / b.wn) * G.size); b.low = b.fs * 0.66; b.hn = b.name.offsetHeight; b.hs = b.say.offsetHeight; b.ws = Math.max(...[...b.say.children].map(written)); }
      for (const b of rows) b.need = Math.max(G.up, b.low + b.hs + G.size * 0.7 + 10);
      G.down = Math.min(...rows.map((b) => b.need)); G.more = 0; G.pitch = Math.max(half ? 44 : 38, Math.min(half ? 66 : 60, half ? (H / 2 - G.down - 16) / 2 : (H - G.up - G.down - 32) / 4));
      const spare = half ? 0 : Math.max(0, H - G.up - G.down - 4 * G.pitch - 32) / 2; G.up += Math.min(40, spare); G.more = Math.min(24, spare); G.down += G.more;
      G.mid = half ? H / 2 : (H - (G.down - G.up)) / 2; G.H = H;
      const reach = Math.max(G.mid, H - G.mid) + 6, deep = W - rim - 4; G.r = half ? r0 : Math.max(180, (reach * reach + deep * deep) / (2 * deep)); /* تبدأ تحت العنوان، ورقم أبعد اسم يُقرأ يبقى كاملًا في الشاشة من فوق ومن تحت */ G.cx = rim + G.r; G.edge = W - gut; G.gut = gut; G.W = W;
      for (const [k, v] of Object.entries({ r: G.r, rim, mid: box.offsetTop + G.mid, grip: W - rim + G.big + 4, side })) stage.style.setProperty("--" + k, v + "px");
    }
    /* بُعد الاسم عن الوسط بالأسماء إلى موضعه بالنقاط، والعكس لما تحت الإصبع */
    const down = (d) => { const a = Math.abs(d), one = d < 0 ? G.up : G.down; return Math.sign(d) * (a < 1 ? a * one : one + (a - 1) * G.pitch); };
    const back = (y) => { const a = Math.abs(y), one = y < 0 ? G.up : G.down; return Math.sign(y) * (a < one ? a / one : 1 + (a - one) / G.pitch); };
    /* في الوسط كبير ومعه موعده، ومن قبله وبعده واضحان، ثم يبهت ما بعدهم ويصغر حتى يغيب. وما دامت في اليد أو تدور فكلهم واضحون (on) ليُقرأ من يأتي */
    function put(b, d, on) {
      const a = Math.abs(d), y = down(d), room = Math.min(y + G.mid, G.H - G.mid - y), off = a > 4.7 || room < 8 || Math.abs(y) > G.r - 4;
      b.node.style.visibility = off ? "hidden" : ""; b.y = off ? null : y; if (off) return;
      const t = smooth(1 - a), far = Math.max(0, a - 1), x = G.cx - Math.sqrt(G.r * G.r - y * y), most = far ? G.bead * clamp(1 - far * 0.12) : mix(G.bead, G.big, t), r = far ? mix(G.bead * clamp(1 - far * 0.27), most, on) : most; /* يكبر رقمه حين يتضح واسمه في مكانه */
      const faint = far < 1 ? mix(1, 0.42, far) : far < 2 ? mix(0.42, 0.18, far - 1) : 0.18 * clamp(3 - far), clear = mix(faint, mix(1, 0.72, clamp(far / 2)) * clamp(4 - far), on), s = Math.min(G.edge - x, -most - G.gap), small = Math.max(16 / G.size, 1 - far * 0.09);
      b.node.style.transform = `translate(${x}px,${G.mid + y}px)`; b.node.style.setProperty("--lit", t.toFixed(3));
      b.n.style.transform = `translate(-50%,-50%) scale(${(r / G.big).toFixed(4)})`; b.n.style.visibility = r < 5 ? "hidden" : ""; b.n.style.setProperty("--ink", clamp(1 - far * mix(0.62, 0.12, on)).toFixed(3));
      const k = Math.min(mix(small, b.fs / G.size, t), (x + s - G.gut) / b.wn), hn = (k * b.hn) / 2; b.seen = clear * clamp((room - 6) / 11); /* ولا يدخل الطويل في الهامش وهو يكبر */
      b.name.style.transform = `translate(${s}px,-50%) scale(${k})`; b.name.style.opacity = b.seen;
      b.start = x + s; b.end = b.start - k * b.wn; b.top = y - hn; b.foot = mix(y + hn, y + b.low + b.hs, t);
      b.say.style.transform = `translate(${s}px,${b.low}px)`; b.say.style.opacity = clamp((t - 0.6) / 0.4);
    }
    /* ما يمسكه الإصبع: من الدائرة إلى آخر كل اسم كما يظهر الآن، وما بين اسمين لأقربهما. قطع لا تُرى خلف الأسماء تمنع نزول الصفحة من أول اللمس (touch-action)، وما بعدها للصفحة */
    const cover = (e, end, top, foot) => { e.style.visibility = ""; e.style.transform = `translate(${end - HAND}px,${top}px) scale(${(G.W - end + HAND) / 100},${(foot - top) / 100})`; };
    function reach() {
      const L = rows.filter((b) => { b.held = b.y !== null && b.seen > 0.05; if (!b.held) b.reach.style.visibility = "hidden"; return b.held; }).sort((p, q) => p.y - q.y), one = rows[mid];
      L.forEach((b, i) => { const p = L[i - 1], q = L[i + 1]; b.from = Math.max(0, G.mid + (p ? (p.foot + b.top) / 2 : -G.r)); b.to = Math.min(G.H, G.mid + (q ? (b.foot + q.top) / 2 : G.r)); });
      for (const b of L) if (b !== one) cover(b.reach, b.end, b.from, b.to);
      const cut = Math.min(one.to, G.mid + one.y + one.low); cover(one.reach, one.end, one.from, cut); cover(under, one.start - one.ws, cut, one.to); /* والسطور التي تحت اسمه إلى آخرها */
    }
    function draw() {
      if (!G) return;
      const n = rows.length, k = Math.floor(at);
      G.down = G.more + mix(rows[mod(k, n)].need, rows[mod(k + 1, n)].need, smooth(at - k)); /* من بعد المختار ينزل بقدر ما تحت اسمه من سطور */
      rows.forEach((b, i) => { let d = mod(i - at, n); if (d > n / 2) d -= n; put(b, d, smooth(light)); });
      const now = opening ? 0 : mod(Math.round(at), n);
      if (now !== mid) { mid = now; rows.forEach((b, i) => { b.node.inert = i !== now; }); tell(rows[now].x); }
      reach();
    }

    /* ---------- الدوران ---------- */
    function step(t) {
      const dt = Math.max(0, Math.min(64, t - before)); before = t;
      if (turning) {
        at = Math.abs(goal - at) < 0.002 || CALM.matches ? goal : goal + (at - goal) * Math.exp(-dt / tau);
        if (at === goal) { turning = opening = false; rested = t; said.textContent = grip.getAttribute("aria-valuetext"); if (!o.doc && root.isConnected) note(list[mod(Math.round(at), list.length)]); }
      }
      const on = !!(hold || turning || (light && t - rested < STAY));
      light = CALM.matches ? +on : clamp(light + (on ? dt / 140 : -dt / 600));
      draw(); asked = turning || (hold ? light < 1 : light) ? requestAnimationFrame(step) : 0;
    }
    const wake = () => { if (!asked) { before = performance.now(); asked = requestAnimationFrame(step); } };
    function go(to, soft) { goal = to; tau = soft; turning = true; wake(); }
    const halt = () => { const was = turning; turning = opening = false; return was; };
    /* الضغطات المتتابعة تُجمع، فمن ضغط ثلاثًا تقدم ثلاثة */
    const bring = (by) => go(Math.round(turning ? goal : at) + by, SOFT);
    function press(i) {
      let d = mod(i - at, rows.length); if (d > rows.length / 2) d -= rows.length;
      go(Math.round(at + d), SOFT + 20 * Math.min(4, Math.abs(d)));
    }

    /* ---------- السحب ---------- */
    /* من الدائرة ومن الأسماء إلى آخرها: ما تحت الإصبع يبقى تحته، ومن رماها أكملت ثم وقفت عند اسم. والحركة إلى الجانب ليست سحبًا ولا ضغطة */
    const where = (e) => e.clientY - box.getBoundingClientRect().top - G.mid;
    const anchor = (e, y) => { hold.x = e.clientX; hold.y = y; hold.from = back(y); };
    const listen = (f) => { f("pointermove", move); f("pointerup", drop); f("pointercancel", drop); };
    const lift = () => { if (hold.on) hold.on.node.classList.remove("is-pressed"); };
    stage.addEventListener("pointerdown", (e) => {
      if (!G || hold || e.button || e.ctrlKey || e.metaKey || !e.target.closest(".wheel__grip,.wheel__reach,.wheel__who")) return;
      const y = where(e), moving = halt();
      hold = { id: e.pointerId, at, moving, last: [], far: false, side: false, link: !!e.target.closest("a"), on: !moving && rows.find((b) => b.held && y + G.mid >= b.from && y + G.mid < b.to) }; anchor(e, y); slid = -1e4;
      if (hold.on) hold.on.node.classList.add("is-pressed");
      listen(addEventListener); wake();
    });
    function move(e) {
      if (e.pointerId !== hold.id) return;
      if (e.pointerType === "mouse" && !e.buttons) return drop(e); /* أُفلتت خارج النافذة */
      const y = where(e);
      if (!hold.far) {
        const dx = Math.abs(e.clientX - hold.x), dy = Math.abs(y - hold.y); if (Math.max(dx, dy) < SHAKE) return;
        lift(); if (dx >= dy) { hold.side = true; return anchor(e, y); }
        hold.far = true; stage.setPointerCapture(hold.id); stage.classList.add("is-held");
      }
      at = hold.at - (back(y) - hold.from); hold.last.push([e.timeStamp, at]); while (hold.last.length > 2 && e.timeStamp - hold.last[0][0] > 90) hold.last.shift();
      wake();
    }
    function free() { if (!hold) return; lift(); listen(removeEventListener); stage.classList.remove("is-held"); hold = null; }
    function drop(e) {
      if (e.pointerId !== hold.id) return;
      const h = hold; free(); if (h.far || h.side || h.moving) slid = performance.now();
      if (e.pointerType === "mouse" && !h.link) grip.focus({ preventScroll: true }); /* فتعمل الأسهم بعدها */
      if (!h.far) return h.on && !h.side && !h.link && e.type === "pointerup" ? press(rows.indexOf(h.on)) : go(Math.round(at), SOFT); /* من لمسها وهي تدور أوقفها */
      const [a, b] = [h.last[0], h.last[h.last.length - 1]], v = b[0] > a[0] && e.timeStamp - b[0] < 60 ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
      const to = Math.round(at + Math.max(-FAR, Math.min(FAR, v * GLIDE)));
      go(to, v ? Math.max(SOFT, Math.min(GLIDE, Math.abs((to - at) / v))) : SOFT);
    }
    /* من في الوسط رابط إلى مكانه في الشجرة. لا يفتحه سحب بدأ منه ولا لمسة أوقفت العجلة، ولا تظهر له قائمة الجوال */
    box.addEventListener("click", (e) => { if (hold || performance.now() - slid < 500) { e.preventDefault(); e.stopPropagation(); } }, true);
    stage.addEventListener("contextmenu", (e) => { if (hold) e.preventDefault(); });
    stage.addEventListener("keydown", (e) => {
      const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!G || hold || (!by && !(e.key === "Home" && e.target === grip)) || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault(); if (box.contains(document.activeElement)) grip.focus({ preventScroll: true });
      if (by) bring(by); else press(0);
    });

    const size = () => stage.clientWidth + " " + stage.clientHeight;
    function fit() { lay(); laid = size(); mid = -1; draw(); }
    function build() {
      stop(); halt(); free(); list = C.turns(doc); at = goal = spot && spot.day === D.today() ? Math.max(0, list.findIndex((x) => x.host.id === spot.id)) : 0; spot = null; /* وبعد منتصف الليل من القادم */
      root.classList.toggle("is-empty", !list.length);
      if (!list.length) { facts.replaceChildren(el("p", { class: "lead" }, "لم يُحدد ترتيب الدايرة بعد")); return; }
      grip.setAttribute("aria-valuemin", 1); grip.setAttribute("aria-valuemax", list.length);
      rows = list.map(row); box.replaceChildren(under, ...rows.map((b) => b.reach), ...rows.map((b) => b.node)); tell(list[at]); fit(); /* ما تحت العجلة يُكتب أولًا لأن ارتفاعها مما يبقى منه */
      stop = watch(list[0].meet, () => { build(); if (o.onDay) o.onDay(); });
    }
    build();
    /* أول فتح في اليوم: تأتي من عند المضيف الذي قبله وتقف عليه، وأيامه وموقعه في مكانها من البداية */
    if (!o.doc && !at && G && rows.length > 2 && !CALM.matches && !location.hash && kept.get("fz-turned") !== D.today()) { kept.set("fz-turned", D.today()); opening = true; at = -1; light = 1; draw(); go(0, GLIDE); }
    new ResizeObserver(() => { if (!list.length || laid === size()) return; if (hold) { free(); go(Math.round(at), SOFT); } fit(); }).observe(stage);
    fontReady().then(() => { if (list.length) fit(); }); /* عرض الأسماء يتغير بعد وصول الخط */
  }
  window.FzCircleWheel = wheel;
})();
