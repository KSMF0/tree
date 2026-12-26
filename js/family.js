/* عقل الشجرة: يقرأ الأسماء ويعرف النسب والبحث والقرابة. لا يعرف شيئًا عن شكل الصفحة. */
(function (root) {
  "use strict";

  /* الأسماء من people.js ثم ما عدّلته لوحة التحكم: رقم معروف يستبدل سطره ورقم جديد يُضاف */
  const people = new Map(), edits = (root.FZ_LIVE && root.FZ_LIVE.people) || {}, gone = new Set(edits.gone);
  for (const [id, f, name, extra] of [...root.FZ_PEOPLE, ...(edits.rows || [])]) if (!gone.has(id)) people.set(id, Object.assign({ id, f, name, sons: [] }, extra));
  for (const p of people.values()) if (people.has(p.f)) people.get(p.f).sons.push(p);
  /* من لا يصل نسبه إلى الجد الأول يُترك حتى يُصحح رقم أبيه */
  const linked = new Set([...people.values()].filter((p) => !p.f));
  for (const p of linked) for (const s of p.sons) linked.add(s);
  for (const p of [...people.values()]) if (!linked.has(p)) { console.warn("لا يوجد أب بالرقم " + p.f + " للاسم " + p.name + " رقم " + p.id); people.delete(p.id); }

  /* من الشخص إلى الجد الأول */
  function line(p) { const a = []; for (; p; p = people.get(p.f)) a.push(p); return a; }
  function below(p) { const a = []; (function walk(q) { for (const s of q.sons) { a.push(s); walk(s); } })(p); return a; }

  for (const p of people.values()) {
    p.gen = line(p).length; p.blur = p.name === "؟";
    /* أسماء بناته لمن طلب إظهارها، والعدد لا يقل عنها */
    if (p.daughters && p.daughters.length) p.girls = Math.max(p.girls || 0, p.daughters.length); else delete p.daughters;
  }

  const heads = root.FZ_CONFIG.branches.map((id) => people.get(id)).filter(Boolean);
  const branches = heads.map((p) => ({ head: p, size: below(p).length + 1 })).sort((a, b) => b.size - a.size);
  const branchOf = (p) => line(p).find((q) => heads.includes(q)) || null;

  /* ---------- النص ---------- */
  const num = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  /* forms: [مفرد، مثنى، جمع قلة، تمييز منصوب، مضاف إليه] */
  const FORMS = {
    name: ["اسم واحد", "اسمان", "أسماء", "اسمًا", "اسم"],
    son: ["ابن واحد", "ابنان", "أبناء", "ابنًا", "ابن"],
    man: ["فرد واحد", "فردان", "أفراد", "فردًا", "فرد"],
    gen: ["جيل واحد", "جيلان", "أجيال", "جيلًا", "جيل"],
    gens: ["جيل واحد", "جيلين", "أجيال", "جيلًا", "جيل"], /* بعد «في» */
  };
  function count(n, forms) {
    const f = FORMS[forms], r = n % 100;
    if (n === 1) return f[0];
    if (n === 2) return f[1];
    return num(n) + " " + (r >= 3 && r <= 10 ? f[2] : r > 10 ? f[3] : f[4]);
  }
  /* الكلمة وحدها حين يُكتب العدد في مكان آخر: ٩ فوق و«أجيال» تحت */
  const unit = (n, forms) => { const f = FORMS[forms], r = n % 100; return n === 1 || n === 2 ? f[4] : r >= 3 && r <= 10 ? f[2] : r > 10 ? f[3] : f[4]; };
  const percent = (part, all) => { const v = (part / all) * 100; return v > 0 && v < 1 ? "أقل من ١٪" : num(Math.round(v)) + "٪"; };
  const ordinal = (n) => ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر"][n] || num(n);

  const say = (p) => (p.blur ? "اسم غير واضح" : p.name);
  /* الاسم بن الأب بن الجد … بعدد أسماء n أو كاملًا */
  const names = (p, n) => line(p).slice(0, n || undefined).map((q, i) => (i ? (i === 1 && p.girl ? " بنت " : " بن ") : "") + say(q)).join("");
  const fullName = (p) => names(p, 3) + (p.gen > 1 ? " الفوزان" : "");
  /* اسم الفرع كما تُعرف به الأسر، فذرية عبدالرحمن هم العبدالرحمن. ويمكن تغييره من config.js */
  const clan = (p) => (root.FZ_CONFIG.labels || {})[p.id] || (/^ال/.test(p.name) ? p.name : "ال" + p.name);

  /* ---------- البحث ---------- */
  function plain(s) {
    return String(s)
      .replace(/[\u064B-\u0652\u0670\u0640\u200c-\u200f]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه").replace(/ک/g, "ك").replace(/ی/g, "ي")
      .replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ").trim()
      .replace(/(^| )عبد (?=\S)/g, "$1عبد");
  }
  for (const p of people.values()) { p.key = plain(p.name).replace(/ /g, ""); p.also = (p.guess || []).map((g) => plain(g).replace(/ /g, "")); }

  /* ومن كُتبت أسماؤهن من البنات، ولكل منهن ورقة. رقمها من رقم أبيها وترتيبها */
  const daughters = new Map([...people.values()].filter((p) => p.daughters).map((p) => [p, p.daughters.map((name, n) => ({ id: `g${p.id}-${n}`, f: p.id, p, n, name, gen: p.gen + 1, girl: true, sons: [], key: plain(name).replace(/ /g, ""), also: [] }))]));
  const girls = (list) => list.flatMap((p) => daughters.get(p) || []);
  /* رابط بطاقة كل واحد. وللبنت رقم أبيها وترتيبها ثم حرف يُحسب من اسمها ولا يدل عليه: إذا تغيّر الترتيب بعد أن أُرسل الرابط فُتحت بطاقتها هي، ومن لم تُعرف فُتحت بطاقة أبيها لا بطاقة أختها */
  const trace = (g) => ([...g.key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 46649, 7) % 36).toString(36);
  const link = (p) => (p.girl ? `#g=${p.f}-${p.n}-${trace(p)}` : "#p=" + p.id);
  function daughter(key) {
    const [, f, n, t] = /^(\d+)-(\d+)(?:-(\w))?$/.exec(key) || [], L = girls([people.get(+f)]), her = L[n];
    if (!t || (her && trace(her) === t)) return her;
    const like = L.filter((g) => trace(g) === t); return like.length === 1 ? like[0] : undefined;
  }

  /* حرف واحد زائد أو ناقص أو مبدّل */
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 3) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (i === a.length && i === b.length) return true;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }

  /* 0 مطابق، 1 بداية اسم لم يكتمل، 2 اسم محتمل، 6 خطأ حرف، -1 لا يطابق */
  function match(p, t, partial, loose) {
    if (p.key === t) return 0;
    if (partial && p.key.startsWith(t)) return 1;
    if (p.also.some((k) => k === t || (partial && t.length > 1 && k.startsWith(t)))) return 2;
    if (loose && near(p.key, t)) return 6;
    return -1;
  }

  const FAMILY = "الفوزان";
  function parse(q) {
    let words = plain(q).split(" ").filter((w) => w && w !== "بن" && w !== "ابن" && w !== "بنت" && w !== "ال" && w !== "ولد");
    const open = !/\s$/.test(q);
    let son = null;
    const k = words.findIndex((w) => w === "ابو" || w === "ابا" || w === "ابي" || w === "بو");
    if (k >= 0) { son = words[k + 1] || ""; words.splice(k, 2); }
    /* اسم العائلة لا يفيد البحث حتى وهو يُكتب حرفًا حرفًا */
    words = words.filter((w, i) => w !== FAMILY && !(open && i && i === words.length - 1 && w.length > 2 && FAMILY.startsWith(w)));
    return { words, son, open };
  }

  /* السعد ← سعد والعبدالرحمن ← عبدالرحمن والبراهيم ← إبراهيم */
  const bare = (w) => { const b = w.length > 4 && w.startsWith("ال") ? w.slice(2) : ""; return b === "براهيم" ? "ابراهيم" : b; };
  function fit(p, w, partial, loose) {
    const a = match(p, w, partial, loose), b = bare(w), c = b ? match(p, b, partial, loose) : -1;
    return a < 0 ? c : c < 0 ? a : Math.min(a, c);
  }

  /* كل كلمة رجل مختلف في خط نسبه: متتابعون كما كُتبوا، ثم بترتيبهم وبينهم أجيال، ثم بغير الترتيب. ولكل درجة ألف فلا تختلط بما قبلها */
  const RUNG = 1000;
  function rate(p, words, open, loose) {
    const L = line(p), n = words.length, part = (i) => open && i === n - 1;
    let at = 0, score = 0, leap = 0, i = 0;
    for (; i < n; i++) {
      let m = -1, from = at;
      for (; at < L.length; at++) { m = fit(L[at], words[i], part(i), loose); if (m >= 0 || !i) break; }
      if (m < 0) break;
      if (at > from) leap = RUNG;
      score += m + (at - from) * 4; at++;
    }
    if (i === n) return leap + score;
    if (n < 2) return -1;
    /* بغير الترتيب: اسمه هو لا بد أن يكون من الكلمات */
    let best = -1;
    for (let own = 0; own < n; own++) {
      const m = fit(p, words[own], part(own), loose); if (m < 0) continue;
      const used = new Set([0]); let sum = 2 * RUNG + own * 10 + m, ok = true;
      for (let j = 0; j < n && ok; j++) {
        if (j === own) continue;
        const k = L.findIndex((q, x) => !used.has(x) && fit(q, words[j], part(j), loose) >= 0);
        if (k < 0) ok = false; else { used.add(k); sum += k * 2 + fit(L[k], words[j], part(j), loose); }
      }
      if (ok && (best < 0 || sum < best)) best = sum;
    }
    return best;
  }

  /* يقبل: اسم، اسم بن أب بن جد، اسم وجد مع تجاوز أجيال، الأسماء بغير ترتيبها، اسم العائلة في الآخر، أبو فلان.
     ومن وُجد نسبه كما كُتب لا يظهر معه من تجاوز جيلًا أو خالف الترتيب. والبنات لمن طلبهن، فاختيار أب أو زائر من الرجال */
  function search(q, everybody) {
    const { words, son, open } = parse(q);
    if (!words.length && !son) return [];
    const run = (loose) => {
      const out = [];
      for (const p of everybody ? [...people.values(), ...girls([...people.values()])] : people.values()) {
        let score = 0;
        if (son !== null) {
          const m = p.sons.map((s) => (son ? match(s, son, open && !words.length, loose) : -1)).filter((v) => v >= 0);
          if (!m.length) continue;
          score = Math.min(...m);
        }
        const r = words.length ? rate(p, words, open, loose) : 0;
        if (r >= 0) out.push({ p, score: score + r });
      }
      const rung = (r) => Math.floor(r.score / RUNG), best = Math.min(...out.map(rung));
      return out.filter((r) => rung(r) === best).sort((a, b) => a.score - b.score || a.p.gen - b.p.gen || !!a.p.girl - !!b.p.girl || (a.p.girl ? a.p.f - b.p.f || a.p.n - b.p.n : a.p.id - b.p.id)).map((r) => r.p);
    };
    const exact = run(false);
    return exact.length ? exact : run(true);
  }
  /* كل من يبدأ نسبه بهذه الأسماء متتابعة: الاسم ثم اسم الأب ثم الجد */
  function like(q) { const { words } = parse(q + " "); return [...people.values()].filter((p) => { const L = line(p); return words.length && words.every((w, i) => L[i] && fit(L[i], w) === 0); }); }

  /* ---------- القرابة ---------- */
  /* والد، جد، جد والد، جد جد … ثم صاحب القرابة: كاف أو هاء أو اسم */
  const own = (words, who) => words.join(" ") + (who.length === 1 ? who : " " + who);
  const up = (k, who) => own([...Array(k >> 1).fill("جد"), ...(k % 2 ? ["والد"] : [])], who);
  const downWords = (k) => [...(k % 2 ? ["ابن"] : []), ...Array(k >> 1).fill("حفيد")];
  /* «جد جد» و«حفيد حفيد» آخر ما يُفهم من أول قراءة، وما بعدهما يُذكر بعدد الأجيال */
  const FAR = 5, gens = (n) => (["خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"][n - FAR] || num(n)) + " " + unit(n, "gen");
  const under = (k, who) => (k < FAR ? own(downWords(k), who) : "من " + (who === "ك" ? "ذريتك" : "ذرية " + who) + " بعد " + gens(k));

  function meet(a, b) {
    const la = line(a), lb = line(b);
    const i = la.findIndex((p) => lb.includes(p));
    return { common: la[i], a: i, b: lb.indexOf(la[i]), la: la.slice(0, i + 1), lb: lb.slice(0, lb.indexOf(la[i]) + 1) };
  }

  /* أقصر اسم يفرّق بين الاثنين ولا يقل عن n. ومن تطابق نسبهما كله لا يفرّقهما الطول، والاسم غير الواضح يُعرف بأبيه */
  function apart(a, b, n) {
    const least = n, most = Math.max(a.gen, b.gen);
    while (n <= most && names(a, n) === names(b, n)) n++;
    if (n > most) n = least;
    return [a, b].map((p) => names(p, p.blur ? Math.max(n, 2) : n));
  }

  /* قرابة b من a: «فلان ابن أخ فلان». إذا you صار الكلام موجّهًا إلى a، و least أقل عدد أسماء يُذكر به كل واحد */
  function relation(a, b, you, least) {
    const m = meet(a, b), x = m.a, y = m.b;
    let [an, bn] = apart(a, b, least || 1);
    /* الأب وابنه والأخوان: يكفي اسم أحدهما وحده بلا اسم أبيه، حتى لا يُكرر الاسم بعد «ابن» */
    if (x < 2 && y < 2) { if (y && say(b) !== an) bn = say(b); else if (!y && say(a) !== bn) an = say(a); }
    const who = you ? "ك" : an, his = you ? "ه" : bn;
    const uncle = you ? "عمك" : "عم " + an, cousin = "ابن " + uncle;
    let t, direct = true; /* direct: النص يصف b نفسه لا والده أو جده */
    if (!x && !y) t = you ? "أنت" : "الشخص نفسه";
    else if (!y) t = x < FAR ? up(x, who) : "من " + own(["أجداد"], who) + " قبل " + gens(x);
    else if (!x) t = under(y, who);
    else if (x === 1 && y === 1) t = you ? "أخوك" : "أخو " + an;
    else if (x === 1) t = under(y - 1, you ? "أخيك" : "أخ " + an); /* «أخ» لا «أخي»: تُقرأ الثانية كأنها أخو المتكلم */
    else if (y === 1) t = x === 2 ? uncle : x - 2 < FAR ? "عم " + up(x - 2, who) : "من أعمام " + own(["أجداد"], who) + " قبل " + gens(x - y);
    else if (y === 2) t = x === 2 ? cousin : x - 2 < FAR ? "ابن عم " + up(x - 2, who) : "من أبناء عم " + own(["أجداد"], who) + " قبل " + gens(x - y);
    else if (x === 2 && y - 2 >= FAR) t = under(y - 2, cousin);
    /* «جد جده ابن عم جد والدك» لغز، فيكفي أنه من أبناء العمومة ومعه الجد الذي يلتقيان فيه */
    else if (Math.max(x, y) - 2 >= FAR || (x !== y && Math.min(x, y) > 4)) t = you ? "من أبناء عمومتك" : "من أبناء عمومة " + an;
    else {
      direct = false;
      if (x === 2) t = up(y - 2, his) + " " + cousin;
      else if (x === y) t = up(y - 2, his) + " و" + up(x - 2, who) + " ابنا عم";
      else t = up(y - 2, his) + " ابن عم " + up(x - 2, who);
    }
    return Object.assign(m, { text: t, direct, sentence: x + y && you ? say(b) + " " + t : direct && !you ? bn + " " + t : t, straight: !x || !y, an, bn });
  }

  /* ---------- أسماء متكررة ---------- */
  const byName = new Map();
  for (const p of people.values()) if (!p.blur) (byName.get(p.name) || byName.set(p.name, []).get(p.name)).push(p);

  /* ---------- الإحصائيات: لأي جد مع ذريته ---------- */
  const founder = [...people.values()].find((p) => !p.f);
  function stats(p) {
    const all = [p, ...below(p)], tally = new Map(), gens = [];
    for (const q of all) { if (!q.blur) tally.set(q.name, (tally.get(q.name) || 0) + 1); (gens[q.gen - p.gen] = gens[q.gen - p.gen] || []).push(q); }
    const list = [...tally].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size || a.name.localeCompare(b.name, "ar"));
    const parts = p === founder ? branches : p.sons.map((q) => ({ head: q, size: below(q).length + 1 })).sort((a, b) => b.size - a.size);
    const most = Math.max(...all.map((q) => q.sons.length));
    const girls = all.filter((q) => q.girls);
    return {
      p, all, size: all.length, gens, names: list, parts,
      most, fathers: most > 1 ? all.filter((q) => q.sons.length === most) : [],
      /* اسمه مثل اسم جده */
      namesakes: all.filter((q) => { const f = people.get(q.f), g = f && people.get(f.f); return g && !q.blur && g.name === q.name; }),
      once: all.filter((q) => tally.get(q.name) === 1),
      girls, daughters: girls.reduce((n, q) => n + q.girls, 0),
    };
  }

  root.FZ = {
    people, get: (id) => people.get(+id), line, below, girls, daughter, link, branches, branchOf, byName,
    total: people.size,
    num, count, unit, percent, ordinal, say, names, fullName, clan, plain, search, like, relation, stats, founder,
    roots: root.FZ_CONFIG.roots || [], /* الأجداد على الجذور من سعيد إلى إسماعيل عليه السلام */
    father: (p) => people.get(p.f) || null,
    brothers: (p) => (p.f ? people.get(p.f).sons.filter((q) => q !== p) : []),
    uncles: (p) => { const f = people.get(p.f); return f && f.f ? people.get(f.f).sons.filter((q) => q !== f) : []; },
    cousins(p) { return this.uncles(p).flatMap((u) => u.sons); },
  };
})(typeof window === "undefined" ? globalThis : window);
