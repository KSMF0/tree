/* الشجرة على رقاقة الرسوم (WebGL): للجوال.
   في الكمبيوتر تُرسم الشجرة بلوحات canvas كما في tree-view.js، وذاك ثقيل على الجوال: ثلاث لوحات بحجم شاشته تُنقل في كل لحظة، ومئات الميغات من ذاكرته.
   هنا تُسلّم كل قطعة إلى الرقاقة مرة واحدة حين تُركّب، ثم لا يُقال لها في كل لحظة إلا أين تقف وكم تكبر، كما تفعل الخرائط.
   والليل لا نسخة له: تحسبه الرقاقة لكل نقطة من القطعة نفسها، وشفافية القطعة ليست شفافية بل علامة على ما هو غامق أصلًا فلا يُعكس.
   والمختار مثلثات بأشكاله نفسها يُرسم فيها النهار فوق الليل، وعلى كل مثلث متى يُضاء، فتسري الإضاءة من جيل إلى جيل بلا رسم جديد.
   والأسماء التي تُكتب بجانب الأوراق صورة صغيرة تُقص منها.
   لوحته عنصر مستقل تحت لوحة الشجرة، فإذا أخطأت الرقاقة أو أُخذت من الصفحة رُفع وعادت الشجرة إلى الرسم المعتاد.
   الاستعمال من tree-view.js وحده: const glass = FzTreeGlass(view)، ولا شيء إن لم يكن في الجهاز ما يكفي. */
