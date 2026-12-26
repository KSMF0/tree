/* أخبار الأسرة. لكل نوع قالب يعرف كلامه، ومن القالب تُرسم بطاقة الخبر القصيرة والخبر كاملًا. الرئيسية وصفحة الأخبار ولوحة التحكم ترسم كلها من هنا.
   FzNewsCard(مكان, عدد)     للرئيسية، ويرجع false حين لا خبر، و"door" حين تكون كلها للأسرة
   FzNews: { TPL, modern, start, title, letter, changes, notice, cards(قائمة, o), card(خبر, o), full(خبر, o), order }
   o.holes = { مفتاح: { t: "اسم المعرس", opt: true } } لوحة التحكم وحدها: الخانة الفارغة تظهر بمكانها وحجمها. وكل خانة لها data-f بمفتاحها.
   ومع o.plain تُرسم كما يراها الزائر بلا خانات فارغة، ومع o.all كما يراها من لم يدخل */
(function () {
  "use strict";
  const { el, icon, live, family, door, rich, bare, toCalendar } = window.FzUI, D = window.FzDates;
  const PAGE = 20, isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(Date.parse(d));

  /* ---------- القوالب ---------- */
  /* الضمير على من في أول الكلام: ابن العم ← ه، ابنة العم ← ها، ابنا العم ← هما، أبناء العم ← هم */
  const own = (p) => (/^أبناء/.test(p) ? "هم" : /^ابنا /.test(p) ? "هما" : /^(ابنة|العمة|والدة|حرم)/.test(p) ? "ها" : "ه"), several = (p) => own(p)[1] === "م", to = (p) => (/^ال/.test(p) ? "لل" + p.slice(2) : "ل" + p);
  const after = (p) => p.replace(/^ابنا /, "ابني "); /* بعد «من» و«زواج» */
  const wed = (x) => "بارك الله ل" + x + " وبارك علي" + x + " وجمع بين" + x + " في خير", B = (k, small) => ({ k, small }), PRE = (show) => ({ k: "pre", show });
  /* rows: السطر الصغير قائمة، والاسم الكبير B(خانته). invite: دعوة لها يوم ومكان */
  const TPL = {
    son: { kind: "زواج", name: "ابن من الأسرة", invite: true, dua: (f) => wed(several(f.pre) ? "هم" : "هما"), title: (f) => "زواج " + after(f.pre) + " " + f.host, /* زواج أكثر من واحد معًا بلا اسم الطرف الثاني */
      rows: (f, all) => [["يتشرف ", PRE()], B("host"), ["بدعوتكم لحضور حفل زواج" + own(f.pre) + (!several(f.pre) && (f.guest || all) ? " على كريمة" : "")], several(f.pre) ? null : B("guest")] },
    daughter: { kind: "زواج", name: "بنت من الأسرة", invite: true, dua: () => wed("هما"), title: (f) => "زواج كريمة " + f.pre.replace(/^(أبناء|ابنا) /, "") + " " + f.host,
      rows: (f) => [["يتشرف ", PRE()], B("host"), ["بدعوتكم لحضور حفل زواج " + (several(f.pre) ? "شقيقت" + own(f.pre) : "كريمته") + " على الشاب"], B("guest")] },
    boy: { kind: "مولود", name: "ولد", dua: () => "أنبته الله نباتًا حسنًا وجعله قرة عين لوالديه", title: (f) => "مولود جديد " + to(f.pre) + " " + f.host,
      rows: (f, all) => [["رُزق ", PRE()], B("host"), [f.name || all ? "بمولود أسماه" : "بمولود"], B("name")] },
    girl: { kind: "مولود", name: "بنت", dua: () => "أنبتها الله نباتًا حسنًا وجعلها قرة عين لوالديها", title: (f) => "مولودة جديدة " + to(f.pre) + " " + f.host,
      rows: (f, all) => [["رُزق ", PRE()], B("host"), [f.name || all ? "بمولودة أسماها" : "بمولودة"], B("name")] },
    twins: { kind: "مولود", name: "توأم", dua: () => "أنبتهما الله نباتًا حسنًا وجعلهما قرة عين لوالديهما", title: (f) => "توأم جديد " + to(f.pre) + " " + f.host,
      rows: (f, all) => [["رُزق ", PRE()], B("host"), [f.name || all ? "بتوأم أسماهما" : "بتوأم"], B("name")] },
    graduate: { kind: "نجاح", name: "تخرّج", deed: ["تخرّج", " وحصول", " على"] },
    promote: { kind: "نجاح", name: "ترقية", deed: ["ترقيت", "", " إلى"] },
    honor: { kind: "نجاح", name: "تكريم", deed: ["تكريم", " ونيل", ""] },
    event: { kind: "مناسبة", invite: true, dua: () => "", title: (f) => f.what,
      rows: (f, all) => [["يسرّنا دعوتكم لحضور"], B("what"), f.host || all ? ["بدعوة من ", PRE(after(f.pre))] : null, B("host")] },
    death: { kind: "وفاة", calm: true, dua: (f) => { const x = own(f.pre); return "رحم" + x + " الله وغفر ل" + x + " وأسكن" + x + " فسيح جناته"; }, title: (f) => "وفاة " + f.pre + " " + f.host + " رحم" + own(f.pre) + " الله",
      rows: (f) => [[(own(f.pre) === "ها" ? "انتقلت" : "انتقل") + " إلى رحمة الله تعالى ", PRE()], B("host")] },
    plain: { kind: "عام", dua: () => "" },
  };
  for (const k of ["graduate", "promote", "honor"]) {
    const t = TPL[k], [deed, got, by] = t.deed;
    t.dua = (f) => { const x = own(f.pre); return "وفق" + x + " الله وزاد" + x + " من فضله"; };
    t.title = (f) => t.name + " " + f.pre + " " + f.host;
    t.rows = (f, all) => { const x = own(f.pre); return [["نبارك ", PRE(to(f.pre))], B("host"), [deed + x + (f.won || all ? (got ? got + x : "") + by : "")], B("won")]; };
  }
  /* خبر جديد من هذا القالب، وما كُتب من قبل يبقى منه ما يصلح له */
  function start(tpl, was) {
    const t = TPL[tpl], old = was && was.tpl && TPL[was.tpl], f = Object.assign({}, was && was.f);
    if (old && f.dua === old.dua(Object.assign({ pre: "" }, f))) delete f.dua; /* الدعاء المقترح يتغير مع النوع، وما كُتب باليد يبقى */
    delete f.lead; delete f.body;
    if (!f.pre || (t.kind === "زواج" && own(f.pre) === "ها") || (!t.invite && several(f.pre)) || (t.kind === "مولود" && own(f.pre) === "ها") || (!t.calm && /^(والدة|حرم)/.test(f.pre))) f.pre = t.calm ? "العم" : "ابن العم";
    if (f.dua === undefined) f.dua = t.dua(f);
    return Object.assign({ date: D.today(), title: "", text: "", img: null, off: false, pin: null }, was, { tpl, kind: t.kind, f });
  }
  /* الأخبار التي حُفظت قبل القوالب: الدعوة إلى قالبها، وغيرها عنوان ونص. ولا تتغير منها كلمة: ما اختلف من كلامها عن القالب يبقى في lead و body */
  function modern(n) {
    if (n.tpl) return n.f ? n : Object.assign({}, n, { f: {} });
    const { invite: v, ...x } = n;
    if (!v) return Object.assign(x, { tpl: "plain", f: {} });
    const wed = n.kind === "زواج", tpl = !wed ? "event" : /كريمت|شقيقت/.test(v.body || "") ? "daughter" : "son", f = { dua: "", pre: "", host: "", guest: "", day: "", time: "", place: "", area: "", map: "" };
    for (const k in f) if (v[k]) f[k] = v[k];
    f.pre = (/^يتشرف (.+)$/.exec(v.lead || "") || [])[1] || "";
    if (!wed || !f.pre || TPL[tpl].rows(f).map((r) => r && !r.k && r.map((p) => (p.k ? f.pre : p)).join(""))[2] !== v.body) { f.lead = v.lead || ""; f.body = v.body || ""; f.pre = f.pre || "ابن العم"; }
    return Object.assign(x, { tpl, f, kind: tpl === "event" ? "مناسبة" : n.kind });
  }
  /* عنوان القوائم والإشعار والواتساب يكتبه القالب، وبلا «الفوزان» لأنه موقعهم */
  const title = (n) => { const { f, tpl } = n; return (tpl === "plain" || f.lead || f.body ? n.title || bare(f.what || f.host || "") : TPL[tpl].title(Object.assign({ pre: "", host: "", what: "" }, f))).replace(/ الفوزان(?=(\]\])?( رحمها? الله)?$)/, "").replace(/\s+/g, " ").trim(); };
  const lines = (f, tpl, all) => (f.lead || f.body ? [B("lead", 1), B("host"), B("body", 1), B("guest")] : TPL[tpl].rows(f, all)).filter(Boolean);

  /* ---------- الترتيب ---------- */
  const asks = (n) => TPL[n.tpl].invite && isDay(n.f.day), over = (n) => asks(n) && Date.now() >= D.moment(n.f.day, "23:59");
  const pinned = (n) => !!n.pin && n.pin >= D.today(), visible = (n) => !n.off && isDay(n.date) && n.date <= D.today();
  /* المثبّت خبر واحد: أحدث ما ثُبّت مما ظهر. فمن ثُبّت قبل أن يظهر لا يزيح غيره حتى يأتي يومه */
  const lead = (items) => items.reduce((a, n) => (pinned(n) && visible(n) && !(a && a.date > n.date) ? n : a), null);
  /* خبر الوفاة أول الأخبار يوم الصلاة ويومين بعده وهي أيام العزاء، ثم المثبّت */
  const mourned = (n) => { const d = isDay(n.f.day) ? n.f.day : n.date; return n.tpl === "death" && isDay(d) && D.add(d, 2) >= D.today(); }, prayed = (n) => isDay(n.f.day) && n.f.day < D.today(), rank = (n) => (mourned(n) ? 2 : pinned(n) ? 1 : 0);
  /* يوم الخبر يوم نشره، والدعوة بعد أن ينقضي مساؤها خبر عن ذلك المساء */
  /* والدعوة تُكتب عنوانًا لا بكلامها إذا انقضى مساؤها، ولمن لم يدخل من أول يوم: لا يُدعى إلى ما لا يُقال له أين هو. وإن فتح المالك الأماكن (js/kinds.js) رأى معها المكان وزره. إلا وهي تُعدّل */
  const past = (n, o) => !open(o) && over(n), named = (n, o) => past(n, o) || (!open(o) && !!TPL[n.tpl].invite && (!family || !!o.all));
  /* ما غيّرته اللجنة بعد النشر يُكتب فوق الجديد حتى ينقضي، فينتبه من وصله الأول (moved). ومكانه محفوظ في لوحة التحكم فيظهر مع الكتابة */
  const MOVED = { day: "تغيّر الموعد", place: "تغيّر المكان", home: "تغيّر المكان" }, shifted = (n, k) => (n.moved || []).includes(k) && (TPL[n.tpl].invite ? !over(n) : mourned(n));
  const moved = (n, o, k) => { const on = shifted(n, k); return on || o.holes ? el("p", { class: "is-moved", "data-moved": o.holes ? k : null, hidden: !on }, MOVED[k]) : null; };
  /* وفي الواتساب والإشعار يُقال في سطر واحد */
  function changes(n) { n = modern(n); const [day, place, home] = ["day", "place", "home"].map((k) => shifted(n, k)), L = TPL[n.tpl].calm ? [day && place ? "موعد الصلاة ومكانها" : day ? "موعد الصلاة" : place && "مكان الصلاة", home && "مكان العزاء"] : [day && "الموعد", place && "المكان"]; return L.some(Boolean) ? "تغيّر " + L.filter(Boolean).join(" و") : ""; }
  /* والإشعار: الموعد في سطر والمكان في سطر، وما تغيّر يُقال قبله. والعزاء وحده إذا مضت الصلاة أو كان هو ما تغيّر */
  function notice(n) {
    n = modern(n);
    const { f } = n, calm = !!TPL[n.tpl].calm, on = (k) => shifted(n, k), of = (k, a, b) => (on(k) ? "تغيّر " + (calm ? a : b) + ": " : "");
    const sit = calm && f.home && [(on("home") ? "تغيّر مكان العزاء: " : "العزاء في ") + f.home, f.hours].filter(Boolean).join(" ");
    if (sit && (prayed(n) || (on("home") && !on("day") && !on("place")))) return sit;
    if (!isDay(f.day)) return "";
    return [(of("day", "موعد الصلاة", "الموعد") || (calm ? "الصلاة " : "")) + (calm ? "يوم " : part(f.time) || (n.tpl === "event" ? "يوم " : "مساء ")) + D.full(f.day) + (calm && f.when ? " " + f.when : ""), f.place && of("place", "مكان الصلاة", "المكان") + f.place, on("home") && sit].filter(Boolean).join("\n");
  }
  const dated = (n) => (over(n) && n.f.day > n.date ? n.f.day : n.date || "");
  /* الوفاة والمثبّت أولًا ثم الأحدث، والمتأخر كتابةً أولًا في اليوم الواحد. والمخفي وما لم يأت يومه لا يظهران (shown) */
  const order = (items) => items.map((n, i) => { const m = modern(n); return { n, i, day: dated(m), rank: rank(m) }; }).sort((a, b) => b.rank - a.rank || b.day.localeCompare(a.day) || b.i - a.i).map(({ n }) => n);
  const shown = () => { const L = ((live.news && live.news.items) || []).filter(visible), held = lead(L); return order(L.map((n) => modern(n.pin && n !== held ? Object.assign({}, n, { pin: null }) : n))); };

  /* ---------- قطع البطاقة ---------- */
  /* نص في سطر واحد بروابط أسمائه */
  const inline = (text) => rich(String(text || "").replace(/\s*\*{2,}\s*/g, " … ").replace(/\s+/g, " ")).flatMap((p) => [...p.childNodes]);
  /* أول النص إلى نحو n حرفًا دون أن تُقطع كلمة */
  function brief(text, n) {
    const t = bare(text).replace(/https?:\/\/\S+/g, "").replace(/\s*\*{2,}\s*/g, " … ").replace(/\s+/g, " ").trim();
    return t.length <= n ? t : t.slice(0, n + 1).replace(/\s+\S*$/, "").replace(/[،؛:.…\s]+$/, "") + " …";
  }
  /* خانة فيها ما كُتب، أو مكانها الفارغ في لوحة التحكم، أو لا شيء */
  const open = (o) => !!o.holes && !o.plain;
  function spot(o, k, tag, cls, value) {
    if (value && (!Array.isArray(value) || value.length)) return el(tag, { class: cls || null, "data-f": k }, value);
    const h = open(o) && o.holes[k];
    return h ? el(tag, { class: ((cls || "") + " is-empty").trim(), "data-f": k }, h.t, h.opt ? el("small", {}, " " + (h.opt === true ? "اختياري" : h.opt)) : null) : null;
  }
  const put = (o, f, k) => (o.small ? bare(f[k]) : inline(f[k]));
  function words(n, o) {
    const { f } = n;
    if (n.tpl === "plain" || named(n, o)) return [spot(o, "title", "b", "", o.small ? bare(n.tpl === "plain" ? n.title : title(n)) : inline(n.tpl === "plain" ? n.title : title(n)))];
    return lines(f, n.tpl, open(o)).map((r) => (r.k ? spot(o, r.k, r.small ? "span" : "b", "", put(o, f, r.k)) : el("span", {}, r.map((p) => (p.k ? spot(o, "pre", "span", "", p.show || f.pre) : p)))));
  }
  /* «مساء» مكتوبة مع اليوم فلا تُكرر مع الساعة */
  const hour = (t) => "الساعة " + D.clock(t).replace(/ (صباحًا|مساءً)$/, (x) => (+t.slice(0, 2) >= 12 && +t.slice(0, 2) < 17 ? x : ""));
  const part = (t) => { const h = +(t || "").slice(0, 2); return !t ? "" : h < 12 ? "صباح " : h < 17 ? "يوم " : "مساء "; };
  const thisYear = (d) => D.hijri(d).y === D.hijri(D.today()).y, short = (t) => t.replace(/ [٠-٩]+(هـ|م)$/, "");
  /* الخبر القريب يُعرف بكلمة، وما قبله بتاريخه */
  const near = (d, say) => (d === D.today() ? "اليوم" : d === D.add(D.today(), -1) ? "أمس" : say(d));
  function dayOf(o, k, d, pre) {
    const cut = (t) => (o.small && thisYear(d) ? short(t) : t);
    /* اليوم مع شهره. والشهر الطويل أصغر في البطاقة، وجمادى الأولى ينزل آخرها وذو القعدة لا تنقسم، وفي الخبر تنزل السنة وحدها */
    const say = isDay(d) ? cut(D.say(d)) : "", [, day, tied, rest] = (o.small ? /^(\S+ (?=ذو))?(\S+ \S+)(.*)$/ : /^()(.+)( \S+)$/).exec(say) || [];
    return spot(o, k, "p", "when", say && [el("span", {}, k === "date" ? near(d, D.day) : pre + D.day(d)), el("time", { class: o.small && say.length > 7 ? "is-long" : null, datetime: d }, day, el("span", {}, tied), rest), el("small", {}, cut(D.solar(d)))]);
  }
  const kindOf = (k) => (k === "عام" ? "خبر عام" : k);
  /* رابط المكان زر. k خانته: map للمناسبة وللعزاء، و pray للصلاة */
  const way = (o, f, k, text) => (/^https?:/.test(f[k] || "") ? el("a", { class: "fz-btn", "data-f": k, href: f[k], target: "_blank", rel: "noopener" }, text) : spot(o, k, "span", "fz-btn"));
  const button = (o, f) => (o.small ? "الموقع" : /^قاعة/.test(f.place || "") ? "موقع القاعة" : "الموقع");
  /* الجهة الغامقة: يوم المناسبة ومكانها، أو يوم الخبر */
  function facts(n, o) {
    const { f, tpl } = n, at = (k, tag, cls) => spot(o, k, tag, cls, put(o, f, k)), many = (cls, list) => (list.some(Boolean) ? el("div", { class: cls }, list) : null);
    if (TPL[tpl].invite) return [moved(n, o, "day"), dayOf(o, "day", f.day, part(f.time) || (tpl === "event" ? "يوم " : "مساء ")), spot(o, "time", "p", "hour", f.time && hour(f.time)), moved(n, o, "place"), many("spot-place", [at("place", "b"), o.small ? null : at("area", "span")])];
    /* الصلاة والعزاء كل منهما يظهر بما كُتب فيه ومعه موقعه. ومن لا عزاء له لا يُذكر العزاء في خبره. والبطاقة القصيرة للصلاة حتى ينقضي يومها ثم للعزاء */
    if (tpl === "death") {
      const has = (...keys) => open(o) || keys.some((k) => f[k]), link = (k, text) => (o.small ? null : way(o, f, k, text));
      const pray = has("day", "when", "place", "pray") && many("rite", [el("h3", {}, "الصلاة علي" + own(f.pre)), moved(n, o, "day"), dayOf(o, "day", f.day, "يوم "), at("when", "p", "hour"), moved(n, o, "place"), at("place", "b"), link("pray", "موقع الصلاة")]);
      const sit = has("home", "hours", "map") && many("rite", [el("h3", {}, "العزاء"), moved(n, o, "home"), at("home", "b"), at("hours", "p", "hour"), link("map", "موقع العزاء")]);
      const rites = (o.small ? [(prayed(n) && mourned(n) && sit) || pray || sit] : [pray, sit]).filter(Boolean); if (rites.length) return rites;
    }
    return [dayOf(o, "date", n.date, "")];
  }

  /* ---------- البطاقة القصيرة: مستطيل أفقي، كلامه في البداية ويومه أو صورته في النهاية، ويُفتح منه الخبر كاملًا ---------- */
  /* الصورة تظهر بهدوء في مكانها المحجوز، وما وصل منها من قبل يظهر في الحال. وإن لم تصل عُمل بـ lost */
  function photo(n, o, lost) {
    const i = el("img", { "data-f": "img", loading: o.eager ? null : "lazy", decoding: "async", src: "/media/" + encodeURIComponent(n.img), alt: "صورة خبر " + bare(title(n)), onload: () => i.classList.remove("is-late"), onerror: () => { if (!o.holes) lost(i); } });
    if (!o.holes && !i.complete) i.classList.add("is-late");
    return i;
  }
  /* وموقعاهما في البطاقة القصيرة تحت نصفيها ما دامت أيامهما */
  const ways = (n, o) => { const L = open(o) || mourned(n) ? [prayed(n) && !open(o) ? null : way(o, n.f, "pray", "موقع الصلاة"), way(o, n.f, "map", "موقع العزاء")].filter(Boolean) : []; return L.length ? el("div", { class: "ncard__ways fz-inverse" }, L) : null; };
  const pic = (n, o) => (n.img ? photo(n, o, (i) => i.remove()) : spot(o, "img", "p", "pic"));
  function card(n, how = {}) {
    n = modern(n);
    const o = Object.assign({}, how, { small: true }), t = TPL[n.tpl], plain = n.tpl === "plain", shot = plain && n.img, gone = named(n, o);
    return el("article", { class: "ncard " + (t.calm ? "ncard--calm" : plain ? "ncard--plain" : "ncard--cut") + (shot ? " ncard--photo" : ""), id: o.holes ? null : "n-" + n.id },
      el("div", { class: "ncard__say" }, el("h3", { class: "ncard__words" }, words(n, o)),
        plain && n.text ? el("p", { class: "ncard__text" }, brief(n.text, 68)) : null, gone && n.f.dua ? el("p", { class: "ncard__text" }, n.f.dua) : null,
        shot ? spot(o, "date", "p", "ncard__date", near(n.date, D.say)) : null),
      el("div", { class: "ncard__side" + (plain ? "" : " fz-inverse") }, shot ? pic(n, o) : [facts(n, o), plain ? spot(o, "img", "p", "pic") : null, !t.invite ? null : n.door ? door(n.door, "", "fz-btn ncard__door") : past(n, o) ? null : way(o, n.f, "map", button(o, n.f))].flat()),
      t.calm ? ways(n, o) : null, go(n, o));
  }
  const go = (n, o) => el("a", { class: "ncard__go", href: "news.html#n=" + encodeURIComponent(n.id), "aria-label": "قراءة خبر " + bare(title(n)), tabindex: o.holes ? "-1" : null });
  const cards = (list, o) => el("ol", { class: "ncards" }, list.map((n) => el("li", {}, card(n, o))));

  /* ---------- سطر الخبر في قائمة الصفحة: صورته أو علامة نوعه، ثم نوعه ويومه، ثم عنوانه ---------- */
  /* المولود ورقة جديدة في الشجرة. والوفاة لا علامة لها، وفي مكانها ما يُقال عندها */
  const MARKS = { "زواج": "M9 8.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11M12.4 9.7a5.5 5.5 0 11-.8 9.1M7.5 5.5L9 4l1.5 1.5L9 8z", "مولود": "M12 20.5V10.5M12 12.5C12 8.5 9.5 6 4.5 6c0 4.5 2.5 6.5 7.5 6.5M12 16c0-3.5 2.5-5.5 7-5.5 0 4-2.5 5.5-7 5.5", "نجاح": "M12 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11M8.5 13.5L7 20.5l5-2.5 5 2.5-1.5-7", "مناسبة": "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4", "عام": "M5 5h14v14H5zM8.5 9h7M8.5 12h7M8.5 15H12" };
  function row(n, titled) {
    const calm = TPL[n.tpl].calm, d = dated(n), mark = () => (calm ? el("div", { class: "nrow__pic fz-inverse" }, el("p", {}, "إنا لله", el("br"), "وإنا إليه", el("br"), "راجعون")) : el("div", { class: "nrow__pic" }, icon(MARKS[n.kind] || MARKS["عام"])));
    return el("article", { class: "nrow" + (calm ? " nrow--calm" : ""), id: "n-" + n.id },
      n.img ? el("div", { class: "nrow__pic" }, photo(n, {}, (i) => i.parentNode.replaceWith(mark()))) : mark(),
      el("div", { class: "nrow__say" }, el("p", { class: "nrow__line" }, el("b", {}, kindOf(n.kind)), el("time", { datetime: d }, near(d, (x) => (titled || thisYear(x) ? short(D.say(x)) : D.say(x))))),
        el("h3", {}, bare(title(n))), n.text ? el("p", { class: "nrow__text" }, brief(n.text, 90)) : null), go(n, {}));
  }

  /* ---------- الخبر كاملًا ---------- */
  const calendar = (n) => toCalendar(D.event({ id: "news-" + n.id, name: bare(title(n)), day: n.f.day, time: n.f.time, place: [n.f.place, n.f.area].filter(Boolean).join(" "), link: n.f.map, note: [family ? say(n).join(" ") : bare(title(n)), location.protocol.startsWith("http") && "الدعوة في موقع الأسرة " + new URL(`news.html#n=${encodeURIComponent(n.id)}`, document.baseURI).href].filter(Boolean).join("\n"), sure: true }), "invitation-" + n.f.day);
  function full(n, o = {}) {
    n = modern(n);
    const { f } = n, t = TPL[n.tpl], gone = named(n, o), dua = spot(o, "dua", "p", "invite__dua", f.dua);
    /* مكان الصورة محجوز بمقاسها قبل أن تصل (wh من لوحة التحكم)، وما لا يُعرف مقاسه في إطار تظهر فيه كاملة */
    const [w, h] = (n.wh || "").split("x"), shot = pic(n, Object.assign({ eager: true }, o)), end = [n.img ? el("div", { class: "news__pic" + (o.holes ? "" : w ? " is-kept" : " is-any"), style: w ? `--w:${+w};--h:${+h}` : null }, shot) : shot, spot(o, "text", "div", "story news__text", n.text && rich(n.text))];
    if (n.tpl === "plain") return el("article", { class: "news__full" + (!o.holes && +h >= +w ? " is-beside" : "") }, el("header", { class: "news__top" }, el("p", { class: "news__kind" }, kindOf(n.kind)), el("h2", { class: "news__title", tabindex: "-1" }, words(n, o)), facts(n, o)), end);
    const buttons = [n.door ? door(n.door) : past(n, o) || t.calm ? null : way(o, f, "map", button(o, f)), asks(n) && !past(n, o) && (!gone || f.place || f.map) ? el("button", { class: "fz-btn fz-btn--secondary", type: "button", onclick: () => calendar(n) }, "إضافة إلى التقويم") : null].filter(Boolean);
    return el("article", { class: "news__full" }, el("div", { class: "invite " + (t.calm ? "invite--calm" : "fz-diagonal") },
      el("div", { class: "invite__say" }, t.calm ? el("p", { class: "invite__dua" }, "إنا لله وإنا إليه راجعون") : t.kind === "زواج" ? dua : null, el("h2", { class: "invite__words", tabindex: "-1" }, words(n, o)), t.kind === "زواج" ? null : dua),
      el("div", { class: "invite__when fz-inverse" }, el("div", { class: "invite__facts" }, facts(n, o)), buttons.length ? el("div", { class: "row" }, buttons) : null)), end);
  }
  /* كلام الخبر سطورًا، وللواتساب مع يومه ومكانه */
  const say = (n) => { const { f } = n; return n.tpl === "plain" ? [bare(n.title)] : lines(f, n.tpl).map((r) => (r.k ? bare(f[r.k]) : r.map((p) => (p.k ? p.show || f.pre : p)).join(""))).filter(Boolean); };
  function letter(n, link) {
    n = modern(n);
    const { f } = n, t = TPL[n.tpl], day = isDay(f.day) && [(t.calm ? "الصلاة علي" + own(f.pre) + " يوم " : part(f.time) || (n.tpl === "event" ? "يوم " : "مساء ")) + D.full(f.day), "الموافق " + D.solar(f.day), f.time && hour(f.time), f.when];
    return [changes(n), t.calm ? "إنا لله وإنا إليه راجعون" : t.kind === "زواج" && f.dua, say(n).join("\n"), t.kind !== "زواج" && f.dua, day && day.filter(Boolean).join("\n"),
      [f.place, f.area, t.calm ? f.pray : f.map].filter(Boolean).join("\n"), [f.home && "العزاء في " + f.home, f.hours, t.calm && f.map].filter(Boolean).join("\n"), bare(n.text).trim(), link].filter(Boolean).join("\n\n");
  }

  window.FzNews = { TPL, own, several, start, modern, title, letter, changes, notice, order, rank, visible, lead, shown, card, cards, full, isDay };
  /* الأخبار كلها للأسرة: بابها مكانها، والناتج "door" */
  const shut = !!(live.news && live.news.door), closed = (root) => { root.replaceChildren(door("rest", "الأخبار للأسرة")); return "door"; };
  window.FzNewsCard = (root, n) => {
    const all = shown(), list = all.slice(0, Math.max(n || 3, all[0] && rank(all[0]) ? 2 : 1)), last = all.find((x) => !rank(x)); /* ومع المثبّت آخر خبر */
    if (last && !list.includes(last) && list.every((x) => dated(x) <= dated(last))) list.push(last); /* ولو ملأت أخبار الوفاة والمثبّت مكانها */
    if (!root || !(list.length || shut)) return false; if (!list.length) return closed(root);
    root.replaceChildren(cards(list)); return true;
  };

  /* ---------- الصفحة نفسها ---------- */
  const box = document.getElementById("news"), front = document.getElementById("news-front"), one = document.getElementById("news-one");
  if (!box) return;
  const all = shown(), lost = el("p", { class: "fz-error", role: "status" }), ITS = "هذا الخبر للأسرة", its = shut ? door("rest", ITS) : null;
  if (!all.length) {
    document.getElementById("news-ask").hidden = !shut; /* الدعوة هنا تكفي عنها */
    box.append(el("section", { class: "news__none" }, shut ? door("rest", /[#&]n=/.test(location.hash) ? ITS : "الأخبار للأسرة") : [el("h2", {}, "أول خبر منك"), el("p", {}, "تُنشر هنا أخبار الأسرة من مواليد وأفراح ونجاحات ومناسبات"), el("a", { class: "fz-btn", href: "share.html#t=news" }, "أرسل خبرًا")]));
    return;
  }
  /* بطاقات كبيرة في الأول: الوفاة ثم المثبّت ثم كل دعوة لم يأت مساؤها والأقرب أولًا، فإن لم يكن شيء من ذلك فآخر خبر. وما بعدها قائمة واحدة */
  const coming = (n) => asks(n) && !over(n), first = [...all.filter(rank), ...all.filter((n) => !rank(n) && coming(n)).sort((a, b) => a.f.day.localeCompare(b.f.day))]; if (!first.length) first.push(all[0]);
  const rest = all.filter((n) => !first.includes(n)), kinds = [...new Set(rest.map((n) => n.kind))];
  let kind = "", max = PAGE;
  const chosen = () => rest.filter((n) => !kind || n.kind === kind);
  const list = el("div", { class: "news__list" }), status = el("p", { class: "sr-only", role: "status" });
  const more = el("button", { class: "fz-btn fz-btn--secondary", type: "button", onclick: () => { const from = max; max += PAGE; draw(); list.querySelectorAll(".ncard__go")[from].focus({ preventScroll: true }); } }, "أخبار أقدم");
  const picks = ["", ...kinds].map((k) => el("input", { type: "radio", name: "kind", value: k, checked: !k, onchange: () => choose(k) }));
  const filter = rest.length > 5 && kinds.length > 1 ? el("div", { class: "pick rail news__pick", role: "radiogroup", "aria-label": "نوع الخبر" }, picks.map((i) => el("label", {}, i, el("span", {}, i.value ? kindOf(i.value) : "الكل")))) : null;
  /* عناوين الأشهر حين يكون في القائمة أكثر من شهر */
  function draw(cls = "") {
    const months = new Map(); for (const n of chosen().slice(0, max)) { const m = D.monthOf(dated(n)); months.set(m, [...(months.get(m) || []), n]); }
    const titled = new Set(chosen().map((n) => D.monthOf(dated(n)))).size > 1;
    list.replaceChildren(el("div", { class: "news__in" + cls }, [...months].map(([m, L]) => el("section", { class: "news__month" + (titled ? " is-titled" : "") }, titled ? el("h2", {}, D.monthName(m)) : null, el("ol", { class: "nrows" }, L.map((n) => el("li", {}, row(n, titled))))))));
    more.hidden = chosen().length <= max;
  }
  /* نوع أخباره قليلة يقصّر الصفحة تحت الزائر فتقفز: يبقى طولها حتى يصعد */
  function hold() {
    const extra = list.offsetHeight - list.firstChild.offsetHeight, need = scrollY + innerHeight - (document.documentElement.scrollHeight - extra);
    list.style.minBlockSize = extra > 0 && need > 0 ? list.firstChild.offsetHeight + need + "px" : "";
  }
  function choose(k) {
    list.style.minBlockSize = list.offsetHeight + (more.hidden ? 0 : more.offsetHeight) + "px"; kind = k; max = PAGE; draw(" is-new"); hold(); status.textContent = "عدد الأخبار " + D.num(chosen().length);
    const at = picks.find((i) => i.value === k).parentNode.getBoundingClientRect(), r = filter.getBoundingClientRect(), by = at.left < r.left + 20 ? at.left - r.left - 20 : at.right > r.right - 20 ? at.right - r.right + 20 : 0;
    if (by) filter.scrollBy({ left: by, behavior: calm.matches ? "instant" : "smooth" });
  }
  box.append(...[lost, its, cards(first), rest.length ? el("div", { class: "news__rest" }, [filter, status, list, more]) : null, shut ? door("rest", "بقية الأخبار للأسرة", "fz-btn fz-btn--secondary") : null].filter(Boolean));

  /* ---------- الخبر المفتوح ---------- */
  /* #n=رقم الخبر. يدخل من اليسار والقائمة تخفت في مكانها، والرجوع عكسه وإلى الموضع نفسه. وموضع القائمة ونوعها محفوظان مع الصفحة في سجل المتصفح، فمن خرج من الخبر إلى الشجرة ثم رجع يجدها كما تركها */
  const calm = matchMedia("(prefers-reduced-motion:reduce)"), here = location.pathname, stay = (at) => { try { history.replaceState(Object.assign({}, history.state, { news: at }), ""); } catch (e) { /* يبقى الموضع في الصفحة */ } };
  let story = null, last = null, seen = scrollY, native = false, clear = () => {};
  function jump(e) {
    if (!box.isConnected || location.pathname !== here) return; /* الصفحة خارج الشاشة والعنوان لغيرها */
    const id = new URLSearchParams(location.hash.slice(1)).get("n"), n = (id && all.find((x) => x.id === id)) || null, was = story;
    if (id && !n && !its && e && navigator.onLine) { scrollTo({ top: 0, behavior: "instant" }); location.reload(); return; } /* إشعار ضُغط والصفحة مفتوحة من قبل، وخبره وصل بعدها. وإن لم يوجد بعد التحديث قيل ذلك */
    lost.textContent = id && !n && !its ? "تنبيه: لم نجد هذا الخبر وقد يكون أُزيل وهذه آخر الأخبار" : ""; if (its) its.hidden = !id || !!n;
    if (n === was) return;
    clear(); story = n;
    const old = n ? front : one, now = n ? one : front, top = old.getBoundingClientRect().top + scrollY - seen, move = !!e && e.type !== "pageshow" && !native && !calm.matches;
    if (n) { one.replaceChildren(full(n), el("div", { class: "row" }, el("a", { class: "fz-btn fz-btn--secondary", href: "#" }, "كل الأخبار"))); if (last) stay(last); else last = (history.state && history.state.news) || null; }
    else { last = (history.state && history.state.news) || last; if (last && (last.kind !== kind || last.max !== max)) { ({ kind, max } = last); for (const i of picks) i.checked = i.value === kind; draw(); } }
    old.hidden = true; now.hidden = false;
    const y = n ? 0 : last ? last.y : 0; scrollTo({ top: y, behavior: "instant" }); seen = scrollY;
    if (move) {
      now.classList.add(n ? "is-in" : "is-back");
      if (!was || !n) { old.hidden = false; old.style.insetBlockStart = top + "px"; old.classList.add("is-gone"); }
      const end = setTimeout(() => clear(), 260);
      clear = () => { clearTimeout(end); clear = () => {}; now.classList.remove("is-in", "is-back"); if (old.classList.contains("is-gone")) { old.classList.remove("is-gone"); old.style.insetBlockStart = ""; old.hidden = true; } };
    }
    const at = n ? one.querySelector("h2") : was && document.querySelector("#news #n-" + CSS.escape(was.id) + " .ncard__go"); if (at) at.focus({ preventScroll: true });
  }
  front.addEventListener("click", (e) => { if (e.target.closest(".ncard__go")) stay(last = { y: scrollY, kind, max }); });
  addEventListener("scroll", () => { if (!box.isConnected) return; seen = scrollY; if (list.style.minBlockSize) hold(); }, { passive: true });
  /* الآيفون يحرك الصفحة بنفسه لمن رجع بسحبها من طرفها، فلا تتحرك مرتين. والضغط على رابط موضع جديد بلا حالة، وكروم يرفع الصفحة بعد popstate فيُنتظر hashchange */
  addEventListener("popstate", (e) => { native = !!e.hasUAVisualTransition; if (history.state) jump(e); });
  addEventListener("hashchange", (e) => { jump(e); native = false; });
  addEventListener("pageshow", (e) => { if (e.persisted) jump(e); });
  if (rest.length) draw(); jump();
})();
