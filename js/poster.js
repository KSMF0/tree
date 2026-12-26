/* الشجرة كاملة في ورقة واحدة بلا إطار كما هي في الموقع: make ملف PDF للطباعة بمقاس ٦٠ في ٩٠ سم، و picture صورة للعرض والإرسال.
   الرسم صورة واحدة في data/art/poster.js ومعها موضعها box بوحدات الرسم [يسار، أعلى، يمين، أسفل]. ومن أُضيف بعدها أو حُذف يُوضع فوقها ما تغيّر حوله كما هو على الشاشة، ثم تُكتب الأسماء كلها هنا من people.js فيطابق الملف الموقع بعد كل تصحيح أو إضافة.
   كل اسم قناع بلون واحد وبلا شفافية حتى تقبله المطابع. */
(function () {
  "use strict";
  const { canvas, word, banner, measure, halves, INK } = window.FzTreeView.pen;
  const WIDE = (60 / 2.54) * 72; /* عرض الورقة بنقاط الطباعة */
  const SHARP = 6, LETTER = 240; /* دقة اللافتات في وحدة الرسم وارتفاع حروف الأوراق قبل تصغيرها */

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const num = (...v) => v.map((n) => +n.toFixed(4)).join(" ");

  /* ---------- كتابة الملف ---------- */
  const bytes = (s) => new TextEncoder().encode(s);
  const pack = window.CompressionStream ? async (data) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()) : null;
  class File {
    constructor() { this.parts = []; this.size = 0; this.at = []; this.write("%PDF-1.5\n%\u00e2\u00e3\u00cf\u00d3\n"); }
    write(x) { const b = typeof x === "string" ? bytes(x) : x; this.parts.push(b); this.size += b.length; }
    id() { return this.at.push(0); }
    put(id, dict, data) {
      this.at[id - 1] = this.size;
      this.write(`${id} 0 obj\n<<${dict}${data ? `/Length ${data.length}` : ""}>>\n`);
      if (data) { this.write("stream\n"); this.write(data); this.write("\nendstream\n"); }
      this.write("endobj\n");
      return id;
    }
    async zip(id, dict, data) { return pack ? this.put(id, dict + "/Filter/FlateDecode", await pack(data)) : this.put(id, dict, data); }
    end(root, info) {
      const start = this.size;
      this.write(`xref\n0 ${this.at.length + 1}\n0000000000 65535 f \n${this.at.map((n) => String(n).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${this.at.length + 1}/Root ${root} 0 R/Info ${info} 0 R>>\nstartxref\n${start}\n%%EOF\n`);
      return new Blob(this.parts, { type: "application/pdf" });
    }
  }

  /* قناع بت لكل نقطة: 0 يُطبع بالحبر و1 يبقى ما تحته */
  function stencil(px, w, h) {
    const row = (w + 7) >> 3, out = new Uint8Array(row * h).fill(255);
    for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (px[i] > 127) out[y * row + (x >> 3)] &= ~(128 >> (x & 7));
    return out;
  }
  const pixels = (c) => c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  const slate = (w, h) => { const c = canvas(w, h); c.getContext("2d", { willReadFrequently: true }); return c; };

  /* يحمّل الرسم عند الطلب فقط لأنه كبير */
  function load() {
    return new Promise((ok, no) => {
      const s = document.createElement("script");
      window.FZ_POSTER = (box, w, h, data) => ok({ box, w, h, data: Uint8Array.from(atob(data), (c) => c.charCodeAt(0)) });
      s.src = "data/art/poster.js?v=735feaeb12"; s.onload = s.onerror = () => { s.remove(); delete window.FZ_POSTER; no(new Error("تعذر تحميل الرسم")); }; /* لا أثر له إن وصل الرسم */
      document.head.append(s);
    });
  }

  async function make(view) {
    const art = await load(), [X0, Y0, X1, Y1] = art.box, PT = WIDE / (X1 - X0), f = new File(), draw = [], used = [], ink = num(...rgb(INK).map((v) => v / 255));
    await view.board.settled(); const B = view.board.fixed();
    const [catalog, pages, page, content, info] = [f.id(), f.id(), f.id(), f.id(), f.id()];
    const name = (id) => { const k = "I" + used.length; used.push(`/${k} ${id} 0 R`); return k; };
    const mask = (c) => f.zip(f.id(), `/Type/XObject/Subtype/Image/ImageMask true/BitsPerComponent 1/Width ${c.width}/Height ${c.height}`, stencil(pixels(c), c.width, c.height));
    /* يضع الصورة وزاويتها العليا عند x و y بعد نقل المحاور إلى at، ولا يظهر منها إلا ما في المستطيلات only إن وُجدت */
    const place = (k, x, y, w, h, at, only) => draw.push(`q ${only ? only.map(([a, b, c, d]) => num(a, b, c - a, d - b) + " re").join(" ") + " W n " : ""}${at ? num(...at) + " cm " : ""}${num(w, 0, 0, -h, x, y + h)} cm /${k} Do Q`);

    const picture = (w, h, data) => name(f.put(f.id(), `/Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, data));
    draw.push(`${num(PT, 0, 0, -PT, -X0 * PT, Y1 * PT)} cm ${ink} rg`);
    place(picture(art.w, art.h, art.data), X0, Y0, X1 - X0, Y1 - Y0);
    await B.patches(async (c, { s, x, y }, only) => { const file = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.92)); place(picture(c.width, c.height, new Uint8Array(await file.arrayBuffer())), x, y, c.width / s, c.height / s, null, only); });

    /* أسماء الأوراق: الاسم المتكرر يُرسم مرة واحدة ثم يوضع في كل أوراقه */
    const letters = new Map();
    async function write(text, x, y, a, fs) {
      if (!letters.has(text)) {
        const m = measure(text), c = slate((m.w + 0.4) * LETTER, (m.a + m.d + 0.2) * LETTER);
        word(c.getContext("2d"), text, c.width / 2, c.height / 2, 0, LETTER, INK);
        letters.set(text, { k: name(await mask(c)), w: c.width / LETTER, h: c.height / LETTER });
      }
      const t = letters.get(text), w = t.w * fs, h = t.h * fs;
      place(t.k, -w / 2, -h / 2, w, h, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, y]);
    }
    for (const it of B.items.values()) if (!it.banner) await write(it.t, it.x, it.y, it.a, it.fs);
    /* أسماء اللافتات منحنية معها فلكل لافتة قناعها */
    for (const it of [...B.items.values(), ...B.roots]) {
      if (!it.banner) continue;
      const b = it.o.box, c = slate((b[2] - b[0]) * SHARP, (b[3] - b[1]) * SHARP);
      banner(c.getContext("2d"), SHARP, b[0], b[1], it);
      place(name(await mask(c)), b[0], b[1], c.width / SHARP, c.height / SHARP);
    }

    const utf = (s) => "<FEFF" + [...s].map((c) => c.codePointAt(0).toString(16).padStart(4, "0")).join("").toUpperCase() + ">";
    f.put(catalog, `/Type/Catalog/Pages ${pages} 0 R/Lang(ar)/ViewerPreferences<</DisplayDocTitle true/Direction/R2L>>`);
    f.put(pages, `/Type/Pages/Count 1/Kids[${page} 0 R]`);
    f.put(page, `/Type/Page/Parent ${pages} 0 R/MediaBox[0 0 ${num(WIDE, (Y1 - Y0) * PT)}]/Contents ${content} 0 R/Resources<</XObject<<${used.join("")}>>>>`);
    await f.zip(content, "", bytes(draw.join("\n")));
    f.put(info, `/Title ${utf("شجرة أسرة الفوزان")}`);
    return f.end(catalog, info);
  }

  /* الورقة نفسها صورة. الحجم أقل من حد سفاري للوحة الرسم وهو ١٦ مليون نقطة */
  async function picture(view) {
    const art = await load(), [X0, Y0, X1, Y1] = art.box, k = 3200 / (X1 - X0), c = canvas(3200, (Y1 - Y0) * k), g = c.getContext("2d");
    await view.board.settled(); const B = view.board.fixed();
    const url = URL.createObjectURL(new Blob([art.data], { type: "image/jpeg" })), i = new Image();
    i.src = url; await i.decode(); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    const write = (it) => word(g, it.t, it.x, it.y, it.a, it.fs, INK);
    g.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
    await B.patches((p, { s, x, y }, only) => { g.save(); g.beginPath(); for (const [a, b, c, d] of only) g.rect(a, b, c - a, d - b); g.clip(); g.drawImage(halves(p, 2)[1], x, y, p.width / s, p.height / s); g.restore(); });
    for (const it of B.items.values()) if (!it.banner) write(it);
    for (const it of [...B.items.values(), ...B.roots]) if (it.banner) banner(g, k, X0, Y0, it);
    return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.92));
  }

  window.FzPoster = { make, picture };
})();
