/* صورة 1080×1920 للواتساب والحالة: الشعار ثم الاسم ثم خط النسب ثم الشجرة كاملة كما هي مضاءة الآن والأرض إلى آخر الصورة. */
(function () {
  "use strict";
  const W = 1080, H = 1920, SOIL = 60, FONT = '"XB Shafigh"';

  /* يقسم الكلام أسطرًا متقاربة الطول ولا يفصل «بن» و«من آل» و«ابن عم» عن الاسم بعدها */
  function wrap(g, text, max) {
    const lines = fill(g, text, max);
    for (let w = max - 20; w > max / 2; w -= 20) { const l = fill(g, text, w); if (l.length > lines.length) break; lines.splice(0, lines.length, ...l); }
    return lines;
  }
  function fill(g, text, max) {
    const words = text.split(" ").reduce((s, w) => s + (/(^|[ \u00a0])(بن|من|آل|بو|ابن|ابنا|أخ|قبل|بعد)$/.test(s) ? "\u00a0" : " ") + w).split(" "), lines = [];
    let now = "";
    for (const w of words) {
      const t = now ? now + " " + w : w;
      if (now && g.measureText(t).width > max) { lines.push(now); now = w; } else now = t;
    }
    return now ? [...lines, now] : lines;
  }

  function text(g, str, o) {
    let size = o.size, lines;
    do { g.font = `${o.bold ? 700 : 400} ${size}px ${FONT}`; lines = wrap(g, str, o.max); size -= 2; } while (lines.length > o.lines && size >= o.min);
    size += 2;
    lines.forEach((l, i) => g.fillText(l, W / 2, o.y + size * o.lead * i));
    return o.y + size * o.lead * (lines.length - 1);
  }

  /* o: {title, sub} والشجرة تُرسم كما هي مختارة الآن في view */
  async function make(view, o) {
    /* الصورة غامقة ما دام في الشجرة شيء مضاء مثل الموقع تمامًا */
    const dark = !!view.sel || document.documentElement.dataset.theme === "dark";
    const { INK, PAPER, DEEP, canvas } = window.FzTreeView.pen, [ink, paper] = dark ? [PAPER, DEEP] : [INK, PAPER];
    await document.fonts.load(`400 40px ${FONT}`, "بن");
    const c = canvas(W, H), g = c.getContext("2d");
    g.fillStyle = paper; g.fillRect(0, 0, W, H);

    /* الشعار: الرسم في ملفه يبدأ من 90 وعرضه 193.6 ووسطه عند 186.8 */
    const k = 230 / 193.6;
    g.save(); g.translate(W / 2 - 186.75 * k, 72 - 153.6 * k); g.scale(k, k); g.fillStyle = ink;
    for (const [d, a] of window.FZ_LOGO) { g.globalAlpha = a; g.fill(new Path2D(d)); }
    g.restore();

    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.direction = "rtl"; g.fillStyle = ink;
    let y = text(g, o.title, { size: 84, min: 60, bold: true, max: 920, lines: 2, lead: 1.25, y: 284 });
    if (o.sub) y = text(g, o.sub, { size: 42, min: 36, max: 920, lines: o.sub.length > 150 ? 6 : 3, lead: 1.5, y: y + 74 });

    const top = Math.round(y + 40), h = (H - top) / 2, w = W / 2, b = [...view.box.slice(0, 3), view.box[3] + SOIL], z = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])), t = canvas(W, h * 2);
    const cam = { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, z };
    await view.prepare(w, h, 2, cam);
    view.paint(t.getContext("2d"), w, h, 2, cam, { still: true });
    g.drawImage(t, 0, top);
    return new Promise((ok) => c.toBlob(ok, "image/png"));
  }

  /* في الجوال يفتح قائمة المشاركة وفي الكمبيوتر ينزل الملف. name مع الامتداد */
  async function give(blob, name) {
    const file = new File([blob], name, { type: blob.type });
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return "shared"; } catch (e) { if (e.name === "AbortError") return "closed"; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = file.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return "saved";
  }

  window.FzShare = { make, give };
})();
