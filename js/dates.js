/* التاريخ الهجري بتقويم أم القرى والميلادي معه. لا يعرف شيئًا عن الصفحة ويعمل في المتصفح والخادم.
   اليوم نص مثل "2027-01-02" والشهر الهجري نص مثل "1448-07" */
(function (root) {
  "use strict";
  const DAY = 864e5, ZONE = "Asia/Riyadh";
  const MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
  const SOLAR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const WEEK = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const num = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

  const lunar = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
  const local = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
  const ms = (day) => Date.parse(day + "T00:00:00Z"), iso = (t) => new Date(t).toISOString().slice(0, 10);
  const add = (day, n) => iso(ms(day) + n * DAY);
  const weekday = (day) => new Date(ms(day)).getUTCDay();
  /* اليوم في الرياض */
  const today = (now) => local.format(now || new Date());

  function hijri(day) {
    const o = {};
    for (const p of lunar.formatToParts(ms(day))) o[p.type] = parseInt(p.value, 10);
    return { y: o.year, m: o.month, d: o.day };
  }

  /* ---------- الأشهر الهجرية ---------- */
  const key = (y, m) => y + "-" + String(m).padStart(2, "0");
  const split = (k) => k.split("-").map(Number);
  const monthOf = (day) => { const h = hijri(day); return key(h.y, h.m); };
  function moveMonth(k, n) { const [y, m] = split(k), i = y * 12 + m - 1 + n; return key(Math.floor(i / 12), (i % 12) + 1); }
  const gap = (a, b) => { const [y, m] = split(a), [v, w] = split(b); return (v - y) * 12 + w - m; };
  /* أول يوم في الشهر: تقدير من أول محرم ١٤٤٨هـ ثم تصحيح بالتقويم نفسه */
  const starts = new Map();
  function first(k) {
    if (starts.has(k)) return starts.get(k);
    const [y, m] = split(k);
    let day = iso(Date.UTC(2026, 5, 16) + Math.round(gap("1448-01", k) * 29.530588) * DAY);
    for (let i = 0; i < 6; i++) {
      const h = hijri(day);
      if (h.y === y && h.m === m) { day = add(day, 1 - h.d); break; }
      day = add(day, h.y * 12 + h.m < y * 12 + m ? 1 : -1);
    }
    starts.set(k, day);
    return day;
  }
  const last = (k) => add(first(moveMonth(k, 1)), -1);
  /* آخر سبت أو جمعة في الشهر الهجري */
  function lastOn(k, wd) { const end = last(k); return add(end, -((weekday(end) - wd + 7) % 7)); }

  /* هل مضى عيد هذه السنة الهجرية: بعد أول شوال بأسبوع */
  const eidOver = (y) => today() > add(first(key(y, 10)), 7);

  /* ---------- الكتابة ---------- */
  const monthName = (k) => { const [y, m] = split(k); return MONTHS[m - 1] + " " + num(y) + "هـ"; };
  const day = (d) => WEEK[weekday(d)];
  const say = (d) => { const h = hijri(d); return num(h.d) + " " + MONTHS[h.m - 1] + " " + num(h.y) + "هـ"; }; /* ٢٤ رجب ١٤٤٨هـ */
  const full = (d) => day(d) + " " + say(d); /* السبت ٢٤ رجب ١٤٤٨هـ */
  const solar = (d) => { const t = new Date(ms(d)); return num(t.getUTCDate()) + " " + SOLAR[t.getUTCMonth()] + " " + num(t.getUTCFullYear()) + "م"; };
  const clock = (t) => { const [h, m] = t.split(":").map(Number); return num(h % 12 || 12) + (m ? ":" + num(String(m).padStart(2, "0")) : "") + (h === 12 ? " ظهرًا" : h || m ? (h < 12 ? " صباحًا" : " مساءً") : " منتصف الليل"); };
  /* لحظة من وقت الرياض: ("2027-01-02", "21:15") */
  const moment = (d, t) => Date.parse(d + "T" + (t || "00:00") + ":00+03:00");

  /* موعد لتقويم الجوال. o: {id, name, day, time, place, link, note, sure}. يوم كامل حين لا يُعرف الوقت، ولا نكتب نهاية لأنها غير معروفة */
  function event(o, now) {
    const safe = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n"), stamp = (t) => new Date(+t).toISOString().replace(/[-:]|\.\d+/g, "");
    const size = (ch) => new TextEncoder().encode(ch).length;
    /* السطر لا يزيد عن ٧٥ بايت والبقية في سطر يبدأ بمسافة */
    const fold = (line) => { let out = "", n = 0; for (const ch of line) { if (n + size(ch) > 74) { out += "\r\n "; n = 1; } out += ch; n += size(ch); } return out; };
    const flat = (d) => d.replace(/-/g, "");
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Circle//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
      "UID:" + o.id + "@alfozan", "DTSTAMP:" + stamp(now || Date.now()),
      ...(o.time ? ["DTSTART:" + stamp(moment(o.day, o.time))] : ["DTSTART;VALUE=DATE:" + flat(o.day), "DTEND;VALUE=DATE:" + flat(add(o.day, 1))]),
      "SUMMARY:" + safe(o.name),
      o.place && "LOCATION:" + safe(o.place), o.link && "URL:" + o.link, o.note && "DESCRIPTION:" + safe(o.note),
      "STATUS:" + (o.sure ? "CONFIRMED" : "TENTATIVE"), "END:VEVENT", "END:VCALENDAR", ""].filter((x, i, a) => x || i === a.length - 1).map(fold).join("\r\n");
  }

  root.FzDates = { event, MONTHS, WEEK, SOLAR, num, add, weekday, today, hijri, monthOf, moveMonth, gap, first, last, lastOn, eidOver, monthName, day, say, full, solar, clock, moment };
})(typeof window === "undefined" ? globalThis : window);
