/* الإرسال إلى لجنة الأسرة: كلام وملفات من أي نوع وتسجيل صوتي من الصفحة نفسها.
     const f = FzSend.form(مكانه, { type: "news" })     نموذج كامل لنوع واحد وفيه زر الإرسال
     f.open("fix", { person: 12 })                      نوع آخر، ولكل نوع مسودته. و first: "son" أو "girl" يفتح أول مربع من الأبناء
     FzSend.waiting()                                   الأنواع التي فيها مسودة لم تُرسل
   ما يُكتب ويُسجل ويُرفق يبقى في الجهاز حتى يصل فعلًا، ولو أُغلقت الصفحة أو جاءت مكالمة. */
(function () {
  "use strict";
  const F = window.FZ, { el, kept, me, who, api, finder, heed } = window.FzUI, num = F.num;
  const MB = 1048576, PART = 8 * MB, MAX_FILES = 10, MAX_BYTES = 50 * MB, MAX_KIDS = 40, MAX_SEC = 3600, RATE = 32000;

  /* med: أين تكون أزرار الصوت والملفات، قبل الكتابة أو بعدها. kids: الأبناء والبنات، لكل واحد مربع مرتبط بالأب المختار. type: نوع الرسالة عند الخادم إن اختلف عن الاسم هنا */
  const KINDS = {
    add: { label: "إضافة اسم", type: "kids", kids: true, who: "الأب", none: "اختر الأب من الشجرة أولًا", empty: "أضف ابنًا أو بنتًا", after: "تراجعها اللجنة ثم تظهر الأسماء في الشجرة" },
    fix: { label: "تصحيح اسم", who: "الاسم في الشجرة", none: "اختر الاسم من الشجرة أولًا", text: "التصحيح", hint: "الاسم الصحيح أو الأب الصحيح", empty: "اكتب التصحيح أو سجّله بصوتك", after: "تراجعه اللجنة ثم يُصحح الاسم في الشجرة" },
    story: { label: "قصة أو معلومة", text: "القصة أو المعلومة", hint: "اكتبها كما سمعتها", empty: "اكتب القصة أو سجّلها بصوتك", after: "تقرؤها اللجنة وتضيفها إلى مكانها من تاريخ الأسرة" },
    photo: { label: "صورة أو وثيقة", med: "first", text: "ما في الصورة أو الوثيقة", hint: "من فيها ومتى وأين ولو بالتقريب", empty: "أرفق الصورة أو الوثيقة", file: true, after: "تحفظها اللجنة وتضيفها إلى مكانها من تاريخ الأسرة" },
    aunt: { label: "الجدات والعمّات", med: "first", text: "أو اكتبه هنا", hint: "ما تيسّر ولو سطرًا واحدًا", empty: "سجّل بصوتك أو اكتب أو أرفق ملفًا", after: "نسمعه ونكتبه ثم يُضاف إلى صفحة عمّاتنا" },
    news: { label: "خبر", text: "الخبر", hint: "ما هو ومتى وأين", empty: "اكتب الخبر أو سجّله بصوتك", after: "تراجعه اللجنة ثم يُنشر في الأخبار" },
    other: { label: "شيء آخر", text: "رسالتك", hint: "", empty: "اكتب رسالتك أو سجّلها بصوتك", after: "تقرؤها اللجنة وتتواصل معك إذا احتاجت توضيحًا" },
  };

  /* ---------- الكلام ---------- */
  const files = (n) => (n === 1 ? "ملف واحد" : n === 2 ? "ملفان" : num(n) + (n <= 10 ? " ملفات" : " ملفًا"));
  function size(b) {
    if (b < MB) return num(Math.max(1, Math.round(b / 1024))) + " كيلوبايت";
    return num((b / MB).toFixed(b < 10 * MB ? 1 : 0).replace(/\.0$/, "").replace(".", ",")) + " ميجابايت";
  }
  function clock(s) {
    s = Math.max(0, Math.floor(s));
    const two = (n) => String(n).padStart(2, "0"), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return num((h ? h + ":" + two(m) : m) + ":" + two(s % 60));
  }
  const NS = "http://www.w3.org/2000/svg";
  const ICONS = { mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3", play: "M8 5l11 7-11 7z", pause: "M9 5v14M15 5v14" };
  function icon(n) {
    const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("class", "icon"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", ICONS[n]); s.append(p); return s;
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  /* كلمة عشوائية لكل مشاركة، تبقى نفسها ما بقي ما فيها، فإذا وصلت وانقطع الاتصال قبل الرد لا تُكتب عند اللجنة مرتين */
  function word(old, all) {
    let of = 5381; for (const ch of JSON.stringify(all)) of = (of * 33 + ch.codePointAt(0)) % 9007199254740881;
    return old && old.of === of ? old : { of, t: [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("") };
  }
  /* الابن والبنت: ما يُكتب في المربع وتحته */
  const KID = { son: { word: "ابن", of: "بن", name: "اسم الابن", ph: "اسمه وحده", have: "له ابن بهذا الاسم في الشجرة" }, girl: { word: "بنت", of: "بنت", name: "اسم البنت", ph: "اسمها إن أردت", have: "له بنت بهذا الاسم في الشجرة" } };
  const lines = (t) => (t || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const named = (d) => (d.kids || []).filter((x) => x.name.trim());
  const button = (text, onclick, cls) => el("button", { type: "button", class: cls || "fz-btn fz-btn--secondary", onclick }, text);

  /* ---------- الحفظ في الجهاز ---------- */
  /* files الملفات والتسجيلات التامة، و bits أجزاء التسجيل الجاري تُكتب كل ثانيتين فلا يضيع ما قيل */
  const store = (() => {
    let db = null;
    const open = () => db || (db = new Promise((ok, no) => {
      const r = indexedDB.open("fz-send", 1);
      r.onupgradeneeded = () => { r.result.createObjectStore("files", { keyPath: "uid" }); r.result.createObjectStore("bits", { keyPath: ["rec", "n"] }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    }));
    async function once(name, mode, fn) {
      const d = await open();
      return new Promise((ok, no) => { const t = d.transaction(name, mode), r = fn(t.objectStore(name)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); });
    }
    /* آيفون يقطع الاتصال بالمخزن أحيانًا بعد العودة إلى الصفحة فنفتحه من جديد مرة */
    const run = (...a) => once(...a).catch(() => { db = null; return once(...a); });
    const mem = new Map(); /* ما تعذّر حفظه يبقى ما دامت الصفحة مفتوحة */
    return {
      put: (f) => run("files", "readwrite", (s) => s.put(f)).then(() => { mem.delete(f.uid); }, (e) => { mem.set(f.uid, f); throw e; }),
      del: (id) => { mem.delete(id); return run("files", "readwrite", (s) => s.delete(id)); },
      all: async () => { const l = await run("files", "readonly", (s) => s.getAll()).catch(() => []); return [...l.filter((f) => !mem.has(f.uid)), ...mem.values()]; },
      bit: (b) => run("bits", "readwrite", (s) => s.put(b)), bits: () => run("bits", "readonly", (s) => s.getAll()),
      wipe: (rec) => run("bits", "readwrite", (s) => s.delete(IDBKeyRange.bound([rec, 0], [rec, Infinity]))),
    };
  })();
  /* المكتوب في localStorage لأنه يُحفظ في لحظته ولو أُغلقت الصفحة بعدها مباشرة */
  const draftKey = (type) => "fz-send-" + type;
  const saved = (type) => { try { return JSON.parse(kept.get(draftKey(type))) || {}; } catch (e) { return {}; } };
  function draft(type) {
    const d = saved(type); if (!KINDS[type].kids) return d;
    /* ما كُتب حين كان للأبناء صفحة وللبنات صفحة */
    const g = saved("girls"), old = (k, l) => (l || []).filter((n) => n.trim()).map((name) => ({ k, name }));
    if (d.names || g.names) { d.kids = [...(d.kids || []), ...old("son", d.names), ...old("girl", g.names)]; d.person = d.person || g.person; if (g.hide) d.hide = true; delete d.names; delete d.ticket; kept.set(draftKey("girls"), null); keep(type, d); }
    return d;
  }
  const begun = (d) => !!(d.text || named(d).length || (d.kids && d.kids.length > 1) || d.ticket);
  const keep = (type, d) => kept.set(draftKey(type), d && (begun(d) || d.person || d.once || d.others || d.name !== undefined) ? JSON.stringify(d) : null);

  /* ما أُرسل من أبناء يُسأل عنه حتى تردّ اللجنة، فيعرف من أرسله ما صار به (js/heard.js). p الأب و n كم ابنًا وبنتًا */
  const SENT = "fz-kids", letters = () => { try { return JSON.parse(kept.get(SENT)) || []; } catch (e) { return []; } };

  /* قفل يمنع صفحتين مفتوحتين من العمل على الشيء نفسه */
  const locks = navigator.locks;
  async function alone(name, fn, busy) {
    if (!locks) return fn();
    return locks.request("fz-" + name, { ifAvailable: true }, (l) => (l ? fn() : busy && busy()));
  }

  /* تسجيل انقطع بإغلاق الصفحة: تُجمع أجزاؤه ملفًا تامًا */
  let rescued = null;
  const rescue = () => rescued || (rescued = (async () => {
    const recs = new Map();
    /* ما أُرفق قديمًا بأسماء الأبناء، ولا مرفقات معها الآن */
    for (const f of await store.all()) if (/^(add|girls)$/.test(f.box) && !f.gone) { f.box = "other"; await store.put(f); }
    for (const b of await store.bits()) (recs.get(b.rec) || recs.set(b.rec, []).get(b.rec)).push(b);
    if (!recs.size) return;
    const have = new Set((await store.all()).map((f) => f.uid));
    for (const [rec, list] of recs) await alone("rec-" + rec, async () => {
      list.sort((a, b) => a.n - b.n);
      const last = list[list.length - 1];
      if (!have.has(rec)) await store.put({ uid: rec, box: last.box, at: list[0].at, voice: true, cut: true, sec: Math.round(last.ms / 1000), type: last.type, blob: new Blob(list.map((b) => b.buf), { type: last.type }) });
      await store.wipe(rec);
    });
  })().catch(() => { /* المخزن مقفل في هذا المتصفح */ }));

  async function waiting(but) {
    await rescue();
    const all = await store.all();
    return Object.keys(KINDS).filter((k) => { const d = draft(k); return k !== but && (begun(d) || all.some((f) => f.box === k && !f.gone)); });
  }

  /* الشاشة لا تنطفئ أثناء التسجيل والإرسال إن سمح المتصفح */
  const awake = (() => {
    let n = 0, lock = null;
    const ask = async () => { if (n && !lock && navigator.wakeLock && document.visibilityState === "visible") try { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); if (!n) lock.release(); } catch (e) { /* غير مسموح الآن */ } };
    document.addEventListener("visibilitychange", ask);
    return { on() { n++; ask(); }, off() { n = Math.max(0, n - 1); if (!n && lock) lock.release().catch(() => {}); } };
  })();

  /* ---------- التسجيل ---------- */
  const APPLE = /^Apple/.test(navigator.vendor || "");
  const SOUNDS = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
  if (APPLE) SOUNDS.unshift("audio/mp4");
  const ext = (type) => (/mp4|aac/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : "webm");

  /* o: {box(), room: البايتات الباقية, onstate(), onend(سبب)} ويعيد أدوات التسجيل الجاري */
  async function recorder(o) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) throw Object.assign(new Error(), { name: "Unsupported" });
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true } });
    const drop = () => stream.getTracks().forEach((t) => t.stop());
    const track = stream.getAudioTracks()[0], mime = SOUNDS.find((t) => MediaRecorder.isTypeSupported(t));
    let rec;
    try { rec = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: RATE }); } catch (e) { drop(); throw e; }
    const id = uid(), at = Date.now(), bits = [], saving = [];
    let bytes = 0, spent = 0, since = 0, why = "", weak = false, free = null;
    const ms = () => spent + (since ? performance.now() - since : 0);
    const halt = () => { if (since) { spent = ms(); since = 0; } };
    if (locks) locks.request("fz-rec-" + id, () => new Promise((ok) => { free = ok; }));

    rec.ondataavailable = (e) => {
      if (!e.data || !e.data.size) return;
      const n = bits.push(e.data) - 1, t = ms();
      bytes += e.data.size;
      saving.push(e.data.arrayBuffer().then((buf) => store.bit({ rec: id, n, buf, at, ms: t, box: o.box(), type: rec.mimeType || mime || "" })).catch(() => { weak = true; }));
      if (bytes > o.room - MB / 4) stop("full");
    };
    const ended = new Promise((ok) => { rec.onstop = ok; });
    /* المكالمة تكتم الميكروفون أو تقطعه */
    track.addEventListener("mute", () => pause("mute"));
    track.addEventListener("ended", () => stop("cut"));
    rec.onerror = () => stop("cut");

    let ctx = null, ear = null, wave = null;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); ear = ctx.createAnalyser(); ear.fftSize = 1024; wave = new Uint8Array(ear.fftSize);
      ctx.createMediaStreamSource(stream).connect(ear); if (ctx.state === "suspended") ctx.resume().catch(() => {});
    } catch (e) { ear = null; }
    /* علو الصوت الآن من ٠ إلى ١، أو -1 حين لا يُعرف */
    function level() {
      if (!ear || ctx.state !== "running") return -1;
      ear.getByteTimeDomainData(wave);
      let s = 0; for (const v of wave) s += (v - 128) * (v - 128);
      return Math.min(1, Math.sqrt(s / wave.length) / 40);
    }

    function pause(reason) { if (rec.state !== "recording") return; halt(); rec.pause(); why = reason || ""; o.onstate(); }
    function resume() {
      if (rec.state !== "paused") return; if (track.readyState !== "live") return stop("cut");
      if (track.muted) { why = "mute"; return o.onstate(); } /* المكالمة لم تنته وما يُسجّل الآن صمت */
      why = ""; rec.resume(); since = performance.now(); if (ctx && ctx.state !== "running") ctx.resume().catch(() => {}); o.onstate();
    }
    let done = null;
    function stop(reason) {
      return done || (done = (async () => {
        halt();
        if (rec.state !== "inactive") { rec.stop(); await ended; } else await Promise.race([ended, new Promise((ok) => setTimeout(ok, 500))]);
        drop(); if (ctx) ctx.close().catch(() => {});
        await Promise.all(saving);
        const type = (rec.mimeType || mime || "audio/webm").split(";")[0];
        const f = bits.length ? { uid: id, box: o.box(), at, voice: true, cut: reason === "cut", sec: Math.max(1, Math.round(spent / 1000)), type, blob: new Blob(bits, { type }) } : null;
        await o.onend(f, reason || "", weak);
        /* لا تُمحى الأجزاء إلا بعد أن حُفظ الملف كله */
        if (!f || !f.weak) await store.wipe(id).catch(() => {});
        if (free) free();
      })());
    }
    rec.start(2000); since = performance.now();
    return { ms, level, pause, resume, stop, get paused() { return rec.state === "paused"; }, get why() { return why; } };
  }

  /* ---------- الاستماع: صوت واحد في الصفحة ---------- */
  const player = (() => {
    let a = null, url = "", now = null;
    const tell = () => now && now.on();
    function halt() { if (a) a.pause(); }
    /* بعض التسجيلات لا يُكتب طولها في الملف، والقفز إلى آخرها يعرّف المتصفح به */
    const measure = () => new Promise((ok) => {
      if (a.duration !== Infinity) return ok();
      const t = setTimeout(ok, 3000);
      a.ondurationchange = () => { if (a.duration !== Infinity) { clearTimeout(t); a.ondurationchange = null; a.currentTime = 0; ok(); } };
      a.currentTime = 1e7;
    });
    async function load(f, on) {
      if (now && now.uid === f.uid) return;
      halt(); tell(); if (url) URL.revokeObjectURL(url);
      now = { uid: f.uid, on }; url = URL.createObjectURL(f.blob);
      const mine = (a = new Audio()); a.preload = "metadata"; a.src = url; a.load(); /* الآيفون يأذن بالصوت لما طُلب في لحظة الضغط، والتشغيل يأتي بعدها */
      await new Promise((ok, no) => { mine.onloadedmetadata = ok; mine.onerror = () => no(new Error("لا يعمل هذا الصوت في متصفحك وسيصل كما هو")); });
      await measure();
      for (const e of ["play", "pause", "ended", "timeupdate", "seeked"]) mine.addEventListener(e, () => { if (a === mine) tell(); });
    }
    return {
      async toggle(f, on) { const same = now && now.uid === f.uid; if (same && !a.paused) return halt(); try { await load(f, on); await a.play(); } catch (e) { if (e.name === "AbortError") return; now = null; throw e; } },
      async seek(f, s, on) { await load(f, on); a.currentTime = s; on(); },
      at: (f) => (now && now.uid === f.uid ? { t: a.currentTime, on: !a.paused, len: isFinite(a.duration) ? a.duration : 0 } : { t: 0, on: false, len: 0 }),
      forget(f) { if (now && now.uid === f.uid) { halt(); now = null; } }, halt,
    };
  })();

  /* ---------- صندوق الصوت والملفات ---------- */
  /* o: {box(): النوع الحالي, say(نص): يُقرأ لقارئ الشاشة} */
  function box(root, o) {
    let items = [], live = null, asking = false;
    const rows = new Map();
    const kids = { rec: el("div", { class: "send__rec" }), add: el("div", { class: "row send__add" }), err: el("p", { class: "fz-error", role: "alert" }), list: el("ul", { class: "list send__list", "aria-label": "المرفقات" }), weak: el("p", { class: "fz-hint", hidden: true }, "هذا المتصفح لا يحفظ المرفقات. أرسلها قبل إغلاق الصفحة") };
    const pickAny = el("input", { type: "file", multiple: true, hidden: true }), pickVoice = el("input", { type: "file", accept: "audio/*", hidden: true });
    for (const i of [pickAny, pickVoice]) i.addEventListener("change", () => { const l = [...i.files]; i.value = ""; add(l); });
    const drop = el("p", { class: "send__drop", hidden: true }, "أفلت الملفات هنا");
    root.append(kids.rec, kids.add, kids.err, kids.list, kids.weak, drop, pickAny, pickVoice);

    const good = () => items.filter((f) => !f.gone);
    const left = () => MAX_BYTES - good().reduce((n, f) => n + f.blob.size, 0);
    function fail(text, ...more) { kids.err.replaceChildren(); if (text) kids.err.append("تنبيه: " + text); if (more.length) kids.err.append(el("span", { class: "row send__more" }, more)); }

    async function save(f) {
      try { await store.put(f); f.weak = false; } catch (e) { f.weak = true; }
      kids.weak.hidden = !items.some((x) => x.weak && !x.gone);
    }

    /* --- الأزرار --- */
    function idle() {
      const voice = good().some((f) => f.voice);
      const b = el("button", { type: "button", class: "send__mic", onclick: () => start() }, icon("mic"), el("span", {}, el("b", {}, voice ? "سجّل مقطعًا آخر" : "سجّل بصوتك"), !voice && el("small", {}, "ونحن نكتبه")));
      kids.rec.replaceChildren(b);
      kids.add.replaceChildren(button("أرفق صورة أو ملفًا", () => pickAny.click())); /* والجوال نفسه يعرض معها التقاط صورة */
      return b;
    }

    const REFUSED = {
      NotAllowedError: APPLE ? "الميكروفون غير مسموح لهذا الموقع. اسمح به من إعدادات المتصفح أو اختر تسجيلًا محفوظًا" : "الميكروفون غير مسموح لهذا الموقع. اضغط العلامة التي بجانب عنوان الصفحة واسمح به أو اختر تسجيلًا محفوظًا",
      NotFoundError: "لم نجد ميكروفونًا في هذا الجهاز. اختر تسجيلًا محفوظًا",
      NotReadableError: "الميكروفون مشغول ببرنامج آخر. أغلقه ثم حاول مرة أخرى أو اختر تسجيلًا محفوظًا",
      Unsupported: "هذا المتصفح لا يسجّل الصوت. افتح الصفحة في سفاري أو كروم أو اختر تسجيلًا محفوظًا",
    };
    const STOPPED = { full: "امتلأت المساحة المتاحة. توقف التسجيل وحُفظ ما سُجّل", hour: "اكتملت الساعة وحُفظ التسجيل. تابع في مقطع آخر إن أردت", cut: "انقطع الميكروفون. توقف التسجيل وحُفظ ما سُجّل" };

    async function start(old) {
      if (live || asking) return;
      fail();
      if (!old && good().length >= MAX_FILES) return fail("اكتمل العدد وهو " + files(MAX_FILES));
      const room = left() + (old ? old.blob.size : 0);
      if (room < MB) return fail("امتلأت المساحة المتاحة وهي " + size(MAX_BYTES));
      asking = true; player.halt();
      const b = kids.rec.firstChild; b.setAttribute("aria-disabled", "true"); b.querySelector("b").textContent = "اسمح باستعمال الميكروفون";
      try {
        live = await recorder({ box: o.box, room, onstate: () => panel.draw(), onend: (f, why, weak) => finish(f, why, weak, old) });
      } catch (e) {
        asking = false; idle();
        return fail(REFUSED[e.name] || REFUSED.NotReadableError, button("اختيار تسجيل محفوظ", () => pickVoice.click()));
      }
      asking = false; awake.on(); panel.open(old); o.say("بدأ التسجيل");
      if (!root.isConnected) live.stop(); /* تُركت الصفحة قبل أن يُسمح بالميكروفون */
    }
    async function finish(f, why, weak, old) {
      const stopped = live; live = null; panel.close(); awake.off(); fail();
      if (stopped && stopped.dropped) { idle(); return o.say("تُرك التسجيل الجديد"); }
      if (!f) { idle(); return fail("لم يُسجّل شيء. حاول مرة أخرى"); }
      f.no = old ? old.no : 1 + Math.max(0, ...items.filter((x) => x.voice).map((x) => x.no || 0));
      items.push(f); await save(f);
      if (old) { player.forget(old); items = items.filter((x) => x !== old); if (rows.has(old)) rows.get(old).remove(); rows.delete(old); store.del(old.uid).catch(() => {}); }
      place(f); idle(); changed();
      if (STOPPED[why]) fail(STOPPED[why]);
      o.say("انتهى التسجيل وحُفظ في جهازك");
      const p = rows.get(f).querySelector(".send__play"); if (p) p.focus();
    }

    /* لوحة التسجيل الجاري: الكلام والوقت وخط هادئ بعلو الصوت */
    const panel = (() => {
      const head = el("p", { class: "send__state" }), time = el("p", { class: "send__time", role: "timer", "aria-live": "off" }), line = el("canvas", { class: "send__line", "aria-hidden": "true" }), hint = el("p", { class: "send__hint" });
      const hold = button("", () => (live.paused ? live.resume() : live.pause())), end = button("إنهاء التسجيل", () => live.stop(), "fz-btn"), undo = button("إبقاء التسجيل السابق", () => { live.dropped = true; live.stop(); });
      const node = el("div", { class: "send__panel fz-inverse", role: "group", "aria-label": "التسجيل الجاري" }, el("div", { class: "send__top" }, head, time), line, hint, el("div", { class: "row" }, end, hold, undo));
      let tick = 0, marks = [], quiet = 0, still = 0;
      const calm = window.matchMedia("(prefers-reduced-motion:reduce)");
      function draw() {
        if (!live) return;
        const off = live.paused;
        head.textContent = off ? "التسجيل متوقف مؤقتًا" : "يُسجّل صوتك الآن"; hold.textContent = off ? "متابعة" : "إيقاف مؤقت";
        hint.textContent = !off ? "" : live.why === "mute" ? "انقطع الميكروفون وقد يكون السبب مكالمة. ما سُجّل محفوظ" : "ما سُجّل محفوظ. تابع متى شئت";
        if (off) o.say(head.textContent);
        step();
      }
      function step() {
        if (!live) return;
        time.textContent = clock(live.ms() / 1000);
        if (!live.paused) {
          if (live.ms() >= MAX_SEC * 1000) return live.stop("hour");
          const v = live.level();
          marks.push(Math.max(0, v)); marks = marks.slice(-400);
          quiet = v >= 0 && v < .004 ? quiet + 1 : 0; still = Math.max(0, still - 1);
          if (quiet > 40) { hint.textContent = "لا يصل صوت. تأكد من الميكروفون أو قرّب الجهاز"; still = 20; }
          else if (!still) hint.textContent = live.ms() > (MAX_SEC - 300) * 1000 ? "بقي أقل من خمس دقائق على اكتمال الساعة" : "تكلم على مهل وأنهِ التسجيل متى شئت";
          if (!calm.matches || marks.length % 8 === 0) paint();
        }
      }
      function paint() {
        const d = window.devicePixelRatio || 1, w = line.clientWidth, h = line.clientHeight, gap = 6, c = line.getContext("2d");
        if (!w) return;
        if (line.width !== Math.round(w * d)) { line.width = Math.round(w * d); line.height = Math.round(h * d); }
        c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = getComputedStyle(line).color;
        c.fillRect(0, h / 2 - .5, w, 1);
        marks.slice(-Math.floor(w / gap)).reverse().forEach((v, i) => { const t = Math.max(1, v * h); c.fillRect(i * gap, (h - t) / 2, 3, t); });
      }
      return {
        draw,
        open(old) { marks = []; quiet = still = 0; undo.hidden = !old; kids.rec.replaceChildren(node); kids.add.hidden = true; draw(); paint(); tick = setInterval(step, 125); hold.focus(); },
        close() { clearInterval(tick); kids.add.hidden = false; },
      };
    })();

    /* --- القائمة --- */
    const title = (f) => (f.voice ? "تسجيل صوتي " + num(f.no || 1) : f.name);
    const kindOf = (f) => (/^image\//.test(f.type) ? "صورة" : /^video\//.test(f.type) ? "فيديو" : /^audio\//.test(f.type) ? "صوت" : /pdf$/.test(f.type) ? "PDF" : "ملف");
    function face(f) {
      if (/^audio\//.test(f.type)) return el("button", { type: "button", class: "send__play", "aria-label": "استمع إلى " + title(f), onclick: () => player.toggle(f, () => pulse(f)).catch((e) => fail((!e.code && e.name === "Error" && e.message) || "لا يعمل هذا الصوت في متصفحك وسيصل كما هو")) }, icon("play"));
      const word = el("span", { class: "send__face" }, (/\.([a-z0-9]{1,4})$/i.exec(f.name) || [0, kindOf(f)])[1].toUpperCase());
      if (!/^image\//.test(f.type)) return word;
      const u = URL.createObjectURL(f.blob), img = el("img", { class: "send__face", src: u, alt: "", onload: () => URL.revokeObjectURL(u), onerror: () => { URL.revokeObjectURL(u); img.replaceWith(word); } });
      return img;
    }
    function place(f) {
      let li;
      if (f.gone) li = el("li", { class: "send__gone" }, el("span", {}, (f.voice ? "حُذف " : "أُزيل ") + title(f)), button("تراجع", async () => { if (good().length >= MAX_FILES || left() < f.blob.size) return fail("لا يتسع المكان لإرجاعه"); f.gone = false; await save(f); place(f); idle(); changed(); }, "send__act"));
      else {
        const sound = /^audio\//.test(f.type), meta = [f.voice ? clock(f.sec) : kindOf(f), size(f.blob.size)];
        const seek = sound && el("input", { type: "range", class: "send__seek", min: 0, max: f.sec || 1, step: .1, value: 0, hidden: !f.sec, "aria-label": "موضع الاستماع", oninput: (e) => player.seek(f, +e.target.value, () => pulse(f)).catch(() => {}) });
        li = el("li", { class: "send__item" }, face(f),
          el("div", { class: "send__what" }, el("b", {}, el("bdi", {}, title(f))), el("small", {}, meta.join(" · ")), f.cut && el("small", {}, "انقطع وحُفظ ما سُجّل منه")),
          el("div", { class: "send__acts" }, f.voice && button("إعادة التسجيل", () => start(f), "send__act"), button("حذف", async () => { player.forget(f); f.gone = true; place(f); idle(); changed(); rows.get(f).querySelector("button").focus(); await save(f); }, "send__act")), seek);
      }
      if (rows.has(f)) rows.get(f).replaceWith(li); else kids.list.append(li);
      rows.set(f, li); kids.list.hidden = !items.length;
    }
    function pulse(f) {
      const li = rows.get(f); if (!li || f.gone) return;
      const s = player.at(f), b = li.querySelector(".send__play"), r = li.querySelector(".send__seek"), len = s.len || f.sec || 0;
      b.replaceChildren(icon(s.on ? "pause" : "play")); b.setAttribute("aria-label", (s.on ? "إيقاف " : "استمع إلى ") + title(f));
      r.hidden = !len; if (len) { r.max = len; r.value = s.t; r.setAttribute("aria-valuetext", clock(s.t)); r.style.setProperty("--at", (s.t / len) * 100 + "%"); }
      li.querySelector("small").textContent = [s.on || s.t ? clock(s.t) + " من " + clock(len) : f.voice ? clock(f.sec) : kindOf(f), size(f.blob.size)].join(" · ");
    }

    /* --- إضافة ملفات --- */
    /* القائمة نفسها في الخادم server/src/names.js وهو الذي يمنع، وهنا حتى يُعرف ذلك قبل الإرسال */
    const NEVER = /^(exe|com|scr|pif|bat|cmd|ms[ipctu]|msix(bundle)?|appx(bundle)?|appinstaller|application|gadget|cpl|dll|sys|drv|ocx|ps[12][a-z\d]*|ps[dm]1|vb[es]?|jse?|mjs|ws[cfh]?|sct|hta|html?|xht(ml)?|shtml|mht(ml)?|svgz?|xml|xslt?|chm|hlp|lnk|url|website|desktop|webloc|scf|inf|ins|isp|reg|jar|jnlp|apks?|xapk|ipa|app|command|dmg|pkg|deb|rpm|run|sh|bash|py|iso|img|vhdx?|do[ct]m|xl(sm|tm|am|sb|l|m)|p(pt|ot|ps|pa)m|sldm|iqy|slk|[dor]qy|one(pkg)?|library-ms|search-ms|settingcontent-ms|diagcab|theme(pack)?)$/;
    const program = (b) => (!/^(image|audio|video)\//.test(b.type) || /xml/.test(b.type)) && NEVER.test((/\.([^.]*)$/.exec(b.name.replace(/[\s.]+$/, "")) || ["", ""])[1].trim().toLowerCase());
    let last = 0;
    const now = () => (last = Math.max(Date.now(), last + 1)); /* يحفظ ترتيب ما أُضيف معًا */
    async function add(list) {
      fail();
      const no = [];
      for (const b of list) {
        if (program(b)) no.push("«" + b.name + "» لا يُستقبل لأنه برنامج أو صفحة ويب. أرسله صورة أو PDF أو مستندًا");
        else if (!b.size) no.push("«" + b.name + "» فارغ أو لم يكتمل تنزيله في الجهاز");
        else if (good().length >= MAX_FILES) { no.push("اكتمل العدد وهو " + files(MAX_FILES) + ". أرسل ما بقي في مشاركة أخرى"); break; }
        else if (b.size > left()) no.push("«" + b.name + "» حجمه " + size(b.size) + (left() < MAX_BYTES ? " والمساحة الباقية " + size(Math.max(0, left())) : " وأكبر ما يُرسل " + size(MAX_BYTES)) + " فأرسله بجودة أقل أو على أجزاء");
        else { const f = { uid: uid(), box: o.box(), at: now(), voice: false, name: b.name || "ملف", type: b.type || "", blob: b }; items.push(f); place(f); save(f); }
      }
      idle(); changed();
      if (no.length) fail(no.join(" "));
      else o.say("أُرفق " + files(list.length));
    }
    const over = (e) => e.dataTransfer && [...e.dataTransfer.types].includes("Files") && root.isConnected && root.offsetParent;
    let away = 0;
    window.addEventListener("dragover", (e) => { if (!over(e)) return; e.preventDefault(); drop.hidden = false; clearTimeout(away); away = setTimeout(() => { drop.hidden = true; }, 400); });
    window.addEventListener("drop", (e) => { if (!over(e)) return; e.preventDefault(); drop.hidden = true; if (!live && !root.inert) add([...e.dataTransfer.files]); });
    window.addEventListener("beforeunload", (e) => { if (live) { e.preventDefault(); e.returnValue = ""; } });
    if (window.FzGo) window.addEventListener("pagehide", () => { if (live) live.stop(); player.halt(); }); /* الصفحة في التطبيق تبقى بعد أن تُترك، فيُحفظ ما سُجّل ويُغلق الميكروفون */

    const changed = () => { if (good().length && o.onchange) o.onchange(); };
    return {
      get files() { return good(); }, get recording() { return !!live; }, fail, idle,
      /* ملفات النوع المفتوح من الجهاز */
      async load() {
        await rescue();
        const key = o.box(), all = await store.all();
        if (key !== o.box()) return;
        player.halt();
        const mine = all.filter((f) => f.box === key);
        for (const f of mine) if (f.gone) store.del(f.uid).catch(() => {});
        items = mine.filter((f) => !f.gone).sort((a, b) => a.at - b.at);
        for (const f of items) if (f.voice && !f.no) { f.no = 1 + Math.max(0, ...items.map((x) => x.no || 0)); store.put(f).catch(() => {}); }
        rows.clear(); kids.list.replaceChildren(); kids.list.hidden = true; items.forEach(place); if (!live) idle(); fail();
      },
      /* انتقال المرفقات مع الزائر حين يغيّر نوع المشاركة */
      async move() { const key = o.box(); for (const f of good()) { f.box = key; await save(f); } },
      async clear() { player.halt(); const l = items; items = []; rows.clear(); kids.list.replaceChildren(); kids.list.hidden = true; idle(); for (const f of l) await store.del(f.uid).catch(() => {}); },
      pick: () => kids.add.querySelector("button").focus(),
      mic: () => { const b = kids.rec.querySelector("button"); if (b) b.focus(); },
    };
  }

  /* ---------- الإرسال ---------- */
  /* التذكرة تُحفظ مع المسودة: رقم الرسالة وما وصل من أجزاء كل ملف، فيكمل الإرسال من حيث توقف */
  const { setTimeout: later } = window.FzGo ? window.FzGo.of() : window, sleep = (t) => new Promise((ok) => later(ok, t)); /* يكمل ولو فُتحت في التطبيق صفحة أخرى */
  async function patient(fn) {
    for (const wait of [1000, 3000, 8000, 0]) {
      try { return await fn(); } catch (e) {
        const again = e.code === "offline" || e.status >= 500 || (e.status === 429 && !(e.data && e.data.wait > 60)); /* ما ينتهي بعد ساعات لا يُنتظر */
        if (!again || !wait) throw e;
        await sleep(wait);
      }
    }
  }
  const nameOf = (f) => (f.voice ? "تسجيل صوتي " + (f.no || 1) + "." + ext(f.type) : f.name.slice(-180));
  async function deliver(d, body, list, save, tell) { /* ترجع الرسالة كما عرفها الخادم */
    if (!d.ticket) {
      d.once = word(d.once, [body, list.map((f) => [f.uid, f.blob.size])]); save();
      const out = await api("send", Object.assign(body, { once: d.once.t, files: list.map((f) => ({ name: nameOf(f), type: f.type || "application/octet-stream", size: f.blob.size, voice: !!f.voice, sec: f.sec || 0 })) }));
      d.ticket = { id: out.id, key: out.key, files: list.map((f, i) => ({ uid: f.uid, id: out.files[i], size: f.blob.size, done: 0 })) }; save();
    }
    const t = d.ticket, all = t.files.reduce((n, f) => n + f.size, 0);
    const sum = () => t.files.reduce((n, f) => n + Math.min(f.size, f.done * PART), 0);
    for (const [i, f] of t.files.entries()) {
      const item = list.find((x) => x.uid === f.uid);
      if (!item) throw Object.assign(new Error(), { code: "stale" });
      for (; f.done * PART < f.size; f.done++, save()) {
        tell(i + 1, t.files.length, all ? sum() / all : 1);
        const part = await item.blob.slice(f.done * PART, (f.done + 1) * PART).arrayBuffer().catch(() => { throw Object.assign(new Error("تعذّر قراءة «" + (item.name || "التسجيل") + "» من الجهاز. أزله وأرفقه من جديد"), { code: "file" }); });
        await patient(() => api("send/" + t.id + "/" + f.id + "?part=" + f.done, part, { method: "PUT", headers: { "x-key": t.key, "content-type": "application/octet-stream" } }));
      }
    }
    if (t.files.length) tell(t.files.length, t.files.length, 1);
    return t;
  }

  /* ---------- النموذج ---------- */
  /* o: {type, person, first, onopen(type, person), onsent(type)} */
  function form(root, o) {
    let type = KINDS[o.type] ? o.type : "other", d = draft(type), busy = false;
    const id = "send-" + uid(), said = el("p", { class: "sr-only", role: "status" }), say = (t) => { said.textContent = ""; setTimeout(() => { said.textContent = t; }, 50); };
    const save = () => keep(type, d);
    const status = el("p", { class: "fz-error", role: "alert" }), go = el("button", { type: "submit", class: "fz-btn send__go" }, "إرسال");
    const top = el("div", { class: "form" }), low = el("div", { class: "form" }), media = el("div", { class: "send__box" });
    const mine = el("input", { class: "fz-input", id: id + "-me", autocomplete: "name", autocorrect: "off", maxlength: "120", oninput: (e) => { d.name = e.target.value; save(); } });
    const known = () => (me.get() ? F.fullName(me.get()) : "");
    const f = el("form", { class: "form send", novalidate: true }, top, media, low,
      el("div", { class: "fz-field" }, el("label", { for: id + "-me" }, "اسمك"), mine),
      el("div", { class: "stack" }, go, status));
    const card = el("div", { class: "send__card stack", tabindex: "-1", hidden: true });
    root.append(f, card, said);
    const parts = box(media, { box: () => type, say, onchange: () => wrong() });
    f.addEventListener("submit", (e) => { e.preventDefault(); send(); });

    /* التنبيه عند الحقل نفسه */
    let marked = null;
    function wrong(at, text) {
      if (marked) { marked.err.textContent = ""; if (marked.input) marked.input.removeAttribute("aria-invalid"); }
      marked = null; status.textContent = ""; if (!at) return;
      at.err.textContent = "تنبيه: " + text; marked = at;
      if (at.input) { at.input.setAttribute("aria-invalid", "true"); at.input.focus(); }
    }

    let person = null, text = null, kids = null;
    function draw() {
      const k = KINDS[type], first = k.med === "first" ? low : top;
      top.replaceChildren(); low.replaceChildren(); wrong(); parts.fail(); media.classList.toggle("send__box--files", !!k.file); media.hidden = !!k.kids;
      if (k.who) top.append(chooser(k));
      text = kids = null;
      if (k.kids) { kids = family(); first.append(kids.box); }
      else {
        const input = el("textarea", { class: "fz-input", id: id + "-text", rows: "4", maxlength: "20000", "aria-describedby": id + "-hint " + id + "-err", oninput: (e) => { d.text = e.target.value; save(); if (d.text.trim()) wrong(); } });
        input.value = d.text || "";
        text = { input, err: el("p", { class: "fz-error", id: id + "-err" }) };
        first.append(el("div", { class: "fz-field" }, el("label", { for: id + "-text" }, k.text), k.hint && el("p", { class: "fz-hint", id: id + "-hint" }, k.hint), input, text.err));
      }
      mine.value = d.name !== undefined ? d.name : known();
    }

    /* الأبناء والبنات: لكل واحد مربع يقول «ابن» أو «بنت»، وتحته اسمه مع اسم أبيه. وما نُسخ من رسالة في أسطر يتوزع على المربعات */
    function family() {
      d.kids = d.kids || [];
      const list = el("div", { class: "kids__list" }), err = el("p", { class: "fz-error", role: "alert" }), order = el("p", { class: "fz-hint" }, "من الأكبر إلى الأصغر");
      const adds = { son: button("إضافة ابن", () => grow("son", [""], d.kids.length)), girl: button("إضافة بنت", () => grow("girl", [""], d.kids.length)) };
      const show = el("input", { type: "checkbox", id: id + "-show", onchange: () => { d.hide = !show.checked; save(); } }), word = el("span"), tick = el("div", { class: "tick" }, show, el("label", { for: id + "-show" }, word));
      show.checked = !d.hide;
      let cells = [];
      const has = (p, x) => (x.k === "son" ? p.sons.map((q) => q.name) : p.daughters || []).some((n) => F.plain(n) === F.plain(x.name));
      function line(c) {
        const p = F.get(d.person), v = c.x.name.trim(), K = KID[c.x.k]; c.line.hidden = !p || !v; if (c.line.hidden) return;
        c.line.replaceChildren(...(has(p, c.x) ? [K.have] : [el("b", {}, v), " " + K.of + " ", F.names(p, 2)]));
      }
      function cell(x, i) {
        const K = KID[x.k], c = { x, input: null, err: el("p", { class: "fz-error" }), line: el("p", { class: "fz-hint" }) };
        c.input = el("input", { class: "fz-input", id: id + "-kid-" + i, type: "text", maxlength: "60", placeholder: K.ph, "aria-label": K.name + (d.kids.length > 1 ? " " + num(i + 1) : ""), autocomplete: "off", autocorrect: "off", enterkeyhint: i < d.kids.length - 1 ? "next" : "done",
          oninput() { x.name = c.input.value; save(); wrong(); line(c); marks(); },
          /* بعد آخر مربع يصل إلى زر الإضافة، فلا يُفتح مربع لم يطلبه أحد */
          onkeydown(e) { if (e.key !== "Enter" || e.isComposing) return; e.preventDefault(); (cells[i + 1] ? cells[i + 1].input : adds[x.k]).focus(); },
          onpaste(e) { const l = lines(((e.clipboardData && e.clipboardData.getData("text")) || "").replace(/\r/g, "\n")); if (l.length < 2) return; e.preventDefault(); d.kids.splice(i, 1); grow(x.k, l, i); } });
        c.input.value = x.name;
        c.node = el("div", { class: "fz-field" }, el("div", { class: "kids__one" }, el("label", { class: "kid kid--" + x.k, for: c.input.id }, K.word), c.input,
          button("حذف", () => { d.kids.splice(i, 1); save(); wrong(); draw(); (cells[Math.min(i, cells.length - 1)] ? cells[Math.min(i, cells.length - 1)].input : adds[x.k]).focus(); }, " ")), c.err, c.line);
        c.node.querySelector("button").setAttribute("aria-label", "حذف " + K.word + (x.name ? " " + x.name : ""));
        return c;
      }
      function marks() {
        const girls = d.kids.filter((x) => x.k === "girl" && x.name.trim()).length;
        order.hidden = d.kids.length < 2; for (const b of Object.values(adds)) b.hidden = d.kids.length >= MAX_KIDS;
        tick.hidden = !girls; word.textContent = girls > 1 ? "إظهار أسماء البنات في الشجرة" : "إظهار اسم البنت في الشجرة";
      }
      const whose = () => cells.forEach(line);
      function draw() { cells = d.kids.map(cell); list.replaceChildren(...cells.map((c) => c.node)); list.hidden = !cells.length; marks(); whose(); }
      function grow(k, l, at) { d.kids.splice(at, 0, ...l.map((name) => ({ k, name }))); d.kids.length = Math.min(d.kids.length, MAX_KIDS); save(); wrong(); draw(); cells[Math.min(at + l.length, cells.length) - 1].input.focus(); }
      draw();
      return { whose, none: { input: null, err }, first: () => cells.find((c) => c.x.k === "son" && !c.x.name.trim()),
        box: el("fieldset", { class: "kids" }, el("legend", {}, "الأبناء والبنات"), order, list, el("div", { class: "kids__more" }, adds.son, adds.girl), err, tick) };
    }

    /* الشخص من الشجرة ومعه نسبه ومن كُتب من أبنائه حتى لا يتكرر اسم */
    function chooser(k) {
      const p = F.get(d.person), err = el("p", { class: "fz-error", id: id + "-perr" });
      const pick = (q) => { d.person = q ? q.id : null; save(); wrong(); const now = chooser(k); hold.replaceWith(now); if (kids) kids.whose(); if (!q) person.input.focus(); if (o.onopen) o.onopen(type, d.person); };
      let hold;
      if (p) {
        person = { input: null, err };
        const girls = k.kids && p.girls > 0 ? (p.daughters && p.daughters.length === p.girls ? p.daughters.join(" و") : num(p.girls)) : "";
        const had = [...p.sons.flatMap((s, i) => [i ? " و" : p.sons.length > 2 ? "أبناؤه في الشجرة " : p.sons.length > 1 ? "ابناه في الشجرة " : "ابنه في الشجرة ", who(s, F.say(s))]), girls && (p.sons.length ? " · " : "") + (p.girls > 2 ? "بناته " : p.girls > 1 ? "بنتاه " : "بنته ") + girls].filter(Boolean);
        hold = el("div", { class: "fz-field" }, el("b", {}, k.who), el("div", { class: "chosen" }, el("p", {}, who(p, F.names(p))), button("تغيير", () => pick(null), " ")), had.length > 0 && el("p", { class: "fz-hint" }, had));
      } else {
        const input = el("input", { class: "fz-input", id: id + "-who", type: "search", placeholder: "مثال: محمد بن عبدالله", autocomplete: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "search", role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": id + "-list", "aria-describedby": id + "-perr" });
        const list = el("ul", { class: "finder__list", id: id + "-list", role: "listbox", "aria-label": "نتائج البحث", hidden: true });
        person = { input, err };
        finder({ input, list, onPick: pick });
        hold = el("div", { class: "fz-field" }, el("label", { for: id + "-who" }, k.who), el("div", { class: "finder" }, input, list), err);
      }
      return hold;
    }

    function check() {
      const k = KINDS[type];
      if (parts.recording) { parts.fail("أنهِ التسجيل أولًا ثم أرسل"); parts.mic(); return false; }
      if (k.who && !F.get(d.person)) { wrong(person, k.none); return false; }
      if (k.kids) {
        if (!d.kids.length) { wrong(kids.none, k.empty); return false; }
        const c = kids.first(); if (c) { wrong(c, "اكتب اسم الابن أو احذف مربعه"); return false; } /* البنت تُضاف ولو لم يُكتب اسمها */
        return true;
      }
      if (!parts.files.length && (k.file || !(d.text || "").trim())) {
        if (k.med === "first") { wrong(); parts.fail(k.empty); if (k.file) parts.pick(); else parts.mic(); } else wrong(text, k.empty);
        return false;
      }
      return true;
    }
    function payload() {
      const k = KINDS[type], name = mine.value.trim(), fields = k.kids ? { kids: d.kids.map((x) => ({ k: x.k, name: x.name.trim() })) } : { text: (d.text || "").trim() };
      if (k.who) fields.person = d.person;
      if (k.kids && named(d).some((x) => x.k === "girl")) fields.show = !d.hide; /* رغبة المرسل، والقرار للجنة */
      return { type: k.type || type, name, me: me.get() && name === known() ? me.get().id : null, fields };
    }

    async function send() {
      if (busy || (!d.ticket && !check())) return;
      const hold = (on) => { for (const n of f.children) if (!n.contains(go)) n.inert = on; }; /* ما يُكتب بعد الضغط لا يصل، فتقف الخانات حتى يأتي الجواب */
      busy = true; hold(true); wrong(); parts.fail(); player.halt(); awake.on();
      go.setAttribute("aria-disabled", "true"); go.textContent = "جارٍ الإرسال";
      const mark = type;
      try {
        await alone("send-" + type, async () => {
          for (let again = false; ; again = true) {
            try { const body = payload(), t = await deliver(d, body, parts.files, save, progress), of = (k) => body.fields.kids.filter((x) => x.k === k).length; if (body.fields.kids) { kept.set(SENT, JSON.stringify([...letters(), { id: t.id, key: t.key, p: body.fields.person, n: { son: of("son"), girl: of("girl") } }].slice(-20))); heed(); } break; } catch (e) {
              /* الرسالة لم تعد عند الخادم فتبدأ من جديد مرة واحدة */
              const lost = d.ticket && (e.code === "stale" || e.status === 404 || e.status === 410);
              if (!lost || again) throw e;
              delete d.ticket; delete d.once; save();
            }
          }
          d = d.others ? { others: d.others } : {}; save(); await parts.clear(); thanks(mark); if (o.onsent) o.onsent(mark);
        }, () => { throw new Error("تُرسل هذه المشاركة الآن من صفحة أخرى مفتوحة"); });
      } catch (e) {
        if (d.ticket) stopped(e.message); else { view(false); status.textContent = "تنبيه: " + (e.message || "حدث خطأ. حاول مرة أخرى"); if (e.code !== "file") status.append(el("br"), "كل ما كتبته وأرفقته محفوظ في هذا الجهاز"); }
      }
      busy = false; hold(false); awake.off(); go.removeAttribute("aria-disabled"); go.textContent = "إرسال";
    }
    /* حين يعود الاتصال يكمل وحده */
    window.addEventListener("online", () => { if (d.ticket && !busy && !card.hidden) send(); });

    /* --- ما يحل محل الحقول: التقدم، التوقف، الشكر --- */
    function view(on, ...kids) { f.hidden = on; card.hidden = !on; if (on) card.replaceChildren(...kids); }
    let bar = null;
    function progress(i, n, share) {
      if (!bar || !bar.line.isConnected) {
        bar = { head: el("h3", { "aria-live": "polite" }), line: el("i"), all: el("div", { class: "send__bar", role: "progressbar", "aria-label": "تقدم الإرسال", "aria-valuemin": 0, "aria-valuemax": 100 }) };
        bar.all.append(bar.line); view(true, bar.head, bar.all, el("p", { class: "fz-hint" }, "أبقِ الصفحة مفتوحة حتى ينتهي الإرسال. وإذا انقطع الاتصال اكتمل الإرسال وحده حين يعود")); card.focus();
      }
      const t = n < 2 ? "يُرسل الملف" : "يُرسل " + num(i) + " من " + num(n);
      if (bar.head.textContent !== t) bar.head.textContent = t;
      bar.line.style.inlineSize = Math.max(2, share * 100) + "%"; bar.all.setAttribute("aria-valuenow", Math.round(share * 100));
    }
    function stopped(why) {
      const t = d.ticket, done = t.files.filter((x) => x.done * PART >= x.size).length;
      bar = null;
      view(true, el("h3", {}, "لم يكتمل الإرسال"), why && el("p", { role: "alert" }, "تنبيه: " + why),
        el("p", {}, done ? "وصل " + files(done) + " من " + num(t.files.length) + " والباقي محفوظ في هذا الجهاز" : "كل ما كتبته وأرفقته محفوظ في هذا الجهاز"),
        el("div", { class: "row" }, button("متابعة الإرسال", send, "fz-btn"), button("الرجوع إلى المشاركة", () => { delete d.ticket; save(); view(false); go.focus(); })));
      if (why) card.focus();
    }
    function thanks(k) {
      view(true, el("h2", {}, "وصلت مشاركتك"), el("p", { class: "lead" }, "شكرًا لك وبيّض الله وجهك"), el("p", {}, KINDS[k].after), button("مشاركة أخرى", async () => { await open(type); f.querySelector("input,textarea,button").focus(); }));
      card.focus(); card.scrollIntoView({ block: "center" });
    }

    /* move: يحمل ما كُتب وأُرفق معه إلى النوع الجديد إن كان خاليًا */
    let turn = Promise.resolve();
    const open = (to, more) => (turn = turn.then(() => change(to, more || {})));
    async function change(to, m) {
      const from = d;
      if (busy) return false;
      /* أسماء الأبناء لا تنتقل إلى نوع آخر ولا يصير الكلام أسماء */
      const carry = m.move && to !== type && !from.ticket && !KINDS[to].kids && !KINDS[type].kids && !(await waiting()).includes(to);
      type = KINDS[to] ? to : "other"; d = draft(type);
      if (carry) {
        d.text = from.text; delete from.text; keep(o.type, from);
        if (KINDS[type].who && !d.person && from.person) d.person = from.person;
        await parts.move();
      }
      const p = F.get(m.person);
      if (KINDS[type].kids && !d.ticket) {
        /* ما كُتب لأب يبقى له إذا فُتحت الصفحة من بطاقة أب آخر */
        if (p && d.person && d.person !== p.id) { const all = d.others || {}; if (begun(d)) all[d.person] = d.kids; d.kids = all[p.id] || []; delete all[p.id]; if (Object.keys(all).length) d.others = all; else delete d.others; }
        if (!p && d.person === undefined && me.get()) d.person = me.get().id;
        if (m.first && !(d.kids && d.kids.length)) d.kids = [{ k: m.first, name: "" }];
      }
      if (p) d.person = p.id;
      o.type = type; save(); view(false); draw(); if (o.onopen) o.onopen(type, d.person);
      await parts.load();
      if (d.ticket) stopped();
      return true;
    }
    const ready = open(type, { person: o.person, first: o.first });
    return { open, ready, get type() { return type; }, get person() { return d.person || null; } };
  }

  window.FzSend = { KINDS, form, waiting };
})();
