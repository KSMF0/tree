/* مكان من أُضيف إلى الشجرة بعد رسمها، ومن حُذف منها ومن صُحح اسمه. والبنات كلهن يُوضعن هنا: الرسم للرجال وحدهم لأن ملفاته تُفتح بلا كلمة مرور.
   أبناء كل رجل وبناته حول طرف غصنه بأغصان قصيرة كالمروحة كما رتبهم الرسم. فالمولود يوضع بين إخوته ثم يكبر في مكانه شيئًا فشيئًا ويدفع من حوله بقدر ما يحتاج:
   الورقة وغصنها واسمها معًا، ثم أبوه بمن معه، فإن لم يكفِ خرجوا عن طرف الشجرة. وكل من ابتعد يُشد إلى مكانه، فلا يتحرك إلا القريب وبأقل ما يمكن.
   يُجرّب أكثر من موضع حول الأب ويبقى أقلها إزاحة، فإن لم يتسع واحد منها ضاقت الفراغات، ثم صغرت الأوراق الصغيرة حولها قليلًا.
   الترتيب ثابت، والحساب جمع وضرب وقسمة وجذر لا غير، فتخرج الشجرة نفسها في كل جوال: Math.sin وأخواتها تختلف في آخر رقم من متصفح إلى آخر.
   وما حُسب يُحفظ خطوة خطوة ومع كل خطوة بصمة ما كان حولها، فلا يُعاد من أجل مولود اليوم حساب من قبله إلا من جاوره.
   الاستعمال: FzTreeGrow(A, K, people, kept) مولّد يقف بعد كل دفعة قصيرة حتى لا تتوقف الصفحة. A أرقام الرسم و K أرقام أوراقه (data/art/leaves.js) و kept ما حُفظ من قبل.
   ويعيد {art, kept}: الأوراق والأغصان واللافتات بصفوف مثل صفوف tree-art.js نفسها، ومعها late من أُضيف، و was ما تغيّر منها كما كان، و moved من تغيّر. ورسمها في tree-ink.js
   وبين كل مولود والذي بعده يقف عند true: من أجابه بها أخذ {art, kept} لمن عُرف مكانه إلى الآن */
