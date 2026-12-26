/* نافذة الفيديو: صورة وزر تشغيل صغير في زاويتها، ولا يُحمَّل شيء من الفيديو قبل الضغط. ويقف إذا نزل الزائر عنه أو ترك الصفحة ولا يعمل بعدها وحده.
   read(عنوان) يفهم العنوان ويرد {kind, id, start, page, embed} أو null لما ليس عنوانًا. make({url, title, poster}) يبني النافذة. و make({door: true, title, poster}) لمن لم يدخل: الصورة نفسها ومكان زرها باب.
   فيديو درايف الذي له نسخة خفيفة في مجلد video (films في data/live.js: رقم ملفه هناك ثم ملفه هنا) يعمل بمشغّل الجوال نفسه من ضغطة واحدة، وغيره بمشغّل درايف */
(function (root) {
  "use strict";
  const YT = /^(?:www\.|m\.|music\.)?youtube(?:-nocookie)?\.com$/, ID = /^[\w-]{11}$/, FILE = /^[\w-]{10,}$/;

  /* 90 أو 90s أو 1h2m3s أو 1:02:03 بالثواني */
  function seconds(t) {
    if (!t) return 0;
    if (/^\d+(:\d+){1,2}$/.test(t)) return t.split(":").reduce((n, v) => n * 60 + +v, 0);
    const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i.exec(t);
    return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
  }
  /* يُلصق العنوان أحيانًا مع كلام أو بلا https أو داخل وسم iframe */
  function address(text) {
    const s = String(text || "").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/&amp;/g, "&").trim();
    const m = /https?:\/\/[^\s"'<>]+/i.exec(s) || /(?:^|[\s"'(/])((?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s"'<>]*)/i.exec(s);
    if (!m) return null;
    try { return new URL(m[1] ? "https://" + m[1] : m[0].replace(/[)،؛.]+$/, "")); } catch (e) { return null; }
  }

  function youtube(u, host) {
    const path = u.pathname.split("/").filter(Boolean), q = u.searchParams;
    const id = host === "youtu.be" ? path[0] : /^(shorts|live|embed|v|e)$/.test(path[0]) ? path[1] : q.get("v");
    if (!ID.test(id || "")) return null;
    const start = seconds(q.get("t") || q.get("start") || q.get("time_continue") || (/(?:^#|&)t=([^&]+)/.exec(u.hash) || [])[1]);
    return { kind: "youtube", id, start, page: "https://www.youtube.com/watch?v=" + id + (start ? "&t=" + start + "s" : ""),
      embed: "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1&enablejsapi=1" + (start ? "&start=" + start : "") };
  }
  function drive(u) {
    if (/\/folders\//.test(u.pathname)) return null; /* مجلد لا ملف */
    const id = (/\/file\/(?:u\/\d+\/)?d\/([^/]+)/.exec(u.pathname) || [])[1] || (/\/(open|uc|download|thumbnail)$/.test(u.pathname) ? u.searchParams.get("id") : "");
    if (!FILE.test(id || "")) return null;
    const key = u.searchParams.get("resourcekey"), tail = key ? "?resourcekey=" + encodeURIComponent(key) : ""; /* الملفات القديمة لا تفتح بدونه */
    return { kind: "drive", id, start: 0, page: "https://drive.google.com/file/d/" + id + "/view" + tail, embed: "https://drive.google.com/file/d/" + id + "/preview" + tail };
  }

  function read(text) {
    const u = address(text);
    if (!u) return null;
    const host = u.hostname.toLowerCase();
    const known = host === "youtu.be" || YT.test(host) ? youtube(u, host) : /^(drive|docs)\.google\.com$|^drive\.usercontent\.google\.com$/.test(host) ? drive(u) : null;
    return known || { kind: "link", id: "", start: 0, page: u.href, embed: "" };
  }

  /* مشغّل درايف لا ينزل ارتفاعه عن 300 وأزراره تحتاج إلى أكثر، فيخرج الفيديو من نافذة الجوال إلى أسفل.
     لذلك يأخذ إطارًا واسعًا دائمًا ثم يُصغَّر كله إلى مقاس النافذة */
  const ROOM = 800;
  function fit(box, f) {
    const set = () => { const w = box.clientWidth, k = Math.min(1, w / ROOM); if (w) Object.assign(f.style, { width: w / k + "px", height: box.clientHeight / k + "px", transform: k < 1 ? "scale(" + k + ")" : "" }); };
    set(); new ResizeObserver(set).observe(box);
  }

  /* يقف الفيديو إذا خرج أكثره من الشاشة أو تُركت الصفحة، ومن رجع إليه يضغط فيكمل من الثانية نفسها. الفيديو المكبّر على الشاشة كلها لم يخرج منها.
     ويوتيوب يقف برسالة إلى نافذته، ودرايف لا يقبل الرسائل فتُغلق نافذته ويرجع زر التشغيل. وفي التطبيق تُغلق نافذة يوتيوب أيضًا إذا تُركت الصفحة، فهي تعمل من أولها وحدها إذا رُجع إليها */
  const YOU = "https://www.youtube-nocookie.com";
  function stopper(box, back) {
    const halt = (away) => {
      const v = box.querySelector("video"), f = box.querySelector("iframe");
      if (v) v.pause();
      else if (f && !away && f.src.startsWith(YOU)) f.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), YOU);
      else if (f) back();
    };
    const wide = () => { const v = box.querySelector("video"); return !!document.fullscreenElement || !!(v && v.webkitDisplayingFullscreen); };
    new IntersectionObserver((L) => { const e = L[L.length - 1]; if (e.intersectionRatio < 0.5 && !wide()) halt(); }, { threshold: [0, 0.5] }).observe(box);
    document.addEventListener("visibilitychange", () => { if (document.hidden && box.isConnected) halt(); });
    addEventListener("pagehide", () => halt(!!root.FzGo));
  }

  const away = { target: "_blank", rel: "noopener" };
  function make(o) {
    const { el, door } = root.FzUI, v = o.door ? { kind: "door" } : read(o.url), title = o.title || "الفيديو";
    if (!v || (o.door && !o.poster)) return null;
    const hint = () => el("span", { class: "sr-only" }, " يفتح في نافذة جديدة");
    if (v.kind === "link") return el("a", Object.assign({ class: "fz-btn", href: v.page }, away), title, hint());

    const small = /^(.*)-1600\.webp$/.exec(o.poster || ""); /* صور الموقع نفسه لها مقاس أصغر للجوال */
    const box = el("div", { class: "player__box" }), name = "تشغيل " + (/^فيديو/.test(title) ? "" : "فيديو ") + title;
    let guard = false;
    const bare = () => { box.classList.add("player__box--bare"); box.prepend(el("span", { class: "player__name", "aria-hidden": "true" }, title)); };
    const tri = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    tri.setAttribute("viewBox", "0 0 24 24"); tri.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(tri.namespaceURI, "path"); path.setAttribute("d", "M7 5l11 7-11 7z"); tri.append(path);
    const sign = el("span", { class: "player__go", "aria-hidden": "true" }, tri, "تشغيل");
    /* يوتيوب لا يعمل داخل صفحة مفتوحة من ملف على الجهاز فيُفتح في موقعه */
    if (o.door) box.append(door("film", el("span", { class: "player__go" }, "الفيديو للأسرة"), "player__press"));
    else if (v.kind === "youtube" && location.protocol === "file:") box.append(el("a", Object.assign({ class: "player__press", href: v.page, "aria-label": name + " في يوتيوب" }, away), sign));
    else box.append(el("button", { class: "player__press", type: "button", "aria-label": name, onclick: () => {
      const still = [...box.childNodes], was = box.className;
      const put = (f) => { if (!guard) { guard = true; stopper(box, () => { box.className = was; box.replaceChildren(...still); }); } box.classList.remove("player__box--bare"); box.replaceChildren(f); f.focus({ preventScroll: true }); return f; };
      const frame = () => { const f = put(el("iframe", { src: v.embed, title, allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" })); if (v.kind === "drive") fit(box, f); };
      const film = v.kind === "drive" && ((root.FZ_LIVE || {}).films || {})[v.id], img = box.querySelector("img");
      if (!film) return frame();
      /* النسخة الخفيفة: تبدأ من الضغطة نفسها، وإن تعذّرت يُفتح مشغّل درايف مكانها. وتبقى الصورة خلفها حتى يظهر أولها، فسفاري لا يعرض شيئًا قبل ذلك */
      const f = put(el("video", { src: film, poster: img && (img.currentSrc || img.src), controls: true, playsinline: true, preload: "auto", "aria-label": title, onerror: frame, ontimeupdate: () => { if (img && f.currentTime > 0.2) img.remove(); } }));
      if (img) box.prepend(img);
      f.play().catch(() => {});
    } }, sign));
    /* العنوان آخرًا: سفاري يبدأ التحميل من لحظته، فلا يعرف المقاس الأصغر ولا أن الصورة لم يُنزل إليها */
    if (o.poster) box.prepend(el("img", { loading: "lazy", decoding: "async", sizes: small ? "(min-width:900px) 66rem, 100vw" : null, srcset: small ? small[1] + "-800.webp 800w, " + o.poster + " 1600w" : null, src: o.poster, width: 1600, height: 900, alt: "", onerror: (e) => { e.target.remove(); bare(); } }));
    else bare();
    return el("figure", { class: "player" }, box, o.caption === false || !o.poster ? null : el("figcaption", {}, title));
  }

  root.FzPlayer = { read, make };
})(typeof window === "undefined" ? globalThis : window);
