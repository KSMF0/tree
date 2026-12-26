/* نمو الشجرة في الرئيسية: تطلع من الرمل ساق نحيلة في طرفها ورقتان، ثم ترتفع وتغلظ، وكل غصن يخرج من طرف غصن أبيه حين يصل إليه ويمتد،
   وعلى طرفه ورقته تنفتح، جيلًا بعد جيل من أسفل الجذع إلى آخر ابن، ويغمق ما بين الأوراق كلما تجاورت. وآخرها يذوب في الرسم نفسه لأن كل شيء وصل إلى مكانه.
   حتى تكون الحركة سلسة في الجوال لا يُعاد رسم اللوحة الكبيرة وهي تنمو: عليها الأرض خالية، والشجرة على لوحة فوقها بقدرها، وما استقر منها محفوظ مرسومًا
   فلا يُرسم في كل لحظة إلا ما يتحرك. والاختفاء والذوبان شفافيةٌ يتولاها المتصفح.
   أجزاء الرسم مفردةً في data/art/trunk.js ويصنعها tree-studio/tree/art/trunk.mjs، وتُحمّل حين يُحتاج إليها.
   ومن أُضيف إلى الشجرة بعد رسمها أو أُزيح فيها ينمو في مكانه مع الباقين (tree-grow.js): يُنتظر قليلًا حتى تُعرف أماكنهم، وإن عُرفت قبل أن يبدأ النمو جُهزت الأجزاء بها من جديد.
   الاستعمال: const rise = FzTreeRise(view)، ثم rise.set(up, down, here): ما مضى من نمو الشجرة ونمو الجذور من 0 إلى 1، وهل مكانها ظاهر أم رجع الزائر إلى ما فوقه.
   و rise.time مدة النمو كله بالثواني، و rise.ready وعدٌ يتم حين تجهز الأجزاء، و rise.lost هل تعذّر جلبها */
