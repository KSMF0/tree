/* رسم الشجرة المحفورة.
   الرسم نفسه صور جاهزة في data/art بثلاث درجات من التكبير والأسماء تُكتب عليه هنا من people.js فيكفي تصحيح الاسم هناك.
   فوق الأرض بلون الموقع وتحتها بلونه الثاني حيث الجذور ويمتد اللونان إلى أطراف الشاشة بلا إطار.
   بيت الطين صورة مستقلة تقف على الأفق عند الطرف الأيمن مهما كان عرض الشاشة.
   عند الاختيار يصير الرسم خطوطًا خافتة ويضيء الاسم وخط نسبه من ورقته إلى الجذع ثم إلى الجذور.
   وحتى تبقى الحركة سلسة: لليل نسخة جاهزة من كل صورة، وما دام التكبير ثابتًا تُزاح اللوحة كما هي ولا يُرسم إلا ما ظهر من أطرافها، والقطع الجديدة تُركّب حين تهدأ الحركة.
   وفي الجوال تُسلّم القطع إلى رقاقة الرسوم فتحركها هي: tree-glass.js، ومن لا رقاقة له يُرسم له كما في الكمبيوتر.
   ومن أُضيف بعد الرسم أو حُذف منه أو صُحح اسمه يُختار مكانه ومكان من حوله في tree-grow.js، ويُنقش ما تغيّر على القطع نفسها في tree-ink.js.
   لا يعرف شيئًا عن الصفحة: يأخذ لوحة canvas والأسماء ويخبر من يستخدمه بالضغطات. وتحريك الشجرة بالإصبع والفأرة في tree-move.js */
