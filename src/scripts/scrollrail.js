/* scrollrail.js — penanda scroll minimalis (lihat scrollrail.css).
   Pasang di SEMUA halaman setelah script halaman (project-detail.js dsb.), sebelum atau sesudah motion.js.
   Cara kerja: cari section utama di <main>, buat titik untuk tiap section, lalu gerakkan titik penanda sesuai posisi scroll. */
(function () {
  "use strict";

  const main = document.querySelector("main");
  if (!main) return;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;   // batas scroll paling bawah
  const OFFSET = 72;                                           // tinggi navbar (sama dengan yang dipakai motion.js untuk anchor)

  /* ---------- 1. Kumpulkan section & beri nama ---------- */
  // Nama untuk section yang sudah dikenal (kunci = id atau class). Selain itu dipakai teks judulnya.
  const NAMES = {
    hero: "Home", about: "About", featured: "Projects", skills: "Skills", contact: "Contact",
    "pd-hero": "Overview", "pd-body": "Story", "pd-gallery": "Gallery", "pd-pager": "Next up", "page-head": "Intro"
  };
  const SELECTOR = "main > section, main > header, main .pd-hero, main .pd-body, main .pd-gallery, main .pd-pager";

  function collect() {
    const seen = new Set();
    return [...main.querySelectorAll(SELECTOR)].filter((el) => {
      if (seen.has(el) || !el.offsetHeight) return false;      // lewati duplikat & elemen tersembunyi
      seen.add(el);
      return true;
    }).map((el, i) => {
      if (!el.id) el.id = `rail-sec-${i + 1}`;                 // beri id agar bisa jadi target link #
      const key = NAMES[el.id] ? el.id : Object.keys(NAMES).find((k) => el.classList.contains(k));
      const heading = el.querySelector("h1, h2");
      const label = (key && NAMES[key]) || el.getAttribute("aria-label") || (heading && heading.textContent.trim().slice(0, 18)) || `Section ${i + 1}`;
      return { el, id: el.id, label };
    });
  }

  /* ---------- 2. Bangun elemen rel ---------- */
  let secs = [];
  const rail = document.createElement("nav");
  rail.className = "rail";
  rail.setAttribute("aria-label", "Page sections");
  rail.innerHTML = `
    <div class="rail__track">
      <i class="rail__fill"></i>
      <span class="rail__nodes"></span>
      <span class="rail__thumb" aria-hidden="true"></span>
    </div>`;
  document.body.appendChild(rail);
  const nodesWrap = rail.querySelector(".rail__nodes");
  let nodes = [];

  // Warna aksen: di detail project ikut warna bidang (variabel --field milik .pd), selain itu biru baja
  function syncAccent() {
    const pd = document.querySelector(".pd");
    const f = pd ? getComputedStyle(pd).getPropertyValue("--field").trim() : "";
    if (f) rail.style.setProperty("--rail-accent", f);
  }

  /* ---------- 3. Hitung posisi tiap titik (bergantung tinggi halaman) ---------- */
  let starts = [];                                             // posisi scroll (px) tempat tiap section dimulai
  function layout() {
    const fresh = collect();
    const m = maxScroll();
    // Halaman terlalu pendek untuk di-scroll: sembunyikan rel
    rail.classList.toggle("is-ready", m > 300 && fresh.length > 0);
    if (m <= 300) return;
    // Bangun ulang titik hanya jika daftar section berubah (mis. konten detail baru dirender)
    const sig = fresh.map((s) => s.id).join("|");
    if (sig !== rail.dataset.sig) {
      rail.dataset.sig = sig;
      secs = fresh;
      nodesWrap.innerHTML = secs.map((s) => `<a class="rail__node" href="#${s.id}" aria-label="Go to ${s.label}"><b></b><span>${s.label}</span></a>`).join("");
      nodes = [...nodesWrap.children];
    }
    starts = secs.map((s) => clamp(s.el.getBoundingClientRect().top + scrollY - OFFSET, 0, m));
    nodes.forEach((n, i) => n.style.setProperty("--p", (starts[i] / m).toFixed(4)));   // 0..1 = posisi di rel
    syncAccent();
    update();
  }

  /* ---------- 4. Perbarui titik penanda, isian rel & section aktif ---------- */
  let movingTimer = 0, lastY = -1;
  function update() {
    const m = maxScroll();
    if (m <= 0) return;
    const y = scrollY, t = clamp(y / m, 0, 1);
    rail.style.setProperty("--t", t.toFixed(4));

    // Section aktif = yang terakhir sudah melewati ~35% tinggi layar; di dasar halaman = yang terakhir
    let active = 0;
    starts.forEach((s, i) => { if (y + innerHeight * 0.35 >= s + OFFSET) active = i; });
    if (y >= m - 4) active = starts.length - 1;
    nodes.forEach((n, i) => {
      n.classList.toggle("is-active", i === active);
      n.classList.toggle("is-passed", i < active);
    });

    if (y !== lastY) {                                          // tandai "sedang scroll" supaya rel lebih terang
      rail.classList.add("is-moving");
      clearTimeout(movingTimer);
      movingTimer = setTimeout(() => rail.classList.remove("is-moving"), 700);
      lastY = y;
    }
  }

  let raf = 0;
  const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", () => { layout(); });
  addEventListener("load", layout);

  // Tinggi halaman berubah (gambar selesai dimuat, konten dirender) -> hitung ulang posisi titik
  if ("ResizeObserver" in window) {
    let t = 0;
    new ResizeObserver(() => { clearTimeout(t); t = setTimeout(layout, 120); }).observe(document.body);
  }

  layout();
})();