/* نوعا الموقع: ما يراه الجميع وما يبقى للأسرة. جدول واحد فيه كل خانة تكتبها اللجنة، ودالة واحدة تقصّ به نسخة كل قارئ. يعمل في الخادم وفي لوحة التحكم ولا يعرف شيئًا عن الصفحة.
     FzKinds.cut(kind, key, doc, today, shows)   قسم واحد كما يراه القارئ، أو undefined إذا لم يكن له منه شيء. kind: all الجميع و family الأسرة و staff اللجنة، وما ليس منها فهو من الجميع.
                                          و key اسم القسم في data/live.js، و people لأسطر data/people.js. و today اليوم في الرياض. و shows ما اختاره المالك من SHOWS. وبعدها true لمن أراد النسخة قبل أن يمر عليها net()
     FzKinds.read(docs, kind, today, shows)      الأقسام كلها كما تُكتب في data/live.js. ومعها للجميع shut: صفحات ما أبقاه المالك للأسرة، إن كان منها شيء
     FzKinds.SHOWS، و may(shows, مفتاح) هل يراه الجميع، و shut(shows) الصفحات التي لا تُفتح لهم
   ما ليس له سطر في الجدول للأسرة، فلا يخرج ما يُضاف غدًا قبل أن يُكتب له سطر (server/tests/kinds.mjs).
   وما قُصّ ووراءه شيء يُترك مكانه door، وقيمته أي باب يُرسم هناك (js/door.js): place المكان، و film الفيديو، و details تفاصيل العيد، و rest بقية القائمة أو القسم كله، و plain بلا تسمية ما وراءه */
