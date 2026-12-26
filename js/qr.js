/* رمز الاستجابة السريعة بلوني الهوية والشعار الرسمي في وسطه. مرمّز مستقل بلا مكتبات:
   نص UTF-8، النسخ من 1 إلى 40، المستويات M وQ وH، والأقنعة الثمانية تُقارن كلها.
   FzQr.matrix(text, level) → مصفوفة صفوف من 0 و1
   FzQr.svg(text, {level, logo, size}) → Promise نص SVG قائم بنفسه
   FzQr.png(text, {level, logo, size, type}) → Promise Blob، ومع type:"canvas" لوحة الرسم نفسها */
(function (root) {
  "use strict";
  const INK = "#2B2724", PAPER = "#EEEDE8", QUIET = 4;
  /* لكل نسخة: عدد حروف التصحيح في الكتلة ثم عدد الكتل (ISO/IEC 18004) */
  const ECC = {
    M: [[10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
      [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49]],
    Q: [[13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
      [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68]],
    H: [[17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
      [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]],
  };
  const LEVEL = { M: 0, Q: 3, H: 2 };

  /* ---------- الحساب في الحقل 256 ---------- */
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  function generator(n) {
    let g = [1];
    for (let i = 0; i < n; i++) { const r = new Array(g.length + 1).fill(0); g.forEach((c, j) => { r[j] ^= c; r[j + 1] ^= mul(c, EXP[i]); }); g = r; }
    return g.slice(1);
  }
  function remainder(data, gen) {
    const r = new Array(gen.length).fill(0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); gen.forEach((c, i) => { r[i] ^= mul(c, f); }); }
    return r;
  }

  /* ---------- أحجام النسخ ---------- */
  function rawBits(v) {
    let n = (16 * v + 128) * v + 64;
    if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; }
    return n;
  }
  const dataBytes = (v, lv) => Math.floor(rawBits(v) / 8) - ECC[lv][0][v - 1] * ECC[lv][1][v - 1];
  function aligned(v) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2, step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, out = [6];
    for (let i = n - 2; i >= 0; i--) out.push(v * 4 + 10 - i * step);
    return out;
  }

  /* النص إلى حروف مع التصحيح متداخلة الكتل، ومعها رقم كتلة كل حرف */
  function codewords(text, lv, least) {
    const bytes = new TextEncoder().encode(text);
    let v = least;
    while (v <= 40 && dataBytes(v, lv) * 8 < 4 + (v < 10 ? 8 : 16) + bytes.length * 8) v++;
    if (v > 40) throw new Error("النص أطول مما يتسع له الرمز");
    const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); }, room = dataBytes(v, lv);
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16);
    for (const b of bytes) put(b, 8);
    put(0, Math.min(4, room * 8 - bits.length)); put(0, (8 - (bits.length % 8)) % 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let p = 0xec; data.length < room; p ^= 0xfd) data.push(p); /* 0xEC ثم 0x11 بالتناوب */

    const ecc = ECC[lv][0][v - 1], count = ECC[lv][1][v - 1], raw = Math.floor(rawBits(v) / 8), gen = generator(ecc);
    const short = count - (raw % count), len = Math.floor(raw / count) - ecc, blocks = [];
    for (let i = 0, k = 0; i < count; i++) { const d = data.slice(k, k += len + (i < short ? 0 : 1)); blocks.push([d, remainder(d, gen)]); }
    const words = [], owner = [];
    for (const part of [0, 1]) for (let i = 0; i < (part ? ecc : len + 1); i++) blocks.forEach((b, j) => { if (i < b[part].length) { words.push(b[part][i]); owner.push(j); } });
    return { v, words, owner, ecc };
  }

  /* ---------- الرسم على الشبكة ---------- */
  const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

  function build(text, lv, least = 1) {
    if (!ECC[lv]) throw new Error("level " + lv);
    const { v, words, owner, ecc } = codewords(String(text), lv, least), n = 17 + 4 * v;
    const m = Array.from({ length: n }, () => new Uint8Array(n)), fixed = m.map(() => new Uint8Array(n)), word = m.map(() => new Int32Array(n).fill(-1));
    const set = (x, y, on) => { m[y][x] = on ? 1 : 0; fixed[y][x] = 1; };

    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && y >= 0 && x < n && y < n) set(x, y, d !== 2 && d !== 4);
    }
    const al = aligned(v), last = al.length - 1;
    al.forEach((cx, i) => al.forEach((cy, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));

    function format(mask) {
      const d = (LEVEL[lv] << 3) | mask; let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412, bit = (i) => (b >> i) & 1;
      for (let i = 0; i < 6; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, 1);
    }
    format(0);
    if (v > 6) {
      let r = v;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, (b >> i) & 1); set(c, a, (b >> i) & 1); }
    }

    /* أعمدة مزدوجة متعرجة من اليمين إلى اليسار */
    let k = 0;
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let s = 0; s < n; s++) for (const x of [right, right - 1]) {
        const y = (right + 1) & 2 ? s : n - 1 - s;
        if (fixed[y][x] || k >= words.length * 8) continue;
        m[y][x] = (words[k >> 3] >> (7 - (k & 7))) & 1; word[y][x] = k >> 3; k++;
      }
    }

    const flip = (f) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && f(x, y) === 0) m[y][x] ^= 1; };
    let best = 0, low = Infinity;
    MASKS.forEach((f, i) => { flip(f); format(i); const s = penalty(m); if (s < low) { low = s; best = i; } flip(f); });
    flip(MASKS[best]); format(best);
    return { m, n, v, word, owner, ecc };
  }

  function penalty(m) {
    const n = m.length; let s = 0, dark = 0;
    const line = (at) => {
      let run = 1, bits = at(0);
      for (let i = 1; i < n; i++) {
        if (at(i) === at(i - 1)) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1;
        bits = ((bits << 1) | at(i)) & 0x7ff;
        if (i >= 10 && (bits === 0x05d || bits === 0x5d0)) s += 40; /* شكل يشبه علامة الزاوية */
      }
    };
    for (let i = 0; i < n; i++) { line((x) => m[i][x]); line((y) => m[y][i]); for (let x = 0; x < n; x++) dark += m[i][x]; }
    for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3;
    return s + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
  }

  /* ---------- مكان الشعار ---------- */
  /* الرسم داخل ملفه الرسمي (لوحة 375): من 91.5 إلى 283.6 عرضًا ومن 153.6 إلى 222.8 ارتفاعًا */
  const ART = { x: 91.5, y: 153.6, w: 192.1, h: 69.2 };
  const ROOMY = 6; /* النسخ الأصغر لا تتسع لشعار واضح، والعناوين القصيرة تُكتب بهذه */
  /* أكبر مربع فارغ في الوسط لا يمس في أي كتلة أكثر من 60% مما يصلحه مستوى التصحيح */
  function hole(q) {
    let best = 0, load = 0;
    for (let s = 5; s <= q.n * 0.34; s += 2) {
      const a = (q.n - s) / 2, hit = new Set(), per = {};
      for (let y = a; y < a + s; y++) for (let x = a; x < a + s; x++) if (q.word[y][x] >= 0) hit.add(q.word[y][x]);
      for (const w of hit) per[q.owner[w]] = (per[q.owner[w]] || 0) + 1;
      const worst = Math.max(0, ...Object.values(per)) / Math.floor(q.ecc / 2);
      if (worst > 0.6) break;
      best = s; load = worst;
    }
    return { size: best, at: (q.n - best) / 2, load };
  }

  const FILE = root.document && document.currentScript && document.currentScript.src ? new URL("../img/alfozan-logo-ar-dark.svg", document.currentScript.src).href : "";
  let kept = null;
  /* مسارات الشعار كما هي في ملفه: [المسار، اللون، التعبئة] */
  const paths = (svg) => [...svg.matchAll(/<path\b[^>]*>/g)].map(([t]) => { const at = (k) => (new RegExp("\\s" + k + '="([^"]*)"').exec(t) || [])[1]; return [at("d"), at("fill") || INK, at("fill-opacity") || "1"]; });
  async function official() {
    if (!kept) kept = fetch(FILE).then((r) => { if (!r.ok) throw new Error("logo"); return r.text(); }).then(paths).catch((e) => { kept = null; throw new Error("تعذّر تحميل الشعار. حاول مرة أخرى"); });
    return kept;
  }
  /* o.logo: false بلا شعار، أو نص ملف SVG، وإلا فالملف الرسمي */
  async function plan(text, o = {}) {
    const art = o.logo === false ? null : typeof o.logo === "string" ? paths(o.logo) : await official(), q = build(text, o.level || "H", art ? ROOMY : 1);
    const box = art ? hole(q) : null, on = (x, y) => q.m[y][x] && !(box && x >= box.at && y >= box.at && x < box.at + box.size && y < box.at + box.size);
    const all = q.n + 2 * QUIET, k = box ? (box.size - 2) / ART.w : 0; /* وحدة كاملة فارغة عن يمين الشعار ويساره */
    return { q, art: box && box.size ? art : null, on, all, k, dx: all / 2 - (ART.x + ART.w / 2) * k, dy: all / 2 - (ART.y + ART.h / 2) * k };
  }

  async function svg(text, o = {}) {
    const p = await plan(text, o), n = p.q.n; let d = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (p.on(x, y)) { const from = x; while (x + 1 < n && p.on(x + 1, y)) x++; d += `M${from + QUIET} ${y + QUIET}h${x - from + 1}v1H${from + QUIET}z`; }
    const logo = p.art ? `<g transform="translate(${p.dx.toFixed(4)} ${p.dy.toFixed(4)}) scale(${p.k.toFixed(6)})">${p.art.map(([a, f, op]) => `<path fill="${f}" fill-opacity="${op}" d="${a}"/>`).join("")}</g>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${p.all} ${p.all}" width="${o.size || 1000}" height="${o.size || 1000}"><path fill="${PAPER}" d="M0 0h${p.all}v${p.all}H0z"/><path fill="${INK}" shape-rendering="crispEdges" d="${d}"/>${logo}</svg>`;
  }

  /* يرسم الرمز على لوحة: الحدود على بكسلات كاملة فتبقى المربعات حادة */
  async function draw(g, text, x0, y0, size, o) {
    const p = await plan(text, o), u = size / p.all, e = (i) => Math.round(i * u);
    g.fillStyle = PAPER; g.fillRect(x0, y0, size, size); g.fillStyle = INK;
    for (let y = 0; y < p.q.n; y++) for (let x = 0; x < p.q.n; x++) if (p.on(x, y)) { const a = x + QUIET, b = y + QUIET; g.fillRect(x0 + e(a), y0 + e(b), e(a + 1) - e(a), e(b + 1) - e(b)); }
    if (!p.art) return;
    g.save(); g.translate(x0 + p.dx * u, y0 + p.dy * u); g.scale(p.k * u, p.k * u);
    for (const [d, f, op] of p.art) { g.fillStyle = f; g.globalAlpha = +op; g.fill(new Path2D(d)); }
    g.restore();
  }
  async function png(text, o = {}) {
    const c = document.createElement("canvas"); c.width = c.height = o.size || 2000;
    await draw(c.getContext("2d"), text, 0, 0, c.width, o);
    return o.type === "canvas" ? c : new Promise((ok) => c.toBlob(ok, "image/png"));
  }

  root.FzQr = { matrix: (text, level) => build(text, level || "H").m.map((r) => [...r]), svg, png, draw, hole: (text, level) => { const q = build(text, level || "H", ROOMY); return Object.assign({ n: q.n, version: q.v }, hole(q)); } };
})(typeof window === "undefined" ? globalThis : window);
