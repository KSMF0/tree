/* الدائرة: من عنده الدور ومتى. حساب فقط ولا يعرف شيئًا عن الصفحة ويعمل في المتصفح والخادم.
   الترتيب ثابت ولكل شهر هجري مضيف. الشهر المؤجل لا يُعد فينتقل كل من بعده شهرًا. */
(function (root) {
  "use strict";
  const D = root.FzDates, END = "23:59", FAR = 400; /* أبعد ما نبحث فيه من الأشهر */
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const wrap = (i, n) => ((i % n) + n) % n;
  const skipOf = (c, month) => (c.skips || []).find((s) => s.month === month) || null;

  /* ---------- شهر واحد ---------- */
  /* كم دائرة بين أول شهر في العد وهذا الشهر. قبل البداية يكون العدد بالسالب */
  function turn(c, month) {
    const a = c.start.month, off = (from, to) => (c.skips || []).filter((s) => s.month >= from && s.month < to).length;
    return month >= a ? D.gap(a, month) - off(a, month) : D.gap(a, month) + off(month, a);
  }
  /* آخر سبت في الشهر، ومن عنده في المزرعة فالجمعة التي قبله مباشرة. وفي نسخة الجميع لا تُذكر المزرعة، ويأتي يومها مع المضيف نفسه (kinds.js) */
  function dateOf(c, month, host) {
    const day = c.day === undefined ? 6 : c.day, farmDay = c.farmDay === undefined ? 5 : c.farmDay, end = D.lastOn(month, day), own = host.day !== undefined ? host.day : host.farm ? farmDay : day;
    return D.add(end, -wrap(day - own, 7));
  }
  function at(c, month) {
    const skip = skipOf(c, month), n = (c.hosts || []).length;
    if (skip) return { month, skip: true, why: skip.why || "" };
    if (!n) return null;
    const index = wrap(Math.max(0, c.hosts.findIndex((h) => h.id === c.start.host)) + turn(c, month), n);
    /* away: ليست هذه المرة في موقع المضيف المعتاد، فما لم يُكتب من مكانها لم يُحدد بعد ولا يُؤخذ من مكانه */
    const host = c.hosts[index], m = (c.meets || {})[month] || {}, spot = (k) => m[k] || (!m.away && host[k]) || "";
    return { month, host, index, date: m.date || dateOf(c, month, host), place: spot("place"), map: spot("map"), note: m.note || "", ok: !!m.ok, farm: !!host.farm && !m.away, door: m.door || host.door || "" };
  }

  /* ---------- الوقت ---------- */
  /* كم يومًا بقي بتقويم الرياض، وصفر في يوم الدائرة نفسه */
  const wait = (meet, now) => Math.round((Date.parse(meet.date) - Date.parse(D.today(now ? new Date(+now) : undefined))) / 864e5);
  const end = (meet) => D.moment(meet.date, END), over = (meet, now) => +(now || Date.now()) >= end(meet);
  const thisMonth = (now) => D.monthOf(D.today(now ? new Date(+now) : undefined));

  function plan(c, from, n) { return Array.from({ length: n }, (x, i) => at(c, D.moveMonth(from, i))).filter(Boolean); }
  /* الأقرب موعدًا مما لم ينته. شهران يكفيان لأن الموعد المكتوب باليد قد يسبق شهره أو يتأخر عنه */
  function next(c, now) {
    const found = [];
    for (let i = -2, k = thisMonth(now); i < FAR && found.length < 2; i++) {
      const m = at(c, D.moveMonth(k, i));
      if (!m) return null;
      if (!m.skip && !over(m, now)) found.push(m);
    }
    return found.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))[0] || null;
  }
  /* لكل مضيف موعده الآتي وكم يومًا بقي عليه، مرتبين من الأقرب. ومن مضى دوره فموعده حين يعود إليه الدور */
  function turns(c, now) {
    const found = new Map(), n = (c.hosts || []).length;
    for (let i = -2, k = thisMonth(now); i < FAR && found.size < n; i++) {
      const m = at(c, D.moveMonth(k, i));
      if (!m.skip && !found.has(m.host.id) && !over(m, now)) found.set(m.host.id, m);
    }
    return [...found.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map((meet, i) => ({ host: meet.host, index: meet.index, meet, days: wait(meet, now), next: !i }));
  }
  /* الموعد المعتاد للشهر قبل أن يُكتب له تاريخ */
  const usual = (c, month) => at(Object.assign({}, c, { meets: {} }), month).date;

  /* ---------- التذكير ---------- */
  /* مواعيد التذكير حول الآن: remind فيها كم يومًا قبل الدائرة وفي أي ساعة بتوقيت الرياض. ومن تأجلت دائرته تأجل تذكيرها معها */
  function reminders(c, now) {
    const list = c.remind || [], t = +(now || Date.now());
    if (!list.length) return [];
    return plan(c, D.moveMonth(thisMonth(now), -1), 14).filter((m) => !m.skip && !over(m, t))
      .flatMap((meet) => list.map((r) => ({ meet, d: r.d, h: r.h, at: D.moment(D.add(meet.date, -r.d), String(r.h).padStart(2, "0") + ":00"), id: ["circle", meet.date, r.d, r.h].join("-") }))).sort((a, b) => a.at - b.at);
  }

  /* ---------- تغيير الترتيب ---------- */
  /* ما كُتب لمضيف (المكان والملاحظة) يتبعه إلى شهره الجديد. التاريخ والتأكيد لا ينتقلان لأنهما للشهر القديم */
  function carry(old, doc, from) {
    const meets = {};
    for (const [month, m] of Object.entries(old.meets || {})) {
      if (month < from) { meets[month] = m; continue; }
      const was = at(old, month);
      if (!was || was.skip) continue;
      let nth = 0;
      for (let k = from; k < month; k = D.moveMonth(k, 1)) { const x = at(old, k); if (!x.skip && x.host.id === was.host.id) nth++; }
      for (let k = from, i = 0; i < FAR; i++, k = D.moveMonth(k, 1)) {
        const x = at(doc, k);
        if (!x || x.skip || x.host.id !== was.host.id || nth-- > 0) continue;
        const kept = Object.assign({}, m);
        if (k !== month) { delete kept.date; delete kept.ok; }
        if (Object.keys(kept).length) meets[k] = kept;
        break;
      }
    }
    doc.meets = meets;
    return doc;
  }
  function postpone(c, month, why) {
    const doc = clone(c);
    if (skipOf(c, month)) return doc;
    doc.skips = [...(doc.skips || []), { month, why: why || "" }].sort((a, b) => (a.month < b.month ? -1 : 1));
    return carry(c, doc, month);
  }
  /* دائرة شهر معين في يوم آخر. في الشهر نفسه يتغير موعدها وحدها، وفي شهر بعده تنتقل إليه ويتأخر كل من بعدها بقدرها. ومن اختار اليوم بنفسه فقد أكده */
  function moveTo(c, from, day, why) {
    const to = D.monthOf(day);
    let doc = clone(c);
    if (to > from) {
      const kept = (c.skips || []).filter((s) => s.month < from || s.month > to), months = [];
      for (let k = from; k < to; k = D.moveMonth(k, 1)) months.push(skipOf(c, k) || { month: k, why: why || "" });
      doc.skips = [...kept, ...months].sort((a, b) => (a.month < b.month ? -1 : 1));
      doc = carry(c, doc, from);
    }
    const month = to > from ? to : from, x = Object.assign({}, (doc.meets || {})[month], { date: day, ok: true });
    if (day === usual(doc, month)) delete x.date;
    doc.meets = Object.assign({}, doc.meets, { [month]: x });
    return doc;
  }
  function resume(c, month) {
    const doc = clone(c);
    if (!skipOf(c, month)) return doc;
    doc.skips = doc.skips.filter((s) => s.month !== month);
    return carry(c, doc, month);
  }
  /* يبدأ العد من أول الأشهر المؤجلة التي قبل الشهر مباشرة، فمن تراجع عن تأجيلها وجد الدور عند صاحبه لا عند من قبله */
  const since = (c, month) => { const k = D.moveMonth(month, -1); return skipOf(c, k) ? since(c, k) : month; };
  /* ما انقضى مساؤه لا يعود: إن صار شهره بعد التغيير ليوم لم يأت كُتب له يومه الذي كان، فلا يكون في الشهر الواحد موعدان */
  function settled(c, doc, now) {
    for (let i = -2; i < 3; i++) {
      const month = D.moveMonth(thisMonth(now), i), was = at(c, month), is = at(doc, month);
      if (was && is && !was.skip && !is.skip && over(was, now) && !over(is, now)) doc.meets = Object.assign({}, doc.meets, { [month]: Object.assign({}, (doc.meets || {})[month], { date: was.date }) });
    }
    return doc;
  }
  /* من عنده الدور في شهر معين، وما بعده يتبع الترتيب */
  function anchor(c, month, host, now) {
    const doc = clone(c);
    doc.start = { month: since(c, month), host };
    return settled(c, carry(c, doc, month), now);
  }
  /* ترتيب جديد للأسماء: الدائرة القادمة تبقى عند صاحبها، وإن حُذف فعند من بعده */
  function reorder(c, hosts, now) {
    const doc = clone(c), mid = next(c, now);
    doc.hosts = clone(hosts);
    if (!mid || !hosts.length) return doc;
    const has = new Set(hosts.map((h) => h.id));
    let i = mid.index, left = c.hosts.length;
    while (left-- && !has.has(c.hosts[i].id)) i = (i + 1) % c.hosts.length;
    doc.start = { month: since(c, mid.month), host: has.has(c.hosts[i].id) ? c.hosts[i].id : hosts[0].id };
    return settled(c, carry(c, doc, mid.month), now);
  }

  /* ---------- الكتابة ---------- */
  const month = (k) => D.MONTHS[+k.split("-")[1] - 1];
  /* كم يومًا بقي بلا ساعات: «بعد ٩ أيام» ثم «بعد يومين» ثم «غدًا» ثم «الليلة» */
  const left = (n) => (n < 1 ? "الليلة" : n === 1 ? "غدًا" : n === 2 ? "بعد يومين" : "بعد " + D.num(n) + (n % 100 > 10 ? " يومًا" : n % 100 > 2 ? " أيام" : " يوم"));
  const evening = (meet) => "مساء " + D.full(meet.date);
  /* المزرعة اسم معروف عند الأسرة ومكانها روضة سدير */
  const where = (meet) => (!meet.farm ? meet.place : !meet.place || meet.place === "روضة سدير" ? "المزرعة بروضة سدير" : meet.place);
  const at_ = (host) => "عند " + host.name + (host.late ? " رحمه الله" : "");

  /* الدائرة التي تكون بعد التأجيل */
  function after(c, meet) {
    const doc = meet.skip ? c : postpone(c, meet.month, "");
    let k = meet.month, then = null;
    for (let i = 0; i < FAR && (!then || then.skip); i++) { k = D.moveMonth(k, 1); then = at(doc, k); if (!then) break; }
    return then && !then.skip ? then : null;
  }

  /* إشعار الجوال: عنوان فيه الأيام الباقية وسطور قصيرة تُقرأ من شاشة القفل. kind: postponed تأجيل و moved يوم آخر، وغيرهما موعد الدائرة. والمكان يُترك إذا طال النص على الإشعار */
  function notice(c, meet, kind, now) {
    if (kind === "postponed") { const then = after(c, meet); return { title: "تأجيل الدايرة", body: "أُجّلت دايرة " + month(meet.month) + (then ? " وتكون " + evening(then) + " " + at_(then.host) : "") }; }
    const days = wait(meet, now), body = (days < 1 ? "" : evening(meet) + " ") + at_(meet.host), full = [body, where(meet)].filter(Boolean).join("\n");
    return { title: kind === "moved" ? "موعد جديد للدايرة" : "الدايرة " + left(days), body: full.length > 180 ? body : full };
  }

  /* page: عنوان صفحة الدايرة، يُكتب مع الموعد حتى يُرجع منه إلى الجدول، لأن ما أُضيف إلى التقويم لا يتغيّر وحده */
  const calendar = (meet, now, page) => D.event({ id: "circle-" + meet.month, name: "الدايرة " + at_(meet.host), day: meet.date, place: where(meet), link: meet.map, note: [meet.note, page && "جدول الدايرة " + page].filter(Boolean).join("\n"), sure: meet.ok }, now);

  root.FzCircle = { at, next, plan, turns, usual, wait, left, end, over, reminders, postpone, moveTo, resume, anchor, reorder, settled, notice, calendar, evening, where, month };
})(typeof window === "undefined" ? globalThis : window);
