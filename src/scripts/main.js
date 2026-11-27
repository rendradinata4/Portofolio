/* main.js — reveal saat scroll + toast "coming soon" */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.initReveal = function (root) {
    const els = (root || document).querySelectorAll(".reveal:not(.is-visible)");
    if (reduce || !("IntersectionObserver" in window)) return els.forEach((el) => el.classList.add("is-visible"));
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
  };
  window.initReveal();

  let toast, timer;
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-coming-soon]");
    if (!link) return;
    e.preventDefault();
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = link.dataset.comingSoon;
    toast.classList.add("is-visible");
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
  });
})();