(function () {
  "use strict";
  const { setTimeout } = window.FzGo ? window.FzGo.of("tree.html") : window; /* الرقاقة قد تُؤخذ منها وفي التطبيق صفحة أخرى */
  const LIT = 260; /* مدة إضاءة الاسم بالملّي ثانية، كما في tree-view.js */
  const ALWAYS = -1e6; /* وقت مضى: مضاء من أوله */
  const touch = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], clamp = (v) => Math.max(0, Math.min(1, v));

  /* ---------- البرنامجان ---------- */
  /* at: الموضع بوحدات الرسم، ثم متى يُضاء وبأي قوة، وأقل من صفر يُرسم كالمنظر نفسه. box ينقل المربع الواحد إلى مكانه، و map إلى موضعه من الصورة، و cam إلى الشاشة */
  const SCENE = [`#version 300 es
in vec4 at; uniform vec4 box, map, cam; out vec2 uv, lamp;
void main() { vec2 p = box.xy + at.xy * box.zw; uv = p * map.xy + map.zw; lamp = at.zw; gl_Position = vec4(p * cam.xy + cam.zw, 0., 1.); }`, `#version 300 es
precision highp float;
in vec2 uv, lamp; out vec4 ink;
uniform sampler2D art; uniform vec3 deep, dusk, paper; uniform float night, now, house;
float grey(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec4 p = texture(art, uv, -.5);
  if (house > .5) { vec3 n = deep + abs(grey(p.rgb + paper * (1. - p.a)) - grey(paper)) * dusk; ink = vec4(mix(p.rgb, n * p.a, night), p.a); return; }
  if (lamp.y < 0.) { ink = vec4(mix(p.rgb, deep + abs(grey(p.rgb) - mix(grey(paper), grey(deep), p.a)) * dusk, night), 1.); return; }
  float a = night * lamp.y * clamp((now - lamp.x) / ${LIT}., 0., 1.); ink = vec4(p.rgb * a, a);
}`];
  /* ما فوق المنظر بنقاط الشاشة: الأسماء والخطوط، ومعها نقل قناع الليل إلى القطعة */
  const CUT = [`#version 300 es
in vec2 at; in vec3 of; uniform vec4 cam; out vec3 uv;
void main() { uv = of; gl_Position = vec4(at * cam.xy + cam.zw, 0., 1.); }`, `#version 300 es
precision highp float;
in vec3 uv; out vec4 ink; uniform sampler2D art;
void main() { ink = texture(art, uv.xy) * uv.z; }`];

  /* ---------- الأشكال مثلثاتٍ ---------- */
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  /* شكل مقفل يُقطع منه مثلث بعد مثلث */
  function ears(P) {
    const out = [], left = P.map((_, i) => i); let area = 0;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) area += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    if (area < 0) left.reverse();
    for (let i = 0, tried = 0; left.length > 3; ) {
      const m = left.length, a = left[(i + m - 1) % m], b = left[i % m], c = left[(i + 1) % m], A = P[a], B = P[b], C = P[c];
      const ear = tried > m || (cross(A, B, C) > 0 && left.every((j) => j === a || j === b || j === c || cross(A, B, P[j]) < 0 || cross(B, C, P[j]) < 0 || cross(C, A, P[j]) < 0));
      if (ear) { out.push(a, b, c); left.splice(i % m, 1); tried = 0; i %= left.length; } else { i = (i + 1) % m; tried++; }
    }
    return [...out, ...left];
  }

  window.FzTreeGlass = function (view) {
    const { word, measure, INK, PAPER, DEEP, dusk, DIM } = window.FzTreeView.pen, A = window.FZ_ART, rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
    const ink = rgb(INK), paper = rgb(PAPER), deep = rgb(DEEP), faint = dusk(DIM).match(/\d+/g).map((v) => v / 255);
    const el = document.createElement("canvas"); el.setAttribute("aria-hidden", "true");
    /* ما يُرسم بالمعالج بدل الرقاقة أبطأ من الرسم المعتاد فلا يُقبل. واللوحة بشفافيتها وإن كانت مصمتة كلها: من الجوالات ما تخرج عنده اللوحة سوداء إذا طُلبت بلا شفافية */
    const gl = el.getContext("webgl2", { depth: false, stencil: false, antialias: false, failIfMajorPerformanceCaveat: true }); if (!gl) return null;
    const card = gl.getExtension("WEBGL_debug_renderer_info"); if (/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return null; /* ومنها ما لا يقول ذلك إلا باسمه */
    let P = null, dead = false, lit = null, sheet = null, left = 0;

    /* ---------- التجهيز ---------- */
    function program([v, f]) {
      const p = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
      gl.bindAttribLocation(p, 0, "at"); gl.bindAttribLocation(p, 1, "of"); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--; ) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    }
    /* layout: كم رقمًا لكل ما يأخذه البرنامج عن النقطة */
    function points(...layout) {
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), all = layout.reduce((a, b) => a + b); let at = 0;
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, at * 4); at += n; });
      return { vao, vb, put(data, use) { gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STREAM_DRAW); } };
    }
    function setup() {
      const scene = program(SCENE), cut = program(CUT); if (!scene || !cut) return false;
      P = { scene, cut, one: points(4), many: points(4), bits: points(2, 3), veil: gl.createTexture(), frame: gl.createFramebuffer() }; lit = sheet = null;
      P.one.put(new Float32Array([0, 0, 0, -1, 1, 0, 0, -1, 0, 1, 0, -1, 1, 1, 0, -1]), gl.STATIC_DRAW);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(scene.p); gl.uniform3fv(scene.u.deep, deep); gl.uniform3fv(scene.u.dusk, faint); gl.uniform3fv(scene.u.paper, paper);
      return true;
    }
    const smooth = (mip) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
    if (!setup()) return null;

    /* ---------- القطع ---------- */
    /* لوحة تصير صورة على الرقاقة، و mip لما يصغر كثيرًا فتُحفظ معها أنصافها */
    function take(c, mip) {
      const t = gl.createTexture(), w = c.width, h = c.height;
      gl.bindTexture(gl.TEXTURE_2D, t); smooth(mip); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA8, w, h);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      return { t, w, h, mip };
    }
    /* قناع ما هو غامق أصلًا يدخل في شفافية القطعة */
    function veil(pic, mask) {
      gl.bindTexture(gl.TEXTURE_2D, P.veil); smooth(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      gl.bindFramebuffer(gl.FRAMEBUFFER, P.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pic.t, 0);
      gl.viewport(0, 0, pic.w, pic.h); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.colorMask(false, false, false, true);
      gl.useProgram(P.cut.p); gl.uniform4f(P.cut.u.cam, 2, 2, -1, -1); P.bits.put(new Float32Array([0, 0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (pic.mip) { gl.bindTexture(gl.TEXTURE_2D, pic.t); gl.generateMipmap(gl.TEXTURE_2D); }
      pic.veiled = true;
    }
    const drop = (pic) => { if (!pic) return; pic.gone = true; if (!dead) gl.deleteTexture(pic.t); };
    /* هل على الصورة ما في اللوحة: ثلاث نقاط تُقرأ من كل منهما */
    function same(pic, c, at) {
      const r = document.createElement("canvas"), q = r.getContext("2d", { willReadFrequently: true }), out = new Uint8Array(4); r.width = r.height = 1; let good = true;
      gl.bindFramebuffer(gl.FRAMEBUFFER, P.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pic.t, 0);
      for (const [x, y] of at) { q.drawImage(c, x, y, 1, 1, 0, 0, 1, 1); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out); const px = q.getImageData(0, 0, 1, 1).data; if ([0, 1, 2].some((i) => Math.abs(px[i] - out[i]) > 12)) good = false; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); return good && !gl.getError();
    }

    /* ---------- المختار ---------- */
    const cuts = new Map(); /* مثلثات كل شكل من أشكال الأوراق، تُحسب مرة لأن الأوراق نسخ منها */
    const facets = (o) => { if (!cuts.has(o.s)) { const s = A.shapes[o.s], pts = []; for (let i = 0; i < s.length; i += 2) pts.push([s[i], s[i + 1]]); cuts.set(o.s, ears(pts)); } return cuts.get(o.s); };
    function build(S) {
      const zero = view.nightAt || 0, V = [], I = [], parts = [], dot = (x, y, t, a) => { V.push(x, y, t, a); return V.length / 4 - 1; };
      /* off: ما فوق المضاء وليس منه، فيُوسّع قليلًا حتى يُغطي حده */
      const face = ({ o, off }, t, a) => {
        const p = o.pts, n = p.length, first = V.length / 4; let turn = 0; if (off) for (let i = 0, j = n - 1; i < n; j = i++) turn += p[j][0] * p[i][1] - p[i][0] * p[j][1];
        const out = off ? Math.sign(turn) * 0.7 : 0;
        for (let i = 0; i < n; i++) { const b = p[(i + n - 1) % n], c = p[(i + 1) % n], dx = c[0] - b[0], dy = c[1] - b[1], l = out / (Math.hypot(dx, dy) || 1); dot(p[i][0] + dy * l, p[i][1] - dx * l, t, a); }
        for (const i of facets(o)) I.push(first + i);
      };
      /* الغصن شريط بغلظه، وحافتاه تذوبان في أقل من وحدة حتى لا تتكسر، وطرفاه مستديران */
      const EDGE = 0.35;
      const strip = ({ P: line, more, fade }, t) => {
        let L = line; if (fade) for (const y of fade) { const out = []; L.forEach((q, i) => { const p = L[i - 1]; if (p && (p[1] - y) * (q[1] - y) < 0) { const u = (y - p[1]) / (q[1] - p[1]); out.push([p[0] + (q[0] - p[0]) * u, y, p[2] + (q[2] - p[2]) * u]); } out.push(q); }); L = out; }
        const n = L.length, first = V.length / 4, force = (y) => (fade ? clamp((y - fade[0]) / (fade[1] - fade[0])) : 1);
        L.forEach(([x, y, r], i) => {
          const b = L[Math.max(0, i - 1)], c = L[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, nx = -(c[1] - b[1]) / l, ny = (c[0] - b[0]) / l, a = force(y);
          for (const [w, f] of [[r + more + EDGE, 0], [r + more - EDGE, a], [-(r + more - EDGE), a], [-(r + more + EDGE), 0]]) dot(x + nx * w, y + ny * w, t, f);
          if (i) for (let j = first + i * 4 - 4, e = 0; e < 3; e++, j++) I.push(j, j + 1, j + 4, j + 1, j + 5, j + 4);
        });
        for (const [q, p] of [[L[0], L[1]], [L[n - 1], L[n - 2]]]) {
          const w = q[2] + more, a = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2, f = force(q[1]), mid = dot(q[0], q[1], t, f); let was = null;
          for (let i = 0; i <= 6; i++) { const cos = Math.cos(a + (i * Math.PI) / 6), sin = Math.sin(a + (i * Math.PI) / 6), now = [dot(q[0] + cos * (w - EDGE), q[1] + sin * (w - EDGE), t, f), dot(q[0] + cos * (w + EDGE), q[1] + sin * (w + EDGE), t, 0)]; if (was) I.push(mid, was[0], now[0], was[0], was[1], now[0], was[1], now[1], now[0]); was = now; }
        }
      };
      for (const a of S.ops) {
        const first = I.length, t = !a.off && !a.part && view.lit.has(a.id) ? view.lit.get(a.id) - zero : ALWAYS;
        if (a.o) face(a, t, a.off ? -1 : a.part || 1); else strip(a, t);
        parts.push([a.box, first, I.length]);
      }
      P.many.put(new Float32Array(V), gl.STATIC_DRAW); if (lit) for (const { b } of lit.of.values()) gl.deleteBuffer(b);
      lit = { S, I, parts, zero, of: new Map() };
    }
    /* ما يقع من المختار في مستطيل، بترتيبه */
    function within(key, box) {
      let r = lit.of.get(key); if (r) return r;
      const list = []; for (const [b, i, j] of lit.parts) if (touch(b, box)) for (let n = i; n < j; n++) list.push(lit.I[n]);
      r = { b: gl.createBuffer(), n: list.length }; gl.bindVertexArray(P.many.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, r.b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(list), gl.STATIC_DRAW);
      lit.of.set(key, r); return r;
    }

    /* ---------- الأسماء بجانب الأوراق ---------- */
    /* plan: ما اختير له مكان، و mark: «أنت». تُرسم مرة واحدة ويُقص كل منها في كل لحظة */
    function letter(plan, mark, d, gold) {
      const list = plan.map((t) => ({ key: t.it.id, text: t.t, fs: t.fs, col: t.big ? gold : PAPER, halo: DEEP, edge: 6 }));
      if (mark) list.push({ key: "day", text: mark.text, fs: 20, col: INK, halo: PAPER, edge: 8 }, { key: "night", text: mark.text, fs: 20, col: PAPER, halo: DEEP, edge: 8 });
      const at = new Map(), W = 1024; let x = 0, y = 8, row = 0;
      for (const t of list) { const m = measure(t.text); t.w = Math.ceil((m.w * t.fs + t.edge + 6) * d); t.h = Math.ceil(((m.a + m.d) * t.fs + t.edge + 6) * d); if (x + t.w > W) { x = 0; y += row + 1; row = 0; } t.x = x; t.y = y; x += t.w + 1; row = Math.max(row, t.h); }
      const c = document.createElement("canvas"), H = (c.height = y + row + 1); c.width = W; const g = c.getContext("2d");
      [PAPER, DEEP, INK].forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 8, 0, 8, 8); at.set(col, [(i * 8 + 4) / W, 4 / H]); }); /* مربعات تُؤخذ منها ألوان الخطوط */
      for (const t of list) { g.setTransform(d, 0, 0, d, t.x + t.w / 2, t.y + t.h / 2); word(g, t.text, 0, 0, 0, t.fs, t.col, t.halo, t.edge); at.set(t.key, { w: t.w, h: t.h, u: [t.x / W, t.y / H, (t.x + t.w) / W, (t.y + t.h) / H] }); }
      if (sheet) gl.deleteTexture(sheet.t);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); smooth(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); c.width = 0;
      sheet = { t, at, plan, text: mark && mark.text, d };
    }

    /* ---------- لحظة واحدة ---------- */
    /* s: التكبير والموضع والمقاس بنقاط الشاشة، و night كم انطفأ الرسم، و tags و flag و hover ما يُكتب ويُرسم فوقه */
    function paint(s) {
      if (dead) return;
      const { k, tx, ty, pw, ph, hx, d, front, back } = s, B = view.board, S = view.sel, u = P.scene.u, seen = [-tx / k, -ty / k, (pw - tx) / k, (ph - ty) / k];
      const base = B.base.find((p) => p.key === "0"), night = base.pic && base.pic.veiled ? s.night : 0, ready = (pic) => pic && (!night || pic.veiled); /* لا ليل لما لم يُجهز ليله */
      if (S && (!lit || lit.S !== S)) build(S);
      const now = s.quick || !S ? 1e9 : s.now - lit.zero;
      /* مستطيل من الشاشة لا يُرسم خارجه. والنقطة لمن وقع وسطها فيه، كحد القطع نفسها */
      const near = (v) => Math.ceil(v - 0.5), limit = (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(pw, x1); y1 = Math.min(ph, y1); if (x1 <= x0 || y1 <= y0) return false; gl.scissor(x0, ph - y1, x1 - x0, y1 - y0); return true; };
      gl.viewport(0, 0, pw, ph); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST);
      const sky = paper.map((v, i) => v + (deep[i] - v) * night), line = Math.max(0, Math.round(ty + view.board.ground * k));
      if (limit(0, 0, pw, line)) { gl.clearColor(...sky, 1); gl.clear(gl.COLOR_BUFFER_BIT); } if (limit(0, line, pw, ph)) { gl.clearColor(...deep, 1); gl.clear(gl.COLOR_BUFFER_BIT); }

      gl.useProgram(P.scene.p); gl.uniform4f(u.cam, (2 * k) / pw, (-2 * k) / ph, (2 * tx) / pw - 1, 1 - (2 * ty) / ph); gl.uniform1f(u.night, night); gl.uniform1f(u.now, now); gl.uniform1f(u.house, 0);
      /* صورة في مستطيل، و m موضعها فيه */
      const put = (pic, b, m) => { gl.bindVertexArray(P.one.vao); gl.bindTexture(gl.TEXTURE_2D, pic.t); gl.uniform4f(u.box, b[0], b[1], b[2] - b[0], b[3] - b[1]); gl.uniform4f(u.map, ...m); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      const map = (x, y, s, pic) => [s / pic.w, s / pic.h, (-x * s) / pic.w, (-y * s) / pic.h];

      /* الأرض وامتدادها في الجانبين */
      const strips = B.strips(tx, k, pw), [middle] = strips;
      for (const { a, b, back: flip, c } of strips) {
        if (b <= 0 || a >= pw || b <= a || !limit(a, 0, b, ph)) continue;
        const m = (c - tx) / k, from = flip ? (c - b) / k : (a - c) / k, to = flip ? (c - a) / k : (b - c) / k;
        for (const p of B.base) if (ready(p.pic) && p.x < to - 1 && p.x + p.w > from + 1) {
          const y = [1 / p.h, -p.y / p.h];
          if (flip) put(p.pic, [m - p.x - p.w, p.y, m - p.x, p.y + p.h], [-1 / p.w, y[0], (m - p.x) / p.w, y[1]]); else put(p.pic, [p.x + m, p.y, p.x + p.w + m, p.y + p.h], [1 / p.w, y[0], -(m + p.x) / p.w, y[1]]);
        }
      }
      /* البيت، ثم المختار مضاءً: ما يقع منهما في مكان القطعة */
      const H = A.house, home = hx === undefined || !B.house ? null : [hx, B.stands(hx), hx + H.w, B.stands(hx) + H.h];
      const hut = (box) => { if (!home || !touch(home, box)) return; gl.enable(gl.BLEND); gl.uniform1f(u.house, 1); put(B.house, home, [1 / H.w, 1 / H.h, -home[0] / H.w, -home[1] / H.h]); gl.uniform1f(u.house, 0); gl.disable(gl.BLEND); };
      const glowing = (key, box, pic, m) => {
        const mesh = S && night > 0 ? within(key, box) : null; if (!mesh || !mesh.n) return;
        gl.enable(gl.BLEND); gl.bindVertexArray(P.many.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.b); gl.bindTexture(gl.TEXTURE_2D, pic.t); gl.uniform4f(u.box, 0, 0, 1, 1); gl.uniform4f(u.map, ...m); gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_INT, 0); gl.disable(gl.BLEND);
      };
      const lv = B.level(k), want = lv ? B.keys(lv, seen) : [], has = (key) => { const q = B.tiles.get(key); return q && ready(q.pic) ? q : null; };
      if (limit(0, 0, pw, ph)) { hut(seen); if (base.pic && !(lv && want.every((t) => has(t.key)))) glowing("0", [0, 0, base.w, base.h], base.pic, map(base.x, base.y, base.pic.w / base.w, base.pic)); }
      /* ثم القطع الأدق. وما لم يصل منها أُخذ مكانه من درجة أخرى وصلت، وإلا بقي ما تحته */
      const piece = (t, q) => {
        const [x, y] = B.corner(t), n = B.tile / t.s, box = [x, y, x + n, y + n]; q.use = ++B.clock;
        if (!limit(Math.max(near(x * k + tx), middle.a), near(y * k + ty), Math.min(near((x + n) * k + tx), middle.b), near((y + n) * k + ty))) return;
        const m = map(q.x, q.y, q.s, q.pic); put(q.pic, box, m); hut(box); glowing(t.key, box, q.pic, m);
      };
      for (const t of want) {
        const q = has(t.key) || (t.lv === 2 && has("1-" + (t.x >> 1) + "-" + (t.y >> 1))); if (q) { piece(t, q); continue; }
        if (t.lv === 1) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = t.x * 2 + i, y = t.y * 2 + j, key = "2-" + x + "-" + y, f = has(key); if (f) piece({ key, x, y, s: 2 }, f); }
      }

      /* ---------- ما يُكتب فوقه ---------- */
      const { tags, plan, mark, flag, hover, glow } = s; if (!tags.length && !flag && !hover) return;
      if (!sheet || sheet.plan !== plan || sheet.text !== (mark && mark.text) || sheet.d !== d) letter(plan, mark, d, s.gold);
      const v = [], quad = (a, b, c, e, u0, v0, u1, v1, f) => v.push(...a, u0, v0, f, ...b, u1, v0, f, ...c, u0, v1, f, ...b, u1, v0, f, ...e, u1, v1, f, ...c, u0, v1, f);
      const stroke = (x0, y0, x1, y1, w, col, f = 1) => { const l = (w * d) / 2 / (Math.hypot(x1 - x0, y1 - y0) || 1), nx = (y0 - y1) * l, ny = (x1 - x0) * l, [U, Y] = sheet.at.get(col); quad([x0 * d + nx, y0 * d + ny], [x1 * d + nx, y1 * d + ny], [x0 * d - nx, y0 * d - ny], [x1 * d - nx, y1 * d - ny], U, Y, U, Y, f); };
      const say = (key, x, y, f) => { const t = sheet.at.get(key), a = Math.round(x * d - t.w / 2), b = Math.round(y * d - t.h / 2); quad([a, b], [a + t.w, b], [a, b + t.h], [a + t.w, b + t.h], ...t.u, f); };
      if (hover) for (const [w, col] of [[6, back], [2.5, front]]) hover.pts.forEach((p, i, l) => { const q = l[(i + 1) % l.length]; stroke((p[0] * k + tx) / d, (p[1] * k + ty) / d, (q[0] * k + tx) / d, (q[1] * k + ty) / d, w, col); });
      for (const t of tags) if (t.far) { const f = Math.min(night, glow(t.it.id)); stroke(t.sx, t.sy, t.x, t.y, 4, DEEP, f); stroke(t.sx, t.sy, t.x, t.y, 1.2, PAPER, f); }
      for (const t of tags) say(t.it.id, t.x, t.y, Math.min(night, glow(t.it.id)));
      if (flag) { stroke(flag.ax, flag.ay, flag.ex, flag.ey, 6, back); stroke(flag.ax, flag.ay, flag.ex, flag.ey, 2, front); say(front === PAPER ? "night" : "day", flag.cx, flag.cy, 1); }
      gl.disable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.useProgram(P.cut.p); gl.uniform4f(P.cut.u.cam, 2 / pw, -2 / ph, -1, 1); gl.bindTexture(gl.TEXTURE_2D, sheet.t);
      P.bits.put(new Float32Array(v)); gl.drawArrays(gl.TRIANGLES, 0, v.length / 5);
    }

    /* ---------- حين تُؤخذ الرقاقة من الصفحة ---------- */
    /* يأخذها الجوال من صفحة تركها صاحبها طويلًا ثم يعيدها إذا رجع. فإن لم يعدها عادت الشجرة إلى الرسم المعتاد */
    const waits = () => { clearTimeout(left); if (dead && !document.hidden) left = setTimeout(() => view.flat(), 1500); };
    el.addEventListener("webglcontextlost", (e) => { e.preventDefault(); dead = true; waits(); });
    el.addEventListener("webglcontextrestored", () => { clearTimeout(left); dead = false; if (setup()) view.renew(); else view.flat(); });
    const seenAgain = () => { if (document.hidden) return; if (dead) waits(); else view.draw(); }; /* وما كان على الشاشة قد يُمحى والصفحة في الخلفية */
    document.addEventListener("visibilitychange", seenAgain); addEventListener("pageshow", seenAgain);
    function free() {
      clearTimeout(left); document.removeEventListener("visibilitychange", seenAgain); removeEventListener("pageshow", seenAgain); el.remove(); dead = true;
      const x = gl.getExtension("WEBGL_lose_context"); if (x && !gl.isContextLost()) x.loseContext();
    }

    view.c.before(el);
    return { el, take, veil, drop, same, paint, free, size(w, h) { if (el.width !== w || el.height !== h) { el.width = w; el.height = h; } }, get dead() { return dead; } };
  };
})();