(function () {
  "use strict";
  const View = window.FzTreeView, A = window.FZ_ART, { GROUND, W } = View, { canvas, word, banner, outline, halves, picture, breath: rest, insist, dunes, earth, spread, INK, PAPER, DEEP, TONES } = View.pen; /* rest: تُجهز على دفعات قصيرة حتى لا يتوقف النزول */
  const FOOT = 2982, TOP = 400, SKY = 2287; /* أسفل الجذع على الرمل، وأعلاه، وما فوق SKY سماء خالية من غير الشجرة */
  const SOIL = [230, GROUND - 24, W - 230, 4540]; /* ما تشغله الجذور */
  const RISE = 1.6, GIRTH = 2.3, LAG = 0.35, DONE = 3.1, NEXT = 0.72; /* بالثواني: ارتفاع الجذع، وغلظه، وتأخر أعلاه عن أسفله، ووصول آخر غصن. ثم متى يخرج الابن من عمر غصن أبيه */
  const MOST = 2.6e6, MELT = 320, LEAVE = 420; /* أكبر مساحة للوحة النمو، ومدة ذوبانها في الرسم، ومدة اختفائها بالملّي ثانية */
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], t)))})`; };
  const chance = (n) => { if (typeof n === "string") n = [...n].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7); const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const BARK = blend(TONES.wood[1], TONES.wood[0], 0.12), CORE = blend(TONES.wood[1], TONES.wood[0], 0.4), LANE = TONES.leaf[0], ALL = [-1e5, -1e5, 1e5, 1e5];

  /* طرف الجذع بعد t ثانية، ومتى يصل إلى الارتفاع y */
  const front = (t) => mix(FOOT, TOP, smooth(t / RISE) ** 1.2);
  const reach = (y) => { let a = 0, b = RISE; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (front(m) > y) a = m; else b = m; } return b; };

  window.FzTreeRise = function (view) {
    const board = view.board, grow = canvas(1, 1), cover = canvas(1, 1), T = board.trunk;
    grow.className = "land__grow"; cover.className = "land__cover"; view.c.after(cover, grow);
    for (const c of [grow, cover]) c.setAttribute("aria-hidden", "true");
    let up = 1, down = 1, here = true, kit = null, asked = null, whole = true, lost = false, BOX = [150, 40, W - 150, 3040]; /* BOX: ما تشغله الشجرة */

    /* وسط الجذع ونصف غلظه عند y */
    const along = (y) => { if (y >= T[0][1]) return [W / 2, T[0][2]]; let i = 1; while (i < T.length - 1 && T[i][1] > y) i++; const u = clamp((T[i - 1][1] - y) / (T[i - 1][1] - T[i][1])); return [mix(T[i - 1][0], T[i][0], u), mix(T[i - 1][2], T[i][2], u)]; };
    /* كم بلغ من غلظه عند y: يغلظ أسفله قبل أعلاه وطرفه مدبب */
    const girth = (y, t, tip) => smooth((t - (LAG * (FOOT - y)) / (FOOT - TOP)) / GIRTH) ** 0.85 * mix(clamp((y - tip) / 700) ** 0.75, 1, smooth((t - 1.1) / 0.9));

    /* ---------- الأجزاء ---------- */
    function load() {
      const parts = () => new Promise((ok, no) => { const s = document.createElement("script"); s.src = "data/art/trunk.js?v=eac82b71c1"; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error("تعذر تحميل trunk")); }; document.head.append(s); }).then(make);
      return asked || (asked = insist(parts).then((v) => { if (kit && clock) return; kit = v; grow.key = ""; lay(); set(up, down, here); view.anew(); }).catch(() => { lost = !kit; }));
    }
    view.anew = () => { if (kit && !clock && !whole && kit.art !== board.art) { asked = null; load(); } };
    async function make() {
      const D = window.FZ_TRUNK, img = await picture(D.img), Q = D.half; D.img = ""; await Promise.race([board.grown, new Promise((ok) => setTimeout(ok, 2500))]);
      const { art, items, order, crown } = board, box = [150, 40, W - 150, 3040]; for (const { o: { box: b } } of order) if (b[1] < SKY) { box[0] = Math.min(box[0], b[0] - 8); box[1] = Math.min(box[1], b[1] - 8); box[2] = Math.max(box[2], b[2] + 8); }
      /* الأجزاء رمادية فيأخذ كل منها فاتحه وغامقه */
      const src = canvas(img.naturalWidth, img.naturalHeight), sg = src.getContext("2d", { willReadFrequently: true }); sg.drawImage(img, 0, 0);
      const land = bare(src, D.land, Q);
      /* أوراق البنات نسخ من الأوراق نفسها بلونها */
      const girls = new Map();
      for (const { girl, o: { s } } of order) if (girl && !girls.has(s)) { const [x, y, w, h] = D.leaf[s], c = canvas(w, h); c.getContext("2d", { willReadFrequently: true }).drawImage(src, x, y, w, h, 0, 0, w, h); girls.set(s, c); }
      const dye = async (list, [light, dark], sg = src.getContext("2d")) => {
        const a = rgb(light), b = rgb(dark);
        for (const [x, y, w, h] of list) for (let j = 0; j < h; j += 256) {
          const d = sg.getImageData(x, y + j, w, Math.min(256, h - j)), v = d.data;
          for (let i = 0; i < v.length; i += 4) { const t = v[i] / 255; for (let n = 0; n < 3; n++) v[i + n] = b[n] + (a[n] - b[n]) * t; }
          sg.putImageData(d, x, y + j); if (j) await rest();
        }
      };
      await dye([D.trunk], TONES.wood); await dye(Object.values(D.leaf), TONES.leaf); await dye(Object.values(D.rib), TONES.ribbon); for (const c of girls.values()) await dye([[0, 0, c.width, c.height]], TONES.girl, c.getContext("2d")); await rest();

      /* كل غصن وما على طرفه. وأغصان الجذع تبدأ من وسطه حتى لا يبقى بينها وبينه فراغ وهو نحيل */
      const nodes = [], by = new Map();
      const node = (id, limb) => {
        if (by.has(id)) return by.get(id);
        const dad = limb && limb[0] ? find(limb[0]) : null, P = []; if (limb) for (let i = 3; i < limb.length; i += 3) P.push([limb[i], limb[i + 1], limb[i + 2]]);
        const n = { id, dad: dad && dad.P ? dad : null, P: P.length > 1 ? P : null };
        if (n.P) {
          if (!n.dad) { const p = P[0], x = along(p[1])[0]; P.unshift([x, p[1] + Math.abs(p[0] - x) * 0.3, p[2]]); }
          const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
          const e = P.at(-1), o = P[0], q = P.at(-2), way = Math.atan2(e[1] - o[1], e[0] - o[0]), from = n.dad ? n.dad.end : -Math.PI / 2;
          Object.assign(n, { L, long: L.at(-1), tip: e, end: Math.atan2(e[1] - q[1], e[0] - q[0]), lean: clamp(turn(from - way) * 0.42, -0.42, 0.42), thick: P.some((q) => q[2] > 5) });
        }
        by.set(id, n); nodes.push(n); return n;
      };
      const find = (id) => node(id, art.limb[id]);
      for (const id of Object.keys(art.limb)) find(isNaN(id) ? id : +id); /* رقم البنت حروف وأرقام */
      /* الأوقات بالثواني: غصن الجذع حين يمر به طرفه، ثم كل ابن بعد أن يمتد أبوه. والأب قبل ابنه في الترتيب */
      const limbs = nodes.filter((n) => n.P);
      for (const n of limbs) { n.life = (0.34 + n.long / 1050) * (0.94 + 0.12 * chance(n.id)); n.at = n.dad ? n.dad.at + n.dad.life * NEXT + chance(n.id + 0.5) * 0.07 : reach(n.P[1][1]) + 0.06 + chance(n.id) * 0.05; }
      /* الأغصان الكبيرة تسرع والقصيرة تتمهل، فتكتمل الشجرة كلها من أطرافها في وقت متقارب */
      const base = (n) => (n.dad ? base(n.dad) : n), last = new Map();
      for (const n of limbs) { n.from = base(n); last.set(n.from, Math.max(last.get(n.from) || 0, n.at + n.life)); }
      const pace = new Map([...last].map(([n, end]) => [n, { at: n.at, by: clamp((clamp(end, 2.5, DONE) - n.at) / (end - n.at), 0, 1.3) }]));
      for (const n of limbs) { const { at, by } = pace.get(n.from); n.at = at + (n.at - at) * by; n.life *= by; }
      limbs.sort((p, q) => p.at - q.at);

      /* البراعم والأوراق واللافتات بترتيب ما فوق بعضه: كل منها في لوحة واحدة ومعه اسمه */
      const middle = (o) => ({ mx: (o.box[0] + o.box[2]) / 2, my: (o.box[1] + o.box[3]) / 2 });
      const bits = [], bit = (kind, s, m, o, n, it) => { const b = { kind, s, m, o, n: n && n.P ? n : null, it, i: bits.length, spin: 0, ax: 0, ...middle(o) }; bits.push(b); return b; };
      const fill = art.fill.map(([s, ...m]) => bit("fill", s, m, outline(s, m), null));
      const leaves = art.leaf.map(([id, s, ...m], i) => Object.assign(bit("leaf", s, m.slice(0, 6), order[i].o, by.get(id), items.get(order[i].id)), { girl: order[i].girl }));
      const ribs = art.rib.map((r) => { const o = outline(r.s, r.m); return typeof r.k === "string" ? { o, there: 1e9, root: true, ...middle(o) } : bit("rib", r.s, r.m, o, by.get(r.k), items.get(r.k)); });
      const seeds = [1, -1].map((f) => { const m = [0.27 * f, 0, 0, 0.27, 0, 0], [x, y] = A.extra.stem, o = outline(A.extra.s, m), pin = [x * m[0], y * m[3]], c = middle(o); return { kind: "seed", s: A.extra.s, m, o, pin, f, ax: Math.atan2(c.my - pin[1], c.mx - pin[0]) }; }); /* ورقتا الساق وهي صغيرة */
      for (const b of bits) {
        if (b.kind === "fill") { let far = 1e9; for (const l of leaves) { const d = Math.hypot(l.mx - b.mx, l.my - b.my); if (l.n && d < far) { far = d; b.host = l; } } b.n = b.host.n; }
        b.pin = b.n ? b.n.tip : [b.mx, b.my]; if (b.kind === "rib") continue;
        const dx = b.mx - b.pin[0], dy = b.my - b.pin[1]; b.ax = Math.hypot(dx, dy) > 10 ? Math.atan2(dy, dx) : b.n.end; b.spin = (chance(b.mx) - 0.5) * 0.7;
      }
      for (const b of leaves) { b.at = b.n.at + b.n.life * 0.1; b.life = b.n.life * 0.9 + 0.3; }
      for (const b of fill) { b.at = b.host.at + b.host.life * 0.35; b.life = b.host.life * 0.8; }
      /* لافتات الجذع بترتيبها من أسفله، ولافتة الغصن حين يقارب آخره */
      let after = 0; for (const b of bits.filter((b) => b.kind === "rib" && !b.n).sort((p, q) => q.my - p.my)) { b.at = after = Math.max(after + 0.12, reach(b.my) + 0.22); b.life = 0.55; }
      for (const b of bits) if (b.kind === "rib" && b.n) { b.at = b.n.at + b.n.life * 0.5; b.life = b.n.life * 0.5 + 0.25; }
      for (const b of bits) b.under = bits.slice(0, b.i).filter((q) => q.o.box[0] < b.o.box[2] && q.o.box[2] > b.o.box[0] && q.o.box[1] < b.o.box[3] && q.o.box[3] > b.o.box[1]); /* لا تُحفظ ورقة قبل ما تحتها */

      const list = [...bits, ...seeds], size = 1024; let cx = 1, cy = 1, row = 0;
      for (const b of [...list].sort((p, q) => q.o.box[3] - q.o.box[1] - p.o.box[3] + p.o.box[1])) {
        const [x0, y0, x1, y1] = b.o.box; b.w = Math.ceil((x1 - x0) * Q) + 6; b.h = Math.ceil((y1 - y0) * Q) + 6;
        if (cx + b.w > size) { cx = 1; cy += row + 2; row = 0; } b.cx = cx; b.cy = cy; cx += b.w + 2; row = Math.max(row, b.h);
      }
      const sheet = canvas(size, cy + row + 1), g = sheet.getContext("2d"); let t = performance.now();
      for (const b of list) {
        const ox = b.o.box[0] - (b.cx + 3) / Q, oy = b.o.box[1] - (b.cy + 3) / Q, [x, y, w, h, k] = (b.kind === "rib" ? D.rib : D.leaf)[b.s], one = 1 / (Q * k);
        g.setTransform(Q, 0, 0, Q, -ox * Q, -oy * Q); g.transform(...b.m); g.imageSmoothingQuality = "high"; if (b.girl) g.drawImage(girls.get(b.s), 0, 0, w * one, h * one); else g.drawImage(src, x, y, w, h, 0, 0, w * one, h * one);
        g.setTransform(Q, 0, 0, Q, -ox * Q, -oy * Q); b.ox = b.o.box[0] - 3 / Q - b.pin[0]; b.oy = b.o.box[1] - 3 / Q - b.pin[1];
        if (b.it && b.it.banner) banner(g, Q, ox, oy, b.it); else if (b.it) word(g, b.it.t, b.it.x, b.it.y, b.it.a, b.it.fs, INK);
        if (performance.now() - t > 8) { await rest(); t = performance.now(); }
      }
      const [wx, wy, tw, th] = D.trunk, wood = canvas(tw, th); wood.getContext("2d").drawImage(src, wx, wy, tw, th, 0, 0, tw, th); src.width = 0;
      await rest();

      /* ما بين الأوراق: مثلث بين كل ثلاث متجاورات يكبر من وسطه حين تنفتح آخرها، ودائرة خلف كل ورقة تكبر حين يصل أكثر جيرانها. ولا يخرج شيء منها عن حد الشجرة */
      /* المثلثات على ترتيب الرسم الأول: من أُزيح فمن مكانه الجديد، ومن رُفع يبقى مكانه زاوية بلا ورقة، ومن أُضيف له دائرته وحدها */
      const now = new Map([...leaves.map((b, i) => [art.leaf[i][0], b]), ...fill.map((b, i) => [art.fill[i].join(), b]), ...ribs.map((b, i) => [art.rib[i].k, b])]), was = (k, s, m) => now.get(k) || { there: 0, ...middle(outline(s, m)) };
      const dots = [...A.leaf.map(([id, s, ...m]) => was(id, s, m)), ...A.fill.map((f) => was(f.join(), f[0], f.slice(1))), ...A.rib.map((r) => was(r.k, r.s, r.m)), ...D.spine.map(([x, y]) => ({ mx: x, my: y, there: reach(y) + 0.25 }))], shade = [], near = new Map();
      const wave = (x, y) => 1.95 + 1.05 * Math.hypot((x - W / 2) / 1300, (y - 1450) / 1200); /* من وسط الشجرة إلى أطرافها */
      for (const b of [...leaves, ...dots]) if (b.there === undefined) b.there = b.at + b.life * 0.72;
      for (let i = 0; i < D.web.length; i += 3) {
        let [a, b, c] = [0, 1, 2].map((j) => dots[D.web[i + j]]); if ((b.mx - a.mx) * (c.my - a.my) - (b.my - a.my) * (c.mx - a.mx) > 0) [b, c] = [c, b]; /* اتجاه واحد حتى لا يُفرغ شكل شكلًا */
        const x = (a.mx + b.mx + c.mx) / 3, y = (a.my + b.my + c.my) / 3;
        shade.push({ at: Math.max(a.there - 0.12, b.there - 0.12, c.there - 0.12, wave(x, y)), life: 0.45, x, y, p: [a, b, c].flatMap((d) => [d.mx - x, d.my - y]) });
        for (const d of [a, b, c]) if (d.kind) { if (!near.has(d)) near.set(d, new Set()); for (const e of [a, b, c]) if (e !== d) near.get(d).add(e.there); }
      }
      for (const [d, s] of near) { const all = [...s].sort((p, q) => p - q); shade.push({ at: Math.max(d.there, all[Math.floor(all.length * 0.6)], wave(d.mx, d.my)) - 0.05, life: 0.5, x: d.mx, y: d.my, r: 118 }); }
      for (const b of leaves) if (!near.has(b)) shade.push({ at: Math.max(b.there, wave(b.mx, b.my)) - 0.05, life: 0.5, x: b.mx, y: b.my, r: 118 });
      shade.sort((p, q) => p.at - q.at);

      /* الجذور بأوقاتها، ومتى يصل كل منها إلى لافتته */
      const roots = D.roots.map(([from, to, ...f]) => { const P = [], L = [0]; for (let i = 0; i < f.length; i += 3) { P.push([f[i], f[i + 1], f[i + 2]]); if (i) L.push(L.at(-1) + Math.hypot(f[i] - f[i - 3], f[i + 1] - f[i - 2])); } return { from: from / 1000, to: Math.max(to, from + 20) / 1000, P, L }; });
      const main = roots[0], tags = ribs.filter((b) => b.root).map((b) => { let best = 1e9, at = 0; main.P.forEach((p, i) => { const d = Math.hypot(p[0] - b.mx, p[1] - b.my); if (d < best) { best = d; at = main.L[i] / main.L.at(-1); } }); return { o: b.o, x: b.mx, at: main.to * at - 0.02 }; });
      const time = Math.max(GIRTH + LAG, ...[...limbs, ...bits, ...shade].map((n) => n.at + n.life).filter((v) => v < 1e3)) + 0.04;
      BOX = box; return { art, limbs, bits, seeds, shade, sheets: halves(sheet, 3), wood: halves(wood, 5), trunk: D.trunk, Q, roots, tags, land, crown, time };
    }

    /* الرمل الذي ستقف عليه الشجرة: صورة من الرسم بلا شجرة، تذوب أطرافها فيه */
    function bare(src, [x, y, w, h, x0, y0], Q) {
      const c = canvas(w, h), g = c.getContext("2d"), tint = canvas(w, h), q = tint.getContext("2d"), E = 64 * Q; g.drawImage(src, x, y, w, h, 0, 0, w, h);
      for (const [mode, of] of [["multiply", spread], ["lighter", (t) => t[1]]]) {
        q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = of(TONES.sky); q.fillRect(0, 0, w, h);
        q.setTransform(Q, 0, 0, Q, -x0 * Q, -y0 * Q); q.fillStyle = of(TONES.sand); q.fill(dunes); g.globalCompositeOperation = mode; g.drawImage(tint, 0, 0);
      }
      g.globalCompositeOperation = "destination-in";
      for (const [a, b, c, d] of [[0, 0, E, 0], [w, 0, w - E, 0], [0, h, 0, h - E]]) { const f = g.createLinearGradient(a, b, c, d); f.addColorStop(0, "transparent"); f.addColorStop(1, INK); g.fillStyle = f; g.fillRect(0, 0, w, h); }
      return { c, x: x0, y: y0, w: w / Q, h: h / Q };
    }
    view.growing = () => !whole;
    view.under = (g, k, tx, ty, hx) => { /* بعد رسم المنظر: تُمحى الشجرة ويبقى مكانها */
      const { c, x, y, w, h } = kit.land; g.setTransform(k, 0, 0, k, tx, ty); g.fillStyle = PAPER; g.fillRect(BOX[0], -1e4, BOX[2] - BOX[0], 1e4 + SKY); g.drawImage(c, x, y, w, h);
      if (hx !== undefined) board.stand(g, k, ALL, hx);
    };

    /* ---------- لوحة النمو في مكانها من الرسم ---------- */
    let S = null, fine = 1, clock = 0; /* مقاسها، ودقتها، وما مضى من الثواني فيها */
    const place = (c, box, fine) => { /* موضع اللوحة على الشاشة ومقاسها، ولا شيء إن لم يتغيرا */
      const { cam, w, h } = view, z = cam.z, x0 = Math.max(0, Math.floor((box[0] - cam.x) * z + w / 2)), y0 = Math.max(0, Math.floor((box[1] - cam.y) * z + h / 2)), x1 = Math.min(w, Math.ceil((box[2] - cam.x) * z + w / 2)), y1 = Math.min(h, Math.ceil((box[3] - cam.y) * z + h / 2));
      const cw = Math.max(1, x1 - x0), ch = Math.max(1, y1 - y0), d = Math.min(view.d, Math.sqrt(MOST / (cw * ch))) * fine, key = [x0, y0, cw, ch, d, cam.x, cam.y, z].join(); if (c.key === key) return null;
      c.key = key; c.width = Math.round(cw * d); c.height = Math.round(ch * d); Object.assign(c.style, { left: x0 + "px", top: y0 + "px", width: cw + "px", height: ch + "px" });
      return { k: z * d, tx: (w / 2 - cam.x * z - x0) * d, ty: (h / 2 - cam.y * z - y0) * d, w: c.width, h: c.height, x0, y0, cw, ch };
    };
    function lay() {
      const s = place(grow, BOX, fine); if (!s) return;
      const same = S && S.w === s.w && S.h === s.h, dome = canvas(s.w, s.h), g = dome.getContext("2d"); g.setTransform(s.k, 0, 0, s.k, s.tx, s.ty); g.fillStyle = DEEP; g.fill(kit.crown);
      s.g = grow.getContext("2d"); s.dark = s.g.createPattern(dome, "no-repeat"); s.dark.setTransform(new DOMMatrix([1 / s.k, 0, 0, 1 / s.k, -s.tx / s.k, -s.ty / s.k]));
      s.kept = same ? S.kept : [0, 1, 2, 3].map(() => canvas(s.w, s.h).getContext("2d")); /* ما استقر: الغامق، والممر الفاتح، والأغصان، والأوراق */
      S = s; again();
    }
    const world = (g) => g.setTransform(S.k, 0, 0, S.k, S.tx, S.ty), flat = (g) => g.setTransform(1, 0, 0, 1, 0, 0);
    function again() { /* من أول النمو */
      clock = 0; for (const g of [S.g, ...S.kept]) { flat(g); g.clearRect(0, 0, S.w, S.h); }
      for (const l of [kit.limbs, kit.bits, kit.shade]) for (const o of l) o.kept = o.still = false;
    }

    /* ---------- الشجرة بعد t ثانية ---------- */
    /* موضع الغصن: يبدأ من طرف أبيه مائلًا إلى جهته، ثم ينفتح إلى مكانه وهو يمتد ويغلظ */
    function pose(n, t) {
      const a = clamp((t - n.at) / n.life), e = smooth(a), d = n.dad, P = n.P, o = P[0], end = ((-1.5 * a + 2) * a + 0.5) * a * n.long; let i = 1;
      n.e = e; n.r = (d ? d.r : 0) + n.lean * (1 - e); n.c = Math.cos(n.r); n.s = Math.sin(n.r); n.w = mix(0.3, 1, e); n.out = end;
      n.ox = d ? d.x + o[0] - d.tip[0] : o[0]; n.oy = d ? d.y + o[1] - d.tip[1] : o[1];
      while (i < P.length - 1 && n.L[i] < end) i++;
      const p = P[i - 1], q = P[i], u = clamp((end - n.L[i - 1]) / (n.L[i] - n.L[i - 1] || 1)), x = mix(p[0], q[0], u) - o[0], y = mix(p[1], q[1], u) - o[1];
      n.i = i; n.x = n.ox + n.c * x - n.s * y; n.y = n.oy + n.s * x + n.c * y; n.q = mix(p[2], q[2], u); n.way = turn(Math.atan2(q[1] - p[1], q[0] - p[0]) - n.end) * (1 - e);
      n.still = a >= 1 && (!d || d.still);
    }
    /* شكل الغصن إلى حيث وصل طرفه. نصف غلظه: ما في الرسم × by + add. ولا يُستدعى closePath هنا لأنه بطيء في Chrome حين تكثر الأشكال، والتعبئة تغلقها وحدها */
    const X = [], Y = [], R = [];
    function bough(g, n, by, add) {
      const P = n.P, o = P[0], sharp = Math.min(240, n.long * 0.6), m = n.i + 1;
      for (let i = 0; i < m; i++) {
        const last = i === n.i, x = P[i][0] - o[0], y = P[i][1] - o[1];
        X[i] = last ? n.x : n.ox + n.c * x - n.s * y; Y[i] = last ? n.y : n.oy + n.s * x + n.c * y;
        R[i] = ((last ? n.q : P[i][2]) * by + add) * n.w * mix(0.25 + 0.75 * clamp((n.out - (last ? n.out : n.L[i])) / sharp) ** 0.7, 1, n.e);
      }
      for (let f = 1; f > -2; f -= 2) for (let j = 0; j < m; j++) {
        const i = f > 0 ? j : m - 1 - j, a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = (R[i] * f) / (Math.hypot(dx, dy) || 1);
        if (f > 0 && !j) g.moveTo(X[i] - dy * l, Y[i] + dx * l); else g.lineTo(X[i] - dy * l, Y[i] + dx * l);
      }
      for (const i of [0, m - 1]) { g.moveTo(X[i] + R[i], Y[i]); g.arc(X[i], Y[i], R[i], 0, Math.PI * 2, true); }
    }
    /* الجذع مضلعًا: نصف غلظه عند كل ارتفاع half */
    function stem(g, t, tip, half) {
      const list = []; for (let y = FOOT; y > tip + 24; y -= 60) list.push(y); list.push(tip); const at = list.map((y) => { const [x, r] = along(y); return [x, y, half(r, girth(y, t, tip), y)]; });
      g.beginPath(); for (const [x, y, h] of at) g.lineTo(x + h, y); for (const [x, y, h] of at.reverse()) g.lineTo(x - h, y); g.fill();
    }
    /* لحاء الجذع من الرسم شريحة بعد شريحة، كل منها بغلظها: دقيقة عند طرفه المدبب وعريضة حيث يستقيم */
    const rank = (v) => Math.max(0, Math.min(kit.wood.length - 1, Math.floor(Math.log2(v)))); /* أي الصور المصغرة أقرب إلى هذا التصغير */
    function bark(g, t, tip) {
      const { k, tx, ty } = S, [, , w, h, x0, y0] = kit.trunk, Q = kit.Q; flat(g); g.imageSmoothingQuality = "medium";
      const end = Math.min(S.h, Math.round(ty + (y0 + h / Q) * k)); let y = Math.max(0, Math.round(ty + tip * k)); const sharp = t < 2 ? y + 700 * k : y;
      while (y < end) {
        const step = Math.min(end - y, y < sharp ? 3 : 10), v = (y + step / 2 - ty) / k, [x] = along(v), f = girth(Math.min(v, FOOT), t, tip), n = rank(Q / (k * Math.max(f, 0.02))), c = kit.wood[n], z = 0.5 ** n * Q, sy = ((y - ty) / k - y0) * z, sh = (step / k) * z;
        if (sy >= 0 && sy + sh <= c.height) g.drawImage(c, 0, sy, c.width, sh, tx + (x + (x0 - x) * f) * k, y, (w / Q) * f * k, step + (y + step < end ? 1 : 0));
        y += step;
      }
    }
    /* ورقة أو لافتة: x وy موضع ساقها، وr دورانها، وsx وsy انفتاحها على محورها */
    function lift(g, b, x, y, r, sx, sy) {
      const { k, tx, ty } = S, c1 = Math.cos(r + b.ax), s1 = Math.sin(r + b.ax), c2 = Math.cos(b.ax), s2 = Math.sin(b.ax), q = Math.max(sx, sy) * k, lv = q > 0.26 ? 0 : q > 0.12 ? 1 : 2, z = 0.5 ** lv;
      g.setTransform((c1 * sx * c2 + s1 * sy * s2) * k, (s1 * sx * c2 - c1 * sy * s2) * k, (c1 * sx * s2 - s1 * sy * c2) * k, (s1 * sx * s2 + c1 * sy * c2) * k, tx + x * k, ty + y * k);
      g.drawImage(kit.sheets[lv], b.cx * z, b.cy * z, b.w * z, b.h * z, b.ox, b.oy, b.w / kit.Q, b.h / kit.Q);
    }
    function sprout(g, b, t) {
      const a = clamp((t - b.at) / b.life), e = smooth(a), n = b.n;
      if (b.kind === "rib") lift(g, b, n ? n.x : b.pin[0], n ? n.y : b.pin[1], n ? n.r * 0.5 : 0, mix(0.04, 1, e), mix(0.5, 1, smooth(a * 1.6)) * Math.min(1, a * 8)); /* تُفرد من وسطها */
      else { const s = e * (1 + 0.25 * (1 - a)); if (s > 0.01) lift(g, b, n.x, n.y, n.r + n.way + b.spin * (1 - e), s, s * mix(0.35, 1, smooth(a * 1.15))); } /* برعم مضموم ينفتح */
    }
    function blot(g, d, a) {
      const f = smooth(a) * 1.06, p = d.p; if (d.r) { g.moveTo(d.x + d.r * f, d.y); g.arc(d.x, d.y, d.r * f, 0, Math.PI * 2, true); return; }
      g.moveTo(d.x + p[0] * f, d.y + p[1] * f); g.lineTo(d.x + p[2] * f, d.y + p[3] * f); g.lineTo(d.x + p[4] * f, d.y + p[5] * f);
    }

    function draw(t) {
      if (t < clock) again();
      clock = t; const { g, kept: [dark, lane, wood, leaf] } = S, tip = front(t), thin = 0.5 / S.k, live = [], open = [];
      for (const n of kit.limbs) { if (n.at >= t) break; if (n.kept) continue; pose(n, t); live.push(n); }

      /* ما استقر يُحفظ مرسومًا */
      const done = live.filter((n) => n.still), move = live.filter((n) => !n.still), each = (c, color, list, by, add) => { c.fillStyle = color; c.beginPath(); for (const n of list) bough(c, n, by, add); c.fill(); };
      if (done.length) {
        world(lane); each(lane, LANE, done, 1.17, 6.5);
        world(wood); wood.globalCompositeOperation = "destination-over"; each(wood, CORE, done.filter((n) => n.thick), 0.42, 0); each(wood, BARK, done, 1, 0.3); /* الابن تحت أبيه */
        for (const n of done) n.kept = true;
      }
      let any = false; world(dark); dark.fillStyle = S.dark; dark.beginPath();
      for (const d of kit.shade) { if (d.at >= t) break; if (d.kept) continue; const a = (t - d.at) / d.life; if (a < 1) open.push([d, a]); else { blot(dark, d, 1); d.kept = any = true; } }
      if (any) dark.fill();
      leaf.imageSmoothingQuality = "medium";
      for (const b of kit.bits) if (!b.kept && t >= b.at + b.life && (!b.n || b.n.kept) && b.under.every((q) => q.kept)) { sprout(leaf, b, t); b.kept = true; }

      /* ثم اللحظة كلها: المحفوظ وما يتحرك معه */
      flat(g); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, S.w, S.h);
      g.drawImage(dark.canvas, 0, 0); world(g); g.fillStyle = S.dark; g.beginPath(); for (const [d, a] of open) blot(g, d, a); g.fill();
      g.globalCompositeOperation = "source-atop"; each(g, LANE, move, 1.17, 6.5); stem(g, t, tip, (r, f) => r * 1.17 * f + 14 * Math.min(1, f * 1.5)); flat(g); g.drawImage(lane.canvas, 0, 0);
      g.globalCompositeOperation = "source-over"; world(g); each(g, BARK, move, 1, 0.3); each(g, CORE, move.filter((n) => n.thick), 0.42, 0); flat(g); g.drawImage(wood.canvas, 0, 0);
      world(g); g.fillStyle = BARK; stem(g, t, tip, (r, f, y) => Math.max(r * f * (y > 2600 ? 0.94 - 0.84 * f : 0.94), thin)); /* لون خلف اللحاء، ولا يُرى بين الجذور */
      bark(g, t, tip);
      const s = smooth(t / 0.4) * (1 - smooth((t - 0.95) / 0.5)); if (s > 0.02) for (const b of kit.seeds) lift(g, b, along(tip)[0], tip + 6, -b.f * mix(1.1, 0.4, smooth(t / 0.7)), s, s * mix(0.4, 1, smooth(t / 0.55)));
      flat(g); g.drawImage(leaf.canvas, 0, 0); g.imageSmoothingQuality = "medium"; for (const b of kit.bits) if (!b.kept && b.at < t) sprout(g, b, t);
      if (view.hx !== undefined) { world(g); board.stand(g, S.k, ALL, view.hx); } /* البيت ونخلته أمام الشجرة */
    }

    /* ---------- الجذور: فوقها غطاء بلون الأرض يُمحى في مجرى كل جذر بقدر ما امتد وغلظ، ثم لافتته ---------- */
    let C = null, dug = 1;
    function roots(d) {
      const s = place(cover, SOIL, 1); if (s) { C = s; C.g = cover.getContext("2d"); dug = 2; }
      const g = C.g, on = () => g.setTransform(C.k, 0, 0, C.k, C.tx, C.ty);
      if (d < dug) {
        flat(g); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, C.w, C.h); on(); g.fillStyle = DEEP; g.fill(earth);
        g.globalCompositeOperation = "destination-out"; g.fillRect(-1e4, GROUND - 40, 1e4 + W / 2 - 430, 88); g.fillRect(W / 2 + 430, GROUND - 40, 1e4, 88); /* خشونة التربة عند حد الأرض باقية */
        for (const r of [...kit.roots, ...kit.tags]) r.done = false; dug = -1;
      }
      if (d === dug) return; dug = d; if (!d) return;
      const now = d / 0.97; on(); g.globalCompositeOperation = "destination-out"; g.fillStyle = INK; g.beginPath();
      for (const r of kit.roots) {
        const a = clamp((now - r.from) / (r.to - r.from)); if (!a || r.done) continue;
        const end = r.L.at(-1) * a, age = mix(0.3, 1, smooth((now - r.from) / 0.3)), wide = (v, l) => (v * 1.35 + 5) * age * mix(0.25, 1, a === 1 ? 1 : clamp((end - l) / 260)); r.done = a === 1 && now - r.from > 0.3;
        for (let i = 1; i < r.P.length && r.L[i - 1] < end; i++) {
          const p = r.P[i - 1], q = r.P[i], u = Math.min(1, (end - r.L[i - 1]) / (r.L[i] - r.L[i - 1] || 1)), x = mix(p[0], q[0], u), y = mix(p[1], q[1], u), r0 = wide(p[2], r.L[i - 1]), r1 = wide(mix(p[2], q[2], u), Math.min(end, r.L[i])), l = Math.hypot(x - p[0], y - p[1]) || 1, nx = (p[1] - y) / l, ny = (x - p[0]) / l;
          g.moveTo(p[0] + nx * r0, p[1] + ny * r0); g.lineTo(x + nx * r1, y + ny * r1); g.lineTo(x - nx * r1, y - ny * r1); g.lineTo(p[0] - nx * r0, p[1] - ny * r0); g.moveTo(x + r1, y); g.arc(x, y, r1, 0, Math.PI * 2, true);
        }
      }
      g.fill();
      for (const t of kit.tags) { /* اللافتة لا تظهر قبل أن يصل إليها الجذر، ثم تُفرد من وسطها */
        if (t.done) continue; const a = smooth((now - t.at) / 0.1); if (a >= 1) { g.fill(t.o.path); t.done = true; continue; }
        g.globalCompositeOperation = "source-over"; g.fillStyle = g.strokeStyle = DEEP; g.lineWidth = 8; g.fill(t.o.path); g.stroke(t.o.path); g.globalCompositeOperation = "destination-out"; g.fillStyle = INK;
        if (a) { g.transform(a, 0, 0, 1, t.x * (1 - a), 0); g.fill(t.o.path); on(); }
      }
    }

    /* ---------- الظهور والاختفاء ---------- */
    const fade = (c, to, ms = 0) => { if (c.to === to) return; c.to = to; c.style.transition = "none"; if (ms) { void c.offsetWidth; c.style.transition = `opacity ${ms}ms linear`; } c.style.opacity = to; };
    fade(grow, 0); fade(cover, 0);
    /* نسخة من الرسم كاملًا على لوحة النمو، فتختفي الشجرة وتبقى الأرض */
    function take() { lay(); again(); const { g, x0, y0, cw, ch, w, h } = S, d = view.d; g.globalCompositeOperation = "source-over"; g.drawImage(view.c, x0 * d, y0 * d, cw * d, ch * d, 0, 0, w, h); fade(grow, 1); }
    let slow = 0, last = 0;
    const rate = (now) => { const dt = now - last; last = now; if (dt > 120 || fine < 1) return; slow = dt > 26 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 7) { fine = 0.7; lay(); } }; /* الجهاز البطيء ينمو عنده الرسم أخشن قليلًا ويبقى سلسًا */
    function set(u, d, see = true) {
      u = clamp(u); d = clamp(d); const left = here && !see, full = u >= 1 && see; view.rising = see && u > 0 && !(full && d >= 1); up = u; down = d; here = see; if (u < 1 || d < 1) load(); if (!kit) return;
      if (full !== whole) { if (whole && left && !view.sel) take(); whole = full; view.draw(); if (full) fade(grow, 0, MELT); }
      if (!see) fade(grow, 0, LEAVE); /* رجع إلى أول الصفحة */
      else if (!full) { lay(); if (u) { rate(performance.now()); draw(u * kit.time); } fade(grow, 1, clock > 0.3 ? 150 : 0); }
      if (!u && clock) again();
      if (d >= 1) { if (cover.to) fade(cover, 0, 260); } else { roots(d); fade(cover, 1); }
    }
    return { set, get up() { return up; }, get down() { return down; }, get ready() { return asked || Promise.resolve(); }, get time() { return kit ? kit.time : 3.4; }, get fine() { return fine; }, get lost() { return lost; },
      shows: (id) => !!kit && kit.bits.some((b) => b.it && b.it.id === id && b.at + b.life / 2 < up * kit.time) }; /* هل ظهر اسمه والشجرة تنمو */
  };
})();
