/* نقش ما تغيّر من الشجرة بعد رسمها: من أُضيف، ومن أُزيح له من حوله، ومن حُذف.
   الرسم صور محفورة جاهزة صنعتها أدوات tree-studio/tree/art، وهنا طريقتها نفسها بأرقامها نفسها تُنقش بها المواضع التي تغيّرت وحدها:
   ما بين الأوراق خطوط غامقة، وبجانب كل غصن ممر فاتح يُتبع به، وعلى الغصن لحاؤه، والأوراق من ورق الرسم نفسه (data/art/leaves.js).
   يُنقش على القطعة وهي بالأبيض والأسود قبل أن تأخذ ألوانها (compose في tree-view.js)، فلا يُعرف ما رُسم أولًا مما أُضيف بعده.
   الاستعمال: FzTreeInk(art, sheets) على ما أعاده tree-grow.js، و sheets صور الورق {leaves, big, ribbons}. ثم draw(g, s, x, y, w, h). و FzTreeInk.crown(art) حد الشجرة بعد التغيير. وكل منها مولّد يقف بعد كل دفعة قصيرة. و mark بصمة هذا الملف: ما حُفظ من نقش غيره لا يُؤخذ */
(function whole() {
  "use strict";
  const A = window.FZ_ART, W = A.size[0], { min, max, abs, floor, ceil, sqrt, round, asin } = Math, noise = (x, y) => window.FzTreeGrow.noise(x, y);
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, sq = (v) => v * v;
  /* أرقام الحفر كما في shade.mjs و site.mjs: ارتفاع صف التاج، وعرض الممر بجانب الغصن الدقيق، والهالة حول كل غصن، وما بين خطين */
  const ROW = 3, tip = (r) => 14 + ((r * 7) % 19), LANE = 13, HALO = 5, PER = 2.9;
  /* الصور الصغيرة يُعاد تحبيرها كما في build-site.mjs، فالخط الأدق من نقطة يصير رماديًا وتبدو الشجرة باهتة */
  const table = (a, b, g) => Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * clamp((i / 255 - a) / (b - a)) ** g), AGAIN = { 0.5: table(0.08, 0.9, 1.6), 1: table(0.04, 0.95, 1.25) };
  const touch = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const rowsOf = (art) => new Map([...art.leaf.map((l) => [l[0], [l[1], ...l.slice(2, 8)]]), ...art.rib.map((r) => [r.k, [r.s, ...r.m]])]);

  /* ---------- حد الشجرة ---------- */
  /* الفراغات بين الأوراق تُسد ثم يُؤخذ الحد من خارجها: خانات بضلع 8. وما كان من الشجرة يبقى منها، ولا يزيد إلا ما خرج إليه من أُضيف أو أُزيح */
  const G = 8, GW = floor(W / G) + 2, GH = floor(2700 / G) + 2, WIDE = 88, INSET = 6, BOTTOM = 2280;
  function cover(art) {
    const B = new Uint8Array(GW * GH), put = (x, y) => { const i = floor(x / G), j = floor(y / G); if (i >= 0 && j >= 0 && i < GW && j < GH) B[j * GW + i] = 1; };
    for (const [s, a, b, c, d, e, f] of rowsOf(art).values()) {
      const o = A.shapes[s], X = [], Y = []; for (let i = 0; i < o.length; i += 2) { X.push(a * o[i] + c * o[i + 1] + e); Y.push(b * o[i] + d * o[i + 1] + f); } const top = min(...Y), low = max(...Y); if ((top + low) / 2 > BOTTOM) continue;
      for (let i = 0, j = X.length - 1; i < X.length; j = i++) { const n = ceil(max(abs(X[i] - X[j]), abs(Y[i] - Y[j])) / 3) || 1; for (let k = 0; k < n; k++) put(X[j] + ((X[i] - X[j]) * k) / n, Y[j] + ((Y[i] - Y[j]) * k) / n); }
      for (let v = floor(top / G); v <= low / G; v++) { const y = (v + 0.5) * G, at = []; for (let i = 0, j = X.length - 1; i < X.length; j = i++) if (Y[i] > y !== Y[j] > y) at.push(X[i] + ((X[j] - X[i]) * (y - Y[i])) / (Y[j] - Y[i])); at.sort((p, q) => p - q); for (let i = 0; i + 1 < at.length; i += 2) for (let x = at[i]; x < at[i + 1]; x += G) put(x, y); }
    }
    for (const id in art.limb) { const l = art.limb[id]; for (let i = 6; i < l.length; i += 3) { const x = l[i - 3], y = l[i - 2], n = ceil(max(abs(l[i] - x), abs(l[i + 1] - y)) / 6) || 1; for (let k = 0; k <= n; k++) { const Y = y + ((l[i + 1] - y) * k) / n; if (Y < BOTTOM) put(x + ((l[i] - x) * k) / n, Y); } } } return B;
  }
  /* بُعد كل خانة عن أقرب خانة معلّمة: في الصف ثم في العمود */
  function away(B) {
    const H = new Float32Array(GW * GH), out = new Float32Array(GW * GH), at = new Int32Array(GH), z = new Float32Array(GH + 1), f = new Float32Array(GH);
    for (let j = 0; j < GH; j++) { let n = 1e4; for (let i = 0; i < GW; i++) { n = B[j * GW + i] ? 0 : n + 1; H[j * GW + i] = n; } n = 1e4; for (let i = GW - 1; i >= 0; i--) { n = B[j * GW + i] ? 0 : n + 1; if (n < H[j * GW + i]) H[j * GW + i] = n; } }
    for (let i = 0; i < GW; i++) {
      for (let j = 0; j < GH; j++) f[j] = sq(H[j * GW + i]); let k = 0; at[0] = 0; z[0] = -1e9; z[1] = 1e9;
      for (let q = 1; q < GH; q++) { let s; for (;;) { const p = at[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); if (s > z[k] || !k) break; k--; } if (s > z[k]) k++; at[k] = q; z[k] = k ? s : -1e9; z[k + 1] = 1e9; }
      k = 0; for (let j = 0; j < GH; j++) { while (z[k + 1] < j) k++; out[j * GW + i] = sqrt(sq(j - at[k]) + f[at[k]]) * G; }
    }
    return out;
  }
  const depth = (B) => { const D = away(B), out = new Uint8Array(D.length); for (let i = 0; i < D.length; i++) out[i] = D[i] > WIDE ? 1 : 0; return away(out); };
  const read = (B, x, y) => { const u = x / G - 0.5, v = y / G - 0.5, i = max(0, min(GW - 2, floor(u))), j = max(0, min(GH - 2, floor(v))), a = clamp(u - i), b = clamp(v - j), k = j * GW + i; return (B[k] * (1 - a) + B[k + 1] * a) * (1 - b) + (B[k + GW] * (1 - a) + B[k + GW + 1] * a) * b; };
  /* يعيد صفوف التاج، و grew ما زاد منها: [الصف، من، إلى] */
  function* crown(art) {
    const same = { crown: A.crown, grew: [] }, ids = new Set(art.moved.leaf), deep = (x, y) => { const r = floor(y / ROW), row = A.crown[r] || []; for (let i = 0; i < row.length; i += 2) if (x > row[i] + 30 && x < row[i + 1] - 30) return true; return false; };
    if (![...rowsOf(art)].some(([id, [s, a, b, c, d, e, f]]) => ids.has(id) && A.shapes[s].some((_, i, o) => { if (i % 2) return false; const x = a * o[i] + c * o[i + 1] + e, y = b * o[i] + d * o[i + 1] + f; return y < BOTTOM && !(deep(x, y) && deep(x, y - 30) && (y > BOTTOM - 40 || deep(x, y + 30))); }))) return same;
    const was = cover(A), now = cover(art); for (let i = 0; i < now.length; i++) now[i] |= was[i]; yield; const D0 = depth(was); yield; const D1 = depth(now); yield;
    const grew = [], rows = A.crown.map((row, r) => {
      const y = (r + 0.5) * ROW, j = max(0, min(GH - 2, floor(y / G - 0.5))); let a = GW, b = -1; for (let i = 0; i < GW; i++) if (D1[j * GW + i] > D0[j * GW + i] + 0.5 || D1[(j + 1) * GW + i] > D0[(j + 1) * GW + i] + 0.5) { a = min(a, i); b = i; } if (b < 0) return row;
      const add = []; let from = -1; for (let x = max(0, (a - 1) * G); x <= (b + 2) * G; x += 2) { const d = read(D1, x, y), on = x < (b + 2) * G && d > read(D0, x, y) + 0.5 && d - WIDE - INSET > -60 && d - WIDE - INSET + 20 * noise(x / 60, r / 2) + 13 * noise(x / 22, r * 0.9) > 2; if (on && from < 0) from = x; if (!on && from >= 0) { add.push([from, x]); from = -1; } }
      const old = []; for (let i = 0; i < row.length; i += 2) old.push([row[i], row[i + 1], true]); const all = []; for (const q of [...old, ...add].sort((p, q) => p[0] - q[0])) { const l = all[all.length - 1]; if (l && q[0] - l[1] < 8) { l[1] = max(l[1], q[1]); l[2] = l[2] || q[2]; } else all.push([...q]); }
      const out = all.filter((q) => q[2] || q[1] - q[0] >= 12).flatMap((q) => [q[0], q[1]]); if (out.length === row.length && out.every((v, i) => v === row[i])) return row;
      grew.push([r, min(...add.map((q) => q[0])) - 40, max(...add.map((q) => q[1])) + 40]); return out;
    });
    return grew.length ? { crown: rows, grew } : same;
  }

  /* ---------- النقش ---------- */
  window.FzTreeInk = function* (art, sheets) {
    const { canvas, outline, limbPath, dunes, earth } = window.FzTreeView.pen, K = window.FZ_LEAVES, CPU = { willReadFrequently: true };
    const box = (P) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, y, r] of P) { b[0] = min(b[0], x - r); b[1] = min(b[1], y - r); b[2] = max(b[2], x + r); b[3] = max(b[3], y + r); } return b; }, wider = (b, m) => [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
    /* نقاط الغصن على مسافات قصيرة ومعها كم مضى من طوله، وسهلة الانحناء كما رُسمت أول مرة. تُحسب حين يُحتاج إليها، فأكثر الأغصان لا يُنقش منها شيء */
    const line = (P, soft) => {
      const out = []; let u = 0;
      for (let i = 0; i + 1 < P.length; i++) { const p0 = P[max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[min(P.length - 1, i + 2)], n = max(1, round(sqrt(sq(p2[0] - p1[0]) + sq(p2[1] - p1[1])) / 4)); for (let k = 0; k < n; k++) { const t = k / n, f = (c) => (soft ? 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t) : p1[c] + (p2[c] - p1[c]) * t); out.push([f(0), f(1), p1[2] + (p2[2] - p1[2]) * t, 0]); } }
      const e = P[P.length - 1]; out.push([e[0], e[1], e[2], 0]); out.forEach((p, i) => { if (i) u += sqrt(sq(p[0] - out[i - 1][0]) + sq(p[1] - out[i - 1][1])); p[3] = u; }); return out;
    };
    const limb = (l, off, soft) => {
      const raw = []; for (let i = 0; i < l.length; i += 3) raw.push([l[i], l[i + 1], l[i + 2]]); const b = wider(box(raw), soft ? 2 : 0), r = raw.reduce((v, p) => max(v, p[2]), 0); let P, path;
      return { raw, off, b, r, near: wider(b, LANE + 0.28 * r + 6), get P() { return P || (P = line(raw, soft)); }, get path() { return path || (path = limbPath(raw, 0.4)); } };
    };
    const movedLimb = new Set(art.moved.limb.map(String)), movedLeaf = new Set(art.moved.leaf), number = (id) => (/^g/.test(id) ? parseInt(id.slice(1), 10) * 7 + +id.split("-")[1] + 500 : +id);
    const limbs = Object.keys(art.limb).map((id) => { const moved = movedLimb.has(id), l = limb(art.limb[id].slice(3), number(id) * 0.137 + 3, moved); l.moved = moved; return l; }); yield; const were = art.was.limb.map((l) => limb(l, 0, false)), trunk = limb(A.trunk, 0, false), foot = outline(A.foot[0], A.foot.slice(1));
    const leaf = ([s, ...m]) => { const o = outline(s, m); return { s, m, path: o.path, pts: o.pts, b: o.box }; }, now = [], still = art.fill.map(leaf), past = art.was.leaf.map(leaf); yield;
    for (const [id, r] of rowsOf(art)) { const l = leaf(r); l.id = id; (movedLeaf.has(id) ? now : still).push(l); if (still.length % 60 === 0) yield; } yield;
    /* ورقة باقية كانت ورقةٌ تركت مكانها تغطي طرفًا منها: يُرسم ذلك الطرف */
    const pen = canvas(1, 1).getContext("2d"), under = past.flatMap((p) => still.filter((q) => K.leaf[q.s] && touch(p.b, q.b) && (q.pts.some(([x, y]) => pen.isPointInPath(p.path, x, y)) || p.pts.some(([x, y]) => pen.isPointInPath(q.path, x, y)))).map((q) => ({ p, q }))); yield;
    const rows = art.crown, grew = art.grew || [];
    const dirty = [...past.map((l) => wider(l.b, 3)), ...now.map((l) => wider(l.b, 3)), ...were.map((l) => l.near), ...limbs.filter((l) => l.moved).map((l) => l.near)];
    for (let i = 0; i < grew.length; ) { let j = i, a = 1e9, b = -1e9; while (j < grew.length && grew[j][0] - grew[i][0] < 40 && grew[j][0] - (j > i ? grew[j - 1][0] : grew[j][0]) < 3) { a = min(a, grew[j][1]); b = max(b, grew[j][2]); j++; } dirty.push([a, grew[i][0] * ROW - 3, b, (grew[j - 1][0] + 1) * ROW + 3]); i = j; }
    /* قطعة اللحاء */
    let bark = null; const grain = () => { if (bark) return bark; const [x, y, w, h] = K.bark, c = canvas(w, h), g = c.getContext("2d", CPU); g.drawImage(sheets.leaves, x, y, w, h, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, t = new Uint8Array(w * h); for (let i = 0; i < t.length; i++) t[i] = 255 - d[i * 4]; const f = { w, h, t }, W = w >> 1, H = h >> 1, u = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = 2 * (j * w + i); u[j * W + i] = (t[k] + t[k + 1] + t[k + w] + t[k + w + 1]) / 4; } return (bark = [f, { w: W, h: H, t: u }]); };
    /* حبر نقطة من الغصن: u كم مضى من طوله و v أين هي من عرضه من -1 إلى 1 */
    const shade = (T, S, off, u, v, r, nx, ny, rho) => { const z = S < 1.5 ? 0.5 : 1;
      if ((1 - rho) * r < 0.8) return 255; if (r < 2.3) return r < 1.15 ? 255 : 255 * (1 - 0.8 * smooth(0.62, 0.15, abs(v + 0.12)) * smooth(1.1, 1.7, r));
      const phi = asin(v), M = T.w * 2 - 2, N = T.h * 2; let x = z * (off * 911 + u * 2.3) % M; if (x < 0) x += M; if (x >= T.w) x = M - x; let y = z * (((off * 397) % 1) * 560 + 80 + phi * r * 2.5) % N; if (y < 0) y += N; if (y >= T.h) y = N - 1 - y;
      const i = min(T.w - 2, floor(x)), j = max(0, min(T.h - 2, floor(y))), a = x - i, b = clamp(y - j), k = j * T.w + i, t = (T.t[k] * (1 - a) + T.t[k + 1] * a) * (1 - b) + (T.t[k + T.w] * (1 - a) + T.t[k + T.w + 1] * a) * b;
      const D = clamp(0.3 - 0.55 * v * (nx * -0.5 + ny * -0.86) + 0.5 * smooth(0.66, 1, abs(v))), ph = (phi * r + 0.8 * noise(u / 22, off * 9)) / 1.75, ln = z === 1 ? clamp((D - abs(2 * (ph - floor(ph)) - 1)) * 0.875 * S + 0.5) : D; return 255 * (1 - (1 - t / 255) * (1 - ln * 0.9));
    };

    /* مستطيل واحد من القطعة: o لوحته، وفيه كم يُنقش من كل نقطة M. الحبر يُحسب ثم يُكتب مكانه */
    function* engrave(M, w, h, S, X0, Y0, fine) {
      const D = new Float32Array(w * h), Z = new Float32Array(w * h), b = [X0, Y0, X0 + w / S, Y0 + h / S], near = [...limbs.filter((l) => touch(l.near, b)), trunk];
      /* الممرات: كم تبعد كل خانة عن سطح أقرب غصن */
      const L = 4, lw = ceil(w / S / L) + 3, lh = ceil(h / S / L) + 3, lane = new Float32Array(lw * lh).fill(1), lx = X0 - L, ly = Y0 - L;
      for (const l of near) for (const [x, y, r] of l.P) { const q = LANE * (l === trunk ? 2.2 : 1) + 0.28 * r, Q = r + q + L; if (x + Q < b[0] - L || x - Q > b[2] + L || y + Q < b[1] - L || y - Q > b[3] + L) continue; for (let j = max(0, ceil((y - Q - ly) / L - 0.5)), e = min(lh - 1, (y + Q - ly) / L); j <= e; j++) for (let i = max(0, ceil((x - Q - lx) / L - 0.5)), f = min(lw - 1, (x + Q - lx) / L); i <= f; i++) { const d = (sqrt(sq((i + 0.5) * L + lx - x) + sq((j + 0.5) * L + ly - y)) - r) / q, k = j * lw + i; if (d < lane[k]) lane[k] = d; } } yield;
      /* ما بين الأوراق: خطوط مائلة قليلًا يرتجف كل منها ويثقل ويخف. ما يخص الخط كله يُحسب مرة لكل نقطة من عرضه */
      const ink = new Map(), ins = new Float32Array(w), N = 8, u1 = new Float32Array(ceil(w / N) + 2), O = floor(X0 / 3), wide = ceil(w / S / 3) + 2, at3 = (R, n, c) => { if (R[c] === 9) { const x = (O + c) * 3; R[c] = 0.1 * noise(x / 170 + n * 3.17, n * 0.37) + 0.15 * noise(x / 34 + n * 7.71, n * 1.93); R[wide + c] = noise(x / 13 + n * 5.3, n * 2.1); } };
      for (let j = 0; j < h; j++) {
        const y = (j + 0.5) / S + Y0, r = floor(y / ROW), at = j * w; if (j % 24 === 23) yield; if (r > rows.length) break; let any = false; ins.fill(0);
        for (let q = r - 1; q <= r + 1; q++) { const row = rows[q], t = tip(q), off = abs(y - (q + 0.5) * ROW); if (row) for (let i = 0; i < row.length; i += 2) { const a = row[i], e = row[i + 1]; for (let p = max(0, ceil((a - X0) * S - 0.5)), n = min(w - 1, (e - X0) * S - 0.5); p <= n; p++) { if (!M[at + p]) continue; const x = (p + 0.5) / S + X0, v = clamp((1.7 * min(1, (x - a) / t, (e - x) / t) - off) * S + 0.5); if (v > ins[p]) { ins[p] = v; any = true; } } } } if (!any) continue;
        const base = 0.93 + 0.12 * smooth(500, 2250, y), gv = (y - ly) / L - 0.5, gj = floor(gv), gb = gv - gj; for (let i = 0; i < u1.length; i++) { const x = (i * N + 0.5) / S + X0; u1[i] = noise(x / 300, y / 120) * 2.6 + noise(x / 60, y / 45) * 0.55; }
        for (let p = 0; p < w; p++) {
          if (!ins[p]) continue; const x = (p + 0.5) / S + X0, gu = (x - lx) / L - 0.5, gi = floor(gu), ga = gu - gi, k = gj * lw + gi, beside = (lane[k] * (1 - ga) + lane[k + 1] * ga) * (1 - gb) + (lane[k + lw] * (1 - ga) + lane[k + lw + 1] * ga) * gb; if (beside <= 0.12) continue;
          let T = base * smooth(0.12, 1, beside); const c = p / N, ci = floor(c), un = u1[ci] + (u1[ci + 1] - u1[ci]) * (c - ci);
          const ph = (y + un) / PER, n = floor(ph), q = x / 3 - O, o = floor(q), e = q - o; let R = ink.get(n); if (!R) ink.set(n, (R = new Float32Array(2 * wide).fill(9))); at3(R, n, o); at3(R, n, o + 1); let t = R[o] + (R[o + 1] - R[o]) * e; if (R[wide + o] + (R[wide + o + 1] - R[wide + o]) * e > 0.62) t -= 0.22;
          D[at + p] = 255 * ins[p] * clamp(fine ? ((T + t - abs(2 * (ph - n) - 1)) * PER * S) / 2 + 0.5 : T + t);
        }
      }
      yield;
      /* الأغصان: هالاتها أولًا ثم هي، وما علا سطحه من غصنين يغطي الآخر */
      const tube = function* (l, grow, paint) {
        const P = l.P; for (let c0 = 1; c0 < P.length; c0 += 40) {
          const c1 = min(P.length, c0 + 40), q = wider(box(P.slice(c0 - 1, c1)), grow + 1), x0 = max(0, floor((q[0] - X0) * S)), x1 = min(w - 1, ceil((q[2] - X0) * S)), y0 = max(0, floor((q[1] - Y0) * S)), y1 = min(h - 1, ceil((q[3] - Y0) * S)); if (x1 < x0 || y1 < y0) continue;
          const bw = x1 - x0 + 1, bh = y1 - y0 + 1, over = new Float32Array(bw * bh).fill(1e9), ds = new Float32Array(bw * bh), of = new Int32Array(bw * bh);
          for (let i = c0; i < c1; i++) {
            const p = P[i - 1], e = P[i], dx = e[0] - p[0], dy = e[1] - p[1], n = sqrt(dx * dx + dy * dy); if (n < 1e-6) continue; const ux = dx / n, uy = dy / n, R = max(p[2], e[2]) + grow + 1, a = max(x0, floor((min(p[0], e[0]) - R - X0) * S)), b = min(x1, ceil((max(p[0], e[0]) + R - X0) * S)), c = max(y0, floor((min(p[1], e[1]) - R - Y0) * S)), d = min(y1, ceil((max(p[1], e[1]) + R - Y0) * S));
            for (let j = c; j <= d; j++) for (let g = a; g <= b; g++) { if (!M[j * w + g]) continue; const X = (g + 0.5) / S + X0 - p[0], Y = (j + 0.5) / S + Y0 - p[1], s = X * ux + Y * uy, o = s < 0 ? -s : s > n ? s - n : 0, k = (j - y0) * bw + g - x0; if (o > over[k] + 1e-4) continue; const pd = abs(Y * ux - X * uy), dist = o ? sqrt(pd * pd + o * o) : pd, t = s < 0 ? 0 : s > n ? 1 : s / n, r = p[2] + (e[2] - p[2]) * t + grow; if ((r - dist) * S + 0.5 <= 0) continue; if (o < over[k] - 1e-4 || dist < ds[k]) { over[k] = o; ds[k] = dist; of[k] = i; } }
          }
          for (let m = 0; m < over.length; m++) { if (over[m] > 1e8) continue; const g = m % bw, j = (m - g) / bw, p = P[of[m] - 1], e = P[of[m]], dx = e[0] - p[0], dy = e[1] - p[1], n = sqrt(dx * dx + dy * dy), ux = dx / n, uy = dy / n, X = (g + x0 + 0.5) / S + X0 - p[0], Y = (j + y0 + 0.5) / S + Y0 - p[1], s = X * ux + Y * uy, t = clamp(s / n), r = p[2] + (e[2] - p[2]) * t + grow, aa = (r - ds[m]) * S + 0.5; paint((j + y0) * w + g + x0, aa, r, ds[m], p[3] + (s / n) * (e[3] - p[3]), max(-1, min(1, (Y * ux - X * uy) / r)), -uy, ux); }
        } yield;
      };
      const seen = near.filter((l) => l !== trunk && touch(wider(l.b, HALO + 1), b)); for (const l of seen) yield* tube(l, HALO, (k, aa) => { D[k] = aa >= 1 ? 0 : D[k] * (1 - aa); });
      const T = grain()[S < 1.5 ? 1 : 0]; for (const l of seen) yield* tube(l, 0, (k, aa, r, dist, u, v, nx, ny) => { const z = r * sqrt(max(0, 1 - sq(dist / r))) + 0.001; if (z < Z[k]) return; const v0 = shade(T, S, l.off, u, v, r, nx, ny, dist / r); if (aa >= 1) { D[k] = v0; Z[k] = z; } else D[k] += (v0 - D[k]) * aa; });
      return D;
    }

    const put = (g, { s, m }, k) => { const q = K.leaf[s], big = sheets.big && large({ s, m }, k), [x, y, w, h] = q ? (big ? q.big : q.at) : K.rib[s], im = q ? (big ? sheets.big : sheets.leaves) : sheets.ribbons, [W1, H1] = q ? q.size : [w, h]; if (im) { g.transform(...m); g.drawImage(im, x, y, w, h, 0, 0, W1, H1); } };
    const large = (l, k) => K.leaf[l.s] && k * sqrt(l.m[0] * l.m[0] + l.m[1] * l.m[1]) > 0.55;
    return {
      dirty,
      /* هل في هذا المستطيل ما تغيّر */
      in: (b) => dirty.some((d) => touch(d, b)),
      /* هل تلزم لهذه الدرجة صور الورق بحجمها الكامل، وهل تلزم صور اللافتات */
      wants: (k) => now.some((l) => large(l, k)), ribbons: now.some((l) => !K.leaf[l.s]),
      /* g لوحة القطعة بالأبيض والأسود ومقاسها w في h، و s نقاطها في وحدة الرسم، وزاويتها عند x0 و y0 */
      *draw(g, s, x0, y0, w, h) {
        const all = [x0, y0, x0 + w / s, y0 + h / s], S = s < 0.8 ? s * 2 : s, n = S / s, again = AGAIN[s]; let zones = [];
        for (const d of dirty) if (touch(d, all)) { let z = [max(0, floor((d[0] - x0) * s)), max(0, floor((d[1] - y0) * s)), min(w, ceil((d[2] - x0) * s)), min(h, ceil((d[3] - y0) * s))]; if (z[2] <= z[0] || z[3] <= z[1]) continue; for (let i = 0; i < zones.length; i++) if (touch(z, zones[i])) { const q = zones.splice(i, 1)[0]; z = [min(z[0], q[0]), min(z[1], q[1]), max(z[2], q[2]), max(z[3], q[3])]; i = -1; } zones.push(z); }
        for (const [a, b, c, e] of zones) for (let top = b; top < e; top += 512 / n) for (let side = a; side < c; side += 512 / n) {
          const pw = min(512 / n, c - side), ph = min(512 / n, e - top), X = x0 + side / s, Y = y0 + top / s, zone = [X, Y, X + pw / s, Y + ph / s], W2 = pw * n, H2 = ph * n, m = canvas(W2, H2), q = m.getContext("2d", CPU), here = (l, k = 0) => touch(wider(l.b, k), zone), done = () => { q.getImageData(0, 0, 1, 1); };
          /* ما يُنقش: مكان ما ذهب وما جاء والممرات بجانبه، بلا الأغصان الباقية إلا ما كان يغطيه شيء ذهب، وبلا ما فوقها كلها */
          q.setTransform(S, 0, 0, S, -X * S, -Y * S); q.lineJoin = "round"; q.fillStyle = q.strokeStyle = "#000"; q.lineWidth = 3;
          for (const l of [...were, ...limbs]) if (l.moved !== false && touch(l.near, zone)) q.fill(limbPath(l.raw, LANE + 0.28 * l.r + 5)); yield done(); for (const l of [...past, ...now]) if (here(l, 3)) { q.fill(l.path); q.stroke(l.path); } yield done();
          for (const [r, u, v] of grew) if (r * ROW < zone[3] + 5 && r * ROW > zone[1] - 8) q.fillRect(u, r * ROW - 2, v - u, ROW + 4);
          q.globalCompositeOperation = "destination-out"; q.fill(dunes); q.fill(earth); for (const l of limbs) if (!l.moved && here(l, 2)) q.fill(l.path); yield done();
          q.globalCompositeOperation = "source-over"; q.lineWidth = 1.6; for (const l of past) if (here(l, 2)) { q.fill(l.path); q.stroke(l.path); } for (const l of were) if (here(l, 3)) q.fill(limbPath(l.raw, 1.2)); for (const l of limbs) if (l.moved && here(l, HALO + 2)) q.fill(limbPath(l.P, HALO + 1)); yield done();
          q.globalCompositeOperation = "destination-out"; for (const l of [{ b: trunk.b, path: limbPath(trunk.raw, 2) }, { b: foot.box, path: foot.path }, ...still]) if (here(l)) q.fill(l.path);
          const px = q.getImageData(0, 0, W2, H2), d = px.data, M = new Uint8Array(W2 * H2); let some = false; yield; for (let i = 0; i < M.length; i++) if ((M[i] = d[i * 4 + 3])) some = true;
          if (some) {
            const D = yield* engrave(M, W2, H2, S, X, Y, n < 2); yield; let o = px, ow = W2; if (n > 1) { o = q.createImageData(pw, ph); ow = pw; for (let j = 0, k = 0; j < ph; j++) for (let i = 0; i < pw; i++, k += 4) { const a = (j * W2 + i) * 2, b = a + 1, c = a + W2, e = c + 1, t = M[a] + M[b] + M[c] + M[e]; if (!t) continue; o.data[k + 3] = t / 4; o.data[k] = o.data[k + 1] = o.data[k + 2] = 255 - (D[a] * M[a] + D[b] * M[b] + D[c] * M[c] + D[e] * M[e]) / t; } } else for (let i = 0; i < M.length; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255 - D[i];
            if (again) for (let i = 0, t = o.data; i < t.length; i += 4) t[i] = t[i + 1] = t[i + 2] = again[t[i]]; m.width = ow; m.height = ph; q.putImageData(o, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(m, side, top);
          } m.width = 0; yield;
        }
        /* ثم الأوراق فوق ما نُقش. وفي الدرجات الصغيرة تُحبّر ككل ما حولها */
        const world = (q) => q.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
        for (const { p, q } of under) if (touch(p.b, all)) { g.save(); world(g); g.clip(p.path); put(g, q, s); g.restore(); }
        for (const l of now) if (touch(l.b, all)) {
          if (!again) { g.save(); world(g); put(g, l, s); g.restore(); yield; continue; }
          const x = floor((l.b[0] - x0) * s) - 1, y = floor((l.b[1] - y0) * s) - 1, c = canvas((l.b[2] - l.b[0]) * s + 3, (l.b[3] - l.b[1]) * s + 3), q = c.getContext("2d", CPU); world(q); q.setTransform(s, 0, 0, s, -x0 * s - x, -y0 * s - y); q.imageSmoothingQuality = "high"; put(q, l, s);
          const o = q.getImageData(0, 0, c.width, c.height); for (let i = 0, t = o.data; i < t.length; i += 4) t[i] = t[i + 1] = t[i + 2] = again[t[i]]; q.putImageData(o, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, x, y); c.width = 0; yield;
        }
      },
    };
  };
  Object.assign(window.FzTreeInk, { crown, mark: () => window.FzTreeGrow.sign(String(whole)) });
})();
