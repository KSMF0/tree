/* أول التطبيق: الترحيب باسم الزائر والدائرة القادمة، ثم آخر كل شيء في الأسرة: الأخبار والعيد وفيديو آخر عيد وما كُتب.
   لكل واحد كلمة تقول أين هو، وسطر بارز، وسطر يشرحه، ويُضغط كله. وما وراءه قراءة له زر يقول ذلك. وما لا جديد فيه لا يظهر */
(function () {
  "use strict";
  const F = window.FZ, D = window.FzDates, N = window.FzNews, { el, icon, me, live, family, closed, door, bare } = window.FzUI, $ = (id) => document.getElementById(id);
  const today = D.today(), greeting = $("hello"), days = (d) => Math.abs(Date.parse(d) - Date.parse(today)) / 864e5, filled = (doc) => ((live[doc] && live[doc].items) || []).filter((x) => !x.off && (x.text || "").trim());

  /* من عرّف بنفسه في الشجرة يُحيّا باسمه، واسمه يفتح مكانه فيها. ومن لم يعرّف فطريقه في «المزيد» */
  function hello() { const p = me.get(); greeting.replaceChildren("حيّاك الله", ...(p ? [" يا ", el("a", { href: "tree.html#p=" + p.id }, F.say(p))] : [])); }
  hello(); $("today").textContent = D.day(today) + " " + D.say(today);
  /* ومن لم يدخل فباب الأسرة سطر تحت الترحيب */
  if (!family) document.querySelector(".app-hello").after(el("div", { class: "app-list" }, door("plain", [el("span", {}, "دخول الأسرة"), icon("M15 5l-7 7 7 7")], "app-row")));
  /* وهو في صفحة أخرى قد يكون اختار اسمه */
  addEventListener("pageshow", (e) => { if (e.persisted) hello(); });

  window.FzCircleCard($("app-circle"));

  /* ---------- القطع ---------- */
  const part = (id, ...kids) => el("section", { class: "app-new", id }, kids.flat());
  const go = (of, href, strong, more, read) => el("a", { class: "app-new__go", href }, el("h2", {}, of), el("b", {}, strong), more && el("span", {}, more), read && el("span", { class: "fz-btn fz-btn--secondary" }, read));
  const line = (href, strong, more) => el("a", { class: "app-new__line", href }, el("b", {}, strong), el("span", {}, more));
  const start = (t) => bare(t).replace(/\s*\*{2,}\s*/g, " … ").replace(/\s+/g, " ").trim().slice(0, 240); /* والشكل يقطعه عند ثلاثة أسطر */

  /* الخبر المثبّت أو الأحدث بطاقة، وما بعده سطر لكل خبر */
  function news() {
    const all = N.shown(), box = el("div"), got = window.FzNewsCard(box, 1); if (!got) return null; if (got === "door") return { near: 1e3, node: part("app-news", el("h2", {}, "أخبارنا"), box) };
    const drawn = new Set([...box.querySelectorAll("a[href*='#n=']")].map((a) => a.hash.slice(3))), href = (n) => encodeURIComponent(n.id), n = all[0], ask = N.TPL[n.tpl].invite && N.isDay(n.f.day) && n.f.day >= today;
    return { near: N.rank(n) ? 0 : days(ask ? n.f.day : n.date), node: part("app-news", el("h2", {}, "أخبارنا"), box, all.filter((n) => !drawn.has(href(n))).slice(0, 3 - drawn.size).map((n) => line("news.html#n=" + href(n), bare(N.title(n)), D.say(n.date)))) };
  }

  /* العيد القادم متى كُتب عنه شيء، وفيديو آخر عيد دائمًا ويعمل في مكانه. ويومه أول شوال */
  function eid() {
    const all = ((live.eids && live.eids.items) || []).filter((e) => !e.off).sort((a, b) => b.year - a.year), film = (e) => e && e.video && (window.FzPlayer.read(e.video.url) || e.door === "film") && e.video, told = (e) => e.when || e.place || e.text || e.door, held = (e) => !e.soon || D.eidOver(e.year);
    const past = all.filter((e) => held(e) && (!e.soon || told(e) || film(e))), next = all.filter((e) => !held(e) && told(e)).pop(), last = past.find(film) || past[0], e = next || last, v = film(last); if (!e) return (live.eids || {}).door ? { near: 1e3, node: part("app-eid", el("h2", {}, "عيدنا"), door("rest", "العيد للأسرة")) } : null;
    const name = (e) => bare(e.title) || "عيد الفوزان " + F.num(e.year) + "هـ", say = [e.when, e.place].filter(Boolean).map(bare).join("\n");
    const seen = v && window.FzPlayer.make({ url: v.url, door: !v.url, title: name(last), poster: v.poster, caption: !!next }); /* وبلا صورة بابه زر */
    return { near: Math.min(...[next, past[0]].filter(Boolean).map((x) => days(D.first(x.year + "-10")))), node: part("app-eid", go("عيدنا", "eid.html#y" + e.year, name(e), next ? say || start(e.text) : v ? "" : say),
      e.door && !(seen && e === last) ? door(e.door) : null, seen, el("a", { class: "fz-btn fz-btn--secondary", href: "eid.html" }, "كل الأعياد")) };
  }

  /* آخر ما كُتب عن الجدات والعمّات، وآخر فصل في التاريخ. والفصل يبقى شهرين مكان قطعة اليوم ثم تعود */
  const newest = (doc) => filled(doc).reduce((a, b) => (a && (a.day || "") > (b.day || "") ? a : b), null);
  function written(doc, of, page) { const c = newest(doc); return c && { near: c.day ? days(c.day) : 1e3, node: part("app-" + doc, go(of, page + "#c-" + encodeURIComponent(c.id), bare(c.title), start(c.text), "اقرأ البقية")) }; }
  /* قطعة اليوم من القالب الذي في الصفحة، من صفحة تُفتح لمن يقرأ */
  function ofDay() { const all = [...$("app-days").content.children].filter((x) => !closed(x.getAttribute("href").split("#")[0])); return all.length ? [part("app-day", all[Date.parse(today) / 864e5 % all.length].cloneNode(true))] : []; }

  /* الأقرب أولًا سواء كان قادمًا أو مضى، وقطعة اليوم آخرها */
  const last = newest("history"), chapter = last && last.day && days(last.day) < 60 && written("history", "تاريخنا", "history.html");
  const all = [news(), eid(), written("aunts", "عمّاتنا", "aunts.html"), chapter].filter(Boolean).sort((a, b) => a.near - b.near);
  $("app-last").replaceChildren(...all.map((x) => x.node), ...(chapter ? [] : ofDay()));
})();
