/* نسخة في الجوال يفتح بها التطبيق حين لا يأتي من الموقع جواب، ويعرضها push-sw.js. يحمّله js/app-go.js بعد أن تهدأ الصفحة وتُجهز بقية الأقسام، فأكثر ما يُحفظ وصل إلى الجوال من قبل ولا يُطلب مرة أخرى.
   فيها صفحات التطبيق بملفاتها، وما رآه صاحبه من الصور ومن رسم الشجرة. بلا فيديو.
   ولا تُعرض حتى تكتمل. وتُمحى حين يُحوَّل صاحبها إلى المدخل أو يمضي عليها ستون يومًا بلا اتصال (push-sw.js)، وحين يخرج (js/leave.js)
     FzKeep({ files, names, get, pause })   files صفحات التطبيق، و names ملفا الأسرة كما سمّاهما الخادم آخر مرة، و pause تقف حتى تهدأ الصفحة وترمي إن ضُغط شيء: يُكمل في المرة التي بعدها
     FzKeep.off = true                      خرج صاحبه: لا يُكتب شيء بعدها */
(function () {
  "use strict";
  const home = location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, ""), OWN = /^data\/(people|live)\.js/, SEEN = /^(js|css|data|fonts|img|media)\//, ART = /^data\/art\//, ONCE = /^data\/art\/poster\./; /* لوحة الحفظ والطباعة وحدها ثمانية ملايين حرف */
  const CALLED = /"((?:js|css|data|fonts)\/[\w./-]+\.(?:js|css|woff2)(?:\?v=[\w-]+)?)"/g, HEADERS = ["content-type", "content-security-policy", "x-content-type-options", "referrer-policy", "permissions-policy"];
  const edition = (name) => (/\?v=(\w+)-\w+-(\w+)$/.exec(name) || []).slice(1).join("-"); /* نسخة الموقع ومن يقرؤه */

  const keep = (window.FzKeep = async function ({ files, names, get, pause }) {
    const box = await caches.open("fz-keep"), have = new Set((await box.keys()).map((r) => r.url.slice(home.length))), was = have.has("made") ? await (await box.match(home + "made")).json() : {};
    const ask = async (a, cache = "force-cache") => { const r = await get.call(window, a, { credentials: "same-origin", cache }); if (!r.ok || r.redirected) throw new Error(a + " " + r.status); return r; };
    const step = async () => { await pause(); if (keep.off) throw new Error("he left"); }, put = async (a, r) => { if (keep.off) throw new Error("he left"); await box.put(home + a, r); };
    const now = edition(names[0]), pages = [], want = new Set(names), seen = new Set(performance.getEntriesByType("resource").filter((e) => e.name.startsWith(home)).map((e) => e.name.slice(home.length)).filter((a) => SEEN.test(a) && !OWN.test(a) && !ONCE.test(a)));

    /* الصفحات كلها من نسخة واحدة، وتطلب ملفي الأسرة باسميهما الآن */
    if (was.names !== names.join() || files.some((f) => !have.has(f))) for (const f of files) {
      await step(); let r = await ask(f), t = await r.text(); const mine = () => edition((/"(data\/live\.js[^"]*)"/.exec(t) || [])[1]);
      if (mine() !== now) { r = await ask(f, "reload"); t = await r.text(); if (mine() !== now) throw new Error(f + " is of another version"); }
      t = t.replace(/"data\/(people|live)\.js[^"]*"/g, (q, n) => '"' + names.find((a) => a.includes("/" + n + ".")) + '"'); for (const [, a] of t.matchAll(CALLED)) want.add(a);
      pages.push([f, new Response(t, { headers: HEADERS.filter((h) => r.headers.has(h)).map((h) => [h, r.headers.get(h)]) })]);
    }
    let art = [...have].filter((a) => ART.test(a)).length;
    for (const a of want) if (!have.has(a)) { await step(); await put(a, await ask(a)); }
    for (const a of seen) if (!have.has(a) && !want.has(a) && !(ART.test(a) && ++art > 40)) { await step(); const r = await ask(a).catch(() => null); if (r) await put(a, r); }
    for (const [f, r] of pages) await put(f, r);
    /* ثم يُرمى ما لا تطلبه صفحة منها: كل ما كان لنسخة سابقة من الموقع، وملفا الأسرة قبل آخر حفظ */
    await put("made", new Response(JSON.stringify({ at: Date.now(), names: names.join(), edition: now })));
    if (pages.length) for (const a of have) if (a !== "made" && !files.includes(a) && !want.has(a) && (OWN.test(a) || (was.edition !== now && !seen.has(a)))) await box.delete(home + a);
    if (!(await navigator.serviceWorker.getRegistration("./"))) await navigator.serviceWorker.register("push-sw.js", { scope: "./", updateViaCache: "none" });
  });
})();
