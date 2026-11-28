/* motion.js — smooth scroll + semua animasi interaktif (tanpa library, murni JavaScript).
   Pasang PALING AKHIR di tiap halaman (setelah layout.js, main.js dan script halaman). */
(function () {
  "use strict";

  // Pengguna yang meminta "kurangi gerakan": cukup tampilkan konten apa adanya
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Mouse sungguhan (bukan layar sentuh): efek kursor hanya dipakai di sini
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const root = document.documentElement;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const maxScroll = () => root.scrollHeight - innerHeight;   // batas scroll paling bawah

  /* ---------- 1. Kondisi "sudah dimuat" untuk animasi masuk hero ---------- */
  const whenReady = (fn) => (root.classList.contains("is-preloading") ? addEventListener("preloader:done", fn, { once: true }) : fn());   // tunggu layar loading selesai (preloader.js)
  function markLoaded() { whenReady(() => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("is-loaded")))); }
  if (document.readyState === "complete") markLoaded(); else addEventListener("load", markLoaded);
  setTimeout(() => whenReady(() => root.classList.add("is-loaded")), 1500);   // jaring pengaman bila event load tertunda

  if (reduce) { root.classList.add("is-loaded"); return; }

  /* ---------- 2. Judul section ikut efek reveal ---------- */
  document.querySelectorAll(".sec__head, .page-head .container > *, .footer__grid > *").forEach((el) => el.classList.add("reveal"));
  if (window.initReveal) window.initReveal(document);

  /* ---------- 3. SMOOTH SCROLL (roda mouse/trackpad dibuat meluncur halus) ---------- */
  let current = scrollY, target = scrollY, animating = false;
  const EASE = 0.09;                                          // makin kecil = makin "licin"/lambat berhenti

  let lastT = 0;
  function tick(now) {
    const dt = Math.min(now - (lastT || now - 16.7), 64);     // selisih waktu antar-frame (ms), dibatasi agar tidak melompat
    lastT = now;
    current += (target - current) * (1 - Math.pow(1 - EASE, dt / 16.7));   // lerp berbasis waktu: kecepatan sama di layar 60Hz maupun 144Hz
    if (Math.abs(target - current) < 0.4) { current = target; animating = false; lastT = 0; }
    scrollTo({ top: current, behavior: "instant" });          // "instant" agar tidak bentrok dengan scroll-behavior CSS
    if (animating) requestAnimationFrame(tick);
  }
  function scrollToY(y) {                                     // dipakai juga oleh klik link anchor
    target = clamp(y, 0, maxScroll());
    if (!animating) { animating = true; current = scrollY; requestAnimationFrame(tick); }
  }
  // Apakah elemen ini punya area scroll vertikalnya sendiri (mis. popup)? Kalau ya, jangan dibajak.
  function insideScroller(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      const o = getComputedStyle(el).overflowY;
      if ((o === "auto" || o === "scroll") && el.scrollHeight > el.clientHeight) return true;
    }
    return false;
  }
  if (fine) {
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;                         // ctrl+wheel = zoom, biarkan
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;                 // geser horizontal (carousel) biarkan native
      if (document.querySelector(".lightbox.is-open")) return;             // saat pratinjau gambar terbuka
      if (insideScroller(e.target)) return;
      e.preventDefault();                                                  // ambil alih scroll
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (!animating) current = target = scrollY;
      scrollToY(target + d);
    }, { passive: false });
    // Bila posisi berubah lewat cara lain (keyboard, drag scrollbar), sinkronkan target
    addEventListener("scroll", () => { if (!animating) current = target = scrollY; }, { passive: true });
    // Klik link anchor (#contact dst.) meluncur halus dengan mesin yang sama
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute("data-coming-soon") || a.getAttribute("href").length < 2) return;
      const el = document.querySelector(a.getAttribute("href"));
      if (!el) return;
      e.preventDefault();
      scrollToY(el.getBoundingClientRect().top + scrollY - 72);
    });
  }

  /* ---------- 4. Navbar auto-hide (indikator progres scroll sekarang ditangani scrollrail.js) ---------- */
  let lastY = scrollY;
  function onScroll() {
    const y = scrollY, m = maxScroll();
    const nav = document.querySelector(".navbar");
    const menuOpen = document.querySelector("#mobile-menu.is-open");
    if (nav) {
      nav.classList.toggle("is-scrolled", y > 24);                                   // di puncak halaman "pulau" navbar lebih bening
      if (y > 160 && y - lastY > 6 && !menuOpen) nav.classList.add("nav-hidden");   // scroll turun → sembunyi
      else if (lastY - y > 6 || y < 160) nav.classList.remove("nav-hidden");        // scroll naik → muncul
    }
    lastY = y;
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 5. Grid titik interaktif (canvas): titik menyala & terdorong menjauhi kursor ---------- */
  const cv = document.createElement("canvas");
  cv.className = "dotgrid";
  cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const ctx = cv.getContext("2d");
  const GAP = 34, RADIUS = 170;                                   // jarak antar titik & jari-jari pengaruh kursor (px)
  let W = 0, H = 0, dots = [];
  let mx = -9999, my = -9999;                                     // posisi mouse (jauh di luar layar sebelum bergerak)
  const ripples = [];                                             // gelombang kejut dari klik

  function buildGrid() {
    const dpr = Math.min(devicePixelRatio || 1, 2);               // batasi 2x agar ringan
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;                      // ukuran piksel asli kanvas
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots = [];
    for (let y = GAP / 2; y < H; y += GAP)
      for (let x = GAP / 2; x < W; x += GAP) dots.push({ x, y, ox: 0, oy: 0 });   // ox/oy = pergeseran saat ini
  }
  buildGrid();
  addEventListener("resize", buildGrid);

  if (fine) {
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    addEventListener("pointerdown", (e) => ripples.push({ x: e.clientX, y: e.clientY, t: performance.now() }));
    document.documentElement.addEventListener("pointerleave", () => { mx = my = -9999; });
  }

  function drawGrid(now) {
    ctx.clearRect(0, 0, W, H);
    for (let i = ripples.length - 1; i >= 0; i--) if (now - ripples[i].t > 900) ripples.splice(i, 1);   // buang gelombang yang sudah selesai
    for (const d of dots) {
      let tx = 0, ty = 0, glow = 0;                               // target pergeseran & tingkat cahaya titik
      const dx = d.x - mx, dy = d.y - my, dist = Math.hypot(dx, dy);
      if (dist < RADIUS) {                                        // dekat kursor: terdorong menjauh + menyala
        const f = 1 - dist / RADIUS;
        tx = (dx / (dist || 1)) * f * 16;
        ty = (dy / (dist || 1)) * f * 16;
        glow = f;
      }
      for (const r of ripples) {                                  // gelombang klik: cincin yang melebar & mendorong titik
        const age = now - r.t, rad = age * 0.7;
        const rd = Math.hypot(d.x - r.x, d.y - r.y), band = 46 - Math.abs(rd - rad);
        if (band > 0) {
          const amp = (band / 46) * 18 * (1 - age / 900);
          tx += ((d.x - r.x) / (rd || 1)) * amp;
          ty += ((d.y - r.y) / (rd || 1)) * amp;
          glow = Math.max(glow, (band / 46) * (1 - age / 900));
        }
      }
      d.ox += (tx - d.ox) * 0.16;                                 // gerak menyusul target dengan efek pegas
      d.oy += (ty - d.oy) * 0.16;
      const a = 0.09 + glow * 0.75;                               // transparansi: samar → terang
      ctx.fillStyle = `rgba(${170 + glow * 60}, ${195 + glow * 45}, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(d.x + d.ox, d.y + d.oy, 1 + glow * 1.6, 0, 6.2832);
      ctx.fill();
    }
  }

  /* ---------- 6. Kursor kustom: titik + cincin yang berubah bentuk sesuai elemen ---------- */
  const dot = document.createElement("div"), ring = document.createElement("div");
  dot.className = "cur-dot"; ring.className = "cur-ring";
  ring.innerHTML = "<span></span>";                               // tempat label ("View", "Open", dst.)
  const label = ring.firstChild;
  let rx = innerWidth / 2, ry = innerHeight / 2;
  if (fine) {
    document.body.append(dot, ring);
    root.classList.add("has-cursor");                             // CSS menyembunyikan kursor bawaan
    document.addEventListener("pointerover", (e) => {
      const t = e.target;
      const text = t.closest("input, textarea");                  // kolom ketik: pakai kursor teks bawaan
      const view = t.closest(".project-card, .pcard, .tile-i, .gallery__item, .hero__float");
      const link = t.closest("a, button, .filter-btn, .navbar__toggle");
      root.classList.toggle("cur-text", !!text);
      ring.classList.toggle("is-view", !!view);
      ring.classList.toggle("is-link", !!link && !view);
      label.textContent = view ? (t.closest(".gallery__item") ? "Zoom" : "View") : "";
    });
    addEventListener("pointerdown", () => ring.classList.add("is-down"));
    addEventListener("pointerup", () => ring.classList.remove("is-down"));
    document.documentElement.addEventListener("pointerleave", () => { dot.style.opacity = ring.style.opacity = 0; });
    document.documentElement.addEventListener("pointerenter", () => { dot.style.opacity = ring.style.opacity = 1; });
  }

  /* ---------- 7. Parallax orb (ikut scroll + sedikit ikut mouse) ---------- */
  const orbs = [...document.querySelectorAll(".hero .orb, .nf .orb, .hero__float")].map((el, i) => ({   // kartu melayang hero ikut parallax (nilainya dari data-speed / data-depth)
    el,
    speed: el.dataset.speed !== undefined ? +el.dataset.speed : [-0.18, 0.12][i % 2],
    depth: el.dataset.depth !== undefined ? +el.dataset.depth : [26, -18][i % 2],
  }));
  let sx = innerWidth / 2, sy = innerHeight / 2;                  // posisi mouse yang dihaluskan

  /* ---------- Satu loop animasi untuk grid, kursor & parallax ---------- */
  (function loop(now) {
    drawGrid(now);
    if (fine && mx > -9000) {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;             // cincin menyusul halus (lerp)
      dot.style.transform = `translate(${mx}px, ${my}px)`;        // titik tepat di kursor
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      dot.style.opacity = ring.style.opacity = 1;
    }
    sx += ((mx > -9000 ? mx : innerWidth / 2) - sx) * 0.08;
    sy += ((my > -9000 ? my : innerHeight / 2) - sy) * 0.08;
    const ox = sx / innerWidth - 0.5, oy = sy / innerHeight - 0.5;
    orbs.forEach((o) => { o.el.style.translate = `${ox * o.depth}px ${scrollY * o.speed + oy * o.depth}px`; });   // `translate` terpisah dari animasi float
    requestAnimationFrame(loop);
  })(performance.now());

  /* ---------- 8. Semua kartu: tilt 3D + kilau; tombol magnetik ---------- */
  const TILT = ".card, .glass, .cell, .panel, .pcard, .cta-card, .tile-i, .about__photo, .hero__float, .pd-box";   // SEMUA jenis kartu (.pd-box = kotak Tools & Links di detail project)
  const MAG = ".btn--primary, .navbar__cta";
  let tilted = null, magnet = null;
  const resetTilt = (el) => {                                      // kartu kembali datar dengan transisi halus
    el.style.transition = "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = "";
    setTimeout(() => { if (el !== tilted) el.style.transition = ""; }, 480);   // hapus transisi sementara bila kartu tidak sedang di-hover lagi
  };
  const resetMag = (el) => { el.style.translate = ""; };
  if (fine) {
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest(TILT);
      if (tilted && tilted !== card) { resetTilt(tilted); tilted = null; }
      if (card) {
        tilted = card;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;   // posisi kursor 0..1 di dalam kartu
        const k = clamp(380 / r.width, 0.6, 1);                    // kartu lebar dimiringkan lebih sedikit
        const base = card.matches(".pcard:not(.is-active)") ? " scale(0.94)" : "";          // kartu carousel non-aktif tetap mengecil
        card.style.transition = "transform 0.12s ease-out, opacity 0.4s, border-color 0.3s, box-shadow 0.3s";
        card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 8 * k}deg) rotateY(${(px - 0.5) * 8 * k}deg) translateY(-4px)${base}`;
        card.style.setProperty("--mx", px * 100 + "%");                                    // posisi kilau
        card.style.setProperty("--my", py * 100 + "%");
      }
      const btn = e.target.closest(MAG);
      if (magnet && magnet !== btn) { resetMag(magnet); magnet = null; }
      if (btn) {
        magnet = btn;
        const r = btn.getBoundingClientRect();
        btn.style.translate = `${(e.clientX - (r.left + r.width / 2)) * 0.18}px ${(e.clientY - (r.top + r.height / 2)) * 0.28}px`;  // tombol "tertarik" ke kursor
      }
    }, { passive: true });
  }

  /* ---------- 9. Angka statistik menghitung naik ---------- */
  const counters = document.querySelectorAll(".stat strong");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((list) => list.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const m = /^(\d+)(.*)$/.exec(en.target.textContent.trim());            // "5+" → angka 5, sisa "+"
      if (!m) return;
      const end = +m[1], t0 = performance.now(), dur = 1400;
      (function step(t) {
        const p = clamp((t - t0) / dur, 0, 1);
        en.target.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + m[2];   // easing keluar (cepat → pelan)
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }), { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  }

  /* ---------- 10. Transisi antar halaman ---------- */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-coming-soon")) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;   // hanya pindah halaman internal
    e.preventDefault();
    document.body.classList.add("is-leaving");                               // memudar keluar...
    setTimeout(() => { location.href = a.href; }, 240);                      // ...lalu pindah
  });
  addEventListener("pageshow", () => document.body.classList.remove("is-leaving"));   // tombol Back: pulihkan
})();