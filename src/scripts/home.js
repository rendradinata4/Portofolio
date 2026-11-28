/* home.js — isi dinamis landing page (index.html):
   1) Angka statistik   → #stats-list
   2) Featured carousel → #car-track  (tak berujung, bisa di-drag, autoplay, keyboard)
   3) Deretan gambar    → #rows       (dua baris berjalan berlawanan arah)
   4) Skills            → #svc        (kartu skill + Tools + Languages)

   Butuh (urutan <script> di index.html sudah benar):
   site.js (SKILLS, TOOLS, LANGS, STATS) · layout.js (esc, imageHTML) · main.js (initReveal) · projects.js (projects, CATEGORIES, categoryOf)
   Pasang SESUDAH projects.js dan SEBELUM hero.js / motion.js. */
(function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const reveal = (el) => { if (el && window.initReveal) window.initReveal(el); };

  /* ---------- 1. Angka statistik ---------- */
  const stats = $("stats-list");
  if (stats && typeof STATS !== "undefined") {
    stats.innerHTML = STATS.map(([n, label]) => `<div class="stat reveal"><strong>${esc(n)}</strong><span>${esc(label)}</span></div>`).join("");
    reveal(stats);
  }

  /* ---------- 2. Featured carousel ---------- */
  const car = document.querySelector("#featured .car");
  const track = $("car-track");
  if (car && track && typeof projects !== "undefined") {
    // Preview Featured: ambil project berlabel featured, paling baru dulu, digilir antar bidang
    // (Design → Development → Data → Design → ...) sampai terkumpul FEATURED_MAX project.
    const FEATURED_MAX = 10;                          // ubah angka ini untuk menambah / mengurangi jumlah kartu
    const perCat = Object.keys(CATEGORIES).map((cat) =>
      projects.filter((p) => p.featured && p.category === cat).reverse()
    );
    const list = [];
    for (let i = 0; list.length < FEATURED_MAX && perCat.some((a) => i < a.length); i++)
      perCat.forEach((a) => { if (i < a.length && list.length < FEATURED_MAX) list.push(a[i]); });
    const N = list.length;

    if (N) {
      const K = N >= 6 ? 3 : 5;                       // jumlah salinan daftar supaya putaran tak berujung selalu punya kartu di kiri & kanan
      const base = Math.floor(K / 2) * N;             // posisi awal = salinan tengah
      const cardHTML = (p, clone) => {
        const c = categoryOf(p);
        return `<a class="pcard" href="project.html?id=${encodeURIComponent(p.id)}" draggable="false"${clone ? ' tabindex="-1" aria-hidden="true"' : ""}>
          <div class="pcard__thumb">${imageHTML(p.cover, `${p.title} — cover`, p.title)}</div>
          <div class="pcard__body">
            <div class="pcard__tags"><span class="tag tag--${c.slug}">${esc(p.category)}</span><span class="tag">${esc(p.year)}</span></div>
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.summary)}</p>
            <span class="pcard__go">View project →</span>
          </div>
        </a>`;
      };
      track.innerHTML = Array.from({ length: K }, (_, k) => list.map((p) => cardHTML(p, k !== Math.floor(K / 2))).join("")).join("");
      const cards = [...track.children];

      let pos = base, target = base, step = 0, active = -1, raf = 0;
      let dragging = false, moved = 0, startX = 0, startPos = 0, lastX = 0, lastT = 0, vel = 0, hover = false, inView = true;

      function wrap() {                                // jaga pos tetap di salinan tengah (lompatan tak terlihat karena salinannya identik)
        const s = pos < base ? N : pos >= base + N ? -N : 0;
        if (s) { pos += s; target += s; startPos += s; }
      }
      function render() {
        const w = cards[0].offsetWidth;
        track.style.transform = `translate3d(${car.clientWidth / 2 - (pos * step + w / 2)}px,0,0)`;
        const a = Math.round(pos);
        if (a !== active) {
          if (cards[active]) cards[active].classList.remove("is-active");
          cards[a].classList.add("is-active");
          active = a;
        }
      }
      function measure() {
        const cs = getComputedStyle(track);
        step = cards[0].offsetWidth + (parseFloat(cs.columnGap || cs.gap) || 16);
        render();
      }
      function loop() {
        raf = 0;
        if (dragging) return;
        const d = target - pos;
        if (Math.abs(d) < 0.001) { pos = target; wrap(); render(); return; }
        pos += reduce ? d : d * 0.12;
        wrap(); render();
        raf = requestAnimationFrame(loop);
      }
      const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
      const go = (d) => { target = Math.round(target) + d; kick(); };

      /* drag / swipe */
      car.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        dragging = true; moved = 0; vel = 0;
        startX = lastX = e.clientX; lastT = e.timeStamp; startPos = pos;
        car.classList.add("is-dragging");
      });
      addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        moved = Math.max(moved, Math.abs(dx));
        const dt = e.timeStamp - lastT;
        if (dt > 0) vel = vel * 0.6 + (-(e.clientX - lastX) / step / dt) * 0.4;   // kartu per ms
        lastX = e.clientX; lastT = e.timeStamp;
        pos = startPos - dx / step;
        wrap(); render();
      }, { passive: true });
      const release = () => {
        if (!dragging) return;
        dragging = false;
        car.classList.remove("is-dragging");
        const fling = Math.max(-2, Math.min(2, vel * 260));
        target = Math.round(pos + (moved > 6 ? fling : 0));
        kick();
      };
      addEventListener("pointerup", release);
      addEventListener("pointercancel", release);

      /* klik: kartu di tengah → buka project; kartu lain → geser ke tengah; setelah drag → jangan buka */
      car.addEventListener("click", (e) => {
        const card = e.target.closest(".pcard");
        if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; return; }
        if (card && !card.classList.contains("is-active")) {
          e.preventDefault(); e.stopPropagation();
          target = cards.indexOf(card); kick();
        }
      }, true);
      car.addEventListener("dragstart", (e) => e.preventDefault());

      /* keyboard */
      car.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      });

      /* autoplay (berhenti saat di-hover, di-fokus, di-drag, di luar layar, tab tersembunyi, atau "kurangi gerakan") */
      car.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hover = true; });
      car.addEventListener("pointerleave", () => { hover = false; });
      if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => { inView = en.isIntersecting; }).observe(car);
      if (!reduce) setInterval(() => {
        if (!dragging && !hover && inView && !document.hidden && !car.matches(":focus-within")) go(1);
      }, 4500);

      if ("ResizeObserver" in window) new ResizeObserver(measure).observe(car); else addEventListener("resize", measure);
      measure();
    }
  }

  /* ---------- 3. Deretan gambar berjalan ---------- */
  const rows = $("rows");
  if (rows && typeof projects !== "undefined") {
    // ambil gambar galeri secara bergantian antar-project supaya beragam
    const pics = [];
    for (let k = 0; k < 4; k++) projects.forEach((p) => { const g = (p.gallery || [])[k]; if (g) pics.push({ src: g, p }); });
    const picked = pics.slice(0, 36);
    if (picked.length) {
      rows.setAttribute("aria-hidden", "true");        // hiasan saja
      const tile = ({ src, p }, i, dup) => `<a class="tile-i" href="project.html?id=${encodeURIComponent(p.id)}" tabindex="-1" draggable="false"><img src="${esc(src)}" alt="" loading="lazy" draggable="false" data-drop></a>`;
      const halves = [picked.filter((_, i) => i % 2 === 0), picked.filter((_, i) => i % 2 === 1)];
      rows.innerHTML = halves.map((arr) => {
        let seq = arr.slice();
        while (seq.length && seq.length * 156 < 2400) seq = seq.concat(arr);   // pastikan satu "paruh" lebih lebar dari layar, jadi loop -50% mulus
        const html = seq.map(tile).join("");
        return `<div class="rows__track">${html}${html}</div>`;
      }).join("");
    }
  }

  /* ---------- 4. Skills ---------- */
  const svc = $("svc");
  if (svc && typeof SKILLS !== "undefined") {
    const num = (i) => `<span class="num">${String(i + 1).padStart(2, "0")}</span>`;
    const skillCells = SKILLS.map((s, i) => `
      <article class="cell cell--2${s.tag ? " cell--hl" : ""} reveal">
        ${num(i)}
        <div class="cell__body">
          <h3>${esc(s.title)}${s.tag ? `<span class="tag">${esc(s.tag)}</span>` : ""}</h3>
          <p>${esc(s.desc)}</p>
          <div class="chips">${s.chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}</div>
        </div>
      </article>`).join("");

    const tiles = (arr) => arr.map(([name, icon]) =>
      `<span class="tile"><span class="tile__icon"><img src="${esc(icon)}" alt="" loading="lazy" draggable="false"></span>${esc(name)}</span>`).join("");
    const toolCell = (title, desc, arr, i) => `
      <article class="cell cell--6 cell--wide reveal">
        <div class="cell__head">
          ${num(i)}
          <h3>${esc(title)}</h3>
          <p>${esc(desc)}</p>
        </div>
        <div class="tiles">${tiles(arr)}</div>
      </article>`;

    const extra = (typeof TOOLS !== "undefined" ? toolCell("Tools", "Software I use to design, edit, and build.", TOOLS, SKILLS.length) : "")
                + (typeof LANGS !== "undefined" ? toolCell("Languages", "Programming and query languages I work with.", LANGS, SKILLS.length + 1) : "");
    svc.innerHTML = skillCells + extra;
    reveal(svc);
  }
})();