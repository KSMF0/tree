/* تحريك الشجرة بالإصبع والفأرة ولوحة المفاتيح، كما تتحرك الخرائط والصور في الجوال: تتبع الإصبع، وتنزلق بما بقي من سرعتها إذا تُركت،
   وتثقل إذا جاوزت حدها ثم ترجع إليه. والحدود نفسها في edges من tree-view.js.
   الاستعمال: FzTreeMove(view, { pos, look, leave, choose }) من tree-view.js نفسه */
(function () {
  "use strict";
  const SLOP = { mouse: 4, touch: 10 };  /* كم تتحرك الإصبع قبل أن يصير الضغط سحبًا */
  const SLIDE = 400;                     /* بالملّي ثانية: كلما زادت طال الانزلاق بعد ترك الإصبع */
  const SPRING = 0.011, HEAVY = 0.55;    /* سرعة الرجوع إلى الحد، وثقل السحب بعده */
  const REST = 140;                      /* إصبع لم تتحرك هذه المدة تُرسم الشجرة تحتها بكل وضوحها */
  const TWICE = 380;                     /* لمستان بينهما أقل من هذه المدة لمسة واحدة: لا تختار الثانية اسمًا آخر، وعلى الفراغ تكبّر */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ما جاوز الحد يُرى منه بعضه، وكلما زاد ثقل. over بنقاط الشاشة وsize طول الشاشة، و loose عكسها */
  const heavy = (over, size) => (1 - 1 / ((over * HEAVY) / size + 1)) * size, loose = (seen, size) => (size / HEAVY) * (1 / (1 - Math.min(seen / size, 0.95)) - 1);
  const bend = (v, [a, b], z, size, how) => (v < a ? a - how((a - v) * z, size) / z : v > b ? b + how((v - b) * z, size) / z : v);

  window.FzTreeMove = function (view, { pos, look, leave, choose }) {
    const c = view.c;
    let fingers = [];                /* أماكن الأصابع على الشجرة الآن */
    let from = null;                 /* حال الشجرة حين بدأ السحب: مكان العين ووسط الأصابع والمسافة بينها */
    let trail = [], moved = 0, caught = false, slop = SLOP.touch, more = [0, 0, 0, 0], last = [0, 0];
    const middle = (P) => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length], apart = (P) => Math.max(24, Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]));

    /* يبدأ من جديد كلما زادت إصبع أو نقصت، فلا تقفز الشجرة */
    function begin() {
      const P = fingers, i = view.inset(), z = view.cam.z, E = view.edges(z, i, more);
      from = { i, z, min: view.minZ(i), max: view.maxZ(), x: bend(view.cam.x, E[0], z, view.w, loose), y: bend(view.cam.y, E[1], z, view.h, loose), m: middle(P), q: P.length > 1 ? apart(P) : 0 };
      trail = [];
    }
    function follow(at) {
      const P = fingers, m = middle(P), { min, max } = from; let z = from.z;
      if (P.length > 1) { z *= apart(P) / from.q; if (z > max) z = max * (z / max) ** 0.3; else if (z < min) z = min * (z / min) ** 0.3; }
      /* ما كان تحت وسط الأصابع يبقى تحته */
      const x = from.x + (from.m[0] - view.w / 2) / from.z - (m[0] - view.w / 2) / z, y = from.y + (from.m[1] - view.h / 2) / from.z - (m[1] - view.h / 2) / z, E = view.edges(z, from.i, more);
      view.cam = { x: bend(x, E[0], z, view.w, heavy), y: bend(y, E[1], z, view.h, heavy), z }; view.aim = null; last = m;
      if (z > min * 1.001 || view.low()) view.atHome = false; /* الشجرة كاملةً ترجع إلى مكانها حين تُترك */
      trail.push([at, ...m]); while (trail.length > 2 && at - trail[0][0] > 100) trail.shift();
      clearTimeout(view.calm); view.calm = setTimeout(() => { view.moving = false; view.draw(); }, REST);
      view.moving = true; view.draw();
    }
    /* سرعة الإصبع حين تُركت بنقاط الشاشة في الملّي ثانية */
    function speed(at) {
      const a = trail[0], b = trail.at(-1); if (trail.length < 2 || at - b[0] > 50 || b[0] - a[0] < 12) return [0, 0];
      return [1, 2].map((n) => clamp((b[n] - a[n]) / (b[0] - a[0]), -6, 6));
    }

    /* ---------- بعد ترك الإصبع ---------- */
    function settle() { view.stop(); view.plan = null; view.draw(); } /* تغيّر المكان فتُختار أماكن الأسماء من جديد */
    function release(vx, vy) {
      const i = view.inset(), z = view.cam.z, min = view.minZ(i), max = view.maxZ();
      if (z <= min * 1.02 && !view.low()) { view.home(still() ? 0 : 380); return; }
      if (z > max || z < min) { const to = clamp(z, min, max); view.go(view.hold({ x: view.cam.x + (last[0] - view.w / 2) * (1 / z - 1 / to), y: view.cam.y + (last[1] - view.h / 2) * (1 / z - 1 / to), z: to }, i, more), 320); return; }
      const E = view.edges(z, i, more), sides = [["x", vx], ["y", vy]].map(([n, v], j) => ({ n, v: -v, p: view.cam[n] * z, a: E[j][0] * z, b: E[j][1] * z }));
      if (still() || Math.hypot(vx, vy) < 0.05) for (const s of sides) s.v = 0;
      if (sides.every((s) => !s.v && s.p >= s.a - 0.3 && s.p <= s.b + 0.3)) { settle(); return; }
      view.run((dt) => {
        let on = false;
        for (const s of sides) {
          for (let left = dt; left > 0; left -= 4) { /* داخل الحد تتمهل، وخارجه يردها إليه ما يشبه النابض بلا ارتداد */
            const h = Math.min(4, left), o = s.p < s.a ? s.p - s.a : s.p > s.b ? s.p - s.b : 0;
            if (o) s.v -= (SPRING * SPRING * o + 2 * SPRING * s.v) * h; else s.v *= Math.exp(-h / SLIDE);
            s.p += s.v * h;
          }
          const o = s.p < s.a ? s.p - s.a : s.p > s.b ? s.p - s.b : 0;
          if (Math.abs(s.v) > 0.015 || Math.abs(o) > 0.3) on = true; else { s.v = 0; s.p -= o; }
        }
        view.cam = { x: sides[0].p / z, y: sides[1].p / z, z }; if (!on) view.plan = null;
        return on;
      });
    }

    /* إصبع جديدة نزلت، أو أصابع تغيّر عددها */
    function press(P, kind) {
      const first = !fingers.length, sliding = view.moving && !view.flying && first; view.stop(); view.aim = null; fingers = P;
      if (first && P.length === 1) {
        moved = 0; caught = sliding; slop = SLOP[kind]; /* لمسة توقف الشجرة وهي تنزلق ليست اختيارًا */
        if (!sliding) { const z = view.cam.z, E = view.edges(z), C = [view.cam.x, view.cam.y]; more = [0, 1, 2, 3].map((n) => Math.max(0, (n < 2 ? E[n][0] - C[n] : C[n - 2] - E[n - 2][1]) * z)); } /* مكان اختير لاسم في طرف الشجرة لا تُردّ عنه */
      } else moved = 99;
      begin();
    }
    function move(P, at) {
      fingers = P;
      if (moved <= slop) {
        const p = P[0], [x, y] = from.m, far = Math.hypot(p[0] - x, p[1] - y); moved = Math.max(moved, far); if (moved <= slop) return;
        begin(); from.m = [x + ((p[0] - x) * slop) / far, y + ((p[1] - y) * slop) / far]; leave(); c.style.cursor = "grabbing"; /* من هنا يبدأ السحب، بلا قفزة */
      }
      follow(at);
    }
    /* رُفعت آخر إصبع. up: رفعها صاحبها، وإلا فقد أخذها النظام */
    function lift(at, up) {
      const p = fingers[0]; fingers = [];
      c.style.cursor = "grab"; clearTimeout(view.calm);
      if (moved > slop) release(...(up ? speed(at) : [0, 0]));
      else if (caught) release(0, 0);
      else if (up) tap = { at, p, id: choose(p) };
    }

    /* الأصابع تُقرأ كلها من targetTouches في كل حدث كما هي على الشاشة الآن، ولا تُعدّ واحدة واحدة: إصبع لم يخبر الآيفون برفعها كانت تبقى محسوبة فيعلق التكبير وينعكس */
    let names = "", at0 = null, deaf = false, tap = { at: -1e9, p: [0, 0], id: null };
    const hands = (e) => {
      e.preventDefault(); if (!names) at0 = c.getBoundingClientRect(); /* مكان الشجرة من الصفحة يُقرأ مرة لكل لمسة */
      const T = [...e.targetTouches], now = T.map((t) => t.identifier).join(), P = T.map((t) => [t.clientX - at0.left, t.clientY - at0.top]);
      if (now === names) { if (P.length && !deaf) move(P, e.timeStamp); return; }
      if (!names && P.length === 1 && e.timeStamp - tap.at < TWICE && Math.hypot(P[0][0] - tap.p[0], P[0][1] - tap.p[1]) < 40) { deaf = true; if (!tap.id) view.zoomBy(2, ...P[0], 300); }
      names = now; if (deaf) { deaf = names !== ""; return; }
      if (P.length) press(P, "touch"); else if (fingers.length) lift(e.timeStamp, e.type === "touchend");
    };
    for (const e of ["touchstart", "touchmove", "touchend", "touchcancel"]) c.addEventListener(e, hands, { passive: false });

    /* والفأرة والقلم */
    let held = null; const hand = (e) => e.pointerType !== "touch";
    c.addEventListener("pointerdown", (e) => { if (!hand(e) || e.button || fingers.length) return; c.setPointerCapture(held = e.pointerId); press([pos(e)], "mouse"); });
    c.addEventListener("pointermove", (e) => { if (!hand(e)) return; if (held === e.pointerId) move([pos(e)], e.timeStamp); else if (e.pointerType === "mouse") look(pos(e)); });
    for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, (e) => { if (held !== e.pointerId) return; held = null; fingers = [pos(e)]; lift(e.timeStamp, n === "pointerup"); });

    /* عجلة الفأرة ولوحة اللمس في الكمبيوتر: يُقرَّب إلى ما طُلب برفق مهما كانت درجات العجلة */
    let goal = 0, at = [0, 0], rolling = false;
    c.addEventListener("wheel", (e) => {
      e.preventDefault(); if (fingers.length) return;
      const i = view.inset(), min = view.minZ(i), max = view.maxZ(); if (!rolling || !view.moving) goal = view.cam.z;
      goal = clamp(goal * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.008 : 0.0016)), min, max); at = pos(e); leave();
      const near = (dt) => {
        const { x, y, z } = view.cam, to = Math.abs(Math.log(goal / z)) < 0.004 ? goal : z * (goal / z) ** (1 - Math.exp(-dt / 55)), by = 1 / z - 1 / to;
        view.aim = null; view.cam = view.hold({ x: x + (at[0] - view.w / 2) * by, y: y + (at[1] - view.h / 2) * by, z: to }, i); view.atHome = false;
        if (to !== goal) return true;
        rolling = false; view.plan = null; if (goal === min && !view.low()) view.home(0); return false;
      };
      if (still()) near(1e4); else if (!rolling || !view.moving) { rolling = true; view.run(near); }
      if (still()) settle();
    }, { passive: false });
    c.addEventListener("dblclick", (e) => { const p = pos(e); view.zoomBy(2, p[0], p[1], 300); });

    c.addEventListener("keydown", (e) => {
      const o = view.flying && view.aim ? view.aim : view.cam, s = 90 / o.z, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
      if (m) { view.go(view.hold({ x: o.x + m[0], y: o.y + m[1], z: o.z }), 220); e.preventDefault(); }
      else if (e.key === "+" || e.key === "=") view.zoomBy(1.4, undefined, undefined, 220);
      else if (e.key === "-") view.zoomBy(1 / 1.4, undefined, undefined, 220);
      else if (e.key === "0") view.home(300);
    });
  };
})();
