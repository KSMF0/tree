/* السنوات المتسلسلة في صفحة ديرتنا. الخط نفسه قائمة تُسحب وتعمل بلا هذا الملف، وهنا زرّا التنقل حين لا تتسع الشاشة للسنوات كلها،
   ومعيّن السنة يمتلئ إذا ظهرت كاملة */
(function () {
  "use strict";
  const { arrows } = window.FzUI, calm = matchMedia("(prefers-reduced-motion:reduce)");

  function start(box) {
    const track = box.querySelector(".line__track"), items = [...track.children];
    const max = () => track.scrollWidth - track.clientWidth, at = () => Math.abs(track.scrollLeft);
    /* الزر ينقل بعدد السنوات الظاهرة */
    const turn = (by) => { const w = items[0].offsetWidth; track.scrollBy({ left: -by * w * Math.max(1, Math.floor(track.clientWidth / w) - 1), behavior: calm.matches ? "auto" : "smooth" }); };
    const move = arrows("السنوات السابقة", "السنوات التالية", turn);
    box.querySelector(".across").append(move.box);
    function look() {
      const long = max() > 2;
      box.classList.toggle("is-long", long); track.tabIndex = long ? 0 : -1;
      move.set(at() < 2, at() > max() - 2);
    }
    track.addEventListener("scroll", look, { passive: true });
    new ResizeObserver(look).observe(track);
    const eye = new IntersectionObserver((list) => { for (const e of list) e.target.classList.toggle("is-on", e.intersectionRatio > 0.97); }, { root: track, threshold: [0, 0.97, 1] });
    for (const li of items) eye.observe(li);
    look();
  }
  document.querySelectorAll(".line").forEach(start);
})();
