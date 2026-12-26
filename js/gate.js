/* اسم الزائر: نافذة واحدة فوق الشجرة أول ما يدخلها. يكتب اسمه ويختاره فيضيء مكانه، أو يؤجل، أو يرسل اسمه واسم أبيه إذا لم يجده.
     FzGate.fresh()            هل بقي أن يُسأل الزائر عن اسمه، ولا يُسأل إلا مرة وبعد أن يدخل
     FzGate.ask(نافذة, done)   done(p) لمن اختار اسمه، و done(null) لمن أغلقها
   ومن أرسل اسمه يعرف ما صار به من js/heard.js */
(function () {
  "use strict";
  const F = window.FZ, { el, me, kept, family, api, seek, heed } = window.FzUI, touch = matchMedia("(pointer:coarse)");
  const btn = (text, onclick, cls) => el("button", { type: "button", class: cls || "fz-btn fz-btn--secondary", onclick }, text);

  function ask(box, done) {
    let chosen = null, find = null, down = null;
    const end = (p) => { chosen = p || null; box.close(); };
    const title = (text) => el("h2", { id: box.id + "-h", tabindex: "-1" }, text);
    /* في الجوال تصعد النافذة إلى أول الشاشة مع أول كتابة وتبقى هناك، فلا يتحرك زر من تحت الإصبع إذا أُغلقت لوحة المفاتيح */
    const up = () => box.classList.add("is-up");
    const show = (focus, ...kids) => {
      box.classList.remove("is-up"); box.replaceChildren(el("div", { class: "gate__in" }, ...kids)); for (const i of box.querySelectorAll("input")) i.addEventListener("focus", up);
      focus.setAttribute("autofocus", ""); if (box.open) focus.focus({ preventScroll: true });
    };

    /* لوحة المفاتيح لا تظهر في الجوال حتى يلمس الخانة، وفي الكمبيوتر يكتب في الحال */
    function first() {
      find = seek({ id: "gate-q", label: "اكتب اسمك ليضيء مكانك في الشجرة", onPick(p) { me.set(p); end(p); } });
      const h = title("حيّاك الله");
      show(touch.matches ? h : find.input, h, find.box,
        el("div", { class: "gate__ways" }, btn("اسمي غير موجود", missing), btn("لاحقًا", () => end())));
    }

    function missing() {
      let father = null, busy = false;
      const said = el("p", { class: "status", role: "status" }), spot = el("div"), send = el("button", { type: "submit", class: "fz-btn" }, "إرسال");
      const name = el("input", { class: "fz-input", id: "gate-name", type: "text", maxlength: "60", autocomplete: "given-name", enterkeyhint: "next" });
      find = seek({ id: "gate-father", label: "اسم أبيك", placeholder: "اسمه واسم أبيه وجده", onPick(p) { father = p; draw(); } });
      find.input.maxLength = 120;
      function draw() {
        spot.replaceChildren(father
          ? el("div", { class: "fz-field" }, el("b", {}, "اسم أبيك"), el("div", { class: "chosen" }, el("span", {}, F.names(father, 4)), el("button", { type: "button", onclick() { father = null; draw(); find.input.focus(); } }, "تغيير")))
          : find.box);
      }
      draw();
      async function submit(e) {
        e.preventDefault();
        if (busy) return;
        const mine = name.value.trim(), dad = father ? F.names(father) : find.input.value.trim();
        name.setAttribute("aria-invalid", !mine); find.input.setAttribute("aria-invalid", !dad);
        if (!mine || !dad) { said.textContent = "تنبيه: اكتب " + (mine ? "اسم أبيك" : "اسمك"); (mine ? find.input : name).focus(); return; }
        busy = true; send.disabled = true; said.textContent = "جارٍ الإرسال";
        /* كلمة عشوائية تبقى حتى يصل الاسم، فإذا انقطع الاتصال قبل الرد لا يُكتب الطلب مرتين */
        const of = [mine, dad, father ? father.id : 0].join("|");
        let once = null; try { once = JSON.parse(kept.get("fz-join")); } catch (err) { /* نص تالف */ }
        if (!once || once.of !== of) { once = { of, t: [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("") }; kept.set("fz-join", JSON.stringify(once)); }
        try {
          const r = await api("send", { type: "join", name: mine, me: null, fields: { name: mine, father: dad, grand: "", fatherId: father ? father.id : null }, files: [], once: once.t });
          kept.set("fz-join", null);
          kept.set("fz-wait", JSON.stringify({ id: r.id, key: r.key, name: mine }));
          me.visit(); sent(); heed();
        } catch (err) { said.textContent = err.message; busy = false; send.disabled = false; }
      }
      show(name, title("أضف اسمك"), el("p", { class: "gate__say" }, "يصل اسمك إلى لجنة الأسرة ثم يُضاف إلى مكانه في الشجرة"),
        el("form", { class: "gate__form", novalidate: true, onsubmit: submit },
          el("div", { class: "fz-field" }, el("label", { for: "gate-name" }, "اسمك"), name), spot,
          el("p", { class: "fz-hint" }, "إن لم تجد أباك في القائمة فاكتب اسمه كاملًا"),
          el("div", { class: "row" }, send, btn("رجوع", first)), said));
    }

    function sent() {
      const h = title("وصلنا اسمك"); find = null;
      show(h, h, el("p", { class: "gate__say" }, "نضيفه بعد التأكد منه وحينها يُفتح لك مكانك في الشجرة على هذا الجهاز"), el("div", { class: "row" }, btn("عرض الشجرة", () => end(), "fz-btn")));
    }

    /* تُغلق بالضغط خارجها وبزر الرجوع في الجوال وبمفتاح Esc، إلا إذا كانت النتائج مفتوحة فهي التي تُغلق */
    box.onpointerdown = (e) => { down = e.target; };
    box.onclick = (e) => { if (e.target === box && down === box) end(); };
    box.oncancel = (e) => { if (find && find.input.getAttribute("aria-expanded") === "true") { e.preventDefault(); find.close(); } };
    box.onclose = () => { box.replaceChildren(); done(chosen); };
    first(); box.showModal(); kept.set("fz-asked", "1");
  }

  window.FzGate = { ask, fresh: () => family && !me.get() && !me.guest() && !kept.get("fz-asked") };
})();