(function (root) {
  "use strict";
  /* من يرى الخانة: الجميع، أو الجميع إذا فتحت اللجنة هذا الخبر (who: "all")، أو الأسرة، أو اللجنة وحدها */
  const ALL = "all", ITS = "item", FAM = "family", NOT = "staff";

  /* ما يختار المالك من لوحة التحكم هل يراه الجميع أو يبقى للأسرة (admin/members.js). in عنوان قسمه هناك، و t اسمه، و on من يراه قبل أن يختار، و page صفحته، و of ما لا يظهر هذا إلا معه.
     وفي الجدول "?مفتاحه" مكان من يرى الخانة. وما لا مفتاح له هنا يبقى للأسرة دائمًا */
  const SHOWS = {
    tree: { in: "شجرتنا", t: "الشجرة والأسماء", on: true, page: "tree.html" }, hers: { t: "أسماء البنات", of: "tree" }, about: { t: "نبذة كل رجل", of: "tree" },
    circle: { in: "الدايرة", t: "المضيفون والمواعيد", on: true, page: "circle.html" }, spot: { t: "مكان الدايرة وساعتها", of: "circle" },
    news: { in: "أخبارنا", t: "الأخبار المختارة للجميع", on: true, page: "news.html" }, rites: { t: "أماكن المناسبات والعزاء", of: "news" },
    eid: { in: "عيدنا", t: "الأعياد ومواعيدها", on: true, page: "eid.html" }, film: { t: "فيديو العيد وصوره", of: "eid" }, hall: { t: "مكان العيد وتفاصيل القادم", of: "eid" },
    history: { in: "بقية الصفحات", t: "تاريخنا", on: true, page: "history.html" }, homeland: { t: "ديرتنا", on: true, page: "homeland.html" }, aunts: { t: "عمّاتنا", on: true, page: "aunts.html" },
  };
  const may = (shows, k) => { const s = SHOWS[k]; return (!s.of || may(shows, s.of)) && (shows && typeof shows[k] === "boolean" ? shows[k] : !!s.on); };
  const shut = (shows) => Object.keys(SHOWS).filter((k) => SHOWS[k].page && !may(shows, k)).map((k) => SHOWS[k].page);

  /* ما يُرى من كل بطاقة خبر إذا فُتحت. ونوع ليس هنا لا يُفتح، وخانة ليست في سطر نوعها تبقى للأسرة.
     فلا يخرج اسم الأسرة الأخرى ولا اسم مولودة، ولا نص ولا صورة إلا مع الخبر العام والنجاح: مع الزواج بطاقته المطبوعة وفيها القاعة، ومع المولود صورته، ومع الوفاة بيت العزاء */
  const CARD = {
    son: "dua pre host day", daughter: "dua pre host day", event: "dua pre host what day", boy: "dua pre host name", girl: "dua pre host", twins: "dua pre host",
    graduate: "dua pre host won text img wh", promote: "dua pre host won text img wh", honor: "dua pre host won text img wh", death: "dua pre host day when place pray", plain: "title text img wh",
  };
  /* وما معها إذا فتح المالك أماكن المناسبات والعزاء */
  const invite = "time place area map moved", RITES = { son: invite, daughter: invite, event: invite, death: "home hours map moved" };
  const on = (v, n, key, c) => (CARD[n.tpl].split(" ").includes(key) || (c.may("rites") && (RITES[n.tpl] || "").split(" ").includes(key)) ? ITS : FAM);
  /* ما لا يُفتح ولو اختارته اللجنة: دعوة كُتبت بغير كلام القالب، ففيها اسم الأسرة الأخرى وبدونه يكتب القالب غيرها. وما في عنوانه رقم أو رابط أو مكان، فلا يبقى له عنوان */
  const itsOwn = (n) => !!(n.invite || (n.f && (n.f.lead || n.f.body)));
  const headed = (n, c) => !!net(n.tpl === "plain" ? n.title : (n.f || {})[n.tpl === "event" ? "what" : "host"], n, c);

  const as = (rule) => ({ $as: rule }), written = (x) => !!(x.text || "").trim(), place = (x) => (x.place || x.map || x.farm ? "place" : ""), where = (x, c) => (c.may("spot") ? "" : place(x));
  const later = (d, n) => { const t = Date.parse(d); return t ? new Date(t + n * 864e5).toISOString().slice(0, 10) : ""; };
  /* الباب ما دام ينفع: إلى مساء المناسبة، وأيام العزاء الثلاثة */
  function behind(n, { today, may }) {
    const f = n.f || {}, d = f.day || n.date; if (may("rites")) return "";
    if (/^(son|daughter|event)$/.test(n.tpl)) return d >= today && (f.place || f.area || f.map) ? "place" : "";
    return n.tpl === "death" && later(d, 2) >= today && (f.home || f.hours || f.map) ? "plain" : "";
  }
  /* العيد القادم يُكتب كلامه قبل موعده وفيه القاعة والوقت، فلا يُفتح حتى تختار اللجنة أنه أُقيم */
  const held = (v, e) => (e.soon ? "?hall" : ALL);
  function feast(e, { may }) {
    const hall = may("hall"), film = may("film"); if (!hall && e.soon && (e.when || e.text || (e.program || []).length)) return "details";
    return !film && e.video && e.video.url ? "film" : (!hall && place(e)) || (!film && (e.links || []).length ? "plain" : "");
  }
  const chapter = { $: (x) => (written(x) ? ITS : FAM), who: NOT, id: as(ITS), title: ITS, hint: FAM, text: ITS, day: ITS };

  /* $ هل يُرى هذا العنصر أصلًا، و $door أي باب مكانه إن لم يفتحه المالك، و "*" كل مفتاح (الأشهر). وكل كلام يخرج يمر على net()، إلا ما هو رقم عنصر أو اسم ملف أو كلمة من قائمة: as() */
  const TABLE = {
    circle: {
      day: ALL, start: { month: ALL, host: as(ALL) }, by: NOT, farmDay: "?spot", time: "?spot", remind: NOT,
      hosts: [{ $door: where, id: as(ALL), name: ALL, p: ALL, find: ALL, late: ALL, day: ALL, farm: "?spot", place: "?spot", map: as("?spot"), ask: NOT }], /* day يوم دايرته إذا خالف المعتاد، تكتبه eve() */
      skips: [{ month: ALL, why: FAM }],
      meets: { "*": { $door: where, date: ALL, time: "?spot", place: "?spot", map: as("?spot"), away: "?spot", note: "?spot", ok: "?spot" } }, /* ok يحتاج إليه تقويم الجوال */
    },
    news: { items: [{
      $: (n, c) => (Object.hasOwn(CARD, n.tpl) && !itsOwn(n) && headed(n, c) ? ITS : FAM), $door: behind, who: NOT, off: NOT, invite: FAM, moved: as(on), id: as(ITS), date: ITS, kind: as(ITS), tpl: as(ITS), pin: ITS, title: on, text: on, img: as(on), wh: on,
      f: { dua: on, pre: on, host: on, won: on, what: on, day: on, name: on, when: on, place: on, pray: as(on), guest: FAM, lead: FAM, body: FAM, time: on, area: on, map: as(on), home: on, hours: on },
    }] },
    eids: { about: ALL, items: [{
      $: ALL, $door: feast, off: NOT, id: as(ALL), year: ALL, title: ALL, soon: ALL, when: held, text: held, program: held, place: "?hall", map: as("?hall"), links: (v, e, k, c) => (c.may("film") ? [{ t: ALL, u: as(ALL) }] : FAM),
      video: { url: as("?film"), title: "?film", poster: as((v) => (/^img\//.test(v) ? ALL : "?film")) }, /* صورة الموقع نفسه رآها من بناه، وما رفعته اللجنة لا يُعرف من فيه */
    }] },
    history: { items: [chapter] }, aunts: { items: [chapter] }, films: { $: "?film", "*": as(ALL) }, /* أي فيديو في درايف له نسخة في الموقع */
  };
  const MAN = { girls: "?hers", daughters: "?hers", about: "?about", note: FAM, guess: FAM, who: NOT };

  /* تحت كل كلام يخرج: سطر فيه رابط أو بريد، أو تسعة أرقام فأكثر (جوال وهاتف وحساب وآيبان وهوية)، يبقى للأسرة مهما اختارت اللجنة. والتاريخ ليس رقمًا.
     ومعه السطر الذي فيه أول كلام المكان المكتوب في خانته، ما لم يفتح المالك الأماكن */
  const MARKS = /[\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g; /* تأتي مع رقم نُسخ من تطبيق آخر ولا تُرى */
  const WEB = /https?:\/\/|www\.|@[\w-]+\.|(?:[a-z0-9-]+\.)+[a-z]{2,}\//i, LONG = /\d(?:[\s.()\u2010-\u2015-]{0,2}\d){8}/;
  const DATE = /(^|\D)(?:\d{4}([-./])\d{1,2}\2\d{1,2}|\d{1,2}([-./])\d{1,2}\3\d{4})(?!\d)/g;
  const digits = (t) => t.replace(MARKS, "").replace(/[٠-٩۰-۹]/g, (d) => d.charCodeAt(0) & 15);
  const even = (t) => digits(t).replace(/[\u064b-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  function net(v, x, c) {
    if (typeof v !== "string" && !Array.isArray(v)) return v;
    const f = (x && x.f) || {}, spots = !x || c.may(x.tpl ? "rites" : "hall") ? [] : [x.place, f.home, x.tpl !== "death" && f.place].filter(Boolean).map((s) => even(s).trim().split(/\s+/).slice(0, 2).join(" ")).filter((s) => s.length > 5);
    const fine = (line) => { const t = digits(String(line)), w = even(t); return !WEB.test(t) && !LONG.test(t.replace(DATE, "$1 ")) && !spots.some((s) => w.includes(s)); };
    return Array.isArray(v) ? v.filter(fine) : v.split("\n").filter(fine).join("\n").trim();
  }

  /* ---------- القصّ ---------- */
  const none = (v) => v === undefined || v === null || v === "" || v === false || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length);
  const leaf = (v) => v === null || typeof v !== "object" || (Array.isArray(v) && v.every((x) => typeof x === "string"));
  const asked = (rule, c) => (typeof rule === "string" && rule[0] === "?" ? (c.may(rule.slice(1)) ? ALL : FAM) : rule);
  /* نسخة الجميع: لا يبقى إلا ما أذن له الجدول. c فيها اليوم وما فتحه المالك، و item العنصر الذي فيه القيمة، و open هل فتحته اللجنة */
  function stranger(v, rule, c, item, open, key) {
    const same = !!(rule && rule.$as); if (same) rule = rule.$as;
    if (typeof rule === "function") rule = rule(v, item, key, c); rule = asked(rule, c);
    if (typeof rule === "string") return leaf(v) && (rule === ALL || (rule === ITS && open)) ? (same || c.whole ? v : net(v, item, c)) : undefined;
    if (!rule || v === null || typeof v !== "object" || Array.isArray(v) !== Array.isArray(rule)) return undefined;
    if (Array.isArray(rule)) return v.map((x) => stranger(x, rule[0], c, item, open)).filter((x) => x !== undefined);
    const { $, $door, ...keys } = rule, out = {};
    if ($) { item = v; open = v.who === ALL; const r = asked(typeof $ === "function" ? $(v, c) : $, c); if (!(r === ALL || (r === ITS && open))) return undefined; }
    for (const [k, r] of Object.entries(keys)) for (const n of k === "*" ? Object.keys(v) : Object.hasOwn(v, k) ? [k] : []) { const x = stranger(v[n], r, c, item, open, n); if (!none(x)) out[n] = x; }
    const door = $door ? $door(v, c) : ""; if (door) out.door = door;
    return out;
  }
  /* نسخة الأسرة: كل شيء إلا ما تحتاج إليه اللجنة وحدها */
  function relative(v, rule) {
    if (!rule || typeof rule !== "object" || rule.$as || v === null || typeof v !== "object") return rule === NOT ? undefined : v;
    if (Array.isArray(rule)) return v.map((x) => relative(x, rule[0]));
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, relative(x, Object.hasOwn(rule, k) ? rule[k] : rule["*"])]).filter(([, x]) => x !== undefined));
  }
  /* سطر الرجل: رقمه ورقم أبيه واسمه وما كُتب عنه. ومن لا يريد أن يقرأ الناس اسمه (who: "family") يبقى في مكانه بلا اسم ولا شيء معه، لأن أبناءه معلّقون به. وكذلك كلهم إن أبقى المالك الشجرة للأسرة */
  function man([id, f, name, x], kind, c) {
    const inside = kind === NOT || kind === FAM; if (!inside && (!c.may("tree") || (x && x.who === FAM))) return [id, f, "…"];
    const more = !x || kind === NOT ? x : inside ? relative(x, MAN) : stranger(x, MAN, c);
    return [id, f, name, ...(none(more) ? [] : [more])];
  }
  /* من دايرته في المزرعة يخرج يومها ولا يُقال لماذا هو غير المعتاد */
  const eve = (c) => Object.assign({}, c, { hosts: c.hosts.map((h) => (h.farm ? Object.assign({}, h, { day: c.farmDay === undefined ? 5 : c.farmDay }) : h)) });
  /* ما أخفته اللجنة وما لم يأت يومه لا يخرج لأحد من هنا */
  const SHOWN = { news: (x, today) => !x.off && !(x.date > today), eids: (x) => !x.off }, LISTS = { news: () => true, aunts: written, history: written };
  /* القسم كله للأسرة: بابه وحده. وصفحته لا تُفتح لغيرها (server/src/pages.js) */
  const PART = { circle: "circle", news: "news", eids: "eid", history: "history", aunts: "aunts" };

  function cut(kind, key, doc, today, shows, whole) {
    const c = { today, whole, may: (k) => may(shows, k) };
    if (key === "people") return doc.map((r) => man(r, kind, c));
    const d = SHOWN[key] ? Object.assign({}, doc, { items: doc.items.filter((x) => SHOWN[key](x, today)) }) : doc;
    if (kind === NOT) return d;
    if (kind === FAM) return relative(d, TABLE[key]);
    if (PART[key] && !c.may(PART[key])) return { [key === "circle" ? "hosts" : "items"]: [], door: "rest" };
    const out = stranger(key === "circle" ? eve(d) : d, TABLE[key], c);
    if (LISTS[key] && d.items.filter(LISTS[key]).length > (out.items || []).length) out.door = "rest";
    return out;
  }
  function read(docs, kind, today, shows) {
    const out = { server: true, kind }, closed = kind === NOT || kind === FAM ? [] : shut(shows); if (closed.length) out.shut = closed;
    for (const key of Object.keys(docs)) if (key !== "people") { const v = cut(kind, key, docs[key], today, shows); if (v !== undefined) out[key] = v; } /* والأسماء في ملفها */
    return out;
  }

  root.FzKinds = { TABLE, MAN, CARD, SHOWS, may, shut, cut, read };
})(typeof window === "undefined" ? globalThis : window);