(function whole() {
  "use strict";
  const { sqrt, abs, min, max, round, floor, ceil } = Math, sq = (v) => v * v;

  /* ---------- ما يُراد، بوحدات الرسم ---------- */
  const TWIG = 30, GAP = { son: 3, father: 7, other: 3 }, LIMB = 5, WOOD = 7, ROOT = 4, SLACK = 0.5; /* ما يظهر من الغصن، والفراغ بين الورقة وورقة أخيها وأبيها وغيرهما، وبين الورقة وغصن غيرها، وبين غصنين، وبين أغصان الإخوة. وما كان في الرسم أضيق من ذلك يضيق إلى نصفه، فتخف الدفعة كلما ابتعدت ولا تصل إلى آخر الشجرة */
  const FONT = [19, 25.5, 33, 39, 44, 49, 54], LEAD = 1.15; /* حروف الاسم على عدد الأجيال من بعد صاحبه كما في tree-studio/tree/lab/sizes.mjs، وكم يزيد الأب على ابنه على الأقل */
  const ASPECT = [1.2, 1.5, 1.8, 2.2, 2.6, 3, 3.5, 4.2], MIDDLE = 5.98; /* نسب الأسماء التي قيست بها الأوراق، ومساحة ورقة الاسم المعتاد */
  const girth = (n) => 2 + 2.3 * sqrt(n); /* نصف غلظ الغصن على عدد من يحملهم */
  /* التليين درجات في المحاولة نفسها كلما ضاق المكان: كم يبقى من الفراغات، وكم يكبر الآباء مع أبنائهم، وكم يخف الثقيل حتى يتحرك، وإلى أي بعد يتحرك الناس. ومن الدرجة SHRINK تصغر الأوراق، ولا تصغر عن LEAST */
  const EASE = [[1, 1, 0, 300], [0.8, 1, 1, 300], [0.7, 0.4, 2, 380], [0.7, 0, 3, 450], [0.7, 0, 3, 600], [0.6, 0, 3, 1e4], [0.5, 0, 3, 1e4], [0.4, 0, 3, 1e4], [0.3, 0, 3, 1e4]], SHRINK = 5, LEAST = 0.5;
  const OPEN = 16, REST = 8, CLEAN = 180, HOT = [99, 8, 6, 5], LATE = [12, 6, 4, 3]; /* خطوات النمو ثم الهدوء ثم تصفية ما بقي من تداخل، ومتى يُنتقل إلى الدرجة التالية وقت النمو وبعده */
  const SEATS = 12, TRY = 4, CALM = 90; /* مواضع تُعرف حول الأب، وكم يُجرّب منها، وكلفة يُكتفى بها فلا يُجرّب غيره */
  const TOL = 0.3, PASS = 0.4, SKIN = 12, FAR = 24, STEP = 5, OLD = 2, EVEN = 48; /* تداخل لا يُرى، وكم يتحرك الاثنان قبل أن يُعاد البحث بينهما، وأقصى دفعة، وما كان متداخلًا في الرسم نفسه، وعدد الجهات حول الأب */
  const DESERT = 2330, RIM = 40, EDGY = 14; /* الرمل من تحت الشجرة: من عليه ورقته أو غصنه لا يتحرك، فلا يُعرف ما وراءهما من الرسم. وما يبقى خاليًا من حافة اللوحة. وعند ورقة الأب إلى بُعد EDGY منها يخرج أبناؤه غصنًا واحدًا فلا يُعد بينهم تقاطع */

  /* جيب وجيب تمام بضرب وجمع */
  const RAD = 0.017453292519943295, cos = (d) => { const x = d * RAD, y = x * x; return 1 - y / 2 + (y * y) / 24 - (y * y * y) / 720; }, sin = (d) => { const x = d * RAD, y = x * x; return x * (1 - y / 6 + (y * y) / 120 - (y * y * y) / 5040); };
  const unit = (x, y) => { const l = sqrt(x * x + y * y) || 1; return [x / l, y / l]; };
  const RING = Array.from({ length: EVEN }, (_, i) => { const h = (i > 24 ? i - 48 : i) * 1.875, c = cos(h), s = sin(h), c2 = c * c - s * s, s2 = 2 * s * c; return [c2 * c2 - s2 * s2, 2 * s2 * c2]; });
  const sign = (text) => { let a = 5381, b = 52711; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = (Math.imul(a, 33) ^ c) | 0; b = (Math.imul(b, 31) + c) | 0; } return (a >>> 0) * 2097152 + (b >>> 11); };

  /* ضجيج ناعم بين -1 و 1 كما في tree-studio/tree/art/core.mjs: ارتجاف يد الحفار، ومنه حد الشجرة وخطوطها في tree-ink.js */
  const hash = (i, j) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, mix = (a, b, t) => a + (b - a) * t;
  const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) - 0.5) * 2; };

  /* عرض الاسم وارتفاعه من جدول الحروف لا من المتصفح، فلكل متصفح رقم يختلف قليلًا */
  const APART = new Set([..."ءآأؤإاةدذرزوى "]);
  function letters(name, T) {
    const L = [...name.replace(/[\u064B-\u0652\u0670\u200c-\u200f]/g, "")]; let w = 0, a = 0, d = 0, tied = 0;
    for (let i = 0; i < L.length; i++) {
      let t = T[L[i] + L[i + 1]], next = 0; if (t) i++; else { t = T[L[i]]; next = L[i + 1] && L[i + 1] !== " " && L[i + 1] !== "ء" && T[L[i + 1]] && !APART.has(L[i]) ? 2 : 0; }
      if (!t) { t = [500, 700, 240]; tied = next = 0; } const k = (tied + next) * 3; w += t[k]; a = max(a, t[k + 1]); d = max(d, t[k + 2]); tied = next ? 1 : 0;
    }
    return { w: w / 1000, h: (a + d) / 1000 };
  }

  /* ---------- شكل الورقة ---------- */
  /* مجال المسافة: بُعد كل نقطة حول الورقة عن حدها، سالبًا في داخلها. يُحسب لكل شكل مرة ثم يُقرأ منه القرب والجهة بلا مرور على الحد كله. Q ما بين نقطتين منه */
  const EDGE = 60, fields = new Map();
  function field(o, Q) {
    let f = fields.get(o); if (f) return f;
    const n = o.length; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n; i += 2) { x0 = min(x0, o[i]); x1 = max(x1, o[i]); y0 = min(y0, o[i + 1]); y1 = max(y1, o[i + 1]); }
    x0 -= EDGE; y0 -= EDGE; const w = ceil((x1 + EDGE - x0) / Q) + 1, h = ceil((y1 + EDGE - y0) / Q) + 1, N = w * h, px = new Float64Array(N).fill(1e6), py = new Float64Array(N).fill(1e6), d2 = new Float64Array(N).fill(1e12), D = new Float64Array(N);
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const ax = o[j], ay = o[j + 1], dx = o[i] - ax, dy = o[i + 1] - ay, l = dx * dx + dy * dy || 1;
      const u0 = max(0, floor((min(ax, o[i]) - x0) / Q) - 1), u1 = min(w - 1, ceil((max(ax, o[i]) - x0) / Q) + 1), v0 = max(0, floor((min(ay, o[i + 1]) - y0) / Q) - 1), v1 = min(h - 1, ceil((max(ay, o[i + 1]) - y0) / Q) + 1);
      for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const x = x0 + u * Q, y = y0 + v * Q; let t = ((x - ax) * dx + (y - ay) * dy) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax + dx * t, qy = ay + dy * t, e = sq(qx - x) + sq(qy - y), c = v * w + u; if (e < d2[c]) { d2[c] = e; px[c] = qx; py[c] = qy; } }
    }
    /* أقرب نقطة من الحد تنتقل من خانة إلى جارتها ذهابًا وإيابًا */
    const take = (c, u, v, k) => { const e = sq(x0 + u * Q - px[k]) + sq(y0 + v * Q - py[k]); if (e < d2[c]) { d2[c] = e; px[c] = px[k]; py[c] = py[k]; } };
    for (let r = 0; r < 2; r++) {
      for (let v = 0, c = 0; v < h; v++) for (let u = 0; u < w; u++, c++) { if (u) take(c, u, v, c - 1); if (v) { take(c, u, v, c - w); if (u) take(c, u, v, c - w - 1); if (u < w - 1) take(c, u, v, c - w + 1); } }
      for (let v = h - 1, c = N - 1; v >= 0; v--) for (let u = w - 1; u >= 0; u--, c--) { if (u < w - 1) take(c, u, v, c + 1); if (v < h - 1) { take(c, u, v, c + w); if (u < w - 1) take(c, u, v, c + w + 1); if (u) take(c, u, v, c + w - 1); } }
    }
    for (let v = 0; v < h; v++) {
      const y = y0 + v * Q, X = []; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if (o[i + 1] > y !== o[j + 1] > y) X.push(((o[j] - o[i]) * (y - o[i + 1])) / (o[j + 1] - o[i + 1]) + o[i]); X.sort((a, b) => a - b);
      for (let u = 0, k = 0; u < w; u++) { while (k < X.length && X[k] <= x0 + u * Q) k++; D[v * w + u] = sqrt(d2[v * w + u]) * (k & 1 ? -1 : 1); }
    }
    /* نقاط من الحد تكفي لقياس القرب: زواياه كلها، وما بينها على مسافات */
    const m = n / 2, keep = new Uint8Array(m + 1), thin = (a, b) => {
      const ax = o[a * 2], ay = o[a * 2 + 1], B = (b * 2) % n, dx = o[B] - ax, dy = o[B + 1] - ay, l = dx * dx + dy * dy || 1; let most = sq(Q * 0.42), k = -1;
      for (let i = a + 1; i < b; i++) { let t = ((o[i * 2] - ax) * dx + (o[i * 2 + 1] - ay) * dy) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = sq(ax + dx * t - o[i * 2]) + sq(ay + dy * t - o[i * 2 + 1]); if (e > most) { most = e; k = i; } }
      if (k > 0) { keep[k] = 1; thin(a, k); thin(k, b); }
    }, half = m >> 1, S = []; keep[0] = keep[half] = 1; thin(0, half); thin(half, m);
    for (let a = 0, b; a < m; a = b) { b = a + 1; while (b < m && !keep[b]) b++; const B = (b * 2) % n, dx = o[B] - o[a * 2], dy = o[B + 1] - o[a * 2 + 1], parts = max(1, round(sqrt(dx * dx + dy * dy) / 26)); for (let k = 0; k < parts; k++) S.push(o[a * 2] + (dx * k) / parts, o[a * 2 + 1] + (dy * k) / parts); }
    f = { Q, x: x0, y: y0, w, h, D, S }; fields.set(o, f); return f;
  }
  /* بُعد النقطة (X, Y) من وسط الورقة b عن حدها، و GX و GY الجهة التي يزيد فيها */
  let GX = 0, GY = 0;
  function near(b, X, Y) {
    const F = b.F, w = F.w, mu = w - 1.001, mv = F.h - 1.001; let u = b.u0 + b.ux * X + b.uy * Y, v = b.v0 + b.vx * X + b.vy * Y, out = 0;
    if (u < 0 || v < 0 || u > mu || v > mv) { const cu = u < 0 ? 0 : u > mu ? mu : u, cv = v < 0 ? 0 : v > mv ? mv : v; out = sqrt(sq(u - cu) + sq(v - cv)) * F.Q; u = cu; v = cv; }
    const i = u | 0, j = v | 0, a = u - i, c = v - j, k = j * w + i, D = F.D, p = D[k], q = D[k + 1], r = D[k + w], s = D[k + w + 1], gu = (q - p) * (1 - c) + (s - r) * c, gv = (r - p) * (1 - a) + (s - q) * a;
    GX = gu * b.ux + gv * b.vx; GY = gu * b.uy + gv * b.vy; return ((p * (1 - a) + q * a) * (1 - c) + (r * (1 - a) + s * a) * c + out) * b.kg;
  }

  /* ورقة أو لافتة ومعها غصنها. x و y مكانها في الرسم و dx و dy ما تحركته، و bx و by ما انثنى به وسط غصنها، و g كم كبرت و th كم غلظ غصنها، و im خفتها: صفر لا يتحرك */
  class Body {
    constructor(id) {
      this.i = 0; this.id = id; this.p = this.f = this.row = this.F = this.o = this.L = this.rim = this.hand = this.W = this.had = this.was = this.from = this.spot = this.off = this.z = this.home = null; this.kids = [];
      this.late = this.rib = this.held = this.wall = this.on = this.up = false; this.s = -1; this.size = this.size0 = this.m = 1; this.t = this.r = this.age = 0;
      /* الكسور تُعرّف كسورًا من أولها حتى لا يبطئ المتصفح في وسط الحساب */
      this.x = this.y = this.dx = this.dy = this.bx = this.by = this.tx = this.ty = this.away = this.im = this.im0 = this.bm = this.path = this.cx = this.cy = this.k = this.R = this.ux = this.uy = this.vx = this.vy = this.u0 = this.v0 = this.kg = this.ring = this.sx = this.sy = this.lx = this.ly = this.turn = this.fs = this.cost = 0.5;
      this.x = this.y = this.dx = this.dy = this.bx = this.by = this.im = this.im0 = this.bm = this.path = this.ring = this.tx = this.ty = this.away = 0; this.g = this.G = this.th = this.T = 0.5; this.g = this.G = this.th = this.T = 1; this.sought = this.combed = 0.5; this.sought = this.combed = -1; this.type = 0.5; this.type = FONT[0];
    }
  }
  /* الغصن نقاط على مسافات: موضعها وغلظها وكم مضى من طوله. وغصن المولود يُحسب من جديد كلما تحرك هو أو أبوه */
  class Wood { constructor(n) { this.n = n; this.X = new Float64Array(n); this.Y = new Float64Array(n); this.R = new Float64Array(n); this.T = new Float64Array(n); this.fx = this.fy = this.mx = this.my = this.x0 = this.y0 = this.x1 = this.y1 = 0.5; this.fx = this.fy = this.mx = this.my = 0; } }
  function wood(P) {
    const X = [], Y = [], R = [], T = []; let L = 0, u = 0; for (let i = 3; i < P.length; i += 3) L += sqrt(sq(P[i] - P[i - 3]) + sq(P[i + 1] - P[i - 2]));
    for (let i = 3; i < P.length; i += 3) { const dx = P[i] - P[i - 3], dy = P[i + 1] - P[i - 2], l = sqrt(dx * dx + dy * dy), n = max(1, ceil(l / min(P[i + 2] < 5 ? 5 : 8, L / 12))); for (let k = i > 3 ? 1 : 0; k <= n; k++) { const t = k / n; X.push(P[i - 3] + dx * t); Y.push(P[i - 2] + dy * t); R.push(P[i - 1] + (P[i + 2] - P[i - 1]) * t); T.push((u + l * t) / (L || 1)); } u += l; }
    const W = new Wood(X.length); W.X.set(X); W.Y.set(Y); W.R.set(R); W.T.set(T); W.x0 = W.y0 = 1e9; W.x1 = W.y1 = -1e9;
    for (let i = 0; i < W.n; i++) { const r = R[i]; W.x0 = min(W.x0, X[i] - r); W.y0 = min(W.y0, Y[i] - r); W.x1 = max(W.x1, X[i] + r); W.y1 = max(W.y1, Y[i] + r); } return W;
  }
  /* اثنان قريبان: ورقتان أو ورقة وغصن أو غصنان. want الفراغ المطلوب بينهما، و rest ما كان بينهما في الرسم إن كان أقل، و A و B النقاط القريبة منهما */
  class Pair { constructor(k, a, b, want, F) { this.k = k; this.a = a; this.b = b; this.want = want; this.F = F; this.rest = this.more = this.wake = this.old = 0.5; this.rest = 1e9; this.more = 0; this.wake = this.old = -1; this.close = 0; this.A = this.B = this.at = null; this.na = this.nb = this.age = this.held = 0; this.sx = this.sy = 0.5; this.sx = this.sy = 0; this.torn = false; } }

  window.FzTreeGrow = function* (A, K, people, kept) {
    const N = [], at = new Map(), woods = [], forms = [], wall = new Body("trunk"), sky = (x) => { const u = max(0, min(A.sky.length - 1.001, (x - A.area[0]) / 32)), i = floor(u); return A.sky[i] + (A.sky[i + 1] - A.sky[i]) * (u - i); };
    /* مساحة الشكل ومركزه */
    const form = (s) => {
      if (forms[s]) return forms[s];
      const o = A.shapes[s], n = o.length; let area = 0, cx = 0, cy = 0; for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const c = o[j] * o[i + 1] - o[i] * o[j + 1]; area += c; cx += (o[j] + o[i]) * c; cy += (o[j + 1] + o[i + 1]) * c; }
      return (forms[s] = { o, area: abs(area) / 2, cx: cx / 3 / area, cy: cy / 3 / area });
    };
    const trunkMan = (f) => f.rib && !f.W; /* من لافتته على الجذع يخرج أبناؤه من حولها كلها */

    /* ---------- من في الرسم ومن بقي منهم ---------- */
    const rows = [...A.leaf.map((l, i) => ({ id: l[0], s: l[1], m: l.slice(2, 8), l, i })), ...A.rib.filter((r) => typeof r.k === "number").map((r, i) => ({ id: r.k, s: r.s, m: r.m, r, i: A.leaf.length + i }))], hung = new Map(), depth = new Map();
    for (const w of rows) { const l = A.limb[w.id]; if (l && l[0]) { if (!hung.has(l[0])) hung.set(l[0], []); hung.get(l[0]).push(w.id); } }
    const beneath = (id) => { let q = depth.get(id); if (!q) { q = [0, 1]; for (const k of hung.get(id) || []) { const s = beneath(k); q[0] = max(q[0], s[0] + 1); q[1] += s[1]; } depth.set(id, q); } return q; }; /* كم جيلًا تحته في الرسم، وكم رجلًا هو ومن تحته */
    /* يبقى من في الشجرة إن بقي عند أبيه نفسه وبقي أبوه. ومن طال اسمه فلم تسعه ورقته ولا ذرية له تُختار له ورقة أخرى في مكانه */
    const names = new Map(rows.map((w, i) => [w.id, K.names[i]])), stays = new Map(), stay = (id) => { let ok = stays.get(id); if (ok === undefined) { stays.set(id, false); const p = people.get(id), l = A.limb[id]; ok = !!p && !!p.name && (!l || (l[0] || K.from[id]) === p.f) && (!p.f || stay(p.f)); stays.set(id, ok); } return ok; };
    const homes = new Map(), wide = [], fathers = new Set([...people.values()].map((p) => p.f)), drawn = (w) => { const f = form(w.s), [a, b, c, d, e, g] = w.m; return [a * f.cx + c * f.cy + e, b * f.cx + d * f.cy + g]; }, gone = [];
    for (const w of rows) {
      if (!(w.i % 150)) yield; if (!stay(w.id)) { gone.push(w); continue; }
      const p = people.get(w.id), tight = w.l && names.get(w.id) !== sign(p.name) ? (letters(p.name, K.letters).w * w.l[11]) / w.l[12] : 1, [x, y] = drawn(w), kids = beneath(w.id);
      if (tight > 1.2 && kids[1] === 1 && !fathers.has(p.id)) { homes.set(p.id, [x, y]); gone.push(w); continue; }
      const b = new Body(p.id); b.i = N.length; b.p = p; b.row = w; b.s = w.s; b.x = x; b.y = y; b.rib = !!w.r; b.type = FONT[min(6, kids[0])]; b.size = b.size0 = kids[1]; N.push(b); at.set(p.id, b); if (tight > 1.2) wide.push([b, min(1.6, tight / 1.12)]);
    }
    let armed = false; /* المجالات لا تُحسب إن كان كل ما يلزم محفوظًا */
    const dress = (b, s, L) => { const f = form(s); b.s = s; b.o = f.o; b.L = L.slice(0, 4); b.cx = f.cx; b.cy = f.cy; b.k = sqrt(L[0] * L[0] + L[1] * L[1]); let r = 0; for (let i = 0; i < f.o.length; i += 2) { const x = f.o[i] - f.cx, y = f.o[i + 1] - f.cy; r = max(r, sq(L[0] * x + L[2] * y) + sq(L[1] * x + L[3] * y)); } b.R = sqrt(r); if (armed) shape(b); };
    const shape = (b) => { const F = (b.F = field(b.o, b.rib ? 5 : 8)), L = b.L, S = F.S, R = (b.rim = new Float64Array(S.length)); for (let i = 0; i < S.length; i += 2) { const x = S[i] - b.cx, y = S[i + 1] - b.cy; R[i] = L[0] * x + L[2] * y; R[i + 1] = L[1] * x + L[3] * y; } pose(b); };
    const pose = (b) => { if (b.W && !b.late) { const e = b.W.n - 1; b.tx = (b.W.X[e] - b.x) * (b.g - 1); b.ty = (b.W.Y[e] - b.y) * (b.g - 1); } if (!armed) return; const [a, c, d, e] = b.L, Q = b.F.Q, q = (a * e - c * d) * b.g * Q; b.ux = e / q; b.uy = -d / q; b.vx = -c / q; b.vy = a / q; b.u0 = (b.cx - b.F.x) / Q; b.v0 = (b.cy - b.F.y) / Q; b.kg = b.k * b.g; };
    for (const b of N) { if (!(b.i % 150)) yield; dress(b, b.s, b.row.m); }
    wall.i = 8000; wall.wall = true; wall.W = wood(A.trunk);
    for (const b of N) { if (!(b.i % 60)) yield; const l = A.limb[b.row.id]; b.f = l && !l[0] ? wall : at.get(b.p.f) || null; if (b.f) b.f.kids.push(b); if (l) { b.W = wood(l.slice(3)); woods.push(b); } b.held = b.y > DESERT || !!(b.W && b.W.Y.some((y, i) => y > DESERT && abs(b.W.X[i] - 1537) > 110)); b.im0 = b.rib || b.held ? 0 : 1 / (1 + 0.35 * (b.size - 1)); }
    woods.push(wall);
    function* arm() { armed = true; for (const b of N) if (b.o) { const fresh = !fields.has(b.o); shape(b); if (fresh) yield; } }

    /* ---------- المولود: ورقته وغصنه ومواضعه حول أبيه ---------- */
    const LEAVES = Object.keys(K.leaf).map(Number);
    /* مساحة ورقته من اسمه */
    const want = (name) => { const m = letters(name, K.letters), need = LEAVES.map((s) => { let b = 0; K.leaf[s].fit.forEach((t, i) => { b = max(b, min(t[0] / m.w, t[0] / ASPECT[i] / m.h)); }); return b / sqrt(form(s).area); }).sort((a, b) => a - b); return { w: m.w, h: m.h, area: max(MIDDLE * 0.66, min(MIDDLE * 1.45, 1 / sq(need[floor(need.length * 0.6)]))) * sq(FONT[0]) }; };
    /* يلبس الورقة s بحجم k، معكوسة إن كان m سالبًا، ومائلة r درجات، واسمه في موضعه t منها */
    const wear = (n, s, k, m, r, t, fs) => { const f = form(s), c = cos(r), d = sin(r), L = [c * k * m, d * k * m, -d * k, c * k], q = K.leaf[s], put = (x, y) => [L[0] * (x - f.cx) + L[2] * (y - f.cy), L[1] * (x - f.cx) + L[3] * (y - f.cy)], fit = q.fit[t]; [n.sx, n.sy] = put(q.stem[0], q.stem[1]); [n.lx, n.ly] = put(fit[2], fit[3]); n.turn = fit[1] * m + r; n.fs = fs; n.m = m; n.r = r; n.t = t; n.look = [s, k, m, r, t, fs]; dress(n, s, L); };
    /* أي ورقة تليق به وهو في جهة u من أبيه: ساقها إلى أبيه، واسمها قريب من الأفقي، ولا تشبه ما حولها */
    function choose(n, ux, uy) {
      const z = n.z, x0 = n.x + n.dx, y0 = n.y + n.dy, by = new Map(); mark(x0, y0, 190); for (const o of N) if (o !== n && !o.rib && sq(o.x + o.dx - x0) + sq(o.y + o.dy - y0) < 36100) by.set(o.s, (by.get(o.s) || 0) + 0.22); let best = null, low = 1e9;
      for (const s of LEAVES) {
        const f = form(s), q = K.leaf[s]; let b = 0, t = 0; q.fit.forEach((v, i) => { const e = min(v[0] / z.w, v[0] / ASPECT[i] / z.h); if (e > b) { b = e; t = i; } });
        const k = round(max(sqrt((0.86 * z.area) / f.area), min(sqrt((1.16 * z.area) / f.area), FONT[0] / b)) * 10000) / 10000, fs = round(min(FONT[0] * 1.12, b * k) * 100) / 100, small = max(0, 1 - fs / FONT[0]), sx = q.stem[0] - f.cx, sy = q.stem[1] - f.cy, sl = sqrt(sx * sx + sy * sy), base = (by.get(s) || 0) + small * small * 60 + ((k * k * f.area) / z.area - 0.9) * 0.9;
        for (let m = 1; m > -2; m -= 2) for (let r = -20; r <= 20; r += 5) {
          const a = q.fit[t][1] * m + r, c = cos(r), d = sin(r), x = (sx * m * c - sy * d) / sl, y = (sx * m * d + sy * c) / sl, off = sqrt(max(0, 2 + 2 * (ux * x + uy * y))) / RAD / 36, cost = base + off * off + sq(a / 26) * 0.9 + max(0, (abs(a) - 38) / 8);
          if (cost < low) { low = cost; best = [s, k, m, r, t, fs]; }
        }
      }
      n.cost = low; if (n.look && best.every((v, i) => v === n.look[i])) return false; wear(n, ...best); return true;
    }
    /* غصنه ثنية واحدة سهلة من وسط أبيه إلى ساق ورقته، تهتز به يد الحفار قليلًا كأغصان الرسم */
    const easy = (v) => v * v * (3 - 2 * v), ramp = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : easy(v)), hand = (tag) => { const H = new Float64Array(48), s = abs(tag) % 9973; for (let i = 0; i < 48; i++) H[i] = (hash(s + i, i < 16 ? 7 : 9) - 0.5) * (i < 16 ? 2.85 : 1.75); return H; };
    const shaken = (H, z) => { const p = z / 64, q = z / 27 + 16, i = p > 14 ? 14 : p | 0, j = q > 46 ? 46 : q | 0; return H[i] + (H[i + 1] - H[i]) * easy(min(1, p - i)) + H[j] + (H[j + 1] - H[j]) * easy(min(1, q - j)); };
    function way(n, anew) {
      const f = n.f, sx = f.x + f.dx, sy = f.y + f.dy, ex = n.dx + n.sx * n.g, ey = n.dy + n.sy * n.g, lx = ex - sx, ly = ey - sy, l = sqrt(lx * lx + ly * ly) || 1, dx = lx / l, dy = ly / l, a = unit(-n.sx, -n.sy), t = unit(a[0] * 0.55 + dx * 0.45, a[1] * 0.55 + dy * 0.45), m = max(8, ceil(l / 5));
      let W = anew ? null : n.W; if (!W || W.n < m || W.n > m * 1.6 + 4) { const c = ceil(m * 1.25) + 1; W = n.W = new Wood(c); n.age++; for (let i = 0; i < c; i++) { W.T[i] = i / (c - 1); W.R[i] = girth(1) * (1 - 0.42 * W.T[i]); } }
      const bx = sx + dx * l * 0.4, by = sy + dy * l * 0.4, cx = ex - t[0] * l * 0.3, cy = ey - t[1] * l * 0.3, H = n.hand || (n.hand = hand(n.tag)); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < W.n; i++) { const u = W.T[i], v = 1 - u, p = v * v * v, q = 3 * v * v * u, r = 3 * v * u * u, s = u * u * u, z = l * u, h = shaken(H, z) * ramp(z / 30) * ramp((l - z) / 26), x = p * sx + q * bx + r * cx + s * ex - dy * h, y = p * sy + q * by + r * cy + s * ey + dx * h; W.X[i] = x; W.Y[i] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      W.x0 = x0 - 6; W.y0 = y0 - 6; W.x1 = x1 + 6; W.y1 = y1 + 6; W.fx = f.dx; W.fy = f.dy; W.mx = n.dx; W.my = n.dy;
    }
    /* نقاط غصن حيث هو الآن */
    const P1 = new Float64Array(6000), P2 = new Float64Array(6000);
    function place(m, P) {
      const W = m.W, l = m.late, f = m.f, e = W.n - 1, fx = (f ? f.dx : 0) - (l ? W.fx : 0), fy = (f ? f.dy : 0) - (l ? W.fy : 0), mx = m.dx + m.tx - (l ? W.mx : 0), my = m.dy + m.ty - (l ? W.my : 0);
      for (let i = 0; i <= e; i++) { const t = W.T[i], q = l ? 0 : 4 * t * (1 - t); P[2 * i] = W.X[i] + fx * (1 - t) + mx * t + m.bx * q; P[2 * i + 1] = W.Y[i] + fy * (1 - t) + my * t + m.by * q; }
    }
    /* جهات أبناء الأب من وسطه، وجهة غصنه هو */
    const dirs = (f) => {
      const out = [], own = !trunkMan(f), fx = f.x + f.dx, fy = f.y + f.dy;
      for (const n of f.kids) if (n.W && (n.late || own)) { const W = n.W, e = W.n - 1, u = unit((n.late ? n.dx + n.sx * n.g : W.X[e] + n.dx) - fx, (n.late ? n.dy + n.sy * n.g : W.Y[e] + n.dy) - fy); u.n = n; out.push(u); }
      if (f.W) { const W = f.W; let i = W.n - 1; while (i > 0 && sq(W.X[i] - W.X[W.n - 1]) + sq(W.Y[i] - W.Y[W.n - 1]) < 3600) i--; const u = unit(W.X[i] - (f.late ? fx : f.x), W.Y[i] - (f.late ? fy : f.y)); u.back = true; out.push(u); } return out;
    };
    /* كلما كثر الأبناء حول الأب طالت أغصانهم حتى تتسع الدائرة لهم */
    const reachOf = (f) => (trunkMan(f) ? max(TWIG, f.kids.length * 3 - 60) : max(TWIG, f.kids.length * 12.1 + 6 - sqrt(form(f.s).area / 3.1416) * f.k * f.G - 34));
    /* المواضع حول الأب من أولاها: في كل جهة وعلى أبعاد، بثمن ما يزحمه من ورق وغصن، وقربه من إخوته، وطول غصنه، وما يعترض طريقه */
    const AROUND = 420;
    function seats(n) {
      const f = n.f, TG = reachOf(f), D = dirs(f).filter((d) => d.n !== n), fx = f.x + f.dx, fy = f.y + f.dy, g0 = f.g, out = unit(fx - 1536, fy - 1500), num = f.kids.length + 1, apart = min(1.1, 5.03 / num), L = [], S = [], C = [], home = n.home && unit(n.home[0] - fx, n.home[1] - fy); mark(fx, fy, AROUND);
      for (const o of N) if (o !== f && o !== n && sq(o.x + o.dx - fx) + sq(o.y + o.dy - fy) < AROUND * AROUND) L.push(o);
      for (const m of woods) { const W = m.W; if (m === n || W.x0 > fx + AROUND || W.x1 < fx - AROUND || W.y0 > fy + AROUND || W.y1 < fy - AROUND) continue; place(m, P1); const own = m.f === f || m === f; for (let i = 0; i < W.n; i += 2) { const x = P1[2 * i] - fx, y = P1[2 * i + 1] - fy; if (x * x + y * y < AROUND * AROUND) S.push(x, y, W.R[i] * m.th, own ? 1 : m.wall ? 2 : 0); } }
      f.g = f.G; pose(f);
      const full = (x, y) => { let c = 0; for (const o of L) { const X = x + fx - o.x - o.dx, Y = y + fy - o.y - o.dy, q = o.R * o.g + 36; if (X * X + Y * Y < q * q) { const d = near(o, X, Y); if (d < 36) c += (36 - d) * (o.rib ? 3 : o.late ? 1.6 : 1); } } for (let i = 0; i < S.length; i += 4) { const X = S[i] - x, Y = S[i + 1] - y, w = S[i + 2], q = X * X + Y * Y; if (q < sq(40 + w) && !(S[i + 3] === 1 && sq(S[i]) + sq(S[i + 1]) < 8100)) c += (40 + w - sqrt(q)) * (S[i + 3] === 2 ? 1.5 : 0.12 + 0.03 * w); } return c; };
      const air = (x, y) => { let d = 60; for (const o of L) { const X = x + fx - o.x - o.dx, Y = y + fy - o.y - o.dy, q = o.R * o.g + 10; if (X * X + Y * Y < q * q) d = min(d, near(o, X, Y)); } return d; };
      const bar = (x, y) => { let d = 60; for (let i = 0; i < S.length; i += 4) if (S[i + 3] !== 1) d = min(d, sqrt(sq(S[i] - x) + sq(S[i + 1] - y)) - S[i + 2]); return d; };
      for (let a = 0; a < EVEN; a++) {
        const u = RING[a], turn = -(u[0] * out[0] + u[1] * out[1]) * 14 + (trunkMan(f) ? abs(u[1]) * 200 : 0) + (home ? (1 - u[0] * home[0] - u[1] * home[1]) * 120 : 0); let r = 6, open = true, thick = 0; while (r < 420 && near(f, u[0] * r, u[1] * r) < 6) r += 4; const start = r; while (r < 420 && near(f, u[0] * r, u[1] * r) < TG) { if (bar(u[0] * r, u[1] * r) < 4) open = false; r += 6; } const rim = r + 34;
        for (let k = 0; k < 7; k++) {
          const R = rim + k * 30, x = u[0] * R, y = u[1] * R; let c = turn + k * 45;
          if (k || open) for (let q = k ? R - 30 : r; q <= R; q += 10) { const X = u[0] * q, Y = u[1] * q; if (bar(X, Y) < 6) open = false; else if (k) { const e = air(X, Y); if (e < -16) open = false; else if (e < 6) thick += 6 - e; } }
          if (k && (!open || air(x, y) < 4)) { if (!open) break; continue; }
          if (!open) c += 60;
          for (const d of D) { const l = sqrt(sq(u[0] - d[0]) + sq(u[1] - d[1])), w = d.back ? apart * 1.15 : abs(d.n.ring - k * 30) > 50 ? 0.5 : apart; if (l < w) c += sq(1 - l / w) * 420; }
          C.push({ c: c + thick + full(x, y), a, k, ring: k * 30, start: k ? R : start + 4, bad: 0 });
        }
      }
      f.g = g0; pose(f); C.sort((p, q) => p.c - q.c || p.a - q.a || p.k - q.k); const T = []; for (const c of C) if (T.length < SEATS && T.every((t) => { const d = abs(t.a - c.a); return min(d, EVEN - d) > 3 || abs(t.k - c.k) > 1; })) T.push(c); return T;
    }

    /* ---------- الجلسة: من يقترب من من، ومن يدفع من ---------- */
    let act = [], actW = [], LL = [], LW = [], WW = [], worst = 0, tol = 0.01, hard = 1, tight = false; const newLL = [], newLW = [], newWW = [], known = new Set(), torn = new Set(), rests = new Map();
    /* ما نُظر إليه من الرسم: خانات بضلع 64، وبها تُعرف بصمة ما كان حول الجلسة */
    const CELL = 64, CW = 48, CH = 48, cells = new Uint8Array(CW * CH);
    const mark = (x, y, r) => { const a = max(0, floor((x - r) / CELL)), b = min(CW - 1, floor((x + r) / CELL)), c = max(0, floor((y - r) / CELL)), d = min(CH - 1, floor((y + r) / CELL)); for (let j = c; j <= d; j++) cells.fill(1, j * CW + a, j * CW + b + 1); };
    const seen = (x0, y0, x1, y1, C) => { const a = max(0, floor(x0 / CELL)), b = min(CW - 1, floor(x1 / CELL)), c = max(0, floor(y0 / CELL)), d = min(CH - 1, floor(y1 / CELL)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (C[j * CW + i]) return true; return false; };
    const kin = (a, b) => (a.f === b || b.f === a ? 2 : a.f && a.f === b.f && !a.f.wall ? 1 : 0), rel = (a, b) => (a.i < b.i ? a.i * 8192 + b.i : b.i * 8192 + a.i);
    const rouse = (m) => { if (!m.up) { m.up = true; m.combed = -1; actW.push(m); if (m.late) { const { X, Y, n } = m.W, H = (m.had = new Float64Array(2 * n)); for (let i = 0; i < n; i++) { H[2 * i] = X[i]; H[2 * i + 1] = Y[i]; } } } };
    const wake = (n) => { if (n.on) return; n.on = true; n.sought = -1; n.from = null; act.push(n); n.was = [n.dx, n.dy, n.bx, n.by, n.g, n.th]; if (n.W) rouse(n); for (const k of n.kids) if (k.W) rouse(k); };
    const calm = (n) => !n.late && n.g === 1 && n.G === 1; /* بحجمه في الرسم، فما كان بينه وبين غيره يبقى مقبولًا */
    const apart = (a, b, X, Y) => { let d = 1e9; for (let i = 0; i < a.rim.length; i += 2) d = min(d, near(b, a.rim[i] * a.g + X, a.rim[i + 1] * a.g + Y)); for (let i = 0; i < b.rim.length; i += 2) d = min(d, near(a, b.rim[i] * b.g - X, b.rim[i + 1] * b.g - Y)); return d; };
    /* المجال لا يرى رؤوس الأسنان: من تقاربا يُقاس ما بينهما على الحد نفسه */
    const truly = (b, X, Y) => {
      const o = b.o, F = b.F, u = F.x + F.Q * (b.u0 + b.ux * X + b.uy * Y), v = F.y + F.Q * (b.v0 + b.vx * X + b.vy * Y); let d = 1e12, inside = false;
      for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) { const ax = o[j], ay = o[j + 1], bx = o[i], by = o[i + 1], dx = bx - ax, dy = by - ay; let t = ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; d = min(d, sq(ax + dx * t - u) + sq(ay + dy * t - v)); if (by > v !== ay > v && u < ((ax - bx) * (v - by)) / (ay - by) + bx) inside = !inside; }
      return (inside ? -1 : 1) * sqrt(d) * b.kg;
    };
    const teeth = (a, b, X, Y, low) => { const o = a.o, [p, q, r, s] = a.L, g = a.g; for (let i = 0; i < o.length; i += 2) { const u = (o[i] - a.cx) * g, v = (o[i + 1] - a.cy) * g, x = p * u + r * v + X, y = q * u + s * v + Y; if (near(b, x, y) < low + 3) low = min(low, truly(b, x, y)); } return low; };
    const loose = (d) => (d > 0 ? d * SLACK : d);
    /* كما كانوا قبل الجلسة: من استقر على ضيق يبقى على ضيقه مقبولًا، فلا يُدفع من جديد من لا شأن له، ولا يُطلب الفراغ كله إلا للمولود */
    let born = null, era = 1; const first = new Map(), DRAWN = [0, 0, 0, 0, 1, 1], then = (m) => (era === 2 ? DRAWN : m.on ? m.was : [m.dx, m.dy, m.bx, m.by, m.g, m.th]), once = (k, gap) => { let d = first.get(k); if (d === undefined) first.set(k, (d = max(0.2, gap()))); return d; };
    const sized = (m, work) => { const g = m.g, h = then(m)[4]; if (g === h) return work(); m.g = h; pose(m); const d = work(); m.g = g; pose(m); return d; };
    const stood = (m, P, R) => {
      if (m.late && m.up) { const H = m.had, n = H.length >> 1; for (let i = 0; i < n; i++) { P[2 * i] = H[2 * i]; P[2 * i + 1] = H[2 * i + 1]; R[i] = girth(1) * (1 - (0.42 * i) / (n - 1)); } return n; }
      const W = m.W, f = m.f, s = then(m), q = f ? then(f) : [0, 0], l = m.late, e = W.n - 1, gx = l ? 0 : (W.X[e] - m.x) * (s[4] - 1), gy = l ? 0 : (W.Y[e] - m.y) * (s[4] - 1);
      for (let i = 0; i <= e; i++) { const t = W.T[i], h = 4 * t * (1 - t); P[2 * i] = l ? W.X[i] : W.X[i] + q[0] * (1 - t) + (s[0] + gx) * t + s[2] * h; P[2 * i + 1] = l ? W.Y[i] : W.Y[i] + q[1] * (1 - t) + (s[1] + gy) * t + s[3] * h; R[i] = W.R[i] * s[5]; } return W.n;
    };
    const Q1 = new Float64Array(6000), Q2 = new Float64Array(6000), R1 = new Float64Array(3000), R2 = new Float64Array(3000);
    const wasLL = (a, b) => sized(a, () => sized(b, () => { const p = then(a), q = then(b); return apart(a, b, a.x + p[0] - b.x - q[0], a.y + p[1] - b.y - q[1]); }));
    const wasLW = (n, m) => sized(n, () => { const c = stood(m, Q1, R1), s = then(n), x = n.x + s[0], y = n.y + s[1], r = n.R * n.g + 30; let d = 1e9; for (let i = 0; i < c; i++) { const X = Q1[2 * i] - x, Y = Q1[2 * i + 1] - y; if (X < r && X > -r && Y < r && Y > -r) d = min(d, near(n, X, Y) - R1[i]); } return d; });
    const buildLL = (p) => {
      const { a, b } = p, X = a.x + a.dx - b.x - b.dx, Y = a.y + a.dy - b.y - b.dy, lim = p.want + SKIN, ra = a.rim, rb = b.rim, r2 = sq(b.R * b.g + lim), s2 = sq(a.R * a.g + lim); let na = 0, nb = 0;
      for (let i = 0; i < ra.length; i += 2) { const x = ra[i] * a.g + X, y = ra[i + 1] * a.g + Y; if (x * x + y * y < r2 && near(b, x, y) < lim) p.A[na++] = i; }
      for (let i = 0; i < rb.length; i += 2) { const x = rb[i] * b.g - X, y = rb[i + 1] * b.g - Y; if (x * x + y * y < s2 && near(a, x, y) < lim) p.B[nb++] = i; }
      p.na = na; p.nb = nb; if ((na || nb) && a !== born && b !== born && p.rest > 0.2) p.rest = min(p.rest, once(p.k, () => wasLL(a, b)));
    };
    const buildLW = (p) => {
      const n = p.a, m = p.b, W = m.W, l = m.late, f = m.f, lim = p.want + SKIN, C = (p.A = []), E = (p.B = []), fx = (f ? f.dx : 0) - (l ? W.fx : 0), fy = (f ? f.dy : 0) - (l ? W.fy : 0), mx = m.dx + m.tx - (l ? W.mx : 0), my = m.dy + m.ty - (l ? W.my : 0), cx = n.x + n.dx, cy = n.y + n.dy, r = n.R * n.g + lim + 8, soft = calm(n) && !l; p.age = m.age;
      for (let i = 0; i < W.n; i++) { const t = W.T[i], q = l ? 0 : 4 * t * (1 - t), x = W.X[i] + fx * (1 - t) + mx * t + m.bx * q - cx, y = W.Y[i] + fy * (1 - t) + my * t + m.by * q - cy, w = W.R[i] * m.th; if (x < -r - w || x > r + w || y < -r - w || y > r + w) continue; if (near(n, x, y) - w < lim) { C.push(i); E.push(soft ? loose(near(n, W.X[i] - n.x, W.Y[i] - n.y) - W.R[i]) : 1e9); } }
      p.rest = C.length && n !== born && m !== born ? once(p.k, () => wasLW(n, m)) : 1e9;
    };
    const side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), cut = (a, b, c, d, e, f, g, h) => side(e, f, g, h, a, b) * side(e, f, g, h, c, d) < 0 && side(a, b, c, d, e, f) * side(a, b, c, d, g, h) < 0, cuts = (P, i, Q, j) => cut(P[2 * i - 2], P[2 * i - 1], P[2 * i], P[2 * i + 1], Q[2 * j - 2], Q[2 * j - 1], Q[2 * j], Q[2 * j + 1]);
    const lay = (m, P, R, was) => { if (was) return stood(m, P, R); place(m, P); const { n, R: r } = m.W; for (let i = 0; i < n; i++) R[i] = r[i] * m.th; return n; };
    /* غصن الابن P وغصن أخيه أو أبيه Q، وورقة الأب F عند (fx, fy): يخرجان منها غصنًا واحدًا أحيانًا، ولا يُرى أيهما عن يمين الآخر حتى يفترقا. يعيد أول نقطة بعد ذلك، وفي LEFT كم بينهما عند كل نقطة، وفي OUT بُعدها عن الورقة */
    const LEFT = new Float64Array(3000), OUT = new Float64Array(3000); let one = null; const parting = (F, fx, fy, P, R, n, Q, S, m, cap) => {
      let from = F ? n : 0; one = null;
      for (let i = 0; i < n; i++) { const x = P[2 * i], y = P[2 * i + 1]; LEFT[i] = 1e9; const out = (OUT[i] = F ? near(F, x - fx, y - fy) : 1e9); if (out < 0) continue; let e = 1e12, k = 0; for (let j = 0; j < m; j++) { const h = sq(Q[2 * j] - x) + sq(Q[2 * j + 1] - y); if (h < e) { e = h; k = j; } } const d = (LEFT[i] = sqrt(e) - R[i] - S[k]); if (one === null) one = d < -1; if (from === n && (!one || d > 2 || out > cap)) from = i; } return from;
    }, meet = (F, fx, fy, P, n, Q, m, edge, far) => { for (let i = 1; i < n; i++) if (!far || far[i] > 0.5) for (let j = 1; j < m; j++) if (cuts(P, i, Q, j) && !(F && near(F, P[2 * i] - fx, P[2 * i + 1] - fy) < max(EDGY, edge))) return true; return false; };
    /* من أين يُفرَّق بين غصنين: edge بُعد أول ذلك عن ورقة أبيهما، و gap أضيق ما كان بينهما بعده قبل الجلسة، و knot تقاطعا من قبل فيُتركان كما كانا. وغصنان من الرسم نفسه حسبهما ما كان بينهما فيه: far عند كل نقطة إن تقاطعا فيه، و near بُعدٌ عن الورقة لا يُعد ما دونه تقاطعًا */
    const NEW = { edge: 9, gap: 1e9, knot: false, far: null }, roots = new Map(), joint = (p) => (p.a.f === p.b.f ? max(EDGY, p.F.kids.length * 2.2 - 12) : EDGY), start = (p) => {
      const { a, b, F } = p; if (a === born || b === born) return NEW; const own = !F || a.f === F, U = own ? a : b, V = own ? b : a, drawn = F && !a.late && !b.late, all = drawn ? roots : first; let s = all.get(p.k); if (s) return s;
      if (drawn) { const P = U.W, Q = V.W, far = new Float64Array(P.n).fill(1e9); for (let i = 0; i < P.n; i++) for (let j = 0; j < Q.n; j++) far[i] = min(far[i], sqrt(sq(P.X[i] - Q.X[j]) + sq(P.Y[i] - Q.Y[j])) - P.R[i] - Q.R[j]); era = 2; const clear = !sized(F, () => meet(F, F.x, F.y, Q1, stood(U, Q1, R1), Q2, stood(V, Q2, R2), joint(p), null)); era = 1; s = { edge: 9, gap: 1e9, knot: false, far: clear ? null : far, near: joint(p) + 4 }; }
      else { const n = stood(U, Q1, R1), m = stood(V, Q2, R2), work = () => { const g = F ? then(F) : [0, 0], fx = F ? F.x + g[0] : 0, fy = F ? F.y + g[1] : 0, from = parting(F, fx, fy, Q1, R1, n, Q2, R2, m, F ? joint(p) : 0), edge = !F ? 0 : !one ? 9 : min(joint(p), from < n ? max(9, OUT[from]) : 1e9); let gap = 1e9; for (let i = from; i < n; i++) if (LEFT[i] < gap && OUT[i] >= edge) gap = LEFT[i]; return { edge, gap: max(0.2, gap), knot: meet(F, fx, fy, Q1, n, Q2, m, edge), far: null }; }; s = F ? sized(F, work) : work(); }
      all.set(p.k, s); return s;
    };
    const buildWW = (p) => {
      const { a, b, F } = p, U = a.W, V = b.W, C = (p.A = []), E = (p.B = []), lim = p.want + SKIN, both = !a.late && !b.late; let s = null; p.age = a.age * 65536 + b.age; p.rest = 1e9; place(a, P1); place(b, P2);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let j = 0; j < V.n; j++) { const x = P2[2 * j], y = P2[2 * j + 1], r = V.R[j] * b.th; x0 = min(x0, x - r); x1 = max(x1, x + r); y0 = min(y0, y - r); y1 = max(y1, y + r); }
      for (let i = 0; i < U.n; i++) {
        const x = P1[2 * i], y = P1[2 * i + 1], w = U.R[i] * a.th + lim; if (x < x0 - w || x > x1 + w || y < y0 - w || y > y1 + w) continue; const out = F ? near(F, x - F.x - F.dx, y - F.y - F.dy) : 1e9; if (out < 9) continue;
        let d = 1e9, k = -1; for (let j = 0; j < V.n; j++) { const e = sq(P2[2 * j] - x) + sq(P2[2 * j + 1] - y); if (e < d) { d = e; k = j; } } if (sqrt(d) - U.R[i] * a.th - V.R[k] * b.th >= lim) continue;
        if (!s) { s = start(p); if (s.knot) return; p.rest = s.gap; } if (out < s.edge) continue;
        C.push(i, k); let e = 1e9; if (both) for (let j = max(0, k - 2); j <= min(V.n - 1, k + 2); j++) e = min(e, sqrt(sq(U.X[i] - V.X[j]) + sq(U.Y[i] - V.Y[j])) - U.R[i] - V.R[j]); E.push(loose(e));
      }
    };
    /* غصنان تقاطعا لا يفرقهما الدفع: يُترك الموضع كله. was كما كانا قبل المولود */
    const crossed = (p, was) => { const { a, b, F } = p, own = !F || a.f === F, U = own ? a : b, V = own ? b : a; if (!p.A || !p.A.length) return false; const s = start(p), work = () => { const n = lay(U, P1, R1, was), m = lay(V, P2, R2, was), g = !F ? [0, 0] : was ? then(F) : [F.dx, F.dy]; return meet(F, F ? F.x + g[0] : 0, F ? F.y + g[1] : 0, P1, n, P2, m, s.near || s.edge, s.far); }; return was && F ? sized(F, work) : work(); };
    const pairLL = (a, b) => {
      if (!a.im && !b.im && calm(a) && calm(b)) return; const k = rel(a, b); if (known.has(k)) return; known.add(k); if (a.i > b.i) [a, b] = [b, a]; const r = kin(a, b), p = new Pair(k, a, b, r === 1 ? GAP.son : r === 2 ? GAP.father : GAP.other, null); p.A = new Uint16Array(a.rim.length); p.B = new Uint16Array(b.rim.length);
      if (calm(a) && calm(b)) { if (!rests.has(k)) { const d = apart(a, b, a.x - b.x, a.y - b.y); rests.set(k, d < 0 ? d - TOL : d); } p.rest = rests.get(k); if (p.rest < 0) p.close = OLD; else p.rest *= SLACK; } newLL.push(p);
    };
    const pairLW = (n, m) => { if (m === n || m.f === n || (!n.im && !m.im && !m.bm && !(m.f && m.f.im) && calm(n) && m.T === 1)) return; const k = n.i * 8192 + m.i + 134217728; if (known.has(k)) return; known.add(k); newLW.push(new Pair(k, n, m, LIMB, null)); };
    const pairWW = (a, b) => { const k = rel(a, b) + 268435456; if (known.has(k)) return; known.add(k); if (a.i > b.i) [a, b] = [b, a]; const r = kin(a, b); if (a.f === wall && (b.wall || b.f === wall)) return; const F = r === 1 ? a.f : r === 2 ? (a.f === b ? b : a) : b.wall && trunkMan(a.f) ? a.f : null; newWW.push(new Pair(k, a, b, r ? ROOT : WOOD, F)); };
    const drift = (m) => { const f = m.f, a = f ? f.dx : 0, b = f ? f.dy : 0; return m.late ? 0 : max(sqrt(a * a + b * b), sqrt(sq(m.dx + m.tx) + sq(m.dy + m.ty))) + sqrt(m.bx * m.bx + m.by * m.by) + (m.th - 1) * m.W.R[0]; }; /* كم ابتعد الغصن عن مكانه في الرسم */
    const seek = (n) => {
      n.sought = n.path + 10; n.from = [n.dx, n.dy, n.g]; const x = n.x + n.dx, y = n.y + n.dy, r = n.R * n.g + FAR + GAP.other + 6; mark(x, y, r);
      for (const b of N) if (b !== n && sq(b.x + b.dx - x) + sq(b.y + b.dy - y) < sq(r + b.R * b.g)) pairLL(n, b);
      for (const m of woods) { const W = m.W, s = r + drift(m); if (x + s > W.x0 && x - s < W.x1 && y + s > W.y0 && y - s < W.y1) pairLW(n, m); }
    };
    const seekW = (m) => {
      const W = m.W, s = drift(m) + FAR + LIMB; m.combed = m.path + (m.f ? m.f.path : 0) + 10; m.wa = m.age; m.spot = spot(null, m); for (let i = 0; i < W.n; i += 4) mark(W.X[i], W.Y[i], s + 40);
      for (const n of N) { const x = n.x + n.dx, y = n.y + n.dy, r = n.R * n.g + s; if (x + r > W.x0 && x - r < W.x1 && y + r > W.y0 && y - r < W.y1) pairLW(n, m); }
      for (const o of woods) if (o !== m) { const V = o.W, r = s + drift(o) + 8; if (W.x0 - r < V.x1 && W.x1 + r > V.x0 && W.y0 - r < V.y1 && W.y1 + r > V.y0) pairWW(m, o); }
    };
    /* الأزواج مرتبة بأرقام أصحابها لا بوقت اكتشافها */
    const join = (all, more) => { if (!more.length) return all; more.sort((a, b) => a.k - b.k); const o = new Array(all.length + more.length); let i = 0, j = 0, n = 0; while (i < all.length || j < more.length) o[n++] = j >= more.length || (i < all.length && all[i].k < more[j].k) ? all[i++] : more[j++]; more.length = 0; return o; };
    const spot = (n, m) => [m.dx, m.dy, m.f ? m.f.dx : 0, m.f ? m.f.dy : 0, m.bx, m.by, m.g, n ? n.dx : 0, n ? n.dy : 0, n ? n.g : 1];
    const strayed = (n, m, e, k) => { const f = m.f, u = abs(m.dx - e[k]) + abs(m.dy - e[k + 1]) + abs(m.g - e[k + 6]) * m.R * 1.3, v = f ? abs(f.dx - e[k + 2]) + abs(f.dy - e[k + 3]) : 0; return (u > v ? u : v) + abs(m.bx - e[k + 4]) + abs(m.by - e[k + 5]) + (n ? abs(n.dx - e[k + 7]) + abs(n.dy - e[k + 8]) + abs(n.g - e[k + 9]) * n.R : 0); };
    const search = () => {
      for (let i = 0; i < act.length; i++) { const n = act[i]; if (n.path < n.sought) continue; const e = n.from, q = e ? 10 - abs(n.dx - e[0]) - abs(n.dy - e[1]) - abs(n.g - e[2]) * n.R : 0; if (q > 1) n.sought = n.path + q; else seek(n); }
      for (let i = 0; i < actW.length; i++) { const m = actW[i], gone = m.path + (m.f ? m.f.path : 0), same = m.wa === m.age; if (gone < m.combed && same) continue; const q = m.combed >= 0 && same ? 10 - strayed(null, m, m.spot, 0) : 0; if (q > 1) m.combed = gone + q; else seekW(m); }
      LL = join(LL, newLL); LW = join(LW, newLW); WW = join(WW, newWW);
    };
    /* الدفع: كل بقدر خفته. ومن دُفع غصنه تحرك طرفاه وانثنى وسطه */
    const shove = (n, x, y) => { if (!n.on) wake(n); x *= n.im; y *= n.im; n.dx += x; n.dy += y; n.path += abs(x) + abs(y); };
    const shoveW = (m, t, x, y) => { const f = m.f; if (f && f.im) shove(f, x * (1 - t), y * (1 - t)); if (!m.on && (m.im || m.bm)) wake(m); if (m.im) { const h = t * m.im; m.dx += x * h; m.dy += y * h; m.path += (abs(x) + abs(y)) * h; } if (m.bm) { const h = 4 * t * (1 - t) * m.bm; m.bx += x * h; m.by += y * h; m.path += (abs(x) + abs(y)) * h; } };
    const massW = (m, t) => { const h = 4 * t * (1 - t); return (m.f ? m.f.im * (1 - t) * (1 - t) : 0) + m.im * t * t + m.bm * h * h; }, cap = (v) => (v > STEP ? STEP : v);
    /* لا مخرج: تصغر الورقة التي لا ذرية لصاحبها قليلًا قليلًا، والمضافة قبل المرسومة */
    const shrink = (n) => { if (n.size > 1 || !n.im || n.g <= LEAST) return false; if (!n.on) wake(n); n.path += n.g * n.R * 0.015; n.g *= 0.985; pose(n); return true; }, yielding = (a, b) => { if (!b) shrink(a); else if (a.late === b.late) { shrink(a); shrink(b); } else if (!shrink(a.late ? a : b)) shrink(a.late ? b : a); };
    const solveLL = (p) => {
      const { a, b } = p, gone = a.path + b.path; if (gone < p.wake) return;
      if (gone > p.old) { const e = p.at, q = e ? SKIN - abs(a.dx - b.dx - e[0]) - abs(a.dy - b.dy - e[1]) - abs(a.g - e[2]) * a.R - abs(b.g - e[3]) * b.R : 0; if (q > 1) p.old = gone + q; else { buildLL(p); p.old = gone + SKIN; p.at = [a.dx - b.dx, a.dy - b.dy, a.g, b.g]; } } if (!p.na && !p.nb) { p.wake = p.old; return; }
      const X = a.x + a.dx - b.x - b.dx, Y = a.y + a.dy - b.y - b.dy, need = min(p.want * hard * min(1, a.g, b.g), p.rest) + p.more, ra = a.rim, rb = b.rim, ga = a.g, gb = b.g; let d = need + SKIN, nx = 0, ny = 0;
      for (let j = 0; j < p.na; j++) { const i = p.A[j], e = near(b, ra[i] * ga + X, ra[i + 1] * ga + Y); if (e < d) { d = e; nx = GX; ny = GY; } }
      for (let j = 0; j < p.nb; j++) { const i = p.B[j], e = near(a, rb[i] * gb - X, rb[i + 1] * gb - Y); if (e < d) { d = e; nx = -GX; ny = -GY; } }
      const v = need - d; if (v <= tol) { p.wake = gone - v; return; } worst = max(worst, v - p.close); if (tight && v - p.close > 0.5) yielding(a, b); let l = sqrt(nx * nx + ny * ny) || 1; if (tol === TOL && ++p.held > 12) { const r = sqrt(X * X + Y * Y) || 1; nx = nx / l + (0.8 * X) / r; ny = ny / l + (0.8 * Y) / r; l = sqrt(nx * nx + ny * ny) || 1; } /* ورقتان تشابكت أطرافهما لا يفرقهما الحد وحده: تبتعدان وسطًا عن وسط */ const im = a.im + b.im, s = cap(v) / im / l; if (a.im) shove(a, nx * s, ny * s); if (b.im) shove(b, -nx * s, -ny * s);
    };
    const solveLW = (p) => {
      const n = p.a, m = p.b, f = m.f, W = m.W, gone = n.path + m.path + (f ? f.path : 0), same = p.age === m.age; if ((gone < p.wake && same) || (torn.size && torn.has(p.k))) return; const l = m.late;
      if (gone > p.old || !same) { const e = p.at, q = e && same ? SKIN - strayed(n, m, e, 0) : 0; if (q > 1) p.old = gone + q; else { buildLW(p); p.old = gone + SKIN; p.at = spot(n, m); } }
      const C = p.A; if (!C.length) { p.wake = p.old; return; } const fx = (f ? f.dx : 0) - (l ? W.fx : 0), fy = (f ? f.dy : 0) - (l ? W.fy : 0), mx = m.dx + m.tx - (l ? W.mx : 0), my = m.dy + m.ty - (l ? W.my : 0), cx = n.x + n.dx, cy = n.y + n.dy, want = min(p.want * hard * min(1, n.g, l ? m.g : 1), p.rest), th = l ? max(0.3, min(1, m.g)) * m.th : m.th; let v = -SKIN, k = -1, nx = 0, ny = 0;
      for (let j = 0; j < C.length; j++) { const i = C[j], t = W.T[i], q = l ? 0 : 4 * t * (1 - t), x = W.X[i] + fx * (1 - t) + mx * t + m.bx * q - cx, y = W.Y[i] + fy * (1 - t) + my * t + m.by * q - cy, e = near(n, x, y) - W.R[i] * th, need = (p.B[j] < want ? p.B[j] : want) + p.more; if (need - e > v) { v = need - e; k = i; nx = GX; ny = GY; } }
      if (v <= tol) { p.wake = gone - v; return; } const t = W.T[k], im = massW(m, t) + n.im; worst = max(worst, v); if (!im) return; if (tight && v > 0.5) yielding(n); const h = sqrt(nx * nx + ny * ny) || 1, s = cap(v) / im / h; shoveW(m, t, nx * s, ny * s); if (n.im) shove(n, -nx * s, -ny * s);
    };
    const hold = (p, yes) => { if (yes === p.torn) return; p.torn = yes; for (const k of [p.a.i * 8192 + p.b.i, p.b.i * 8192 + p.a.i]) if (yes) torn.add(k + 134217728); else torn.delete(k + 134217728); }, free = (p) => hold(p, false);
    const whence = (p, i, j) => {
      const { a, b } = p; if (a !== born && b !== born) {
        place(b, P2); const n = stood(a, Q1, R1), m = stood(b, Q2, R2), k = round((i / (a.W.n - 1)) * (n - 1)), l = max(1, min(m - 2, round((j / (b.W.n - 1)) * (m - 1)))), s = side(Q2[2 * l - 2], Q2[2 * l - 1], Q2[2 * l + 2], Q2[2 * l + 3], Q1[2 * k], Q1[2 * k + 1]), h = max(1, min(b.W.n - 2, j)), [x, y] = unit(P2[2 * h + 2] - P2[2 * h - 2], P2[2 * h + 3] - P2[2 * h - 1]);
        if (abs(s) > 2) return s > 0 ? [-y, x] : [y, -x];
      }
      return [p.sx, p.sy];
    };
    const solveWW = (p) => {
      const { a, b } = p, U = a.W, V = b.W, fa = a.f, fb = b.f, gone = a.path + b.path + (fa ? fa.path : 0) + (fb ? fb.path : 0), same = p.age === a.age * 65536 + b.age; if (gone < p.wake && same && !p.torn) return;
      if (gone > p.old || !same) { const e = p.at, q = e && same ? SKIN - strayed(null, a, e, 0) - strayed(null, b, e, 10) : 0; if (q > 1) p.old = gone + q; else { buildWW(p); p.old = gone + SKIN; p.at = [...spot(null, a), ...spot(null, b)]; } }
      const C = p.A; if (!C.length) { free(p); p.wake = p.old; return; } const la = a.late, lb = b.late, a1 = (fa ? fa.dx : 0) - (la ? U.fx : 0), a2 = (fa ? fa.dy : 0) - (la ? U.fy : 0), a3 = a.dx + a.tx - (la ? U.mx : 0), a4 = a.dy + a.ty - (la ? U.my : 0), b1 = (fb ? fb.dx : 0) - (lb ? V.fx : 0), b2 = (fb ? fb.dy : 0) - (lb ? V.fy : 0), b3 = b.dx + b.tx - (lb ? V.mx : 0), b4 = b.dy + b.ty - (lb ? V.my : 0), ta = la ? max(0.3, min(1, a.g)) * a.th : a.th, tb = lb ? max(0.3, min(1, b.g)) * b.th : b.th, want = min(p.want * hard * min(1, la ? a.g : 1, lb ? b.g : 1), p.rest);
      let v = -SKIN, bi = -1, bj = 0, nx = 0, ny = 0;
      for (let c = 0; c < C.length; c += 2) {
        const i = C[c], t = U.T[i], q = la ? 0 : 4 * t * (1 - t), x = U.X[i] + a1 * (1 - t) + a3 * t + a.bx * q, y = U.Y[i] + a2 * (1 - t) + a4 * t + a.by * q, j = C[c + 1]; let d = 1e9, k = j, X = 0, Y = 0;
        for (let o = j > 0 ? j - 1 : 0, e = j < V.n - 1 ? j + 1 : j; o <= e; o++) { const u = V.T[o], r = lb ? 0 : 4 * u * (1 - u), gx = x - (V.X[o] + b1 * (1 - u) + b3 * u + b.bx * r), gy = y - (V.Y[o] + b2 * (1 - u) + b4 * u + b.by * r), h = gx * gx + gy * gy; if (h < d) { d = h; k = o; X = gx; Y = gy; } }
        C[c + 1] = k; const z = U.R[i] * ta + V.R[k] * tb + min(want, p.B[c >> 1]) + p.more - sqrt(d); if (z > v) { v = z; bi = i; bj = k; nx = X; ny = Y; }
      }
      if (v <= tol) { free(p); p.wake = gone - v; return; } const t = U.T[bi], u = V.T[bj], im = massW(a, t) + massW(b, u); worst = max(worst, v); if (!im) return; const l = sqrt(nx * nx + ny * ny) || 1; nx /= l; ny /= l;
      /* غصنان نفذ أحدهما من الآخر: يُردّان من حيث جاءا، ولا تُدفع الورقة عن الغصن الذي نفذ غصنها منه حتى ترجع */
      const through = l < 6 && crossed(p); if (through) { const [x, y] = whence(p, bi, bj); if (x || y) { nx = x; ny = y; v = STEP; } } else { p.sx = nx; p.sy = ny; } hold(p, through);
      const q = cap(v) / im; shoveW(a, t, nx * q, ny * q); shoveW(b, u, -nx * q, -ny * q);
    };
    /* هل يغطي شيء شيئًا حقًا؟ الفراغات المطلوبة تُترك ويُقاس ما بين الأشكال نفسها بأسنانها. وبين الورقة والغصن نقاط الغصن على حدها وأسنانها على الغصن، وبين الغصنين نقاط كل منهما على الآخر. كلها تعيد كم زاد التداخل على الحد، و was كما كانا قبل المولود */
    const toLine = (P, R, n, x, y, a, b) => { let d = 1e9; for (let i = max(1, a); i <= b && i < n; i++) { const ax = P[2 * i - 2], ay = P[2 * i - 1], dx = P[2 * i] - ax, dy = P[2 * i + 1] - ay; let t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; d = min(d, sqrt(sq(ax + dx * t - x) + sq(ay + dy * t - y)) - R[i - 1] - (R[i] - R[i - 1]) * t); } return d; };
    const between = (p, was) => {
      const { a, b } = p; if (was) return sized(a, () => sized(b, () => { const s = then(a), q = then(b), X = a.x + s[0] - b.x - q[0], Y = a.y + s[1] - b.y - q[1]; return apart(a, b, X, Y) < 3 ? -teeth(b, a, -X, -Y, teeth(a, b, X, Y, 3)) : -3; }));
      const X = a.x + a.dx - b.x - b.dx, Y = a.y + a.dy - b.y - b.dy; let d = 3; for (let j = 0; j < p.na; j++) d = min(d, near(b, a.rim[p.A[j]] * a.g + X, a.rim[p.A[j] + 1] * a.g + Y)); for (let j = 0; j < p.nb; j++) d = min(d, near(a, b.rim[p.B[j]] * b.g - X, b.rim[p.B[j] + 1] * b.g - Y)); return d < 3 ? -teeth(b, a, -X, -Y, teeth(a, b, X, Y, 3)) : -3;
    };
    const pierce = (p, was) => {
      const n = p.a, work = () => {
        const s = was ? then(n) : [n.dx, n.dy], cx = n.x + s[0], cy = n.y + s[1], g = n.g, r = n.R * g + 8, c = lay(p.b, P1, R1, was), hit = [], o = n.o, [e, f, h, k] = n.L; let v = -3;
        for (let i = 0; i < c; i++) { const x = P1[2 * i] - cx, y = P1[2 * i + 1] - cy, w = R1[i]; if (x - w < r && x + w > -r && y - w < r && y + w > -r && near(n, x, y) - w < 6) { hit.push(i); v = max(v, w - truly(n, x, y)); } }
        if (hit.length) for (let i = 0; i < o.length; i += 2) { const a = (o[i] - n.cx) * g, b = (o[i + 1] - n.cy) * g, x = e * a + h * b + cx, y = f * a + k * b + cy; for (const j of hit) if (sq(P1[2 * j] - x) + sq(P1[2 * j + 1] - y) < 900) v = max(v, -toLine(P1, R1, c, x, y, j, j + 1)); }
        return v;
      }; return was ? sized(n, work) : work();
    };
    const graze = (p, was) => {
      const { a, b, A: C, F } = p; let v = -3; if (F) { if (!a.late && !b.late) return v; const own = a.f === F, U = own ? a : b, V = own ? b : a, work = () => { const n = lay(U, P1, R1, was), m = lay(V, P2, R2, was), g = was ? then(F) : [F.dx, F.dy], edge = joint(p); parting(F, F.x + g[0], F.y + g[1], P1, R1, n, P2, R2, m, edge); for (let k = 0; k < n; k++) if (OUT[k] > edge) v = max(v, -LEFT[k]); return v; }; return was ? sized(F, work) : work(); } const n = lay(a, P1, R1, was), m = lay(b, P2, R2, was), look = (i, j) => { v = max(v, 1 + R1[i] - toLine(P2, R2, m, P1[2 * i], P1[2 * i + 1], j - 1, j + 2), 1 + R2[j] - toLine(P1, R1, n, P2[2 * j], P2[2 * j + 1], i - 1, i + 2)); };
      if (!was) { for (let c = 0; c < C.length; c += 2) look(C[c], C[c + 1]); return v; } for (let i = 0; i < n; i++) { let d = 1e12, k = 0; for (let j = 0; j < m; j++) { const e = sq(P2[2 * j] - P1[2 * i]) + sq(P2[2 * j + 1] - P1[2 * i + 1]); if (e < d) { d = e; k = j; } } look(i, k); } return v;
    };
    /* لا تنزل ورقة إلى خلف الرمل، ولا على القافلة، ولا على نخلة البيت، ولا تخرج عن اللوحة. وما كان في الرسم أنزل من ذلك لا يزيد */
    const lowest = (x) => (x > 400 && x < 950 ? 2280 : x > 2270 ? 2176 : sky(x) - 14), beyond = (n) => {
      const X = n.x + n.dx, Y = n.y + n.dy, r = n.R * n.g, x = max(0, r + RIM - X) - max(0, X + r + RIM - A.size[0]), y = max(0, r + RIM - Y); let d = 0;
      if (Y + r > 2176) { const low = n.late && n.f.y + n.f.dy > DESERT; for (let i = 0; i < n.rim.length; i += 2) { const u = X + n.rim[i] * n.g, v = Y + n.rim[i + 1] * n.g; d = max(d, v - (low ? A.ground - 180 : n.late ? lowest(u) : max(lowest(u), n.y + n.rim[i + 1]))); } }
      return [x, y, d];
    }, floorOf = (n) => { if (!n.im) return; const [x, y, d] = beyond(n); if (abs(x) + y + d > tol) { n.dx += x > 0 ? cap(x) : -cap(-x); n.dy += cap(y) - cap(d); n.path += cap(abs(x)) + cap(y) + cap(d); worst = max(worst, abs(x), y, d); } };
    /* لا يُحسب ما كان كذلك قبل أن يأتي المولود، ولا ما كان في الرسم نفسه. ومع strict يُحسب ما كان قبله، فلا يزيد شعرةً مع كل مولود حتى يُرى */
    const fault = (p, how, strict) => { const v = how(p); if (v <= PASS || p.a === born || p.b === born) return v; if (!strict && v <= how(p, true) + 0.05) return 0; if (!p.a.late && !p.b.late) { era = 2; const o = how(p, true); era = 1; if (o > 0 && v < o + OLD) return 0; } return v; };
    const faults = (work, strict) => { search(); for (const p of LL) { if (p.old < 0) buildLL(p); if (p.na || p.nb) work(p, fault(p, between, strict)); } for (const p of LW) { if (!p.A) buildLW(p); if (p.A.length) work(p, fault(p, pierce, strict)); } for (const p of WW) { if (!p.A) buildWW(p); if (p.A.length) work(p, fault(p, graze, strict)); } };
    const all = () => { for (let i = 0; i < LL.length; i++) solveLL(LL[i]); for (let i = 0; i < LW.length; i++) solveLW(LW[i]); for (let i = 0; i < WW.length; i++) solveWW(WW[i]); }, anew = () => { for (const l of [LL, LW, WW]) for (const p of l) p.wake = -1; };
    const bare = () => { let most = 0; faults((p, v) => { most = max(most, v); }); for (const n of act) if (n.im) { const [x, y, d] = beyond(n); most = max(most, abs(x), y, d); } return most; };
    /* ما لا يراه المجال من الأسنان يزيد الفراغ المطلوب بين صاحبيها */
    const bite = () => { let most = 0; faults((p, v) => { if (v > 0.2) { p.more += v + 0.2; p.wake = -1; most = max(most, v); } }, true); return most; };
    /* ما يُتمنى بلطف وقت النمو: أن يعود كل مزاح إلى مكانه، ويبقى الأبناء مع أبيهم، ويقصر غصن المولود، ويتباعد الإخوة كالمروحة */
    function wish(me, g, soft) {
      for (let i = 0; i < act.length; i++) { const n = act[i]; if (n === me || !n.im || n.late) continue; const u = 0.012 * soft, v = 0.03 * soft; n.path += (abs(n.dx) + abs(n.dy)) * u + (abs(n.bx) + abs(n.by)) * v; n.dx *= 1 - u; n.dy *= 1 - u; n.bx *= 1 - v; n.by *= 1 - v; }
      for (let i = 0; i < actW.length; i++) { const n = actW[i], f = n.f; if (n === me || !n.im || !f || f.wall) continue; const ex = n.dx - f.dx - (n.late ? n.off[0] : 0), ey = n.dy - f.dy - (n.late ? n.off[1] : 0), l = sqrt(ex * ex + ey * ey); if (l > 10) { const s = (0.05 * soft * (l - 10)) / l / (n.im + f.im); shove(n, -ex * s, -ey * s); if (f.im) shove(f, ex * s, ey * s); } }
      if (!me) return; const f = me.f, TG = reachOf(f);
      for (const n of f.kids) if (n.late) { const d = near(f, n.dx + n.sx * n.g - f.x - f.dx, n.dy + n.sy * n.g - f.y - f.dy), l = sqrt(GX * GX + GY * GY) || 1, x = GX / l, y = GY / l, h = n === me ? g : 1, v = (TG + n.ring) * h + (1 - h) * 4 - d, s = cap(abs(v)) * (v > 0 ? 0.25 : -0.12) * soft; shove(n, x * s, y * s); if (f.im) shove(f, -x * s * 0.3, -y * s * 0.3); }
      const D = dirs(f), w0 = min(1, 4.9 / (D.length + (f.W ? 0 : 1)));
      for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const X = D[i][0] - D[j][0], Y = D[i][1] - D[j][1], l = sqrt(X * X + Y * Y) || 1, w = D[j].back || D[i].back ? w0 * 1.1 : w0; if (l >= w) continue; const v = ((w - l) * 5.4 * soft) / l, a = D[i].n, b = D[j].n; if (a && a.im) shove(a, X * v, Y * v); if (b && b.im) shove(b, -X * v, -Y * v); }
    }

    /* ---------- جلسة كاملة ---------- */
    const eighth = (v) => (abs(v) < TOL ? 0 : round(v * 8) / 8), fine = (v) => round(v * 1024) / 1024;
    const back = () => { for (const m of act) { m.on = false; m.path = 0; [m.dx, m.dy, m.bx, m.by, m.g, m.th] = m.was; pose(m); } for (const m of actW) { m.up = false; m.path = 0; if (m.late) way(m, true); } act = []; actW = []; LL = []; LW = []; WW = []; known.clear(); torn.clear(); newLL.length = newLW.length = newWW.length = 0; };
    /* n المولود، وبدونه يكبر من في greater وحدهم. يعيد من تحرك وأين صار */
    function* session(n, greater) {
      const f = n && n.f, from = greater.map((q) => [q.g, q.th]), centres = f ? [f, ...greater] : greater, places = n ? seats(n) : [null], last = EASE.length - 1; let best = null, lv = 0, up = 1, good = 0; born = n; first.clear(); yield;
      if (n) woods.splice(woods.length - 1, 0, n); for (const m of N) { m.away = 1e9; for (const q of centres) m.away = min(m.away, sq(m.x + m.dx - q.x - q.dx) + sq(m.y + m.dy - q.y - q.dy)); } if (n) n.away = 0;
      const swell = (g) => greater.forEach((q, i) => { const o = q.g; q.g = from[i][0] + (q.G - from[i][0]) * g * up; q.th = from[i][1] + (q.T - from[i][1]) * g * up; q.path += abs(q.g - o) * q.R + 0.01; pose(q); });
      const ease = (v) => {
        const [gap, grown, soft, reach] = EASE[v]; lv = v; hard = gap; up = grown;
        for (const m of N) { m.im = m.away > reach * reach ? 0 : m.late ? 0.7 : m.rib ? (soft > 2 && m.W && !m.held && abs(m.x - 1540) > 90 ? 0.3 : 0) : m.im0 && m.im0 + ((1 - m.im0) * soft * soft) / 9; m.bm = m.late || !m.W || !m.im ? 0 : 0.5 / (1 + sq(m.W.R[0] / 6 / (1 + soft))); }
        for (const m of act) { m.sought = -1; m.from = null; } for (const m of actW) m.combed = -1;
      };
      const turn = () => { for (const m of act) if (m.late) way(m); for (const m of actW) if (m.late && !m.on) way(m); };
      const look = (g, soft) => {
        if (soft) { if (n) { const o = n.g; n.g = 0.12 + 0.88 * g; n.path += (n.g - o) * n.R * 1.3; pose(n); } swell(g); wish(n, g, soft); }
        turn(); search();
      }, push = () => { worst = 0; all(); for (let i = 0; i < act.length; i++) floorOf(act[i]); turn(); };
      /* مرتين على المواضع: الأولى بلا تصغير، والثانية لمن لم يتسع له موضع، من أقربها إلى الاتساع. ومن ضاقت به أربعة فالمكان كله ضيق ولا يُجرّب غيرها */
      let line = places, top = n ? SHRINK - 1 : last;
      for (let k = 0; ; k++) {
        if (top < last && (k >= line.length || (k >= TRY && !good))) { if (good) break; top = last; k = 0; line = [...places].sort((p, q) => p.bad - q.bad); } if (k >= line.length) break; const c = line[k]; if (c && c.lost) continue; ease(0);
        if (n) {
          const u = RING[c.a]; n.ring = c.ring; n.g = 0.12; n.x = n.y = 0; n.dx = f.x + f.dx + u[0] * (c.start + 40); n.dy = f.y + f.dy + u[1] * (c.start + 40); n.look = null; choose(n, u[0], u[1]); pose(n); n.dx -= u[0] * 40; n.dy -= u[1] * 40; way(n, true); n.path = 1; wake(n);
          for (const m of N) if (m.late && m !== n) m.off = [m.dx - m.f.dx, m.dy - m.f.dy];
        }
        for (const q of greater) wake(q); tight = false; tol = 0.01;
        for (let i = 1; i <= OPEN; i++) {
          /* وقد عُرف أين يقف، تُختار ورقته من جديد */
          if (n && i === 10) { const d = unit(n.dx - f.x - f.dx, n.dy - f.y - f.dy); if (choose(n, d[0], d[1])) { n.path += 50; for (const p of LL) if (p.a === n || p.b === n) { p.at = null; p.wake = p.old = -1; if (p.a === n) p.A = new Uint16Array(n.rim.length); else p.B = new Uint16Array(n.rim.length); } for (const p of LW) if (p.a === n) { p.at = null; p.wake = p.old = -1; } } }
          look(i / OPEN, 1); yield; push(); if (!(i % 4) && worst > HOT[i / 4 - 1] && lv < 3) { ease(lv + 1); swell(i / OPEN); }
        }
        for (let i = 1; i <= REST; i++) { look(1, 1 - i / REST); yield; push(); }
        tol = TOL; anew(); let over = 0, left = 0;
        const lost = n && WW.some((p) => (p.a === n || p.b === n) && crossed(p)); if (lost) { over = 50; c.lost = true; }
        for (let i = 0, round = 0; i < CLEAN && !lost; i++) {
          tight = lv >= SHRINK; look(1, 0); yield; push(); const ten = i % 10 === 9; if (worst && !ten) continue;
          yield; const close = worst < (lv === top ? 6 : 1.5); left = close ? bite() : 9; if (!worst && (!left || round++ > 3)) break; if (!ten) continue;
          if (lv === top && close && (over = bare()) <= PASS) break; if (worst <= (LATE[(i - 9) / 10] || 0)) continue;
          if (lv < top) { ease(lv + 1); swell(1); } else if (top < last && worst > 2) break;
        }
        yield; if (!lost) { if (worst || left) over = bare(); if (over <= PASS) over *= 0.05; for (const p of WW) if (crossed(p) && (p.a === born || p.b === born || !crossed(p, true))) over += 5; }
        /* الكلفة: كم تحرك الناس وكم صغروا، وكم ضاقت الفراغات، وكم طال الغصن، وكم تليق به ورقته، وما بقي من تداخل فوق ذلك كله */
        let cost = over * 1000 + (over > PASS ? 1e5 : 0) + (1 - hard) * 100 + worst * 15; for (const m of act) { const g = m === n ? 1 : m.was[4]; if (m.g < g) cost += (g - m.g) * 600; if (m !== n) { const d = sqrt(sq(m.dx - m.was[0]) + sq(m.dy - m.was[1])); cost += d > 1 ? d : 0; } }
        if (n) cost += max(0, near(f, n.dx + n.sx - f.x - f.dx, n.dy + n.sy - f.y - f.dy) - reachOf(f)) * 0.8 + n.cost * 12;
        if (!best || cost < best.cost) best = { cost, me: n && [n.ring, ...n.look], rows: act.map((m) => [m, eighth(m.dx), eighth(m.dy), eighth(m.bx), eighth(m.by), fine(m.g), fine(m.th)]).filter(([m, ...v]) => m === n || v.some((e, i) => e !== m.was[i])) };
        if (c && top < last) c.bad = cost - 1e6; back(); if (over < PASS) good++; if (good && (k + 1 >= (top < last ? TRY : 2) || best.cost < CALM)) break;
      }
      return best;
    }
    /* ما استقرت عليه الجلسة يصير مكان أصحابه. والمولود يُحسب مكانه من الصفر فلا يُنقص منه شيء */
    const settle = (n, best) => {
      if (n) { const [ring, ...look] = best.me; n.ring = ring; n.x = n.y = 0; wear(n, ...look); if (!woods.includes(n)) woods.splice(woods.length - 1, 0, n); }
      for (const [b, dx, dy, bx, by, g, th] of best.rows) { b.dx = dx; b.dy = dy; b.bx = bx; b.by = by; b.g = b.G = g; b.th = b.T = th; pose(b); }
      for (const [b] of best.rows) { if (b.late) way(b, true); for (const k of b.kids) if (k.late && k.W) way(k, true); }
    };

    /* ---------- ما حُفظ من قبل ---------- */
    const past = new Map(), keep = []; if (Array.isArray(kept)) for (const r of kept) if (Array.isArray(r) && r.length === 6 && r[5] === sign(JSON.stringify(r.slice(0, 5)))) past.set(r[0], r);
    /* بصمة كل من في هذه الخانات: من هو وأين هو وكم كبر */
    const print = (runs, more) => {
      const C = new Uint8Array(CW * CH); let a = 5381, b = 52711; const add = (v) => { a = (Math.imul(a, 33) ^ v) | 0; b = (Math.imul(b, 31) + v) | 0; }; for (let i = 0; i < runs.length; i += 2) C.fill(1, runs[i], runs[i] + runs[i + 1]); more.forEach(add);
      for (const n of N) if (n.o) {
        const x = n.x + n.dx, y = n.y + n.dy, r = n.R * n.g, W = n.W; let s = 0; if (!seen(x - r, y - r, x + r, y + r, C) && !(W && seen(W.x0 - (s = drift(n)), W.y0 - s, W.x1 + s, W.y1 + s, C))) continue;
        [n.late ? n.tag : n.row.i, n.dx * 8, n.dy * 8, n.bx * 8, n.by * 8, n.g * 1024, n.th * 1024].forEach(add); if (n.late) { const [s, k, m, r, t] = n.look; [s * 64 + t * 8 + m, k * 10000, r, n.ring].forEach(add); } if (n.f) { add(n.f.dx * 8); add(n.f.dy * 8); }
      }
      return (a >>> 0) * 2097152 + (b >>> 11);
    };
    const runsOf = () => { const out = []; for (let i = 0; i < cells.length; i++) if (cells[i]) { const from = i; while (cells[i]) i++; out.push(from, i - from); } return out; };
    /* خطوة: من الحفظ إن لم يتغير شيء حولها، وإلا فبجلسة */
    function* take(key, n, greater) {
      const more = [...greater.flatMap((q) => [q.i, round(q.G * 1024), round(q.T * 1024)]), n ? n.f.kids.length : 0], r = past.get(key), who = (v) => at.get(v[0] === "g" ? v : +v);
      if (r && r[2] === print(r[1], more)) { const list = r[4].map(([v, dx = 0, dy = 0, bx = 0, by = 0, g = 1024, th = 1024]) => [who(v), dx / 8, dy / 8, bx / 8, by / 8, g / 1024, th / 1024]); if (list.every(([b]) => b)) { settle(n, { me: r[3], rows: list }); keep.push(r); return; } }
      if (!armed) yield* arm(); cells.fill(0); const best = yield* session(n, greater), runs = runsOf(), was = n && [n.o, n.W]; let mine; if (n) { n.o = null; } mine = print(runs, more); if (n) n.o = was[0];
      settle(n, best); const row = [key, runs, mine, best.me, best.rows.map(([b, dx, dy, bx, by, g, th]) => { const v = [String(b.id), dx * 8, dy * 8, bx * 8, by * 8, g * 1024, th * 1024]; for (let i = 6; i && v[i] === (i > 4 ? 1024 : 0); i--) v.pop(); return v; })]; keep.push([...row, sign(JSON.stringify(row))]);
    }

    /* ---------- الصفوف كما صارت ---------- */
    function* drawing() {
      const r2 = (v) => round(v * 100) / 100, r4 = (v) => round(v * 10000) / 10000, art = Object.assign({}, A, { leaf: [], limb: {}, rib: A.rib.filter((r) => typeof r.k === "string") }), late = N.filter((b) => b.late).map((b) => b.id), was = { leaf: [], limb: [] }, moved = { leaf: [], limb: [] }, left = [], came = [], twigs = [];
      for (const w of gone) { was.leaf.push([w.s, ...w.m]); left.push([w.s, w.m]); const l = A.limb[w.id]; if (l) was.limb.push(l.slice(3)); }
      for (const b of N) {
        if (!(b.i % 150)) yield; const { row, g } = b, still = !b.late && !b.dx && !b.dy && g === 1, L = b.L.map((v) => r4(v * g)), X = b.x + b.dx, Y = b.y + b.dy, M = [...L, r2(X - L[0] * b.cx - L[2] * b.cy), r2(Y - L[1] * b.cx - L[3] * b.cy)];
        if (b.rib) art.rib.push(still ? row.r : Object.assign({}, row.r, { m: M, l: row.r.l.map((v, i) => r2(v + (i % 2 ? b.dy : b.dx))) }));
        else if (b.late) art.leaf.push([b.id, b.s, ...M, r2(X + b.lx * g), r2(Y + b.ly * g), r2(b.turn), r2(b.fs * g), r2(b.z.w * b.fs * g)]);
        else { const [, , , , , , , , x, y, turn, fs, w] = row.l; art.leaf.push(still ? row.l : [b.id, b.s, ...M, r2(X + (x - b.x) * g), r2(Y + (y - b.y) * g), turn, r2(fs * g), r2(w * g)]); }
        if (!still) { moved.leaf.push(b.id); came.push([b.s, M]); if (!b.late) { was.leaf.push([row.s, ...row.m]); if (abs(b.dx) + abs(b.dy) > 5) left.push([row.s, row.m]); } }
        if (!b.W) continue; const l = b.late ? null : A.limb[row.id], f = b.f; if (l && still && !b.bx && !b.by && b.th === 1 && !(f && (f.dx || f.dy))) { art.limb[b.id] = l; continue; }
        const P = [], W = b.W, e = W.n - 1; place(b, P1); for (let i = 0, k = 0; i <= e; i++) if (!i || i === e || (sq(P1[2 * i] - P1[2 * k]) + sq(P1[2 * i + 1] - P1[2 * k + 1]) > 36 && sq(P1[2 * i] - P1[2 * e]) + sq(P1[2 * i + 1] - P1[2 * e + 1]) > 16)) { P.push(r2(P1[2 * i]), r2(P1[2 * i + 1]), r2(W.R[i] * b.th)); k = i; } art.limb[b.id] = [b.late ? f.id : l[0], b.late ? 1 : l[1], b.late ? 0 : l[2], ...P]; moved.limb.push(b.id); twigs.push(P); if (l) was.limb.push(l.slice(3));
      }
      /* أوراق الزينة حول الشجرة تخرج من خلف أوراق الأسماء: من ابتعدت ورقته أو صار في مكان الزينة غيرها تُرفع زينته */
      const holds = ([s, [a, b, c, d, e, f]], x, y) => { const o = A.shapes[s], q = a * d - b * c, u = (d * (x - e) - c * (y - f)) / q, v = (a * (y - f) - b * (x - e)) / q; let on = false; for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) if (o[i + 1] > v !== o[j + 1] > v && u < ((o[j] - o[i]) * (v - o[i + 1])) / (o[j + 1] - o[i + 1]) + o[i]) on = !on; return on; };
      const rim = ([s, [a, b, c, d, e, f]]) => { const o = A.shapes[s], P = []; for (let i = 0; i < o.length; i += 2) P.push([a * o[i] + c * o[i + 1] + e, b * o[i] + d * o[i + 1] + f]); return P; }, meets = (p, P, q) => sq(p[1][4] - q[1][4]) + sq(p[1][5] - q[1][5]) < 90000 && (P.some(([x, y]) => holds(q, x, y)) || rim(q).some(([x, y]) => holds(p, x, y)));
      art.fill = []; for (const r of A.fill) { yield; const p = [r[0], r.slice(1)], P = rim(p); if (!left.some((q) => meets(p, P, q)) && !came.some((q) => meets(p, P, q)) && !twigs.some((T) => { for (let i = 0; i < T.length; i += 3) if (abs(T[i] - P[0][0]) < 150 && abs(T[i + 1] - P[0][1]) < 150 && (holds(p, T[i], T[i + 1]) || P.some(([x, y]) => sq(x - T[i]) + sq(y - T[i + 1]) < sq(T[i + 2] + 3)))) return true; return false; })) art.fill.push(r); else was.leaf.push(r); }
      return Object.assign(art, { late, was, moved });
    }

    /* ---------- الترتيب: من طال اسمه من الآباء، ثم المواليد بأرقامهم، والرجال قبل البنات والأب قبل ابنه ---------- */
    for (const [b, big] of wide) { b.G = fine(big); yield* take(sign("~" + b.id + "|" + b.p.name), null, [b]); }
    const key = (p) => (typeof p.id === "number" ? [0, p.id, 0] : [1, ...p.id.slice(1).split("-").map(Number)]), order = [], queued = new Set(), queue = (p) => { if (!p || at.has(p.id) || queued.has(p.id) || !p.name) return; queued.add(p.id); queue(people.get(p.f)); order.push(p); };
    [...people.values()].filter((p) => !at.has(p.id)).sort((a, b) => { const u = key(a), v = key(b); return u[0] - v[0] || u[1] - v[1] || u[2] - v[2]; }).forEach(queue);
    for (const p of order) {
      const f = at.get(p.f); if (!f) continue; const n = new Body(p.id); n.i = N.length; n.p = p; n.late = true; n.f = f; n.z = want(p.name); n.home = homes.get(p.id) || null; n.tag = sign(p.id + "|" + p.name) | 0;
      /* يكبر به آباؤه: حروفهم وأوراقهم وأغصانهم */
      const greater = []; for (let q = f, low = FONT[1]; q && !q.wall; q = q.f) { q.size++; if (q.rib) { low = 0; continue; } const l = q.type * q.g, T = girth(q.size) / girth(q.size0); q.G = low > l * 1.04 ? fine(low / q.type) : q.g; low = q.type * q.G * LEAD; q.T = abs(T / q.th - 1) > 0.09 ? fine(T) : q.th; if (q.G !== q.g || q.T !== q.th) greater.push(q); }
      N.push(n); at.set(n.id, n); f.kids.push(n); yield* take(sign(p.id + "|" + p.f + "|" + p.name + "|" + (n.home || "")), n, greater);
      if (p !== order[order.length - 1] && (yield true)) { const met = new Set(keep.map((r) => r[0])); yield { art: yield* drawing(), kept: [...keep, ...[...past.values()].filter((r) => !met.has(r[0]))] }; }
    }
    return { art: yield* drawing(), kept: keep };
  };
  /* هل في الأسماء ما ليس في الرسم؟ جواب سريع بلا المادة ولا الحساب. ومن صُحح اسمه يُعرف من A.names، وهي بصمة الأسماء كلها يوم رُسمت */
  window.FzTreeGrow.needs = (A, people) => {
    const drawn = [...A.leaf.map((l) => l[0]), ...A.rib.map((r) => r.k).filter((k) => typeof k === "number")], there = new Set(drawn); for (const p of people.values()) if (p.name && !there.has(p.id)) return true;
    for (const id of drawn) { const p = people.get(id), l = A.limb[id]; if (!p || !p.name || (l && (l[0] ? l[0] !== p.f : p.f && A.limb[p.f]))) return true; } return sign(drawn.map((id) => people.get(id).name).join()) !== A.names;
  };
  /* بصمة الرسم وهذا الملف: ما حُفظ من أماكن لغيرهما لا يُؤخذ */
  const mark = (A, K) => sign(whole + JSON.stringify([A.leaf, A.limb, A.rib, A.trunk, A.sky, K]));
  Object.assign(window.FzTreeGrow, { mark, sign, noise });
})();