(function () {
  "use strict";
  const { setTimeout, requestAnimationFrame } = window.FzGo ? window.FzGo.of("tree.html") : window; /* يكمل الرسم بمؤقتات صفحته ولو تُركت وهو يُركّب (app-go.js) */

  const A = window.FZ_ART, [W, H] = A.size, AREA = A.area, GROUND = A.ground, FONT = '"XB Shafigh"';
  const DARK = document.documentElement.dataset.theme === "dark";
  /* الألوان من متغيرات الأنماط: لون الكتابة ولون الصفحة، ثم لكل جزء من الرسم فاتحه وغامقه */
  const css = getComputedStyle(document.documentElement), tone = (name, or) => { const v = css.getPropertyValue(name).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : or; };
  const INK = DARK ? "#2B2724" : tone("--fz-ink", "#2B2724"), PAPER = DARK ? "#EEEDE8" : tone("--fz-paper", "#EEEDE8"), DEEP = DARK ? INK : tone("--fz-deep", INK); /* DEEP لما تحت الأرض وما بين الأوراق ولليل كله */
  const part = (name, dark = INK) => [tone("--tree-" + name, PAPER), tone("--tree-" + name + "-dark", dark)];
  const TONES = { sky: part("sky"), sand: part("sand"), wood: part("wood"), leaf: part("leaf", DEEP), girl: part("girl", DEEP), ribbon: part("ribbon"), root: part("root", DEEP), house: part("house") };
  const DIM = 0.26; /* قوة الخطوط حين ينطفئ الرسم */
  const NIGHT_MS = 250, LIT_MS = 260, STEP_MS = 45; /* مدة الإطفاء ومدة إضاءة الاسم والفرق بين جيل وجيل */

  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const grey = (c) => { const [r, g, b] = rgb(c), v = Math.round(0.3 * r + 0.59 * g + 0.11 * b); return `rgb(${v},${v},${v})`; };
  const dusk = (force) => `rgb(${rgb(tone("--tree-night", PAPER)).map((v) => Math.round(v * force))})`; /* لون الخطوط حين ينطفئ الرسم */
  const spread = ([light, dark]) => { const a = rgb(light), b = rgb(dark); return `rgb(${a.map((v, i) => Math.max(0, v - b[i]))})`; }; /* الفرق بين الفاتح والغامق */
  const GOLD = tone("--fz-gold", PAPER); /* المختار نفسه بالذهبي */
  const less = matchMedia("(prefers-reduced-motion:reduce)"), still = () => less.matches;
  const blank = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  /* من رقائق الرسم ما يخطئ في مزج لوحة بلوحة فتخرج ألوان الشجرة مثلثات: يُجرّب المزج مرة، ومن أخطأت رقاقته رُسمت لوحاته كلها بالمعالج */
  const CPU = { willReadFrequently: true };
  let how;
  const chip = () => {
    if (how !== undefined) return how || undefined;
    const S = 300, a = blank(S, S), b = blank(S, S), g = a.getContext("2d"), q = b.getContext("2d"), r = blank(1, 1).getContext("2d", CPU);
    g.fillStyle = q.fillStyle = "white"; g.fillRect(0, 0, S, S); q.fillRect(0, 0, S, S); q.fillStyle = "black"; q.fillRect(S / 3, S / 3, S / 3, S / 3);
    g.globalCompositeOperation = "multiply"; g.drawImage(b, 0, 0); r.drawImage(a, S / 2, S / 2, 1, 1, 0, 0, 1, 1);
    how = r.getImageData(0, 0, 1, 1).data[0] > 100 ? CPU : null; return how || undefined;
  };
  const canvas = (w, h) => { const c = blank(w, h); if (chip()) c.getContext("2d", CPU); return c; };
  const put = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const touch = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const ease = (k) => (k >= 1 ? 1 : (1 - (1 + 6.6 * k) * Math.exp(-6.6 * k)) / 0.98966); /* تبدأ من السكون وتنتهي إليه كحركات النظام في الجوال */

  /* ---------- الأشكال ---------- */
  function spanOf(pts, r = 0) {
    const b = [1e9, 1e9, -1e9, -1e9];
    for (const p of pts) { const q = r || p[2] || 0; b[0] = Math.min(b[0], p[0] - q); b[1] = Math.min(b[1], p[1] - q); b[2] = Math.max(b[2], p[0] + q); b[3] = Math.max(b[3], p[1] + q); }
    return b;
  }
  /* حد ورقة أو لافتة في مكانها */
  function outline(shape, m) {
    const s = A.shapes[shape], pts = [], path = new Path2D();
    for (let i = 0; i < s.length; i += 2) pts.push(put(m, s[i], s[i + 1]));
    pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    return { s: shape, path, pts, box: spanOf(pts) };
  }
  const points = (flat) => { const P = []; for (let i = 0; i < flat.length; i += 3) P.push([flat[i], flat[i + 1], flat[i + 2]]); return P; };
  /* أول الغصن إلى نسبة upto من طوله */
  function cut(P, upto) {
    if (upto >= 1) return P;
    let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    let left = L * upto; const out = [P[0]];
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l >= left) { const t = l ? left / l : 0; out.push(a.map((v, k) => v + (b[k] - v) * t)); break; }
      out.push(b); left -= l;
    }
    return out;
  }
  function limbPath(P, more = 1.6) {
    const path = new Path2D(), T = Math.PI * 2;
    P.forEach((b, i) => {
      const br = b[2] + more;
      path.moveTo(b[0] + br, b[1]); path.arc(b[0], b[1], br, 0, T, true);
      if (!i) return;
      const a = P[i - 1], ar = a[2] + more, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      if (!l) return;
      const nx = -dy / l, ny = dx / l;
      path.moveTo(a[0] + nx * ar, a[1] + ny * ar); path.lineTo(b[0] + nx * br, b[1] + ny * br); path.lineTo(b[0] - nx * br, b[1] - ny * br); path.lineTo(a[0] - nx * ar, a[1] - ny * ar); path.closePath();
    });
    return path;
  }
  function reachOf(P, x, y) { /* بُعد النقطة عن سطح الغصن */
    let d = 1e9;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l));
      d = Math.min(d, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) - (a[2] + (b[2] - a[2]) * t));
    }
    return d;
  }

  /* ---------- الكتابة ---------- */
  const pen = blank(1, 1).getContext("2d"), sizes = new Map();
  function measure(t) {
    if (!sizes.has(t)) { pen.font = `700 100px ${FONT}`; const m = pen.measureText(t); sizes.set(t, { w: m.width / 100, a: m.actualBoundingBoxAscent / 100, d: m.actualBoundingBoxDescent / 100 }); }
    return sizes.get(t);
  }
  /* halo: هالة بلون الخلفية تفصل الاسم عما تحته */
  function word(g, text, x, y, a, fs, col, halo, edge) {
    const m = measure(text), dy = ((m.a - m.d) / 2) * fs;
    g.save(); g.translate(x, y); if (a) g.rotate(a);
    g.font = `700 ${fs}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.direction = "rtl";
    if (halo) { g.lineJoin = "round"; g.strokeStyle = halo; g.lineWidth = edge; g.strokeText(text, 0, dy); }
    g.fillStyle = col; g.fillText(text, 0, dy);
    g.restore();
  }
  /* اسم اللافتة يتبع انحناءها: يُكتب مستويًا ثم يُنقل شريحة بعد شريحة */
  function banner(g, s, x0, y0, r) {
    const m = measure(r.text), h = Math.ceil((m.a + m.d) * r.fs * s) + 8, w = Math.ceil((m.w * r.fs * s + 8) / 2) * 2, flat = canvas(w, h), f = flat.getContext("2d");
    word(f, r.text, w / 2, h / 2, 0, r.fs * s, INK);
    const L = r.l, X = Math.round((r.x - x0) * s - w / 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0, k = 0; i < w; i += 2) {
      const wx = x0 + (X + i + 1) / s;
      while (k < L.length - 4 && L[k + 2] < wx) k += 2;
      const t = (wx - L[k]) / (L[k + 2] - L[k] || 1), y = L[k + 1] + (L[k + 3] - L[k + 1]) * t;
      g.drawImage(flat, i, 0, 2, h, X + i, (y - y0) * s - h / 2, 2, h);
    }
  }

  /* حد الأرض: ما فوقه سماء ورمل وما تحته تربة وجذور */
  const FAR = 1e5, earth = new Path2D();
  earth.moveTo(-FAR, FAR); earth.lineTo(-FAR, GROUND);
  A.soil.forEach((d, i) => earth.lineTo(AREA[0] + i * 16, GROUND + d));
  earth.lineTo(FAR, GROUND); earth.lineTo(FAR, FAR); earth.closePath();
  /* ما بين الأوراق غامق كما رُسم: صفوف مدببة الأطراف، يُعرف بها ما هو غامق أصلًا حين ينطفئ الرسم. الرقمان نفسهما في tree-studio/tree/art/shade.mjs */
  const ROW = 3, tip = (r) => 14 + ((r * 7) % 19);
  function dome(rows) {
    const path = new Path2D();
    rows.forEach((row, r) => {
      const y = (r + 0.5) * ROW, h = ROW / 2 + 0.2;
      for (let j = 0; j < row.length; j += 2) {
        const a = row[j], b = row[j + 1], t = Math.min(tip(r), (b - a) / 2), v = (h * t) / tip(r);
        path.moveTo(a, y); path.lineTo(a + t, y - v); path.lineTo(b - t, y - v); path.lineTo(b, y); path.lineTo(b - t, y + v); path.lineTo(a + t, y + v); path.closePath();
      }
    });
    return path;
  }
  const shaded = (rows) => ([x, y]) => { const r = Math.floor(y / ROW), row = rows[r] || [], t = tip(r); for (let j = 0; j < row.length; j += 2) if (x >= row[j] + t && x < row[j + 1] - t) return true; return false; };

  /* ارتفاع خط الأفق عند أي موضع */
  const skyline = (x) => { const u = Math.max(0, Math.min(A.sky.length - 1.001, (x - AREA[0]) / 32)), i = Math.floor(u); return A.sky[i] + (A.sky[i + 1] - A.sky[i]) * (u - i); };

  /* رسم المنظر يخفت عند طرفيه، فيُقطع قبل ذلك ثم يُعاد معكوسًا ثم كما هو وهكذا. الرقمان في كل جهة: ما يُعاد منه، من غير الشجرة */
  const AGAIN = { left: [-3480, 0], right: [3100, 6750] };

  const dunes = new Path2D(); /* الرمال من الأفق إلى حد الأرض */
  dunes.moveTo(AREA[0], GROUND + 40); A.sky.forEach((y, i) => dunes.lineTo(AREA[0] + i * 32, y)); dunes.lineTo(AREA[2], GROUND + 40); dunes.closePath();

  /* ---------- اللوحة: قطع الصور ومعها الأسماء ---------- */
  const TILE = 1024, EDGE = 4, SCALE = [0.5, 1, 2], TILES = { 1: new Set(A.tiles[1].split(" ")), 2: new Set(A.tiles[2].split(" ")) }, arriving = new Map();
  window.FZ_TILE = (key, data) => { const a = arriving.get(key); if (a) a.ok("data:image/webp;base64," + data); };
  /* نَفَس بين دفعات العمل حتى لا تتوقف الصفحة، بطريقين أيهما سبق: قد يؤخر المتصفح setTimeout ثانية كاملة إذا حسب الصفحة غير ظاهرة فتتأخر الشجرة دقائق */
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), bell = new MessageChannel(), turns = [];
  bell.port1.onmessage = () => turns.shift()();
  const breath = () => new Promise((ok) => { setTimeout(ok); turns.push(ok); bell.port2.postMessage(0); });
  const beat = () => Promise.race([new Promise((ok) => requestAnimationFrame(() => { turns.push(ok); bell.port2.postMessage(0); })), wait(100)]); /* بعد أن تُرسم اللحظة التالية */
  /* ما انقطع من الشبكة أو تعثر رسمه يُعاد حتى أربع مرات، فلا تبقى الشجرة ناقصة إلى أن تُفتح الصفحة من جديد */
  const insist = async (work) => { for (let n = 1; ; n++) try { return await work(); } catch (e) { if (n > 3) throw e; await wait(600 * n * n); } };
  /* صورة تُرسم بلا أن تتوقف الصفحة: createImageBitmap يفكها بعيدًا عنها، وفي سفاري يكفي decode */
  const APPLE = /^Apple/.test(navigator.vendor);
  async function picture(src) {
    if (!APPLE && window.createImageBitmap && (src.size || src.startsWith("data:"))) {
      const file = () => { const [head, text] = src.split(","), slowly = () => { const raw = atob(text), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i); return b; }, bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(text) : slowly(); return new Blob([bytes], { type: head.slice(5, head.indexOf(";")) }); };
      const b = await createImageBitmap(src.size ? src : file()); b.naturalWidth = b.width; b.naturalHeight = b.height; return b;
    }
    const i = new Image(), url = src.size ? URL.createObjectURL(src) : src; i.src = url; await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error("صورة لا تُقرأ")); });
    await Promise.race([i.decode().catch(() => {}), wait(3000)]); if (url !== src) URL.revokeObjectURL(url); return i; /* إن لم يُجب decode رُسمت الصورة بلا انتظاره */
  }
  /* الصورة ونصفها وربعها وهكذا حتى تبقى الخطوط ناعمة عند التصغير */
  function halves(first, n) {
    const list = [first];
    for (let i = 1; i < n; i++) { const a = list[i - 1], c = canvas(a.width / 2, a.height / 2), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(a, 0, 0, c.width, c.height); list.push(c); }
    return list;
  }
  /* بيت الطين مخزن بلوني الهوية فيُنقل إلى لوني جزئه */
  function dye(img, [light, dark]) {
    const c = canvas(img.naturalWidth, img.naturalHeight), g = c.getContext("2d", { willReadFrequently: true }), a = rgb(light), b = rgb(dark);
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), v = d.data;
    for (let i = 0; i < v.length; i += 4) { const t = (v[i] - 43) / 195; for (let k = 0; k < 3; k++) v[i + k] = b[k] + (a[k] - b[k]) * t; }
    g.putImageData(d, 0, 0);
    return c;
  }
  /* القطع ملفات js حتى تعمل بفتح الملف مباشرة من الجهاز كما تعمل من موقع منشور */
  const early = new Map();
  function bring(key) {
    const has = early.get(key); if (early.delete(key)) return has;
    let a = arriving.get(key); /* من طلبا قطعة واحدة معًا يشتركان في ملفها، ولكل منهما صورته */
    if (!a) {
      arriving.set(key, (a = {}));
      a.raw = new Promise((ok, no) => {
        const s = document.createElement("script"); a.ok = ok;
        s.src = "data/art/" + key + ".js?v=27208c155f"; s.onload = s.onerror = () => { s.remove(); arriving.delete(key); no(new Error("تعذر تحميل " + key)); }; /* لا أثر له إن وصلت القطعة، وإلا فلم يصل شيء أو وصل غيرها كصفحة دخول شبكة عامة */
        document.head.append(s);
      });
    }
    return a.raw.then(picture);
  }
  /* صورة يؤخذ منها كثيرًا وهي مطوية: في سفاري تُحفظ مفكوكة على لوحة، وإلا فُكت مع كل ورقة */
  const sheet = async (key) => { const i = await insist(() => bring(key)); if (!APPLE) return i; const c = blank(i.naturalWidth, i.naturalHeight); c.getContext("2d", CPU).drawImage(i, 0, 0); return c; };
  /* الشجرة بمن أُضيف إليها تبقى في الجهاز: أماكنهم وما نُقش من صورها، فتُفتح في المرة التالية كما تُفتح بلا إضافات. ومن لا يسمح جهازه بالحفظ يُعمل له كل مرة، ومن لم يُجب حفظه لا يُنتظر */
  const SHELF = "fz-tree", shelf = {
    async get(key) { try { const r = this.mute ? null : await Promise.race([caches.open(SHELF).then((c) => c.match("/" + key)), wait(2500).then(() => this)]); if (r !== this) return r || null; this.mute = true; } catch (e) { /* مقفل */ } return null; },
    async put(key, body) { try { await (await caches.open(SHELF)).put("/" + key, new Response(body)); } catch (e) { /* ممتلئ أو مقفل */ } },
    /* يُرمى كل ما ليس لهذا النقش، وبلا نقش يُرمى كله */
    async only(print) { try { localStorage.removeItem("fz-places"); if (!print) { await caches.delete(SHELF); return; } const c = await caches.open(SHELF); for (const r of await c.keys()) if (!/\/tree$/.test(r.url) && !r.url.endsWith("-" + print)) await c.delete(r); } catch (e) { /* لا شيء محفوظ */ } },
  };
  const all = (work) => { let q; do q = work.next(); while (!q.done); return q.value; };

  class Board {
    /* glass: رقاقة الرسوم إن وُجدت فتُحفظ القطع عليها بدل لوحات canvas (tree-glass.js) */
    constructor(people, glass) {
      this.views = new Set(); this.glass = glass || null; this.ground = GROUND; this.tile = TILE;
      this.max = Math.min(screen.width, screen.height) < 700 ? 18 : 34; this.dark = 12; this.need = 0; /* أكثر ما يُحفظ من القطع، ومن نسخ الليل */
      this.toll = 99; /* كم يأخذ نقل قطعة إلى الرقاقة من هذا الجهاز بالملّي ثانية، ويُقاس من أول قطعة */
      this.near = [0.62, 1.25]; /* إلى أي تكبير تكفي كل درجة من الصور */
      this.people = people; this.desks = []; this.paper = {}; this.away = null; /* paper: صور الورق التي يُنقش منها ما تغيّر */
      this.known = new Promise((ok) => { this.know = ok; }); /* عُرف ما يُرسم أول مرة: ما كان في الزيارة السابقة، أو الشجرة كما رُسمت */
      all(this.plant(A)); this.grown = this.grow().catch(() => {}).then(() => this.know()); /* تعذّر البحث أو النقش: يبقى الرسم كما هو */
      this.fetch();
    }
    /* الصور من أولها: الشجرة في الوسط أولًا، وامتداد المنظر يمينًا ويسارًا حين يظهر على الشاشة */
    fetch() {
      const G = this.glass; this.tiles = new Map(); this.want = new Set(); this.queue = []; this.busy = this.clock = this.last = 0; this.sought = null; this.line = Promise.resolve();
      this.stamp = 0; this.news = []; /* يزيد كلما وصلت صورة، وآخر ما وصل */
      this.base = A.base.map(([key, x, y, w, h]) => ({ key, x, y, w, h, s: SCALE[0], box: [x, y, x + w, y + h], small: null, pic: null, done: null, ink: null })); this.begun = false;
      this.house = this.asleep = null;
      const house = async () => { const c = dye(await bring("house"), TONES.house); if (G !== this.glass) return; this.house = G ? G.take(c, true) : halves(c, 5); if (G) c.width = 0; this.tell(); };
      this.front = this.wide([0, 0, W, H]); this.ready = Promise.all([this.front, insist(house).catch(() => {})]);
    }
    /* نسخة ترسم بلوحات canvas، لصورة تُحفظ أو تُرسل: ما على الرقاقة لا يُنقل إلى الصور. ولا يدخلها من يُضاف وهي تُرسم، وتُرمى لوحاتها بعد الرسم */
    fixed() { return Object.assign(Object.create(Board.prototype), this, { glass: null, views: new Set(), near: [0.62, 1.25] }); }
    copy() { const b = this.fixed(); b.fetch(); return b; }
    close() { for (const c of [...this.base.flatMap((p) => p.small || []), ...[...this.tiles.values()].map((t) => t.c), ...(this.house || [])]) if (c) c.width = 0; }
    /* box: وصلت قطعة تغطيه، فلا يُعاد من الرسم غيره، ولا يُعاد شيء إن لم تكن ظاهرة */
    /* من تركوا صفحاتهم كلهم لا يُعمل لهم في الشجرة شيء حتى يرجع أحدهم */
    stir() { const gone = [...this.views].every((v) => v.away); if (gone === !!this.away) return; if (gone) { let ok; this.away = new Promise((f) => { ok = f; }); this.away.end = ok; } else { this.away.end(); this.away = null; } }

    /* ---------- من أُضيف بعد الرسم ---------- */
    /* هل تتحرك الشجرة تحت الإصبع أو تنمو */
    lively() { return [...this.views].some((v) => v.moving || v.rising); }
    /* مولّد يعمل على دفعات بينها نَفَس، فلا تتوقف الصفحة ولا تتعثر الحركة. say: ما يقف عنده يُعرض عليها */
    async parts(work, say) {
      for (let t = performance.now(), q = work.next(); ; q = work.next(say && q.value ? await say(q.value) : undefined)) {
        const spent = performance.now() - t; if (q.done) return q.value; if (spent < 5 || (spent < 10 && !this.lively())) continue;
        await this.pause(t); t = performance.now();
      }
    }
    /* من ليس في الرسم من أبناء وبنات، ومن حُذف، ومن صُحح اسمه: تُختار الأماكن ثم يُنقش ما تغيّر. وإن طال البحث ظهر من عُرف مكانه ثم من بعده.
       ومن زار من قبل تُفتح له الشجرة كما تركها ثم يدخلها من أُضيف بعد ذلك. mark بصمة الرسم وطريقة العمل وهل تُفتح له الشجرة بالبنات، فلا يُعرض على غيره ما حُفظ لمن تُفتح له بهن، و who بصمة الأسماء: إن لم تتغيرا فلا عمل */
    async grow() {
      const G = window.FzTreeGrow, people = this.people; if (![...people.values()].some((p) => p.name) || !G.needs(A, people)) { shelf.only(); return; } /* وبلا أسماء تبقى كما رُسمت */
      const box = await shelf.get("tree"), left = box && (await box.json().catch(() => null)); if (!left) { this.know(); await this.front; }
      await this.stock("leaves"); const K = window.FZ_LEAVES, list = [...people.values()], mark = [G.mark(A, K), window.FzTreeInk.mark(), +list.some((p) => p.girl)].join("-"), who = G.sign(JSON.stringify(list.map((p) => [p.id, p.f, p.name]))), last = left && left.mark === mark ? left : {};
      const print = (art) => G.sign(JSON.stringify([mark, art.leaf, art.limb, art.rib, art.fill])), was = Object.assign({}, A, last.art);
      if (last.art && was.print === print(was) && (await this.join(was).then(() => true, () => false)) && last.who === who) return; this.know(); await this.front;
      const girls = Object.fromEntries(list.filter((p) => p.girl).map((p) => [p.id, G.sign(p.name)])), save = (kept, who, art) => shelf.put("tree", JSON.stringify({ mark, who, kept, art })); let from = performance.now(), gap = 2500;
      const { art, kept } = await this.parts(G(A, K, people, last.kept), async (now) => {
        if (now === true) return performance.now() - from > gap;
        save(now.kept, last.who, last.art); await this.join(Object.assign(now.art, { girls })); from = performance.now(); gap *= 2;
      });
      await this.join(Object.assign(art, { girls, print: print(art) }));
      save(kept, who, Object.fromEntries(Object.entries(art).filter(([k, v]) => A[k] !== v))).then(() => shelf.only(art.print));
    }
    /* صور الورق تُجلب حين تلزم: النقش الدقيق للقطع الكبيرة وحدها، واللافتات إن أُزيح منها شيء. وإن لم يصل الدقيق نُقشت بغيره ولا يُحفظ، ولا يُطلب من جديد قبل دقيقة */
    stock(name) { const P = this.paper, on = P.on || (P.on = {}); return on[name] || (on[name] = sheet(name === "big" ? "leaves-2" : name).then((i) => { P[name] = i; }).catch((e) => { if (name !== "big") { on[name] = null; throw e; } setTimeout(() => { on.big = null; }, 60000); })); }
    /* الرسم الجديد مكان القديم. ما لم يُركّب بعدُ يُركّب به من أوله، وما على الشاشة تُجهز صوره من خلفه ثم تحل محله مرة واحدة ويذوب فيها */
    async join(art) {
      const Ink = window.FzTreeInk; if (!art.grew) Object.assign(art, await this.parts(Ink.crown(art))); const ink = Object.assign(await this.parts(Ink(art, this.paper)), { print: art.print }), next = Object.create(this), made = new Map(); /* made: ما جُهز من الصور */
      await this.parts(next.plant(art, ink));
      const pieces = () => [...this.base, ...this.tiles.values()].filter((p) => p.pic || p.small || p.c), views = () => [...this.views], fresh = (p) => p.ink === ink || made.has(p) || !(ink.in(p.box) || (p.ink && p.ink.in(p.box)));
      const old = (p) => !fresh(p) && (p.w || views().some((v) => v.seen && touch(v.seen, p.box))); /* w للصور الثلاث. وما لا يُرى من القطع يُنسى ويُطلب حين يُحتاج إليه */
      const again = async (p) => {
        const img = await insist(() => next.image(p)), G = this.glass, done = async () => { const c = await next.compose(img, p); if (img.close) img.close(); return c; }; if (!G) { const c = await done(); return p.w ? halves(c, 3) : c; }
        return this.one(async () => { const c = await done(), pic = await this.hand(() => G.take(c, !!p.w)); await next.veil(pic, p.s, p.x, p.y); return pic; });
      };
      const swap = async () => {
        if (this.begun && pieces().some(old)) return false; if (this.begun) for (const v of this.views) v.melt();
        Object.assign(this, next);
        for (const p of pieces()) {
          const what = p.small ? "small" : p.c ? "c" : "pic", pic = made.get(p); if (!pic && !fresh(p)) { this.tiles.delete(p.key); this.bin(p.dark); this.bin(p[what]); continue; }
          if (pic) { this.bin(p.dark); this.bin(p[what]); p.dark = null; p[what] = pic; made.delete(p); } p.ink = ink;
        }
        this.shown(); return true;
      };
      try {
        do {
          while (this.begun) { await Promise.all(this.base.map((p) => p.done)); const p = pieces().find(old); if (!p) break; made.set(p, await again(p)); }
          for (let n = 0; this.begun && n < 99 && this.lively(); n++) await wait(40);
        } while (!(await (this.glass ? this.one(swap) : swap())));
      } finally { made.forEach((x) => this.bin(x)); }
    }
    /* تغيّرت الأماكن: يُرسم ما ظهر من جديد ويُضاء المختار في مكانه */
    shown() { this.sought = null; this.tell(); for (const v of this.views) v.joined(); }
    bin(x) { if (x && x.t) { if (this.glass) this.glass.drop(x); } else for (const c of [x].flat()) if (c) c.width = 0; }
    /* تعذّر النقش كجهاز امتلأت ذاكرته: تبقى الشجرة كما رُسمت */
    plain() { all(this.plant(A)); for (const [key, t] of this.tiles) if (t.ink) { this.tiles.delete(key); this.bin(t.dark); this.bin(t.c || t.pic); } this.shown(); }
    /* لمن يحفظ صورة أو ملفًا: بعد أن يكتمل من أُضيف، ولا يطول انتظاره */
    settled() { return Promise.race([this.grown, wait(8000)]); }

    tell(box) { this.news.push({ stamp: ++this.stamp, box }); if (this.news.length > 60) this.news.shift(); for (const v of this.views) if (!box || !v.seen || touch(v.seen, box)) v.draw(); }

    /* يحمّل من الصور الثلاث ما يلامس المستطيل */
    wide(b) {
      const soon = Promise.race([this.known, wait(1000)]);
      return Promise.all(this.base.filter((p) => touch(p.box, b) && (p.key === "0" || b[0] < 0 || b[2] > W)).map((p) => p.done || (p.done = insist(async () => {
        await soon; const img = await this.image(p), G = this.glass; this.begun = true; if (!G) { p.small = halves(await this.whole(img, p), 3); this.tell(); return; }
        await this.one(async () => {
          const c = await this.whole(img, p), pic = G.take(c, true);
          if (p.key === "0" && !G.same(pic, c, [[768, 420], [420, 640], [768, 1900]])) { for (const v of this.views) v.flat(); return; } /* أخطأت الرقاقة: الرسم المعتاد */
          p.pic = pic; this.tell(); await this.pause(); await this.veil(pic, p.s, p.x, p.y); /* تُرى الشجرة أولًا ثم يُجهز ليلها، ومن فتح رابط اسم رآها تنطفئ حوله */
          if (p.key === "0") for (const v of this.views) if (v.sel) { v.nightFrom = 0; v.nightAt = performance.now(); } this.tell();
        });
      }).catch(() => { p.done = null; }))));
    }
    /* على الرقاقة تُركّب القطع واحدة بعد أخرى بلوحتي عمل لا تتغيران، ودفعة صغيرة في كل لحظة فلا تتعثر الحركة. ومن كان جهازه أبطأ زيد له ما بين الدفعات */
    one(job) { const p = this.line.then(job); this.line = p.catch(() => {}); return p; }
    desk(n, w, h) { const c = this.desks[n] || (this.desks[n] = canvas(w, h)), g = c.getContext("2d"); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; return c; }
    async pause(from = this.since) {
      const cost = performance.now() - from;
      if (this.lively()) { await beat(); if (cost > 7) await wait(cost * 5); } else await breath();
      if (this.away) await this.away; this.since = performance.now();
    }
    /* ما يُنقل إلى الرقاقة لا يُقسم على اللحظات: إن كان يأخذ من هذا الجهاز وقتًا يُرى في الحركة فبعد أن تقف الإصبع */
    async hand(work) { for (let n = 0; this.toll > 5 && n < 50 && this.lively(); n++) await wait(40); return work(); }
    /* ليل القطعة: قناع يقول ما هو غامق أصلًا */
    async veil(pic, s, x0, y0) { if (pic.veiled) return; const m = this.desk(1, pic.w, pic.h), g = m.getContext("2d"); g.clearRect(0, 0, pic.w, pic.h); g.fillStyle = PAPER; this.mask(g, s, -x0 * s, -y0 * s, pic.w, pic.h); await this.pause(); await this.hand(() => { if (this.glass && !pic.gone) this.glass.veil(pic, m); }); await this.pause(); }
    /* في النهار تظهر القطع أولًا، وليلها يُجهز بعدها ما لم يُختر اسم */
    dusk() { if (!this.glass) return; for (const [, t] of this.tiles) if (t.pic && !t.pic.veiled && !t.waits) { t.waits = true; this.one(async () => { t.waits = false; if (!t.pic || t.pic.gone || !this.glass) return; this.since = performance.now(); await this.veil(t.pic, t.s, t.x, t.y); if (this.lamp()) this.tell(t.box); }).catch(() => {}); } }
    lamp() { return [...this.views].some((v) => v.sel); }

    /* من صاحب الورقة: البنت رقمها ترتيبها عند أبيها فيتغيّر إن حُذفت أختها، فورقتها لاسمها كما كان لمّا رُسمت. girls بصمات الأسماء يومئذ */
    whose(id, girls) {
      const p = this.people.get(id); if (typeof id === "number") return p; const f = parseInt(id.slice(1), 10), hers = (q) => window.FzTreeGrow.sign(q.name) === girls[id];
      return p && hers(p) ? p : [...this.people.values()].find((q) => q.girl && q.f === f && hers(q));
    }
    /* مكان كل شخص وحجم اسمه: الابن أصغر من الأب والأب أصغر من الجد وهكذا كما رُسمت أوراقهم. art أرقام الرسم، و ink نقش ما تغيّر عنه إن وُجد */
    *plant(art, ink = null) {
      const people = this.people, limbs = new Map(), inside = shaded(art.crown), out = [], girls = art.girls || {}; let n = 0;
      Object.assign(this, { art, ink, items: new Map(), roots: [], crown: dome(art.crown), blank: new Set(), added: (art.late || []).map((id) => this.whose(id, girls)).filter(Boolean).map(({ id, girl }) => ({ id, girl })) }); yield;
      this.order = []; /* الأوراق واللافتات بترتيب رسمها حتى نعرف أيها فوق الآخر */
      this.fill = art.fill.map(([s, ...m]) => outline(s, m));
      this.trunk = points(A.trunk); this.foot = outline(A.foot[0], A.foot.slice(1)); this.root = points(A.root); this.wood = [{ path: limbPath(this.trunk, 2), box: spanOf(this.trunk) }, this.foot];
      /* وما خرج من الأغصان والأوراق عن التاج ينطفئ معه لا مع السماء */
      const bark = (P) => { const box = spanOf(P); this.wood.push({ path: limbPath(P, 1), box }); if (!P.every(inside)) out.push({ path: limbPath(P, 0), box }); return P; };
      for (const id in art.limb) { const [on, at, axis, ...P] = art.limb[id]; limbs.set(id, { on, at, axis, P: bark(points(P)) }); if (!(++n % 24)) yield; } const limb = (id) => limbs.get(String(id)) || null;
      for (const [id, s, a, b, c, d, e, f, x, y, turn, fs, w] of art.leaf) {
        const o = outline(s, [a, b, c, d, e, f]), p = this.whose(id, girls);
        this.order.push({ id: p ? p.id : 0, o, girl: typeof id === "string" }); if (!(++n % 24)) yield;
        if (!p) continue;
        const m = measure(p.name), same = Math.abs(m.w * fs - w) < w * 0.03;
        this.items.set(p.id, { id: p.id, gen: p.gen, girl: p.girl, t: p.name, o, x, y, a: (turn * Math.PI) / 180, fs: same ? fs : Math.min(fs * 1.1, (w * 1.05) / m.w), limb: limb(id), stem: A.stem[id] ? bark(points(A.stem[id])) : null });
      }
      for (const r of art.rib) {
        const root = typeof r.k === "string", p = root ? null : people.get(r.k), o = outline(r.s, r.m);
        if (!root && !p) { this.order.push({ id: 0, o, rib: true }); continue; }
        const text = root ? r.t : p.name; /* الاسم وحده، والشجرة تقول من أبوه */
        const m = measure(text), n = r.l.length, x = (r.l[0] + r.l[n - 2]) / 2, long = r.l[n - 2] - r.l[0], k = n >> 2 << 1;
        const it = { id: root ? r.k : p.id, gen: p ? p.gen : 0, t: text, text, o, l: r.l, x, y: r.l[k + 1], a: 0, fs: Math.min((r.h * 0.9) / (m.a + m.d), r.h * 0.72, (long * 0.92) / m.w), banner: true, limb: p ? limb(p.id) : null, stem: null };
        this.order.push({ id: it.id, o, rib: true });
        if (root) this.roots.push(it); else this.items.set(p.id, it);
      }
      /* الجذر الكبير مقسوم عند لافتاته حتى تضيء واحدة بعد أخرى */
      let from = 0;
      for (const it of this.roots) {
        let best = from, bd = 1e9;
        for (let i = from; i < this.root.length; i++) { const q = Math.hypot(this.root[i][0] - it.x, this.root[i][1] - it.y); if (q < bd) { bd = q; best = i; } }
        it.way = this.root.slice(from, best + 1); from = best;
      }
      this.solid = [...this.fill, this.foot, ...this.order.map((i) => i.o).filter((o) => o.box[1] < GROUND && !o.pts.every(inside)), { path: limbPath(this.trunk, 0), box: spanOf(this.trunk) }, ...out];
      /* قطع لم تُخزن لأنها سماء خالية ثم بلغتها الشجرة */
      if (ink) for (const l of [1, 2]) for (const d of ink.dirty) for (let k = TILE / SCALE[l], y = Math.max(0, Math.floor(d[1] / k)); y * k < d[3] && (y + 1) * k <= 2048; y++) for (let x = Math.floor((d[0] - AREA[0]) / k); x * k + AREA[0] < d[2]; x++) if (!TILES[l].has(x + "-" + y)) this.blank.add(l + "-" + x + "-" + y);
    }
    /* صورة القطعة: كما نُقشت في زيارة سابقة إن بقيت، وإلا فكما رُسمت أول مرة، وما كان سماء خالية فبيضاء */
    async image(p) {
      const ink = this.ink, had = ink && ink.print && ink.in(p.box) && (await shelf.get(p.key + "-" + ink.print)); if (had) try { const i = await picture(await had.blob()); early.delete(p.key); return Object.assign(i, { ink }); } catch (e) { /* تلفت: تُنقش من جديد */ }
      if (!this.blank.has(p.key)) return bring(p.key); const n = TILE + 2 * EDGE, c = blank(n, n), g = c.getContext("2d"); g.fillStyle = "white"; g.fillRect(0, 0, n, n); return Object.assign(c, { naturalWidth: n, naturalHeight: n });
    }

    /* قطعة من أولها إلى آخرها. وإن تغيّرت الشجرة وهي تُركّب رُكّبت من جديد */
    async whole(img, p) {
      for (;;) {
        const ink = (p.ink = this.ink); if (img.ink && img.ink !== ink) img = await this.image(p); const c = await this.compose(img, p).catch((e) => { if (ink && p.w && ink === this.ink) this.plain(); throw e; });
        if (ink === this.ink) { if (img.close) img.close(); return c; } if (!this.glass) c.width = 0;
      }
    }
    /* القطعة صورة يُنقش عليها ما تغيّر ثم تأخذ ألوانها ثم الأسماء، وبلا أسماء إن كانت bare. تُركّب على دفعات بينها نَفَس حتى لا تتوقف الصفحة */
    async compose(img, { key, s, x: x0, y: y0 }, bare) {
      const G = this.glass, ink = this.ink, desk = (n) => (G ? this.desk(n, img.naturalWidth, img.naturalHeight) : canvas(img.naturalWidth, img.naturalHeight)); this.since = performance.now();
      const c = desk(0), g = c.getContext("2d"), box = [x0, y0, x0 + c.width / s, y0 + c.height / s];
      g.drawImage(img, 0, 0);
      if (ink && img.ink !== ink && ink.in(box)) {
        const fine = ink.wants(s); if (fine) await this.stock("big"); if (ink.ribbons) await this.stock("ribbons"); await this.parts(ink.draw(g, s, x0, y0, c.width, c.height)); g.globalCompositeOperation = "source-over";
        if (ink.print && !bare && (!fine || this.paper.big)) { c.toBlob((b) => { if (b) shelf.put(key + "-" + ink.print, b); }, "image/jpeg", 0.92); await this.pause(); }
      }
      /* الصور مخزنة بالأبيض والأسود وهنا يأخذ كل جزء فاتحه وغامقه */
      const wash = desk(1);
      for (const [mode, of] of [["multiply", spread], ["lighter", (t) => t[1]]]) { this.wash(wash.getContext("2d"), s, x0, y0, box, of); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = mode; g.drawImage(wash, 0, 0); if (G) await this.pause(); }
      if (!G) wash.width = 0; g.globalCompositeOperation = "source-over"; if (bare) return c;
      if (!G) await breath(); let t = performance.now(); const long = () => performance.now() - t > (G ? 4 : 6), rest = async () => { await (G ? this.pause() : breath()); t = performance.now(); };
      const world = () => g.setTransform(s, 0, 0, s, -x0 * s, -y0 * s), write = (it) => word(g, it.t, it.x, it.y, it.a, it.fs, INK);
      world();
      for (const it of this.items.values()) if (!it.banner && touch(it.o.box, box)) { write(it); if (long()) await rest(); }
      for (const it of [...this.items.values(), ...this.roots]) if (it.banner && touch(it.o.box, box)) { banner(g, s, x0, y0, it); if (long()) await rest(); }
      return c;
    }

    /* أجزاء الرسم مساحاتٍ مصمتة بترتيب ما فوق بعضها، ولون كل منها of(فاتحه وغامقه) */
    wash(g, s, x0, y0, box, of) {
      g.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
      const all = (list) => { for (const o of list) if (touch(o.box, box)) g.fill(o.path); };
      g.fillStyle = of(TONES.sky); g.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
      g.fillStyle = of(TONES.sand); g.fill(dunes);
      g.fillStyle = of(TONES.root); g.fill(earth);
      g.fillStyle = of(TONES.leaf); g.fill(this.crown);
      g.fillStyle = of(TONES.wood); all(this.wood);
      g.fillStyle = of(TONES.leaf); all(this.fill); for (const i of this.order) if (!i.rib && touch(i.o.box, box)) { g.fillStyle = of(i.girl ? TONES.girl : TONES.leaf); g.fill(i.o.path); }
      g.fillStyle = of(TONES.ribbon); all(this.order.filter((i) => i.rib).map((i) => i.o));
    }

    level(k) { return k <= this.near[0] ? 0 : k <= this.near[1] ? 1 : 2; }
    /* القطع التي تغطي المستطيل بهذه الدرجة. المساحات الخالية بلا قطع، وأطراف المنظر لا تُرسم بأدق من الدرجة الأولى */
    keys(lv, b) {
      const s = SCALE[lv], n = TILE / s, out = new Map();
      const add = (l, x, y) => { const at = x + "-" + y, key = l + "-" + at, has = TILES[l].has(at) || this.blank.has(key); if (has) out.set(key, { key, lv: l, x, y, s: SCALE[l] }); return has; };
      for (let y = Math.floor((Math.max(AREA[1], b[1]) - AREA[1]) / n); y * n + AREA[1] < Math.min(AREA[3], b[3]); y++)
        for (let x = Math.floor((Math.max(AREA[0], b[0]) - AREA[0]) / n); x * n + AREA[0] < Math.min(AREA[2], b[2]); x++) if (!add(lv, x, y) && lv === 2) add(1, x >> 1, y >> 1);
      return [...out.values()].sort((p, q) => p.lv - q.lv);
    }
    corner(t) { return [AREA[0] + (t.x * TILE) / t.s, AREA[1] + (t.y * TILE) / t.s]; }
    slot(t) { const [x, y] = this.corner(t).map((v) => v - EDGE / t.s), n = (TILE + 2 * EDGE) / t.s; return { key: t.key, s: t.s, x, y, box: [x, y, x + n, y + n] }; }
    /* ما تغيّر من الرسم بدقته كلها وبلا أسماء، لصورة تُحفظ أو ملف: قطعة بعد قطعة، ومعها ما تغيّر منها مستطيلاتٍ بوحدات الرسم تتجاوز كل منها طرف القطعة قليلًا فلا يُرى بين قطعتين خط */
    async patches(put) {
      const ink = this.ink; for (const t of ink ? this.keys(2, [0, 0, W, H]) : []) {
        const p = this.slot(t), [x, y] = this.corner(t), n = TILE / t.s + 1, b = [x - 1, y - 1, x + n, y + n], R = ink.dirty.filter((d) => touch(d, b)).map((d) => d.map((v, i) => (i < 2 ? Math.max(b[i], Math.floor(v)) : Math.min(b[i], Math.ceil(v))))); if (!R.length) continue;
        const img = await insist(() => this.image(p)), c = await this.compose(img, p, true); if (img.close) img.close(); await put(c, p, R); c.width = 0;
      }
    }
    load(t) {
      if (this.tiles.has(t.key)) return this.tiles.get(t.key).done;
      const slot = Object.assign(this.slot(t), { c: null, pic: null, ink: null, use: ++this.clock }), G = this.glass, tiles = this.tiles;
      this.tiles.set(t.key, slot);
      slot.done = insist(async () => {
        const img = await this.image(slot);
        if (!G) { await this.turn(); slot.c = await this.whole(img, slot); return; }
        await this.one(async () => {
          while ([...this.views].some((v) => v.flying)) await wait(40); /* الشجرة تنتقل وحدها: بعد أن تصل */
          if (!this.want.has(t.key) || this.tiles !== tiles) { tiles.delete(t.key); return; } /* ابتعدت العين عنها قبل دورها */
          const c = await this.whole(img, slot), pic = await this.hand(() => { const t0 = performance.now(), p = G.take(c); this.toll = performance.now() - t0; return p; });
          await this.pause(); if (this.lamp()) await this.veil(pic, t.s, slot.x, slot.y); slot.pic = pic;
        });
      }).catch(() => tiles.delete(t.key));
      return slot.done;
    }
    /* تركيب القطعة يأخذ لحظة تُرى في الحركة: تُركّب واحدة بعد أخرى، ولا شيء والشجرة تنتقل وحدها، وفي السحب الطويل واحدة كل حين */
    turn() {
      return (this.line = this.line.then(async () => {
        for (let ms = 0; ; ms = 40) {
          await (ms ? wait(ms) : breath());
          const now = performance.now(), v = [...this.views].find((v) => v.moving); if (!v || (!v.flying && now - this.last > 180)) { this.last = now; return; }
        }
      }));
    }
    /* يطلب ما ينقص المستطيل من الوسط إلى الأطراف، ثم ما حوله إن طُلب حتى يكون جاهزًا قبل أن تصل إليه الإصبع */
    seek(b, k, round) {
      const lv = this.level(k), key = [lv, ...b.map((v) => Math.round(v / 96)), this.stamp].join(); if (key === this.sought) return; /* لم تبتعد العين */
      this.sought = key; this.wide(b); if (!lv) { this.queue = []; return; }
      const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, far = (t) => { const c = this.corner(t), m = TILE / 2 / t.s; return Math.hypot(c[0] + m - cx, c[1] + m - cy); }, near = (p, q) => far(p) - far(q);
      const list = this.keys(lv, b).sort(near), have = new Set(list.map((t) => t.key)), x = (b[2] - b[0]) * 0.35, y = (b[3] - b[1]) * 0.35;
      if (round) list.push(...this.keys(lv, [b[0] - x, b[1] - y, b[2] + x, b[3] + y]).filter((t) => !have.has(t.key)).sort(near).slice(0, Math.max(0, this.max - 2 - list.length)));
      this.need = have.size; this.want = new Set(list.map((t) => t.key)); this.queue = list.filter((t) => !this.tiles.has(t.key)); this.pump();
    }
    pump() {
      while (this.busy < 4 && this.queue.length) {
        const t = this.queue.shift(); if (this.tiles.has(t.key)) continue;
        this.busy++;
        const tiles = this.tiles; this.load(t).then(() => { if (tiles !== this.tiles) return; const q = tiles.get(t.key); this.busy--; this.tidy(); if (q && q.box) this.tell(q.box); this.pump(); if (!this.busy) this.dusk(); });
      }
    }
    /* ينسى ما طال تركه، ولا ينسى ما طلبته العين الآن مهما كبرت الشاشة: وإلا نُسيت القطعة ساعة وصولها وطُلبت من جديد بلا نهاية */
    tidy() {
      const kept = (key) => (this.want.has(key) ? 1 : 0), old = [...this.tiles.entries()].filter(([, t]) => t.c || t.pic).sort((a, b) => kept(a[0]) - kept(b[0]) || a[1].use - b[1].use), forget = (t, what) => { if (t[what]) { t[what].width = 0; t[what] = null; } };
      for (const [key, t] of old.splice(0, Math.max(0, old.length - Math.max(this.max, this.need + 2)))) { forget(t, "c"); forget(t, "dark"); if (this.glass) this.glass.drop(t.pic); this.tiles.delete(key); }
      const dark = old.filter(([, t]) => t.dark); for (const [, t] of dark.slice(0, Math.max(0, dark.length - Math.max(this.dark, this.need)))) forget(t, "dark");
    }

    /* ---------- الليل: الرسم نفسه خافتًا على اللون الغامق ---------- */
    /* يُطبّق على لوحة رُسم عليها المنظر، بقوة force: السماء والرمل معكوسان فخطوطهما فاتحة، والشجرة غامقة أصلًا فتبقى أوراقها فاتحة. swap للثيم الغامق فتصير الأرض فاتحة */
    negative(g, k, tx, ty, pw, ph, force, swap) {
      const m = canvas(pw, ph), q = m.getContext("2d");
      q.fillStyle = grey(PAPER); q.fillRect(0, 0, pw, ph); q.fillStyle = grey(DEEP); this.mask(q, k, tx, ty, pw, ph, swap);
      this.shadow(g, m, pw, ph, force); m.width = 0;
    }
    /* ما هو غامق أصلًا: ما تحت الأرض وما بين الأوراق والشجرة نفسها */
    mask(q, k, tx, ty, pw, ph, swap) {
      const b = [-tx / k, -ty / k, (pw - tx) / k, (ph - ty) / k]; q.setTransform(k, 0, 0, k, tx, ty); if (!swap) q.fill(earth);
      q.fill(this.crown); for (const o of this.solid) if (touch(o.box, b)) q.fill(o.path);
    }
    /* يُعكس بلا ألوان ثم يأخذ لون الليل. m ما هو غامق أصلًا وما هو فاتح، وبلا m كله فاتح */
    shadow(g, m, pw, ph, force) {
      const all = (how, color) => { g.globalCompositeOperation = how; g.fillStyle = color; g.fillRect(0, 0, pw, ph); };
      g.setTransform(1, 0, 0, 1, 0, 0); all("saturation", "#808080");
      if (m) { g.globalCompositeOperation = "difference"; g.drawImage(m, 0, 0); } else all("difference", grey(PAPER));
      all("multiply", dusk(force)); all("lighter", DEEP); g.globalCompositeOperation = "source-over";
    }
    /* نسخة الليل من صورة، تُصنع مرة واحدة حتى لا يُحسب الليل من جديد في كل لحظة والشجرة تتحرك */
    dim(img, s, x0, y0) { const c = canvas(img.width, img.height), g = c.getContext("2d"); g.drawImage(img, 0, 0); this.negative(g, s, -x0 * s, -y0 * s, c.width, c.height, DIM); return c; }
    /* والبيت صورة شفافة الأطراف: يُعتم على لون السماء ثم يُقص بشكله */
    dimHouse(img) {
      const c = canvas(img.width, img.height), g = c.getContext("2d");
      g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0); this.shadow(g, null, c.width, c.height, DIM); g.globalCompositeOperation = "destination-in"; g.drawImage(img, 0, 0); return c;
    }

    /* بيت الطين على الأفق وطرفه الأيسر عند hx */
    stands(hx) { return skyline(hx + A.house.w / 2) + A.house.up; }
    stand(g, k, b, hx, dark) {
      const h = A.house, y = this.stands(hx);
      if (!this.house || !touch([hx, y, hx + h.w, y + h.h], b)) return;
      const all = dark ? this.asleep || (this.asleep = halves(this.dimHouse(this.house[0]), 5)) : this.house, size = all[0].width / h.w; let n = 0;
      while (n < all.length - 1 && size / 2 ** (n + 1) >= k) n++;
      g.drawImage(all[n], hx, y, h.w, h.h);
    }
    /* الأرض بلا طرف مهما بعدت العين أو عرضت الشاشة: المنظر ثم ما يُعاد منه في الجانبين. من a إلى b بنقاط الشاشة الصحيحة حتى لا يُرى بينها خط، و back معكوس، و c موضع صفر الرسم */
    strips(x, k, pw) {
      const { left: [l0, l1], right: [r0, r1] } = AGAIN, first = Math.round(x + l0 * k), last = Math.round(x + r1 * k), out = [{ a: first, b: last, back: false, c: x }];
      for (let i = 1, e = last, w = Math.max(1, Math.round((r1 - r0) * k)); e < pw; i++, e += w) out.push({ a: e, b: e + w, back: i % 2 > 0, c: i % 2 ? e + r1 * k : e - r0 * k });
      for (let i = 1, e = first, w = Math.max(1, Math.round((l1 - l0) * k)); e > 0; i++, e -= w) out.push({ a: e - w, b: e, back: i % 2 > 0, c: i % 2 ? e + l0 * k : e - l1 * k });
      return out;
    }
    /* يعيد حدي المنظر الأول */
    land(g, n, x, y, k, pw, ph, dark) {
      const all = this.strips(x, k, pw);
      for (const { a, b, back, c } of all) {
        if (b <= 0 || a >= pw || b <= a) continue;
        const from = back ? (c - b) / k : (a - c) / k, to = back ? (c - a) / k : (b - c) / k;
        g.save(); this.within(g, a, b, ph); g.setTransform(back ? -k : k, 0, 0, k, c, y);
        for (const p of this.base) if (p.small && p.x < to - 1 && p.x + p.w > from + 1) g.drawImage((dark ? p.dark || (p.dark = halves(this.dim(p.small[0], SCALE[0], p.x, p.y), 3)) : p.small)[n], p.x, p.y, p.w, p.h);
        g.restore();
      }
      return [all[0].a, all[0].b];
    }
    within(g, a, b, ph) { g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(a, 0, b - a, ph); g.clip(); }
    /* يرسم الجزء الظاهر. k: عدد نقاط الشاشة في وحدة الرسم. ومن o: hx موضع البيت إن كان مطلوبًا، و dark نسخة الليل، و quick والشجرة تتحرك، و part جزء من اللوحة بنقاطها يُرسم وحده */
    show(g, x, y, k, pw, ph, o = {}) {
      const r = o.part || [0, 0, pw, ph], b = [(r[0] - x) / k, (r[1] - y) / k, (r[2] - x) / k, (r[3] - y) / k], lv = this.level(k), n = k > 0.26 ? 0 : k > 0.13 ? 1 : 2;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = o.quick ? "medium" : "high"; g.setTransform(k, 0, 0, k, x, y);
      const ends = this.land(g, n, x, y, k, pw, ph, o.dark);
      if (lv) {
        g.save(); this.within(g, ...ends, ph); g.setTransform(k, 0, 0, k, x, y);
        for (const t of this.keys(lv, b)) {
          const q = this.tiles.get(t.key); if (!q || !q.c) continue; q.use = ++this.clock;
          g.drawImage(o.dark ? q.dark || (q.dark = this.dim(q.c, q.s, q.x, q.y)) : q.c, q.x, q.y, q.c.width / q.s, q.c.height / q.s);
        }
        g.restore();
      }
      if (o.hx !== undefined) this.stand(g, k, b, o.hx, o.dark);
    }
  }
  let board = null; const NONE = [], rooted = (id) => /^r/.test(id); /* لافتات الجذور وحدها أرقامها r0 وr1، ورقم البنت g وبعده رقم أبيها وترتيبها */

  /* ---------- العارض ---------- */
  class TreeView {
    /* opts: people (Map رقم→شخص)، onPick(id|null)، onRoot(ترتيب اللافتة)، onHover، inset، pad
       pan: false للضغط والمرور بالفأرة بلا تحريك ولا تكبير، frame(w, h): موضع الشجرة بدل ملء المساحة
       edge(w): أين ينتهي بيت الطين من جهة اليمين على الشاشة
       glass: يُرسم برقاقة الرسوم إن أمكن، و fine: دقة عُرفت من قبل أن هذا الجهاز يتحرك بها سلسًا، و onFine(الدقة) إذا تغيّرت
       onHome(yes): هل الشجرة في مكانها الأول أم كُبّرت أو حُرّكت
       onFloor(لون): لون ما في أسفل الرسم الآن، ليأخذه ما تحت شريط المتصفح
       onJoin(): دخل الشجرة من أُضيف بعد رسمها */
    constructor(c, opts) {
      this.c = c; this.o = Object.assign({ pan: true, pad: 24 }, opts); this.fine = this.o.fine || 0;
      this.glass = this.o.glass && !DARK && window.FzTreeGlass ? window.FzTreeGlass(this) : null; if (!this.glass) this.g = c.getContext("2d", chip());
      this.night = 0;          /* 0 اللوحة مضاءة كلها، 1 منطفئة إلا المختار */
      this.lit = new Map();    /* الرقم ← وقت بدء إضاءته */
      this.cam = { x: W / 2, y: H / 2, z: 0.2 };
      this.sel = null; this.hover = null;
      this.box = [270, 60, W - 270, 4500];
      this.rootBox = [330, 3060, W - 330, 4480]; this.crownBox = [270, 60, W - 270, 2760]; /* الجذور وحدها، والأوراق والجذع */
      this.board = board || (board = new Board(this.o.people, this.glass));
      this.board.views.add(this); for (const e of ["pagehide", "pageshow"]) addEventListener(e, () => { this.away = e === "pagehide"; this.board.stir(); });
      this.sheets = {}; this.moving = this.flying = false; /* لوحات بحجم الشاشة تُزاح مع الحركة، وهل تتحرك الشجرة، وهل تنتقل وحدها */
      this.resize();
      new ResizeObserver(() => this.resize()).observe(c);
      this.bind();
    }
    get items() { return this.board.items; }
    get roots() { return this.board.roots; }

    /* قبل أن تتغيّر الشجرة على الشاشة تبقى صورتها فوقها ثم تذوب فيها. ومن كانت الشجرة تتحرك تحت إصبعه تتغيّر له في الحال */
    melt() {
      const from = this.glass ? this.glass.el : this.c; if (still() || this.moving || document.hidden || !this.seen || (this.growing && this.growing())) return;
      this.paint(); const c = blank(from.width, from.height), at = this.seen.join(); c.getContext("2d").drawImage(from, 0, 0); if (this.ghost) this.ghost.remove();
      c.setAttribute("aria-hidden", "true"); c.style.cssText = `position:absolute;inset:auto;left:${this.c.offsetLeft}px;top:${this.c.offsetTop}px;width:${this.w}px;height:${this.h}px;pointer-events:none`; this.c.after(c);
      const end = () => { c.remove(); c.width = 0; if (this.ghost === c) this.ghost = null; }; this.ghost = Object.assign(c, { at, end }); c.animate({ opacity: [1, 0] }, NIGHT_MS).finished.then(end, end);
    }
    /* دخل الشجرة من أُضيف: ما كان مختارًا يُضاء في أماكنه الجديدة */
    joined() { this.plan = null; if (this.sel) this.select(Object.assign({}, this.sel)); else this.draw(); if (this.anew) this.anew(); if (this.o.onJoin) this.o.onJoin(); }

    resize() {
      const r = this.c.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const most = Math.min(this.o.pan ? 3 : 2, window.devicePixelRatio || 1), d = this.glass && this.fine ? Math.min(most, this.fine) : most, first = !this.w;
      this.w = r.width; this.h = r.height; this.most = most; this.d = d; this.plan = null; for (const name in this.sheets) this.drop(name);
      if (this.glass) { this.glass.size(Math.round(r.width * d), Math.round(r.height * d)); this.board.near = [Math.max(0.62, 0.25 * d), Math.max(1.25, 0.45 * d)]; } /* الشاشة الدقيقة تكفيها الصور الأخف إلى تكبير أبعد */
      else { this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d); }
      if (first || this.atHome) this.home(0);
      this.draw();
    }
    /* رقاقة الرسوم أخطأت، أو أخذها الجوال ولم يعدها: الرسم المعتاد */
    flat() { if (!this.glass) return; this.glass.free(); this.glass = this.board.glass = null; this.board.near = [0.62, 1.25]; this.g = this.c.getContext("2d", chip()); this.resize(); this.renew(); }
    renew() { this.board.fetch(); this.draw(); }

    /* قوة الجهاز: من تأخرت لحظاته والشجرة تتحرك وحدها خُففت الدقة عنده درجة، فإن لم تسرع فليست الدقة سبب البطء (كجوال في وضع توفير الطاقة) فتعود كما كانت */
    judge(beats) {
      if (!this.glass || this.sure || beats.length < 14) return;
      const mid = beats.sort((a, b) => a - b)[beats.length >> 1], set = (d) => { this.fine = d; this.resize(); if (this.o.onFine) this.o.onFine(d); };
      if (this.slow) { if (mid > this.slow * 0.85) { this.sure = true; this.slow = 0; set(0); return; } this.slow = 0; }
      if (mid > 21 && this.d > 1.3) { this.slow = mid; set(Math.max(1.25, this.d / 1.45)); }
    }

    /* المساحة المتاحة بعد حجز مكان البطاقة */
    inset() { return Object.assign({ top: 0, right: 0, bottom: 0, left: 0 }, this.o.inset ? this.o.inset() : {}); }
    maxZ() { return Math.min(2.6, 3.6 / this.most); }
    minZ(i) { return this.aimAt(this.box, 0, i).z; } /* الشجرة كاملة، فلا تصغر ويبقى ما حولها فارغًا */
    low() { return this.h < 420 && this.w > 1.3 * this.h; } /* الجوال بالعرض قصير فلا يسع الشجرة بجذورها إلا صغيرة، فتُعرض أوراقها وجذعها */

    /* موضع العين الذي يملأ فيه المستطيل المساحة المتاحة */
    aimAt(box, max, i = this.inset()) {
      const p = this.o.pad;
      const w = Math.max(60, this.w - i.left - i.right - 2 * p), h = Math.max(60, this.h - i.top - i.bottom - 2 * p);
      const z = Math.min(w / (box[2] - box[0]), h / (box[3] - box[1]), max || this.maxZ());
      const sx = i.left + p + w / 2, sy = i.top + p + h / 2;
      return { x: (box[0] + box[2]) / 2 - (sx - this.w / 2) / z, y: (box[1] + box[3]) / 2 - (sy - this.h / 2) / z, z };
    }
    fit(box, ms, max) { this.go(this.aimAt(box, max), ms); }
    /* anew: تغيّر ما حول الشجرة فيُختار للبيت مكان جديد */
    home(ms, anew) {
      this.report(true); /* ما يظهر من الأزرار والشجرة في مكانها يُحسب قبل مكانها */
      this.go(this.o.frame ? this.o.frame(this.w, this.h) : this.aimAt(this.low() ? this.crownBox : this.box), ms);
      this.atHome = true;
      if (anew || this.hw !== this.w) { this.hw = this.w; this.hx = this.houseAt(this.aim, this.w); } /* يثبت مكان البيت ما دام عرض الشاشة ثابتًا */
    }
    report(home) { if (this.o.onHome && this.told !== home) { this.told = home; this.o.onHome(home); } }
    houseAt(cam, w) { return Math.max(W / 2 + 380, cam.x + ((this.o.edge ? this.o.edge(w) : w - 20) - w / 2) / cam.z - A.house.w); }

    /* كل حركة حلقة واحدة: tick يأخذ ما مضى منذ اللحظة السابقة ويعيد false حين تنتهي. ولحظة تأخرت لا تقفز بالحركة */
    run(tick, fly) {
      this.stop(); this.moving = true; this.flying = !!fly; let last = 0; const beats = [];
      const step = (t) => {
        const dt = last ? Math.max(0, Math.min(48, t - last)) : 16; if (last) beats.push(t - last); last = t;
        const on = tick(dt) !== false; if (on) this.raf = requestAnimationFrame(step); else this.stop();
        this.frame = t; this.paint(); if (!on) this.judge(beats);
      };
      this.raf = requestAnimationFrame(step);
    }
    stop() { cancelAnimationFrame(this.raf); clearTimeout(this.calm); this.moving = this.flying = false; }

    go(to, ms) {
      this.atHome = false;
      if (this.plan && Math.abs(to.z / this.planZ - 1) > 0.12) this.plan = null; /* تغيّر التكبير فتُختار أماكن الأسماء من جديد */
      if (!ms || still()) { this.stop(); this.aim = this.cam = to; this.draw(); return; }
      const from = Object.assign({}, this.cam); let past = 0;
      this.run((dt) => {
        const k = Math.min(1, (past += dt) / ms), e = ease(k), z = Math.exp(Math.log(from.z) + (Math.log(to.z) - Math.log(from.z)) * e);
        /* الموضع يتبع التكبير حتى تبدو الحركة خطًا واحدًا */
        const f = Math.abs(to.z - from.z) < 1e-6 ? e : (1 / z - 1 / from.z) / (1 / to.z - 1 / from.z);
        this.cam = k < 1 ? { x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f, z } : to;
        return k < 1;
      }, true);
      this.aim = to; if (this.o.pan) this.board.seek(this.around(to), to.z * this.d); /* تُحمّل قطع المكان قبل الوصول إليه */
    }
    /* ما يظهر من الرسم على الشاشة */
    around(c) { return [c.x - this.w / 2 / c.z, c.y - this.h / 2 / c.z, c.x + this.w / 2 / c.z, c.y + this.h / 2 / c.z]; }

    /* حدود العين بهذا التكبير: الشجرة وهي كاملة في وسط المكان، وكلما كُبّرت جاز أن يقترب طرفها من وسطه ولا يخلو منها. more: زيادة على كل طرف بنقاط الشاشة */
    edges(z, i = this.inset(), more = [0, 0, 0, 0]) {
      const b = this.box, t = 0.35 * Math.max(0, Math.min(1, (z / this.minZ(i) - 1) / 0.6));
      return [[i.left, this.w - i.right, this.w / 2], [i.top, this.h - i.bottom, this.h / 2]].map(([a, e, m], n) => {
        const s = t * Math.max(0, e - a); let lo = b[n] - (a + s - m) / z, hi = b[n + 2] - (e - s - m) / z; if (lo > hi) lo = hi = (lo + hi) / 2;
        return [lo - more[n] / z, hi + more[n + 2] / z];
      });
    }
    hold(c, i, more) { const [x, y] = this.edges(c.z, i, more), keep = (v, [a, b]) => Math.max(a, Math.min(b, v)); return { x: keep(c.x, x), y: keep(c.y, y), z: c.z }; }
    /* التكبير حول نقطة من الشاشة، والأصل وسط المكان الخالي. والضغطات المتتابعة تتراكم */
    zoomBy(k, sx, sy, ms) {
      const c = this.flying && this.aim ? this.aim : this.cam, i = this.inset(), min = this.minZ(i), z = Math.max(min, Math.min(this.maxZ(), c.z * k));
      if (k < 1 && z === min && !this.low()) return this.home(ms); /* آخر الإبعاد هو مكانها الأول */
      if (sx === undefined) { sx = i.left + (this.w - i.left - i.right) / 2; sy = i.top + (this.h - i.top - i.bottom) / 2; }
      this.go(this.hold({ x: c.x + (sx - this.w / 2) * (1 / c.z - 1 / z), y: c.y + (sy - this.h / 2) * (1 / c.z - 1 / z), z }, i), ms);
    }
    toWorld(sx, sy) { const c = this.cam; return [c.x + (sx - this.w / 2) / c.z, c.y + (sy - this.h / 2) / c.z]; }
    toScreen(x, y) { const c = this.cam; return [(x - c.x) * c.z + this.w / 2, (y - c.y) * c.z + this.h / 2]; }

    /* لافتات الجذور من سعيد إلى صاحب الترتيب n */
    rootBounds(n) {
      const b = spanOf(this.roots.slice(0, n + 1).flatMap((r) => r.o.pts));
      return [b[0] - 60, b[1] - 60, b[2] + 60, b[3] + 60];
    }

    /* near: من لا يُحسب من غصنه إلا ما قرب من ورقته حتى تملأ ذريته الشاشة */
    bounds(ids, near) {
      const b = [1e9, 1e9, -1e9, -1e9], add = (q) => { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); };
      for (const id of ids) { const it = this.items.get(id); if (!it) continue; add(it.o.box); if (!it.limb) continue; const P = it.limb.P, e = P.at(-1); add(spanOf(id === near ? P.filter((q) => Math.hypot(q[0] - e[0], q[1] - e[1]) < 130) : P)); }
      if (b[0] > b[2]) return this.crownBox; /* لم يدخل الرسم منهم أحد بعد */
      return [b[0] - 14, b[1] - 14, b[2] + 14, b[3] + 14];
    }

    /* يوسّع المستطيل حتى يسع أسماء من لا تُقرأ أسماؤهم على أوراقهم فتُكتب بجانبها */
    aside(box, ids, max) {
      const z = this.aimAt(box, max).z, mid = (box[0] + box[2]) / 2, b = [...box];
      for (const id of ids) {
        const it = this.items.get(id); if (!it || this.fits(it, z)) continue;
        const wide = (measure(this.o.people.get(id).name).w * 18 + 12) / z;
        if (it.x < mid) b[0] = Math.min(b[0], it.o.box[0] - wide); else b[2] = Math.max(b[2], it.o.box[2] + wide);
      }
      return b;
    }

    /* sel: {path, below, tags, sons, focus, root} خط نسب وذريته، و root: true للجذور كلها أو ترتيب آخر لافتة تُضاء منها. tags أسماء تُكتب دائمًا و sons أسماء تُكتب بجوار أوراقها إن وسعها المكان
            أو {spots, zone} رجال متفرقون داخل فرع
            أو {root: true} الجذور وحدها، أو null */
    select(sel) {
      const was = this.sel, now = performance.now(), B = this.board, next = new Map(), get = (id) => this.items.get(id);
      this.sel = sel; this.plan = null;
      const roots = !sel || sel.root === undefined || sel.root === false ? [] : sel.root === true ? B.roots : B.roots.slice(0, sel.root + 1);
      this.nightFrom = this.night; this.nightAt = now;
      if (sel) {
        /* ترتيب الإضاءة: الاسم ثم أبوه إلى الجد الأول ثم الجذور، والذرية جيلًا بعد جيل */
        const path = [...(sel.path || [])].map(get).filter(Boolean), below = [...(sel.below || [])].map(get).filter(Boolean), top = Math.max(0, ...path.map((i) => i.gen));
        path.forEach((i) => next.set(i.id, top - i.gen));
        below.forEach((i) => next.set(i.id, i.gen - top));
        for (const id of sel.spots || []) if (get(id)) next.set(id, 0);
        if (path.length) next.set("trunk", top);
        roots.forEach((r, i) => next.set(r.id, (path.length ? top + 1 : 0) + i * 0.7));
        sel.ops = this.ops(sel, path, below, roots);
      }
      const lit = new Map();
      for (const [id, rank] of next) lit.set(id, this.lit.has(id) ? this.lit.get(id) : now + (was ? 0 : NIGHT_MS / 2) + rank * STEP_MS);
      this.lit = lit; if (sel) B.dusk();
      this.draw();
    }

    /* ما يُضاء بترتيب رسمه، وما يُمحى لأنه فوقه وليس من المختار */
    ops(sel, path, below, roots) {
      const B = this.board, out = [], wood = [], reach = new Map(), all = [...path, ...below];
      let axis = 1e9;
      const climb = (id, f, who) => { /* الغصن وما يحمله إلى الجذع */
        const it = this.items.get(id), l = it && it.limb;
        if (!l) { if (it && it.banner) axis = Math.min(axis, it.y + 60); return; }
        const had = reach.get(id);
        if (!had || had.f < f) reach.set(id, { f, who: had ? had.who : who });
        if (had) return;
        if (l.on) climb(l.on, l.at, who); else axis = Math.min(axis, l.axis);
      };
      for (const it of all) climb(it.id, 1, it.id);
      const push = (P, more, id) => { const box = spanOf(P); out.push({ p: limbPath(P, more), P, more, id, box }); wood.push(box); };
      for (const r of roots) if (r.way.length > 1) { push(r.way, 2.4, r.id); if (r === B.roots[0]) out[0].fade = [3118, 3136]; } /* أول الجذر تحت الرمل */
      if (path.length) {
        const T = B.trunk.filter((p) => p[1] > axis - 120); /* الجذع من فوق أعلى غصن مضاء إلى الأرض، ومن خلف اللافتة إن كان الاسم على الجذع */
        if (T.length > 1) { push(T, 0.4, "trunk"); out.at(-1).fade = [axis - 110, axis - 10]; }
        out.push({ p: B.foot.path, o: B.foot, id: "trunk", box: B.foot.box }); wood.push(B.foot.box);
      }
      for (const [id, { f, who }] of reach) {
        const it = this.items.get(id), P = cut(it.limb.P, f);
        push(P, 1.6, who);
        if (it.stem && f >= 1) push(it.stem, 1.6, who);
      }
      const on = new Set([...all.map((i) => i.id), ...(sel.spots || []), ...roots.map((r) => r.id)]);
      const boxes = [...wood, ...[...on].map((id) => (this.items.get(id) || roots.find((r) => r.id === id) || {}).o).filter(Boolean).map((o) => o.box)];
      const near = (b) => boxes.some((q) => touch(q, b));
      if (wood.length) for (const o of B.fill) if (near(o.box)) out.push({ p: o.path, o, off: true, box: o.box });
      for (const { id, o } of B.order) if (!on.has(id) && wood.length && near(o.box)) out.push({ p: o.path, o, off: true, box: o.box });
      /* الأسماء المضاءة في الآخر حتى لا تقطعها ورقة مجاورة */
      for (const { id, o } of B.order) if (on.has(id)) out.push({ p: o.path, o, id, box: o.box }); else if (sel.zone && sel.zone.has(id)) out.push({ p: o.path, o, part: 0.3, box: o.box });
      return out;
    }

    /* وهي تتحرك تُرسم مرة واحدة في كل لحظة من لحظات الشاشة */
    draw() {
      if (!this.w || this.queued) return;
      this.queued = true;
      const now = (t) => { this.queued = false; if (!t || t !== this.frame) this.paint(); };
      if (this.moving) requestAnimationFrame(now); else Promise.resolve().then(() => now());
    }

    /* يجهز القطع اللازمة لرسم لقطة ثابتة مثل صورة المشاركة */
    async prepare(w, h, d, cam) {
      await this.board.settled(); const B = this.paper = this.glass ? this.board.copy() : this.board; await B.ready;
      const k = cam.z * d, lv = B.level(k), b = [cam.x - w / 2 / cam.z, cam.y - h / 2 / cam.z, cam.x + w / 2 / cam.z, cam.y + h / 2 / cam.z];
      await B.wide(b);
      if (lv) await Promise.all(B.keys(lv, b).map((t) => B.load(t)));
    }

    /* السماء والأرض بلونيهما ثم الرسم */
    scene(g, k, tx, ty, pw, ph, o) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      g.fillStyle = PAPER; g.fillRect(0, 0, pw, ph);
      const y = Math.max(0, Math.round(ty + GROUND * k)); g.fillStyle = DEEP; g.fillRect(0, y, pw, ph - y);
      (o.B || this.board).show(g, tx, ty, k, pw, ph, o);
    }
    /* المنظر نفسه في الليل */
    shade(g, k, tx, ty, pw, ph, o) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = DEEP; g.fillRect(0, 0, pw, ph); (o.B || this.board).show(g, tx, ty, k, pw, ph, Object.assign({ dark: true }, o)); }
    /* المختار مضاءً وحده: أشكاله أولًا ثم الرسم في داخلها. glow(id): كم بلغت إضاءة كل اسم */
    light(q, k, tx, ty, pw, ph, glow, o = {}) {
      const S = this.sel, r = o.part || [0, 0, pw, ph], b = [(r[0] - tx) / k - 2, (r[1] - ty) / k - 2, (r[2] - tx) / k + 2, (r[3] - ty) / k + 2], u = [pw, ph, 0, 0]; /* u: ما يشغله المضاء من الشاشة، ولا يُرسم غيره */
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "source-over"; q.globalAlpha = 1; q.clearRect(0, 0, pw, ph);
      q.setTransform(k, 0, 0, k, tx, ty); q.fillStyle = q.strokeStyle = INK; q.lineWidth = 1.4;
      for (const a of S.ops) {
        if (!touch(a.box, b)) continue;
        q.globalCompositeOperation = a.off ? "destination-out" : "source-over";
        q.globalAlpha = a.off ? 1 : a.part || glow(a.id);
        if (!q.globalAlpha) continue;
        if (!a.off) { const [x0, y0, x1, y1] = a.box; u[0] = Math.min(u[0], x0 * k + tx - 4); u[1] = Math.min(u[1], y0 * k + ty - 4); u[2] = Math.max(u[2], x1 * k + tx + 4); u[3] = Math.max(u[3], y1 * k + ty + 4); }
        if (a.fade) { const f = q.createLinearGradient(0, a.fade[0], 0, a.fade[1]); f.addColorStop(0, "transparent"); f.addColorStop(1, INK); q.fillStyle = f; q.fill(a.p); q.fillStyle = INK; } else q.fill(a.p);
        if (a.off) q.stroke(a.p);
      }
      const part = [Math.max(r[0], Math.floor(u[0])), Math.max(r[1], Math.floor(u[1])), Math.min(r[2], Math.ceil(u[2])), Math.min(r[3], Math.ceil(u[3]))]; if (part[2] <= part[0] || part[3] <= part[1]) return;
      q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.beginPath(); q.rect(part[0], part[1], part[2] - part[0], part[3] - part[1]); q.clip();
      q.globalAlpha = 1; q.globalCompositeOperation = "source-atop"; (o.B || this.board).show(q, tx, ty, k, pw, ph, { quick: o.quick, part }); q.restore();
    }

    /* لوحة بحجم الشاشة تتذكر أين رُسمت: إن لم يتغير شيء عادت كما هي، وإن تحركت الشجرة بلا تكبير أُزيحت ورُسم ما ظهر من أطرافها وحده، وإن وصلت قطعة رُسم مكانها وحده.
       key: ما عليها، ومعه null تُرسم من جديد كل مرة. و paint(g, o) يرسمها أو يرسم جزءًا منها */
    slide(name, key, k, tx, ty, pw, ph, paint) {
      const { stamp, news } = this.board, quick = this.moving, fits = (c) => c && c.width === pw && c.height === ph, L = this.sheets[name] || (this.sheets[name] = {}), dx = tx - L.tx, dy = ty - L.ty, moved = dx || dy;
      const late = stamp === L.stamp ? [] : news.filter((n) => n.stamp > L.stamp), known = late.length === stamp - L.stamp && late.every((n) => n.box);
      if (fits(L.c) && key !== null && L.key === key && L.k === k && known && (quick || (!moved && !L.quick)) && Number.isInteger(dx) && Number.isInteger(dy) && Math.abs(dx) < pw && Math.abs(dy) < ph) {
        let q = L.c.getContext("2d");
        if (moved) {
          const X = this.sheets.spare || (this.sheets.spare = {}), n = fits(X.c) ? X.c : canvas(pw, ph); q = n.getContext("2d");
          q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, pw, ph); q.drawImage(L.c, dx, dy); X.c = L.c; L.c = n;
        }
        const part = (x0, y0, x1, y1) => { if (x1 <= x0 || y1 <= y0) return; q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.beginPath(); q.rect(x0, y0, x1 - x0, y1 - y0); q.clip(); paint(q, { quick, part: [x0, y0, x1, y1] }); q.restore(); L.quick = L.quick || quick; };
        const l = Math.max(0, dx), r = pw + Math.min(0, dx), at = (v, o, most, f) => Math.max(0, Math.min(most, f(v * k + o)));
        part(dx > 0 ? 0 : r, 0, dx > 0 ? l : pw, ph); part(l, dy > 0 ? 0 : ph + dy, r, dy > 0 ? dy : ph);
        for (const { box: b } of late) part(at(b[0], tx, pw, Math.floor), at(b[1], ty, ph, Math.floor), at(b[2], tx, pw, Math.ceil), at(b[3], ty, ph, Math.ceil));
      } else { if (!fits(L.c)) L.c = canvas(pw, ph); L.quick = quick; paint(L.c.getContext("2d"), { quick }); }
      Object.assign(L, { key, k, tx, ty, stamp });
      return L.c;
    }
    drop(name) { const L = this.sheets[name]; if (L) { if (L.c) L.c.width = 0; delete this.sheets[name]; } }

    /* o.still: ارسم النهاية بلا حركة (لصورة المشاركة) */
    paint(g = this.g, w = this.w, h = this.h, d = this.d, cam = this.cam, o = {}) {
      const S = this.sel, z = cam.z, k = z * d, now = performance.now(), live = !o.still, quick = o.still || still(), B = (o.still && this.paper) || this.board, glass = live && this.glass;
      const goal = S ? 1 : 0, part = quick ? 1 : Math.min(1, (now - (this.nightAt || 0)) / NIGHT_MS), from = this.nightFrom || 0;
      const night = quick ? goal : from + (goal - from) * part;
      if (!o.still) this.night = night;
      if (live) this.report(this.atHome);
      if (live && this.o.onFloor) { const y = cam.y + h / 2 / z, c = S || y > GROUND ? DEEP : y > skyline(cam.x) ? TONES.sand[0] : PAPER; if (c !== this.floor) this.o.onFloor((this.floor = c)); }
      const pw = Math.round(w * d), ph = Math.round(h * d), hx = live ? this.hx : this.houseAt(cam, w), keep = live && this.o.pan && (!this.moving || k === this.k0); let tx = (w / 2 - cam.x * z) * d, ty = (h / 2 - cam.y * z) * d;
      if (keep) { tx = Math.round(tx); ty = Math.round(ty); } /* keep: بلا تكبير يبقى ما رُسم، وتتحرك بنقاط كاملة فلا ترتعش خطوطها */
      if (live) { this.k0 = k; this.seen = [-tx / k, -ty / k, (pw - tx) / k, (ph - ty) / k]; if (this.ghost && this.ghost.at !== this.seen.join()) this.ghost.end(); if (!this.flying) B.seek(this.seen, k, this.o.pan); }
      const glow = (id) => (quick ? 1 : Math.max(0, Math.min(1, (now - (this.lit.get(id) || 0)) / LIT_MS)));
      const front = night > 0.5 || DARK ? PAPER : INK, back = front === PAPER ? DEEP : PAPER;
      const hover = this.hover && live ? this.items.get(this.hover) || B.roots.find((r) => r.id === this.hover) : null;
      /* أسماء خط النسب بحجم ثابت بجانب الأوراق حين تكون أصغر من أن تُقرأ */
      if (S && S.tags && live && !this.plan) { const to = this.aim || cam; this.plan = this.place(S, to, w, h); this.planZ = to.z; }
      const plan = !S || !S.tags ? NONE : live ? this.plan : this.place(S, cam, w, h, { top: 0, right: 0, bottom: 0, left: 0 });
      const tags = plan.filter((t) => t.big || !this.fits(t.it, z)).map((t) => this.spot(t, cam, w, h));
      const flag = this.mark && live && !(S && S.focus && S.focus.includes(this.mark.id)) ? this.flag(cam, w, h, tags) : null;
      /* نكمل الرسم إلى أن تنتهي الإضاءة */
      if (!quick && (part < 1 || [...this.lit.values()].some((t) => now - t < LIT_MS))) { cancelAnimationFrame(this.glowing); this.glowing = requestAnimationFrame(() => this.draw()); }
      if (glass) { glass.paint({ k, tx, ty, pw, ph, d, night, now, quick, hx, front, back, gold: GOLD, plan, tags, glow, hover: hover && hover.o, mark: this.mark, flag }); return; }

      const flat = () => g.setTransform(1, 0, 0, 1, 0, 0), lay = (c, a) => { flat(); g.globalCompositeOperation = "source-over"; g.globalAlpha = a; g.drawImage(c, 0, 0); g.globalAlpha = 1; };
      const scene = (q, p) => this.scene(q, k, tx, ty, pw, ph, Object.assign({ hx, B }, p)), dark = (q, p) => this.shade(q, k, tx, ty, pw, ph, Object.assign({ hx, B }, p)), light = (q, p) => this.light(q, k, tx, ty, pw, ph, glow, Object.assign({ B }, p));
      if (night < 1) {
        if (keep) lay(this.slide("day", hx, k, tx, ty, pw, ph, scene), 1);
        else { scene(g, { quick: live && this.moving }); if (live && this.growing && this.growing()) this.under(g, k, tx, ty, hx); /* الأرض خالية حتى تنمو فيها الشجرة: tree-rise.js */ }
        if (DARK) B.negative(g, k, tx, ty, pw, ph, 1, true);
      } else if (live) this.drop("day");
      if (night > 0) {
        const lit = quick || [...this.lit.values()].every((t) => now - t >= LIT_MS), own = (paint) => { const c = canvas(pw, ph); paint(c.getContext("2d")); return c; };
        if (live && night === 1 && this.moving && !keep) dark(g, { quick: true }); else lay(live ? this.slide("dusk", hx, k, tx, ty, pw, ph, dark) : own((q) => { scene(q); B.negative(q, k, tx, ty, pw, ph, DIM); }), night);
        if (S) lay(live ? this.slide("lamp", lit ? S : null, k, tx, ty, pw, ph, light) : own(light), night);
      } else if (live) { this.drop("dusk"); this.drop("lamp"); }

      if (hover) { g.setTransform(k, 0, 0, k, tx, ty); g.lineJoin = "round"; g.strokeStyle = back; g.lineWidth = 6 / z; g.stroke(hover.o.path); g.strokeStyle = front; g.lineWidth = 2.5 / z; g.stroke(hover.o.path); }
      g.setTransform(d, 0, 0, d, 0, 0);
      for (const t of tags) {
        g.globalAlpha = Math.min(night, glow(t.it.id));
        if (t.far) { g.strokeStyle = DEEP; g.lineWidth = 4; g.beginPath(); g.moveTo(t.sx, t.sy); g.lineTo(t.x, t.y); g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 1.2; g.stroke(); }
      }
      for (const t of tags) { g.globalAlpha = Math.min(night, glow(t.it.id)); word(g, t.t, t.x, t.y, 0, t.fs, t.big ? GOLD : PAPER, DEEP, 6); }
      g.globalAlpha = 1;
      if (flag) {
        g.strokeStyle = back; g.lineWidth = 6; g.beginPath(); g.moveTo(flag.ax, flag.ay); g.lineTo(flag.ex, flag.ey); g.stroke(); g.strokeStyle = front; g.lineWidth = 2; g.stroke();
        word(g, this.mark.text, flag.cx, flag.cy, 0, 20, front, back, 8);
      }
      if (o.still && B !== this.board) { B.close(); this.paper = null; }
    }

    /* مكان «أنت» بجوار ورقة الزائر: mark = {id, text}. فوقها ما لم تغطِّ اسمًا مضاءً أو تخرج من الشاشة، وإلا ففي أقرب جهة خالية. ولا تُكتب فوق اسم كُتب بجانب ورقته */
    flag(cam, w, h, tags) {
      const it = this.items.get(this.mark.id); if (!it) return null;
      const z = cam.z, x = (it.x - cam.x) * z + w / 2, y = (it.y - cam.y) * z + h / 2, b = it.o.box, m = measure(this.mark.text), hw = m.w * 10 + 5, hh = (m.a + m.d) * 10 + 3, i = this.inset();
      if (x < i.left || y < i.top || x > w - i.right || y > h - i.bottom) return null;
      const near = [...this.lit.keys()].map((id) => id !== it.id && this.items.get(id)).filter(Boolean).map(({ o: { box: q } }) => [(q[0] - cam.x) * z + w / 2, (q[1] - cam.y) * z + h / 2, (q[2] - cam.x) * z + w / 2, (q[3] - cam.y) * z + h / 2]);
      const over = (q, x, y) => Math.max(0, Math.min(q[2], x + hw) - Math.max(q[0], x - hw)) * Math.max(0, Math.min(q[3], y + hh) - Math.max(q[1], y - hh)), said = tags.map((t) => [t.x - t.W / 2, t.y - t.H / 2, t.x + t.W / 2, t.y + t.H / 2]);
      let best = null;
      [[0, -1], [0.75, -0.75], [-0.75, -0.75], [1, 0], [-1, 0], [0, 1], [0.75, 0.75], [-0.75, 0.75]].forEach(([dx, dy], n) => {
        const ax = x + dx * Math.max(12, ((b[2] - b[0]) / 2) * z), ay = y + dy * Math.max(12, ((b[3] - b[1]) / 2) * z), ex = ax + dx * 16, ey = ay + dy * 16, cx = ex + Math.sign(dx) * hw * (dy ? 0.6 : 1), cy = ey + Math.sign(dy) * hh;
        if (said.some((q) => over(q, cx, cy) > 0)) return;
        let bad = n * 24;
        for (const q of near) bad += over(q, cx, cy);
        bad += 40 * (Math.max(0, i.left + hw - cx) + Math.max(0, cx + hw - w + i.right) + Math.max(0, i.top + hh - cy) + Math.max(0, cy + hh - h + i.bottom));
        if (!best || bad < best.bad) best = { bad, ax: ax - dx * 5, ay: ay - dy * 5, ex, ey, cx, cy };
      });
      return best;
    }

    /* هل يُقرأ الاسم في مكانه */
    fits(it, z) { return it.fs * z >= 13; }

    /* يختار لكل اسم في خط النسب جهةً خالية بجانب ورقته */
    place(S, cam, w, h, i = this.inset()) {
      const z = cam.z, Q = 4, mw = Math.ceil(w / Q), mh = Math.ceil(h / Q), m = canvas(mw, mh), g = m.getContext("2d", { willReadFrequently: true });
      g.setTransform(z / Q, 0, 0, z / Q, (w / 2 - cam.x * z) / Q, (h / 2 - cam.y * z) / Q);
      for (const a of S.ops) if (!a.off) g.fill(a.p);
      /* مجموع تراكمي حتى تُحسب تغطية أي مستطيل بأربع قراءات */
      const px = g.getImageData(0, 0, mw, mh).data, sum = new Float32Array((mw + 1) * (mh + 1));
      for (let y = 0; y < mh; y++) { let row = 0; for (let x = 0; x < mw; x++) { row += px[(y * mw + x) * 4 + 3] / 255; sum[(y + 1) * (mw + 1) + x + 1] = sum[y * (mw + 1) + x + 1] + row; } }
      const cover = (x0, y0, x1, y1) => {
        const a = Math.max(0, Math.min(mw, Math.round(x0 / Q))), b = Math.max(0, Math.min(mh, Math.round(y0 / Q))), c = Math.max(0, Math.min(mw, Math.round(x1 / Q))), e = Math.max(0, Math.min(mh, Math.round(y1 / Q)));
        if (c <= a || e <= b) return 0;
        return (sum[e * (mw + 1) + c] - sum[b * (mw + 1) + c] - sum[e * (mw + 1) + a] + sum[b * (mw + 1) + a]) / ((c - a) * (e - b));
      };
      const out = [], big = (id) => !!(S.focus && S.focus.includes(id));
      const line = [...S.tags].sort((a, b) => big(b) - big(a)); let need = 0;
      /* أوراق من تُكتب أسماؤهم، حتى لا يقع اسم أحدهم أقرب إلى ورقة أخيه منه إلى ورقته */
      const leaf = (it) => ({ id: it.id, x: (it.x - cam.x) * z + w / 2, y: (it.y - cam.y) * z + h / 2, rx: ((it.o.box[2] - it.o.box[0]) / 2) * z * 0.9, ry: ((it.o.box[3] - it.o.box[1]) / 2) * z * 0.9 });
      const all = [...new Set([...line, ...(S.sons || [])])].map((id) => this.items.get(id)).filter(Boolean).map(leaf), off = (q, x, y, W2, H2) => Math.max(Math.abs(x - q.x) - q.rx - W2 / 2, Math.abs(y - q.y) - q.ry - H2 / 2);
      for (const id of [...line, ...(S.sons || [])]) {
        const it = this.items.get(id); if (!it) continue;
        const at = [(it.x - cam.x) * z + w / 2, (it.y - cam.y) * z + h / 2];
        if (at[0] < -40 || at[0] > w + 40 || at[1] < -40 || at[1] > h + 40) continue;
        const main = big(id), seen = at[0] > i.left && at[0] < w - i.right && at[1] > i.top && at[1] < h - i.bottom; /* من ورقته خلف البطاقة يبقى اسمه بجانبها ولا يُسحب إلى ما ظهر */
        if (this.fits(it, z) && !(main && it.fs * z < 16)) continue;
        const t = this.o.people.get(id).name, u = measure(t), fs = main ? (w < 700 ? 24 : 28) : w < 700 ? 18 : 20, W2 = u.w * fs + 4, H2 = (u.a + u.d) * fs + 2;
        const [sx, sy] = at, rx = ((it.o.box[2] - it.o.box[0]) / 2) * z * 0.9, ry = ((it.o.box[3] - it.o.box[1]) / 2) * z * 0.9;
        let best = null;
        const son = !line.includes(id); if (son) need++;
        for (const gap of son ? [4, 12, 24] : [5, 18, 36, 58]) for (let n = 0; n < 16; n++) {
          const a = (n * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a), dx = c * (rx + gap + W2 / 2), dy = s * (ry + gap + H2 / 2), x = sx + dx, y = sy + dy;
          let bad = cover(x - W2 / 2 - 3, y - H2 / 2 - 2, x + W2 / 2 + 3, y + H2 / 2 + 2) * (son ? 520 : 260) + gap * 0.9 + Math.abs(s) * 7;
          const rim = son ? 1 : 6, over = Math.max(0, i.left + rim - (x - W2 / 2)) + Math.max(0, x + W2 / 2 - (w - i.right - rim)) + Math.max(0, i.top + 6 - (y - H2 / 2)) + Math.max(0, y + H2 / 2 - (h - i.bottom - 6));
          if (seen) bad += Math.min(over, 60) * 5;
          const mine = off({ x: sx, y: sy, rx, ry }, x, y, W2, H2); for (const q of all) if (q.id !== id && off(q, x, y, W2, H2) < mine + 3) bad += 45;
          for (const q of out) { const ox = (q.W + W2) / 2 + 6 - Math.abs(q.sx + q.dx - x), oy = (q.H + H2) / 2 + 1 - Math.abs(q.sy + q.dy - y); if (ox > 0 && oy > 0) bad += 120 + Math.min(ox, oy) * 8; }
          if (!best || bad < best.bad) best = { bad, dx, dy, c, s, gap };
        }
        if (best.bad > 40) { if (son) continue; if (main && this.fits(it, z)) best = { dx: 0, dy: 0, c: 0, s: 0, gap: 0 }; } /* لا مكان خاليًا حول المختار: يُكتب على ورقته لا فوق أسماء غيره */
        out.push({ it, t, fs, W: W2, H: H2, big: main, son, sx, sy, dx: best.dx, dy: best.dy, c: best.c, s: best.s, gap: best.gap });
      }
      /* أسماء الأبناء تُكتب إن وسع المكان أكثرهم وإلا بقيت على أوراقهم وحدها */
      return out.filter((t) => t.son).length < need * 0.6 ? out.filter((t) => !t.son) : out;
    }
    /* مكان الاسم على الشاشة بالتكبير الحالي */
    spot(t, cam, w, h) {
      const z = cam.z, it = t.it, sx = (it.x - cam.x) * z + w / 2, sy = (it.y - cam.y) * z + h / 2, rx = ((it.o.box[2] - it.o.box[0]) / 2) * z * 0.9, ry = ((it.o.box[3] - it.o.box[1]) / 2) * z * 0.9;
      return { it, t: t.t, fs: t.fs, big: t.big, sx, sy, far: t.gap > 30, W: t.W, H: t.H, x: sx + t.c * (rx + t.gap + t.W / 2), y: sy + t.s * (ry + t.gap + t.H / 2) };
    }

    /* الشخص أو لافتة الجذور تحت النقطة */
    pick(sx, sy) {
      const [x, y] = this.toWorld(sx, sy), slack = 14 / this.cam.z, g = pen;
      g.setTransform(1, 0, 0, 1, 0, 0);
      const inside = (o) => x > o.box[0] && x < o.box[2] && y > o.box[1] && y < o.box[3] && g.isPointInPath(o.path, x, y);
      for (const it of this.roots) if (inside(it.o)) return it.id;
      for (let i = this.board.order.length - 1; i >= 0; i--) { const { id, o } = this.board.order[i]; if (id && inside(o)) return id; }
      let best = null, bd = slack;
      for (const it of this.items.values()) {
        const dx = Math.max(it.o.box[0] - x, 0, x - it.o.box[2]), dy = Math.max(it.o.box[1] - y, 0, y - it.o.box[3]), q = Math.hypot(dx, dy) + Math.hypot(it.x - x, it.y - y) * 0.05;
        if (q < bd) { bd = q; best = it.id; }
      }
      if (best) return best;
      bd = 6 / this.cam.z;
      for (const it of this.items.values()) if (it.limb) { const q = reachOf(it.limb.P, x, y); if (q < bd) { bd = q; best = it.id; } }
      return best;
    }

    /* المرور بالفأرة والضغط. وما يحرّك الشجرة في tree-move.js */
    bind() {
      const c = this.c, pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, over = (id, p) => { if (this.o.onHover) this.o.onHover(rooted(id) ? null : id, p); };
      const leave = () => { if (this.hover) { this.hover = null; this.draw(); } over(null); };
      const look = (p) => { if (this.growing && this.growing()) return; const id = this.pick(p[0], p[1]); if (id !== this.hover) { this.hover = id; c.style.cursor = id ? "pointer" : this.o.pan ? "grab" : ""; this.draw(); over(id, p); } else if (id) over(id, p); };
      const choose = (p) => { const id = this.pick(p[0], p[1]); this.hover = null; over(null); if (rooted(id)) { if (this.o.onRoot) this.o.onRoot(+id.slice(1)); } else if (this.o.onPick) this.o.onPick(id); return id; };
      c.addEventListener("pointerleave", leave);
      if (this.o.pan) { window.FzTreeMove(this, { pos, look, leave, choose }); return; }
      c.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") look(pos(e)); });
      c.addEventListener("click", (e) => choose(pos(e)));
    }
  }

  TreeView.GROUND = GROUND; TreeView.W = W;
  TreeView.pen = { canvas, word, banner, measure, outline, halves, picture, breath, insist, limbPath, skyline, dunes, earth, INK, PAPER, DEEP, TONES, DIM, grey, dusk, spread }; /* لبقية ملفات الشجرة */
  /* أول ما يُرى من الرسم يُجلب ويُفك قبل أن تُفتح الصفحة (js/app-go.js) */
  TreeView.ahead = () => { for (const k of board ? [] : ["0", "house"]) if (!early.has(k)) { const b = bring(k); early.set(k, b); b.catch(() => early.delete(k)); } };
  /* والشجرة التي حلّت غيرها مكانها يُغلق جرسها، فهو يُبقيها في الذاكرة ما دام مفتوحًا، وتُفرّغ لوحات ورقها */
  TreeView.close = () => { bell.port1.close(); for (const c of Object.values(board ? board.paper : {})) if (c.getContext) c.width = 0; };
  window.FzTreeView = TreeView;
})();
