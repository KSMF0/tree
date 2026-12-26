/* صفحة الشجرة: الرسم والبحث والبطاقة، وسؤال الزائر عن اسمه مرة واحدة.
   لكل حالة رابط:  #p=12 بطاقة شخص             #p=12&with=40 قرابة شخصين
                  #g=12-0-k بطاقة بنت: رقم أبيها وترتيبها بين بناته وحرف يُعرف به اسمها
                  #n=محمد كل من اسمه محمد      #n=محمد&of=305 من اسمه محمد في ذرية رجل
                  #stats إحصائيات الأسرة       #stats=305 إحصائيات رجل وذريته
                  #gen=3 جيل كامل              #gen=3&of=305 جيل من ذرية رجل وهو نفسه الأول
                  #set=same أو once أو girls   مجموعات الإحصائيات ومعها &of= أيضًا
                  #find=الاسم اسم الأب         كل من يبدأ نسبه بهذه الأسماء
                  #root=0 اسم على الجذور       #roots جذور الأسرة       #roots=305 نسب رجل كاملًا إلى الجذور
                  #me مكان الزائر نفسه، ومن لا نعرفه يُسأل عن اسمه */
(async function () {
  "use strict";
  const { setTimeout } = window.FzGo ? window.FzGo.of("tree.html") : window; /* من ترك الشجرة قبل أن يُسأل عن اسمه يُسأل حين يرجع إليها */
  const F = window.FZ, { el, icon, menu, kept, me, who, whatsapp, copy, fontReady, finder, treePeople, ids, bars } = window.FzUI;
  const $ = (id) => document.getElementById(id);
  const card = $("card"), work = $("work"), stage = $("stage"), gate = $("gate"), tip = $("tip"), canvas = $("tree"), origin = $("origin"), hint = $("hint"), all = $("z-all"), find = $("find");
  const wide = matchMedia("(min-width:900px)"), lined = matchMedia("(max-width:599.98px) and (min-height:26.01rem),(max-width:599.98px) and (orientation:portrait)"), dark = document.documentElement.dataset.theme === "dark";
  let state = { kind: "home" }, choosing = null, tapped = false;
  let whole = true; /* الشجرة كاملة في مكانها */
  let awaited = false; /* فُتح رابط من أُضيف ولم يدخل الشجرة بعد: تُقرّب عليه حين يدخلها ما لم تتحرك تحت الإصبع */
  /* سطر من جمع الشجرة: في أول الصفحة فقط، ويختفي كله إذا كُبّرت الشجرة أو حُرّكت أو فُتحت بطاقة */
  const signed = () => origin.classList.toggle("is-off", !whole || state.kind !== "home" || !!choosing);
  /* الإرشاد مرة واحدة: بعد أول لمسة للشجرة لا يعود */
  hint.hidden = !!kept.get("fz-touched");
  /* في الآيفون يطفو شريط سفاري فوق آخر الصفحة ويأخذ ما تحته لون html: لون ما في أسفل الرسم، أو لون البطاقة إذا فُتحت تحته */
  let low = "";
  const under = () => { document.documentElement.style.backgroundColor = card.hidden || wide.matches ? low : ""; };
  const touched = () => { hint.hidden = true; kept.set("fz-touched", "1"); };

  await fontReady();
  const view = new window.FzTreeView(canvas, {
    people: treePeople(), pad: 18, onPick, onHover, onRoot: (n) => { tapped = true; go("#root=" + n); },
    /* في الجوال ترسمها رقاقة الرسوم، والدقة التي يتحرك بها سلسًا تُعرف مرة ثم تُحفظ */
    glass: matchMedia("(pointer:coarse)").matches, fine: +kept.get("fz-fine") || 0, onFine: (d) => kept.set("fz-fine", d || null),
    /* زر «توسيط» لا يظهر إلا إذا كُبّرت الشجرة أو حُرّكت */
    onHome: (yes) => { whole = yes; all.hidden = yes; if (!yes) hint.hidden = true; signed(); },
    onFloor: (c) => { low = c; under(); },
    onJoin: () => { if (awaited) render(true); },
    /* ما تحجزه البطاقة من مكان الشجرة: على يمينها في الشاشة الواسعة، وتحتها في الجوال */
    inset() {
      const bare = card.hidden, floor = stage.getBoundingClientRect().bottom, above = (e) => (bare && e.offsetHeight ? floor - e.getBoundingClientRect().top + 4 : 0);
      if (wide.matches) return { top: bare ? 0 : 20, right: card.offsetWidth, bottom: above(origin) };
      /* في الجوال تبقى لافتات الجذور فوق صف الأدوات وفوق السطر الذي يعلوه */
      return { top: bare && hint.offsetHeight ? hint.offsetTop + hint.offsetHeight + 2 : 4, bottom: bare ? Math.max(above(origin), lined.matches ? above(find) : 0) : state.kind === "stats" ? 0 : floor - card.getBoundingClientRect().top };
    },
  });

  /* ---------- التنقل ---------- */
  const go = (hash) => {
    if (location.hash === hash || (!hash && !location.hash)) render(); else location.hash = hash;
  };
  const open = (p) => (choosing && choosing !== p ? go(`#p=${choosing.id}&with=${p.id}`) : go("#p=" + p.id));
  const count = (p) => go(!p || p === F.founder ? "#stats" : "#stats=" + p.id);
  /* البنات اللاتي كُتبت أسماؤهن من بنات هؤلاء، ولكل منهن ورقة. وذرية رجل بأبنائها وبناتها */
  const girls = F.girls;
  const below = (p) => { const men = F.below(p); return [...men, ...girls([p, ...men])]; };
  const her = (g, depth) => F.names(g, depth && depth + 1);
  const within = (hash, of) => hash + (of ? "&of=" + of.id : "");
  /* في الإحصائيات يفتح اختيار أي جد إحصائيات ذريته */
  const pick = (p) => (p.girl ? go(F.link(p)) : state.kind === "stats" && !choosing && p.sons.length ? count(p) : open(p));
  function read() {
    const q = new URLSearchParams(location.hash.slice(1)), father = F.get(parseInt(q.get("g"), 10)), girl = F.daughter(q.get("g")), p = F.get(q.get("p")) || (girl ? null : father), other = F.get(q.get("with")), g = F.get(q.get("of")), of = g && g !== F.founder ? g : null;
    if (girl && !p) return { kind: "girl", p: father, girl };
    if (p && other && p !== other) return { kind: "pair", p, other };
    if (p) return { kind: "person", p };
    if (F.byName.has(q.get("n"))) return { kind: "name", name: q.get("n"), of };
    if (q.has("stats")) { const s = F.get(q.get("stats")); return { kind: "stats", p: s && s.sons.length ? s : F.founder }; }
    if (q.has("gen") && F.stats(of || F.founder).gens[q.get("gen") - 1]) return { kind: "gen", n: +q.get("gen"), of };
    if (Object.hasOwn(SETS, q.get("set"))) return { kind: "set", set: q.get("set"), of };
    if (q.has("find")) { const list = F.like(q.get("find")); if (list.length === 1) return { kind: "person", p: list[0] }; if (list.length) return { kind: "find", list }; }
    if (/^\d+$/.test(q.get("root")) && F.roots[q.get("root")]) return { kind: "root", n: +q.get("root") };
    if (q.has("roots")) return { kind: "roots", p: F.get(q.get("roots")) || null };
    return { kind: "home" };
  }
  function onPick(id) { tapped = true; if (typeof id === "string") go(F.link(F.daughter(id.slice(1)))); else if (id) pick(F.get(id)); else if (!choosing) go(state.kind === "stats" ? "#stats" : ""); }

  /* ---------- أجزاء البطاقة ---------- */
  const btn = (text, fn, cls = "fz-btn fz-btn--secondary") => el("button", { type: "button", class: cls, onclick: fn }, text);
  const row = (...kids) => el("div", { class: "row" }, ...kids);
  const chip = (p, on) => btn(F.say(p), () => open(p), "chip" + (on ? " chip--on" : ""));
  const chips = (list) => el("div", { class: "chips" }, list.map((p) => chip(p)));
  const girlChips = (list, all) => el("div", { class: "chips" }, list.length < all && el("span", {}, "منهن"), list.map((g) => btn(g.name, () => go(F.link(g)), "chip")));
  const sec = (...kids) => el("div", { class: "card__sec" }, ...kids);
  /* البحث في رأس البطاقة للجوال لأن أزرار الشجرة تختفي خلفها */
  const top = (title, close = true) => el("div", { class: "card__top" }, el("h2", { tabindex: "-1" }, title),
    el("button", { type: "button", class: "card__close card__find", "aria-label": "البحث عن اسم", onclick: () => finding(true) }, icon("M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13M15.2 15.2L20 20")),
    close && el("button", { type: "button", class: "card__close", "aria-label": "إغلاق", onclick: () => { choosing = null; go(""); } }, icon("M6 6l12 12M18 6L6 18")));
  const heading = (text, n) => el("h3", {}, text, n ? el("span", { class: "muted-n" }, " " + F.num(n)) : null);
  const more = (text, n, body) => el("details", { class: "more" }, el("summary", {}, text, n ? el("span", { class: "muted-n" }, F.num(n)) : null, icon("M6 9l6 6 6-6")), body);
  const credit = () => { const { text, name, p } = window.FZ_CONFIG.credit, [a, b] = text.split(name); return el("p", { class: "source" }, a, who(p, name), b); };
  /* العبدالرحمن للفرع، وذرية محمد لما دونه */
  const title = (p) => (!p || p === F.founder ? "الأسرة" : F.branches.some((b) => b.head === p) ? F.clan(p) : "ذرية " + F.say(p));
  /* نسب تُضغط أسماؤه. و«بن» مع الاسم الذي بعدها فلا تقف وحدها في آخر السطر */
  const bin = (...kids) => el("span", { class: "bin" }, ...kids);
  const lineage = (list, press, o = {}) => list.flatMap((q, i) => { const name = el("button", { type: "button", "aria-current": q === o.on, onclick: () => press(q) }, F.say(q)); return i || o.lead ? [" ", bin("بن ", name)] : name; });
  /* أسماء الجذور من الترتيب from كما كُتبت على لافتاتها، نصًا بلا ضغط: ما يُضغط هو أسماء من على الأوراق والأغصان */
  const rootNames = (from) => view.roots.slice(from).flatMap((r) => r.text.split(/ (?=بن )/).flatMap((t) => [" ", bin(t)]));

  const link = (hash) => (location.protocol.startsWith("http") ? location.href.split("#")[0] : window.FZ_CONFIG.site ? window.FZ_CONFIG.site.replace(/\/$/, "") + "/tree.html" : "") + hash;
  const note = (text, hash) => [text, "من شجرة أسرة الفوزان", link(hash).startsWith("http") ? link(hash) : ""].filter(Boolean).join("\n");

  /* زر واحد للمشاركة وزر واحد لبقية ما يُفعل، وخيارات كل منهما في لوحه */
  const SIGN = {
    ...window.FzUI.SIGN,
    line: "M12 3a2 2 0 100 4 2 2 0 000-4M12 7v3M12 10a2 2 0 100 4 2 2 0 000-4M12 14v3M12 17a2 2 0 100 4 2 2 0 000-4", kin: "M12 3a2 2 0 100 4 2 2 0 000-4M12 7v4M6 15v-4h12v4M6 15a2 2 0 100 4 2 2 0 000-4M18 15a2 2 0 100 4 2 2 0 000-4",
    count: "M4 20h16M7 20v-6M12 20V6M17 20v-9", add: "M12 5v14M5 12h14", fix: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3", other: "M10 4a3.5 3.5 0 100 7 3.5 3.5 0 000-7M3.5 20c0-3.6 2.9-6 6.5-6 1.6 0 3 .5 4.2 1.3M15.5 16l5 5M20.5 16l-5 5",
  };
  function sharing(name, sub, message, hash, file) {
    const text = note(message, hash);
    const picture = async () => {
      try { return (await window.FzShare.give(await window.FzShare.make(view, { title: name, sub }), file + ".png")) === "saved" ? "حُفظت الصورة في جهازك" : ""; } catch (e) { return "تعذّر تجهيز الصورة. حاول مرة أخرى"; }
    };
    return menu("مشاركة", "مشاركة", () => [
      { text: "واتساب", d: SIGN.chat, href: whatsapp(text), out: true },
      { text: "صورة", d: SIGN.picture, wait: "جارٍ التجهيز", go: picture },
      { text: "نسخ", d: SIGN.copy, wait: "", go: async () => ((await copy(text)) ? "نُسخ" : "تعذّر النسخ") },
    ]);
  }

  /* إضاءة مؤقتة في الشجرة عند مرور الفأرة */
  let resting = 0;
  function glance(node, sel) {
    const mouse = (e) => { clearTimeout(resting); return e.pointerType === "mouse" && wide.matches; };
    node.addEventListener("pointerenter", (e) => { if (mouse(e)) light(sel()); });
    node.addEventListener("pointerleave", (e) => { if (mouse(e)) resting = setTimeout(() => light(chosen()), 140); });
    return node;
  }
  function rows(list, sel) { const b = bars(list); [...b.children].forEach((r, i) => glance(r, sel(list[i]))); return b; }

  /* ---------- مجموعات من الأسرة: اسم أو جيل أو لمحة ---------- */
  const byName = (name, of) => F.byName.get(name).filter((p) => !of || F.line(p).includes(of));
  const SETS = {
    same: { row: "أسماؤهم مطابقة لأسماء أجدادهم", title: "من اسمه مثل اسم جده", list: (s) => s.namesakes, lead: (n) => F.count(n, "man") + (n === 1 ? " اسمه" : n === 2 ? " اسم كل منهما" : " اسم كل واحد منهم") + " مثل اسم جده" },
    once: { row: "أسماء لم تتكرر", title: "أسماء لم تتكرر", list: (s) => s.once, lead: (n) => (n === 1 ? "اسم واحد لا يحمله إلا رجل واحد" : F.count(n, "name") + " كل واحد " + (n === 2 ? "منهما" : "منها") + " لرجل واحد") },
    girls: { row: "عدد البنات المسجل", title: "البنات المسجلات", list: (s) => s.girls, lead: (n, s) => "المسجل حتى الآن " + F.num(s.daughters) + " عند " + (n === 1 ? "أب واحد" : n === 2 ? "أبوين" : F.num(n) + " من الآباء"), side: (p) => "بناته " + F.num(p.girls) },
  };
  const stats = () => F.stats(state.of || F.founder);
  /* أفراد الحالة الآن حين تكون مجموعة لا شخصًا */
  function crowd() {
    const { kind, name, of, n, set, list } = state;
    return kind === "name" ? byName(name, of) : kind === "gen" ? stats().gens[n - 1] : kind === "set" ? SETS[set].list(stats()) : list || [];
  }
  /* skip: لا يُكتب الاسم الأول لأنه العنوان، و side: ما يُكتب في آخر الصف بدل الفرع */
  function roll(list, { skip, side } = {}) {
    return el("ul", { class: "list" }, [...list].sort((a, b) => a.gen - b.gen || a.id - b.id).map((p) => {
      const branch = F.branchOf(p), end = side ? side(p) : branch && branch !== p && !state.of ? F.clan(branch) : "";
      return el("li", {}, el("button", { type: "button", onclick: () => open(p) }, el("span", {}, !p.f ? "الجد الأول" : skip ? "بن " + F.names(F.father(p), 3) : F.names(p, 3)), end ? el("small", {}, end) : null));
    }));
  }
  const back = () => btn("الإحصائيات", () => count(state.of));

  function nameCard({ name, of }) {
    const all = F.byName.get(name), list = crowd();
    return [
      top(name),
      el("p", { class: "fz-muted" }, F.count(list.length, "man") + " بهذا الاسم في " + (of ? title(of) : "الشجرة") + (of && all.length > list.length ? " و" + F.num(all.length) + " في الأسرة كاملة" : "")),
      sec(row(of && all.length > list.length && btn("في الأسرة كاملة", () => go("#n=" + encodeURIComponent(name))), back())),
      sec(roll(list, { skip: true })),
    ];
  }
  const DOWN = ["", "أبناء ", "أحفاد ", "أبناء أحفاد ", "أحفاد أحفاد "], NEAR = ["", "الأبناء", "الأحفاد", "أبناء الأحفاد", "أحفاد الأحفاد"];
  function genCard({ n, of }) {
    const list = crowd(), last = stats().gens.length, first = F.say(F.founder);
    const near = (k) => btn(!of ? "الجيل " + F.ordinal(k) : k === 1 ? F.say(of) : NEAR[k - 1] || "الجيل " + F.ordinal(k - 1) + " بعده", () => go(within("#gen=" + k, of))); /* الجيل الذي قبله والذي بعده باسميهما */
    const what = of ? "" : ["", "الجد " + first, "أبناء الجد " + first, "أحفاد الجد " + first, "أبناء أحفاد الجد " + first][n] || "من ذرية الجد " + first;
    return [
      top(!of ? "الجيل " + F.ordinal(n) : n === 1 ? F.names(of, 2) : DOWN[n - 1] ? DOWN[n - 1] + F.names(of, 2) : "الجيل " + F.ordinal(n - 1) + " بعد " + F.names(of, 2)),
      el("p", { class: "fz-muted" }, [F.count(list.length, "man"), what].filter(Boolean).join(" · ")),
      sec(row(n > 1 && near(n - 1), n < last && near(n + 1), back())),
      sec(roll(list)),
    ];
  }
  function setCard({ set }) {
    const s = stats(), S = SETS[set], list = S.list(s);
    return [top(S.title), el("p", { class: "fz-muted" }, S.lead(list.length, s)), sec(row(back())), sec(roll(list, { side: S.side }))];
  }
  const findCard = ({ list }) => [top(F.names(list[0], 2)), el("p", { class: "fz-muted" }, F.count(list.length, "man") + " بهذا الاسم. اختر من تقصده"), sec(roll(list, { skip: true }))];

  /* ---------- البطاقات ---------- */
  const nameRows = (s, of, n) => rows(s.names.slice(0, n).map(({ name, size }) => ({ name, size, onclick: () => go(within("#n=" + encodeURIComponent(name), of)) })), (r) => () => spots(byName(r.name, of), of));

  let part = 0; /* آخر قسم فُتح من الإحصائيات في الجوال فيبقى عند الرجوع إليها */
  function statsCard({ p }) {
    const s = F.stats(p), whole = p === F.founder, of = whole ? null : p, mine = me.get(), big = s.parts[0];
    const ancestry = (list) => el("p", { class: "lineage" }, lineage(list, (q) => (q.sons.length ? count(q) : open(q)), { on: p }));
    const figure = (n, word) => el("div", {}, el("dt", {}, word), el("dd", {}, F.num(n)));
    const after = ["هو", "أبناؤه", "أحفاده", "أبناء الأحفاد", "أحفاد الأحفاد"];
    /* كل لمحة تُضغط فيضيء أصحابها في الشجرة */
    const look = (text, value, hash, list) => el("li", {}, glance(el("button", { type: "button", onclick: () => go(hash) }, el("span", {}, text), el("b", {}, value)), () => spots(list, of)));
    const looks = [
      s.fathers.length && look("الأكثر أبناءً", F.names(s.fathers[0], 2) + " وله " + F.count(s.most, "son"), "#p=" + s.fathers[0].id, [s.fathers[0], ...s.fathers[0].sons]),
      ...Object.entries(SETS).map(([k, S]) => { const list = S.list(s); return list.length && list.length < s.size && look(S.row, F.num(k === "girls" ? s.daughters : list.length), within("#set=" + k, of), list); }),
    ].filter(Boolean);
    const summary = F.count(s.size, "man") + " في " + F.count(s.gens.length, "gens");
    const parts = el("div", {},
      whole
        ? sec(heading("الفروع"), el("p", {}, "أكبرها " + F.clan(big.head) + " وفيه " + F.percent(big.size, s.size) + " من أفراد الأسرة"),
          rows(F.branches.map(({ head, size }) => ({ name: F.clan(head), size, head, onclick: () => count(head), label: F.clan(head) + " " + F.count(size, "man") })), (r) => () => family(r.head)))
        : sec(heading("أبناؤه وذرياتهم"), s.parts.length > 1 && big.size > 1 && big.size > s.parts[1].size && el("p", {}, "أكبرها ذرية " + F.say(big.head) + " وفيها " + F.percent(big.size, s.size) + " من ذريته"),
          rows(s.parts.map(({ head, size }) => ({ name: F.say(head), size, head, onclick: () => (head.sons.length ? count(head) : open(head)) })), (r) => () => family(r.head))),
      s.gens.length > 1 && sec(heading("الأجيال"), el("p", { class: "fz-hint" }, (whole ? "الجيل الأول هو الجد " + F.say(p) + " ثم أبناؤه ثم أحفاده وهكذا" : "عدد كل جيل من ذريته") + ". اضغط على أي جيل ليظهر في الشجرة"),
        rows(s.gens.map((list, i) => ({ name: whole ? "الجيل " + F.ordinal(i + 1) : after[i] || "الجيل " + F.ordinal(i) + " بعده", size: list.length, list, onclick: () => go(within("#gen=" + (i + 1), of)) })), (r) => () => spots(r.list, of))),
      sec(heading("الأسماء"), el("p", { class: "fz-hint" }, "عدد من يحمل كل اسم"), nameRows(s, of, 10),
        s.names.length > 10 && more("بقية الأسماء", 0, el("div", { class: "chips" }, s.names.slice(10).map(({ name, size }) => btn([name, el("span", { class: "muted-n" }, " " + F.num(size))], () => go(within("#n=" + encodeURIComponent(name), of)), "chip"))))),
      looks.length > 0 && sec(heading("لمحات"), el("ul", { class: "list looks" }, looks)));
    window.FzSideways(parts, { label: "أقسام الإحصائيات", at: part, onpick: (i) => { part = i; } });
    return [
      top("إحصائيات " + title(p)),
      !whole && ancestry(F.line(p)),
      whole
        ? wide.matches && el("p", { class: "fz-hint" }, "اضغط على أي جد في الشجرة لعرض إحصائيات ذريته") /* في الجوال تغطي البطاقة الشجرة، والبحث فوقها يقول ما يُكتب فيه */
        : row(btn("الأسرة كاملة", () => count()), btn("مكانه في الشجرة", () => open(p))),
      sec(el("dl", { class: "figures" }, figure(s.size, F.unit(s.size, "man")), figure(s.gens.length, F.unit(s.gens.length, "gen")), figure(s.parts.length, whole ? "فروع" : F.unit(s.parts.length, "son")))),
      whole && mine && sec(heading("إحصائيات أجدادك"), ancestry(F.line(mine).slice(1, -1))),
      parts,
      sec(row(sharing(whole ? "أسرة الفوزان" : title(p), summary, "إحصائيات " + title(p) + "\n" + summary, whole ? "#stats" : "#stats=" + p.id, "إحصائيات " + title(p)))),
      sec(credit()),
    ];
  }

  function chooseCard(p) {
    const mine = me.get();
    return [top("اختر الشخص الثاني"), el("p", {}, "ابحث عن اسمه أو اضغط عليه في الشجرة لمعرفة صلة القرابة بينه وبين " + F.names(p, 2)),
      row(mine && mine !== p && btn("أنا", () => open(mine), "fz-btn"), btn("رجوع", () => { choosing = null; render(); }))];
  }

  function personCard({ p }) {
    const mine = me.get(), below = F.below(p).length, brothers = F.brothers(p), uncles = F.uncles(p), cousins = F.cousins(p), branch = F.branchOf(p), up = F.line(p).slice(1), dad = F.father(p), sisters = dad ? girls([dad]) : [];
    let kin;
    if (mine === p) kin = sec(el("p", { class: "kin" }, "هذا مكانك في الشجرة"));
    else if (mine) {
      const r = F.relation(mine, p, true);
      kin = sec(heading("صلة قرابته بك"), el("p", { class: "kin" }, r.text), !r.straight && el("p", { class: "card__facts" }, "يلتقي نسبكما في " + F.names(r.common, 2)),
        row(btn("عرض خط النسب بينكما", () => go(`#p=${mine.id}&with=${p.id}`))));
    } else kin = sec(row(btn("هذا أنا", () => { me.set(p); render(); })), el("p", { class: "fz-hint" }, "لمعرفة صلة قرابتك بكل فرد في الشجرة"));
    return [
      top(F.say(p)),
      up.length ? el("p", { class: "lineage" }, lineage(up, open, { lead: true })) : el("p", { class: "fz-muted" }, "الجد الأول في الشجرة"),
      el("p", { class: "card__facts" }, [branch && branch !== p && "من " + F.clan(branch), "الجيل " + F.ordinal(p.gen), below && "ذريته " + F.num(below), p.girls !== undefined && !p.daughters && "بناته " + F.num(p.girls)].filter(Boolean).join(" · ")),
      p.about && el("p", {}, p.about),
      p.note && el("div", { class: "note" }, el("b", {}, "هل تعرف الاسم الصحيح"), el("p", {}, p.note), el("a", { class: "fz-btn fz-btn--secondary", href: "share.html#t=fix&p=" + p.id }, "إرسال التصحيح")),
      kin,
      p.sons.length ? sec(heading("أبناؤه", p.sons.length), chips(p.sons)) : null,
      p.daughters ? sec(heading("بناته", p.girls), girlChips(girls([p]), p.girls)) : null,
      brothers.length ? sec(heading("إخوته", brothers.length), chips(brothers)) : null,
      sisters.length ? sec(heading("أخواته", dad.girls), girlChips(sisters, dad.girls)) : null,
      uncles.length ? sec(more("أعمامه", uncles.length, chips(uncles)), cousins.length ? more("أبناء أعمامه", cousins.length, chips(cousins)) : null) : null,
      sec(row(sharing(F.names(p, 2), p.gen > 2 ? "بن " + F.names(F.line(p)[2]) : p.gen > 1 ? "" : "الجد الأول في الشجرة", F.names(p), "#p=" + p.id, "نسب " + F.names(p, 3)),
        menu("خيارات أخرى", F.names(p, 2), () => [
          { text: "نسبه كاملًا", d: SIGN.line, go: () => go("#roots=" + p.id) },
          { text: "صلة قرابته بشخص آخر", d: SIGN.kin, go: () => { choosing = p; render(); } },
          p.sons.length && { text: "إحصائيات ذريته", d: SIGN.count, go: () => count(p) },
          { text: "إضافة اسم", d: SIGN.add, href: "share.html#t=add&p=" + p.id },
          { text: "تصحيح", d: SIGN.fix, href: "share.html#t=fix&p=" + p.id },
          mine === p && { text: "لست أنا", d: SIGN.other, go: again },
        ]))),
    ];
  }

  function girlCard({ p, girl }) {
    const branch = F.branchOf(p), sisters = girls([p]).filter((g) => g.n !== girl.n), more = Math.max(p.girls || 0, p.daughters.length) - 1;
    return [
      top(girl.name),
      el("p", { class: "lineage" }, "بنت ", lineage(F.line(p), open)),
      el("p", { class: "card__facts" }, [branch && "من " + F.clan(branch), "الجيل " + F.ordinal(p.gen + 1), more > 0 && !sisters.length && "أخواتها " + F.num(more)].filter(Boolean).join(" · ")),
      p.sons.length ? sec(heading("إخوتها", p.sons.length), chips(p.sons)) : null,
      sisters.length ? sec(heading("أخواتها", more), girlChips(sisters, more)) : null,
      sec(row(sharing(her(girl, 1), p.gen > 1 ? "بن " + F.names(F.father(p)) : "", her(girl), F.link(girl), "نسب " + her(girl, 2)),
        el("a", { class: "fz-btn fz-btn--secondary", href: "share.html#t=fix&p=" + p.id }, "تصحيح"))),
    ];
  }

  /* النسب كاملًا إلى آخر اسم على الجذور */
  function rootsCard({ p }) {
    const mine = me.get(), man = p || F.founder, full = F.names(man) + " " + view.roots.map((r) => r.text).join(" ");
    return [
      top(p ? "نسب " + F.say(p) + " كاملًا" : "جذور الأسرة"),
      el("p", { class: "lineage lineage--full" }, lineage(F.line(man), open), rootNames(0)),
      sec(row(p ? btn("مكانه في الشجرة", () => open(p)) : mine && btn("نسبي كاملًا", () => go("#roots=" + mine.id), "fz-btn"), el("a", { class: "fz-btn fz-btn--secondary", href: "history.html" }, "تاريخنا"),
        sharing(F.names(man, 2), full, full, p ? "#roots=" + p.id : "#roots", "نسب " + F.names(man, 3)))),
    ];
  }

  /* اسم واحد على الجذور: ما بينه وبين الجد فوزان مضاء */
  function rootCard({ n }) {
    const mine = me.get(), [text, href, more] = [["ينتسب إليه آل بو سعيد ومنهم أسرة الفوزان", "history.html", "تاريخنا"], ["يروي مؤرخو نجد أنه قدم من قفار قرب حائل فاشترى موضع روضة سدير وسكنه", "homeland.html#mazrou", "قصته في ديرتنا"]][n] || ["من أجداد الأسرة"];
    return [
      top(F.roots[n]),
      el("p", {}, text),
      n < F.roots.length - 1 && el("p", { class: "lineage lineage--full" }, rootNames(n + 1)),
      sec(row(btn(mine ? "نسبي كاملًا" : "نسبنا كاملًا", () => go(mine ? "#roots=" + mine.id : "#roots")), href && el("a", { class: "fz-btn fz-btn--secondary", href }, more))),
    ];
  }

  function pairCard({ p: a, other: b }) {
    const mine = me.get(), you = mine === a || mine === b;
    if (mine === b) [a, b] = [b, a]; /* الكلام دائمًا موجّه إلى صاحب الجهاز */
    const r = F.relation(a, b, you);
    const met = r.straight ? "" : (you ? "يلتقي نسبكما في " : "يلتقي نسبهما في ") + F.names(r.common, 3);
    /* ما يُرسل للناس يُكتب بالأسماء لا بصيغة المخاطب */
    const told = F.relation(a, b, false, 2), shared = r.straight ? "" : "يلتقي نسبهما في " + F.names(r.common, 3);
    const column = (list, end) => el("ol", {}, list.map((p) => el("li", {}, chip(p, p === end))));
    const down = (l) => l.slice(0, -1).reverse();
    return [
      top(r.sentence.replace(/(^| )(ابن|ابنا|أخ|من|قبل|بعد) /g, "$1$2\u00a0")), /* لا ينقسم «ابن عم» بين سطرين */
      met && el("p", {}, met),
      sec(r.straight
        ? el("div", { class: "ladder" }, el("div", { class: "ladder__top" }, column([...(r.a ? r.la : r.lb)].reverse(), r.a ? a : b)))
        : el("div", { class: "ladder" }, el("div", { class: "ladder__top" }, chip(r.common)), el("div", { class: "ladder__fork" }), column(down(r.la), a), column(down(r.lb), b))),
      sec(row(sharing(told.sentence, shared, told.sentence + (shared ? "\n" + shared : ""), `#p=${a.id}&with=${b.id}`, "قرابة " + F.names(a, 2) + " و" + F.names(b, 2)), btn("تغيير الشخص الثاني", () => { choosing = a; render(); }))),
    ];
  }

  /* ---------- الإضاءة في الشجرة ---------- */
  const kids = (p) => [...p.sons, ...girls([p])];
  const family = (p) => { const path = F.line(p), own = kids(p); return { path: ids(path), below: ids(below(p)), tags: path.map((q) => q.id), sons: own.length > 12 ? null : ids(own), focus: [p.id], root: true }; };
  const spots = (list, of) => ({ spots: ids(list), zone: of ? ids([of, ...below(of)]) : null });
  function chosen() {
    const { kind, p, other, of, n, girl } = state;
    if (kind === "person") return family(p);
    if (kind === "girl") { const path = [girl, ...F.line(p)]; return { path: ids(path), below: new Set(), tags: path.map((q) => q.id), focus: [girl.id], root: true }; }
    if (kind === "stats") return p === F.founder ? null : family(p);
    if (kind === "roots") { const path = p ? F.line(p) : []; return { path: ids(p ? path : [F.founder]), below: new Set(), tags: path.map((q) => q.id), focus: p ? [p.id] : [], root: true }; }
    if (kind === "root") return { path: ids([F.founder]), below: new Set(), tags: [], focus: [], root: n };
    if (kind === "pair") {
      const m = F.relation(p, other), both = [...m.la, ...m.lb];
      return { path: ids(both), below: new Set(), tags: [...new Set([p.id, other.id, m.common.id, ...both.map((q) => q.id)])], focus: [p.id, other.id, m.common.id] };
    }
    const list = crowd();
    return list.length ? spots(list, of) : null;
  }
  /* عند الإضاءة تصبح خلفية الشجرة غامقة وأزرارها معها، والثيم الغامق غامق أصلًا */
  function light(sel) { view.select(sel); stage.classList.toggle("fz-inverse", !!sel && !dark); }

  /* ---------- الرسم حسب الحالة ---------- */
  const CARDS = { person: personCard, girl: girlCard, pair: pairCard, roots: rootsCard, root: rootCard, name: nameCard, gen: genCard, set: setCard, find: findCard, stats: statsCard };
  function render(first) {
    state = read();
    const { kind, p, other, of, girl } = state;
    const near = tapped && view.cam.z > 0.3; tapped = false;
    clearTimeout(resting); shut(); finding(false);
    const body = choosing ? chooseCard(choosing) : CARDS[kind] ? CARDS[kind](state) : null;
    card.hidden = !body;
    card.replaceChildren(...(body || []).flat().filter(Boolean));
    card.scrollTop = 0; under();
    work.classList.toggle("has-card", !!body);
    work.classList.toggle("is-stats", kind === "stats" && !choosing);
    work.classList.toggle("is-choosing", !!choosing);
    signed();
    if (kind !== "home") touched();
    $("q-label").textContent = kind === "stats" ? "إحصائيات أي جد" : "ابحث عن اسم";
    $("q").placeholder = kind === "stats" ? "اكتب اسم الجد مع اسم أبيه" : "مثال: محمد بن عبدالله";
    figures.setAttribute("aria-expanded", kind === "stats" && !choosing);

    const mine = me.get();
    view.mark = mine ? { id: mine.id, text: "أنت" } : null;
    $("add").href = "share.html#t=add" + (mine ? "&p=" + mine.id : "");
    light(chosen()); awaited = [girl || p, other].some((q) => q && !view.items.has(q.id));
    const box = (list, near) => view.bounds(list.map((q) => q.id), near), ms = first ? 0 : 640;
    if (kind === "roots") { if (!near) view.fit(wide.matches ? view.rootBox : [1010, 2560, 2062, 3480], ms); }
    else if (kind === "root") { if (!near) view.fit(view.rootBounds(state.n), ms, wide.matches ? 0.9 : 0.7); }
    else if (kind === "person" || kind === "girl") {
      const who = girl || p, path = girl ? [girl, ...F.line(p)] : F.line(p), all = girl ? [] : below(p), dad = path[1];
      /* من كبّر الشجرة ثم ضغط على ورقة لا ذرية لصاحبها تبقى الشجرة في مكانها */
      if (near && !all.length) reveal(who);
      /* الجد يملأ غصنه الشاشة حتى يُتبع إلى آخر ابن، وغيره يظهر خط نسبه كاملًا */
      else if (wide.matches) view.fit(all.length && p.sons.some((q) => q.sons.length) ? box([p, ...all], p.id) : box([...path, ...all]), ms, 1.1);
      /* في الجوال نصف الشاشة للبطاقة: تظهر ذريته كلها في النصف الآخر وهو تحتها، ومن لا ذرية له يظهر بين أبيه وإخوته */
      else if (all.length) view.fit(view.aside(box([p, ...all], p.id), kids(p).map((q) => q.id), 0.9), ms, 0.9);
      else view.fit(box([who, dad, ...kids(dad)], dad.id), ms, 0.7);
    } else if (kind === "stats" && p !== F.founder) view.fit(box([p, ...below(p)]), ms, 1.1);
    else if (kind === "pair") {
      const m = F.relation(p, other);
      view.fit(box([...m.la, ...m.lb].filter((q) => q !== m.common || m.straight)), ms, 1.1);
    } else if (crowd().length) view.fit(of ? box([of, ...F.below(of)]) : view.crownBox, ms, 1.1);
    else if (!near || kind !== "home") view.home(first ? 0 : 560, first);
    if (!first && body && !near) { const h = card.querySelector("h2"); if (h) h.focus({ preventScroll: true }); }
  }

  /* يحرّك الشجرة فقط إذا كانت الورقة خلف البطاقة أو خارج الشاشة */
  function reveal(p) {
    const it = view.items.get(p.id), i = view.inset(), [x, y] = view.toScreen(it.x, it.y), m = 60;
    if (x > i.left + m && x < view.w - i.right - m && y > i.top + m && y < view.h - i.bottom - m) return;
    const z = view.cam.z, sx = i.left + (view.w - i.left - i.right) / 2, sy = i.top + (view.h - i.top - i.bottom) / 2;
    view.go({ x: it.x - (sx - view.w / 2) / z, y: it.y - (sy - view.h / 2) / z, z }, 300);
  }

  function onHover(id, at) {
    const [dad, n] = typeof id === "string" ? id.slice(1).split("-") : [], p = id && F.get(dad || id);
    tip.hidden = !p;
    if (!p) return;
    const mine = me.get();
    tip.textContent = dad ? her(girls([p])[n], 2) : F.names(p, 3) + (mine && mine !== p ? " · " + F.relation(mine, p, true).text : "");
    const w = tip.offsetWidth, x = Math.max(8, Math.min(view.w - w - 8, at[0] - w / 2));
    tip.style.left = x + "px"; tip.style.top = (at[1] > 60 ? at[1] - 48 : at[1] + 24) + "px";
  }

  /* ---------- الأزرار ---------- */
  $("z-in").addEventListener("click", () => view.zoomBy(1.5, undefined, undefined, 200));
  $("z-out").addEventListener("click", () => view.zoomBy(1 / 1.5, undefined, undefined, 200));
  /* حلقة التركيز حول الشجرة لمن وصلها بلوحة المفاتيح، لا لمن ضغطها ثم لمس مفتاحًا */
  canvas.addEventListener("pointerdown", () => canvas.classList.add("is-pressed")); canvas.addEventListener("blur", () => canvas.classList.remove("is-pressed"));
  all.addEventListener("click", () => { view.home(560); $("z-in").focus({ preventScroll: true }); });
  if (!matchMedia("(pointer:coarse)").matches) hint.replaceChildren("كبّر الشجرة بعجلة الفأرة", el("br"), "واضغط على أي اسم ليضيء نسبه وذريته");
  for (const e of ["pointerdown", "wheel", "keydown"]) canvas.addEventListener(e, touched, { once: true, passive: true });

  /* البحث: خانته تُفتح من زرها وتُغلق بالاختيار أو بلمس الشجرة */
  const seeking = () => work.classList.contains("is-finding");
  function finding(yes) {
    if (yes === seeking()) return;
    if (yes) shut();
    work.classList.toggle("is-finding", yes); find.setAttribute("aria-expanded", yes);
    if (yes) $("q").focus({ preventScroll: true }); else $("q").value = "";
  }
  find.addEventListener("click", () => finding(!seeking()));
  $("seek-x").addEventListener("click", () => { finding(false); find.focus({ preventScroll: true }); });
  canvas.addEventListener("pointerdown", () => { awaited = false; finding(false); }, { passive: true });

  /* الإحصائيات: مربعها يفتحها ويغلقها */
  const figures = $("stats");
  figures.addEventListener("click", () => { choosing = null; if (state.kind === "stats") go(""); else count(); });

  /* ملء الشاشة: يختفي رأس الصفحة، والزر نفسه في مكانه يعيده. ما يسمح به المتصفح من إخفاء أشرطته يُطلب أيضًا، والآيفون لا يسمح به */
  const full = $("full"), page = document.documentElement;
  let filled = false;
  function fill(yes) {
    if (yes === filled) return;
    filled = yes; view.hw = 0; /* تغيّر ارتفاع الشجرة فيُختار لبيت الطين مكان جديد */
    document.body.classList.toggle("is-full", yes);
    full.setAttribute("aria-pressed", yes); full.setAttribute("aria-label", yes ? "إظهار رأس الصفحة" : "ملء الشاشة بالشجرة");
    if (yes && page.requestFullscreen) page.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    if (!yes && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  full.addEventListener("click", () => { fill(!filled); });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) fill(false); });

  /* الحفظ: كل صيغة تُجهَّز عند طلبها */
  const save = $("save"), saves = $("save-list"), saveSaid = $("save-said");
  let saving = false;
  function shut() { $("save-list").hidden = true; $("save").setAttribute("aria-expanded", "false"); }
  const saying = (text) => { saveSaid.textContent = text; saveSaid.hidden = !text; };
  function caption() {
    const { kind, p, of, girl } = state, h = card.querySelector("h2");
    if (kind === "girl") return { title: her(girl, 1), sub: p.gen > 1 ? "بن " + F.names(F.father(p)) : "" };
    if (kind === "person") return { title: F.names(p, 2), sub: p.gen > 2 ? "بن " + F.names(F.line(p)[2]) : "" };
    if (["home", "roots", "root"].includes(kind) || !h) return { title: "شجرة أسرة الفوزان", sub: "أهل روضة سدير" };
    return { title: h.textContent, sub: of ? "في " + title(of) : "أسرة الفوزان" };
  }
  const FORMATS = {
    phone: async () => [await window.FzShare.make(view, caption()), caption().title + ".png"],
    panel: async () => [await window.FzPoster.picture(view), "شجرة أسرة الفوزان كاملة.jpg"],
    pdf: async () => [await window.FzPoster.make(view), "شجرة أسرة الفوزان.pdf"],
  };
  save.addEventListener("click", () => { finding(false); if (!saving) saying(""); saves.hidden = !saves.hidden; save.setAttribute("aria-expanded", !saves.hidden); });
  saves.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-save]"); if (!b || saving) return;
    saving = true; saves.setAttribute("aria-busy", "true"); saying("جارٍ التجهيز");
    try { const done = await window.FzShare.give(...(await FORMATS[b.dataset.save]())); if (done === "saved") saying("حُفظ في جهازك"); else shut(); } catch (err) { saying("تعذّر الحفظ. حاول مرة أخرى"); }
    saving = false; saves.removeAttribute("aria-busy");
  });
  document.addEventListener("pointerdown", (e) => { if (!saves.hidden && !e.target.closest("#save,#save-list")) shut(); });

  /* ---------- اسم الزائر ---------- */
  /* تخفت الشجرة كلها وتُفتح النافذة فوقها، فإذا اختار اسمه أضاء مكانه منها */
  const DARK = { path: new Set(), below: new Set(), tags: [], focus: [] };
  function ask() {
    if (gate.open) return;
    shut(); finding(false); work.classList.add("is-asking"); light(DARK);
    window.FzGate.ask(gate, (p) => { work.classList.remove("is-asking"); if (p && state.kind === "home") go("#p=" + p.id); else render(); });
  }
  /* لست أنا */
  function again() { me.forget(); if (location.hash) { addEventListener("hashchange", ask, { once: true }); location.hash = ""; } else { render(); ask(); } }
  /* رابط «مكاني في الشجرة» */
  function mine() {
    if (location.hash !== "#me") return false;
    const p = me.get(); history.replaceState(history.state, "", p ? "#p=" + p.id : location.pathname + location.search);
    render(true); if (!p) ask(); return true;
  }

  addEventListener("hashchange", (e) => { choosing = null; if (!mine()) render(e.arrived); }); /* arrived: جاء من صفحة أخرى في التطبيق فيجد ما طلبه أمامه، كما يجده حين تُفتح الشجرة به */
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || document.querySelector("dialog[open]")) return; /* النافذة المفتوحة تُغلق وحدها */
    if (!saves.hidden) { shut(); save.focus(); }
    else if (seeking()) { finding(false); find.focus({ preventScroll: true }); }
    else if (e.target.id !== "q" && (choosing || state.kind !== "home")) { choosing = null; go(""); }
    else fill(false);
  });
  wide.addEventListener("change", () => { if (!gate.open) render(true); });
  finder({ input: $("q"), list: $("q-list"), onPick: pick, everybody: true });

  if (!mine()) {
    render(true);
    /* يُسأل عن اسمه مرة واحدة إذا فتح الشجرة نفسها، بعد أن يراها. ومن فتح رابط اسم أو إحصائية يصل إليها بلا سؤال، ومن بدأ يتصفح لا يُقاطع */
    if (state.kind === "home" && window.FzGate.fresh()) view.board.ready.then(() => setTimeout(() => { if (state.kind === "home" && !choosing && whole && !seeking() && saves.hidden) ask(); }, 900));
  }
  document.addEventListener("fz-known", (e) => { if (state.kind === "home") go("#p=" + e.detail.id); else render(); }); /* قبلت اللجنة اسمه الآن (js/heard.js) */
  window.fzTree = { view }; /* للتجربة من وحدة التحكم */
})();
