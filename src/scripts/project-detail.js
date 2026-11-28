/* project-detail.js — halaman detail project (?id=...), versi 2.
   Isi: hero kipas kartu, galeri carousel 3D (Flow), lightbox, pager.
   Butuh: site.js (TOOLS, LANGS), layout.js (imageHTML, esc), projects.js (projects, categoryOf). */

(function () {
  const root = document.getElementById("detail-root");
  if (!root) return;

  /* ================= DATA & KONFIGURASI ================= */
  // Fakta singkat per bidang: [label, nama field di projects.js]
  const FACTS = {
    "Graphic Design": [["Role", "role"], ["Committee / Event", "client"], ["Year", "year"]],
    "Development":    [["Role", "role"], ["Project type", "client"], ["Year", "year"]],
    "Data Analytics": [["Role", "role"], ["Dataset", "dataset"], ["Year", "year"]]
  };
  const TOOLS_TITLE = { "Graphic Design": "Tools used", "Development": "Tech stack", "Data Analytics": "Tools used" };
  const GALLERY_TITLE = { "Graphic Design": "The gallery", "Development": "The screens", "Data Analytics": "Charts & dashboard" };
  const LIST_BLOCK = { "Development": ["Key Features", "features"], "Data Analytics": ["Key Insights", "insights"] };

  // Kamus ikon tools: nama (huruf kecil) -> path gambar, diambil dari TOOLS dan LANGS di site.js
  const ICONS = {};
  [...TOOLS, ...LANGS].forEach(([name, src]) => { ICONS[name.toLowerCase()] = src; });

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = (n) => String(n).padStart(2, "0");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= CARI PROJECT ================= */
  const id = new URLSearchParams(location.search).get("id");
  const index = projects.findIndex((p) => p.id === id);

  if (index === -1) {
    document.title = "Project not found — Portfolio";
    root.innerHTML = `
      <div class="container">
        <div class="pd-missing">
          <h2>Project not found</h2>
          <p>Sorry, the project you're looking for doesn't exist or has been moved.</p>
          <a class="btn btn--primary" href="projects.html">← Back to Projects</a>
        </div>
      </div>`;
    return;
  }

  const p = projects[index];
  const cat = categoryOf(p);
  document.title = `${p.title} — Portfolio`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", p.summary);

  // Previous / Next: dalam bidang yang sama jika ada minimal 2 project, jika tidak ke semua project
  const sameCat = projects.filter((x) => x.category === p.category);
  const pool = sameCat.length >= 2 ? sameCat : projects;
  const pos = pool.indexOf(p);
  const prev = pool[(pos - 1 + pool.length) % pool.length];
  const next = pool[(pos + 1) % pool.length];

  // Semua gambar project: cover dulu, lalu galeri (tanpa duplikat). Lightbox memutar daftar ini.
  const gallery = (p.gallery || []).filter((g) => g !== p.cover);
  const all = [p.cover, ...gallery];

  /* ================= HELPER: RASIO GAMBAR =================
     Membaca rasio asli gambar (lebar/tinggi) lalu menaruhnya di variabel CSS --ar,
     supaya kartu mengikuti bentuk gambar tanpa terpotong aneh. */
  const ratios = {};
  function whenRatio(src, cb) {
    if (ratios[src]) return cb(ratios[src]);
    const im = new Image();
    im.onload = () => { if (im.naturalWidth) { ratios[src] = im.naturalWidth / im.naturalHeight; cb(ratios[src]); } };
    im.src = src;
  }
  function applyRatio(el, src, min, max, done) {
    whenRatio(src, (r) => { el.style.setProperty("--ar", clamp(r, min, max).toFixed(4)); if (done) done(); });
  }

  /* ================= POTONGAN HTML STATIS ================= */
  const words = p.title.trim().split(" ");
  const last = words.pop();
  const titleHTML = words.length ? `${words.join(" ")} <em>${last}</em>` : `<em>${last}</em>`;

  // Kipas kartu: jumlah ganjil (1, 3, atau 5) supaya cover tepat di tengah dan kiri-kanan seimbang
  const fanCount = all.length >= 5 ? 5 : all.length >= 3 ? 3 : 1;
  const SIDE = [-1, 1, -2, 2];                              // urutan posisi kartu samping: kiri-1, kanan-1, kiri-2, kanan-2
  const fanItems = all.slice(0, fanCount).map((src, i) => ({ src, i, k: i === 0 ? 0 : SIDE[i - 1] }));
  const fanHTML = fanItems.map(({ src, i, k }) => `
      <button class="fan-card" type="button" data-lb="${i}" style="--k:${k};--abs:${Math.abs(k)};--d:${1 + Math.abs(k) * 0.45}" aria-label="${i === 0 ? "Open cover image" : "Open image " + i}">
        ${imageHTML(src, i === 0 ? `${p.title} — cover` : `${p.title} — image ${i}`, p.title, i, false)}
      </button>`).join("");

  const factsHTML = (FACTS[p.category] || FACTS["Graphic Design"])
    .filter(([, key]) => p[key] !== undefined && p[key] !== "")
    .map(([label, key]) => `<div class="pd-fact"><dt>${label}</dt><dd>${p[key]}</dd></div>`)
    .join("");

  const paragraphs = p.description.split("\n\n").map((t) => `<p>${t.trim()}</p>`).join("");

  const lb = LIST_BLOCK[p.category];
  const pointsHTML = lb && p[lb[1]] && p[lb[1]].length
    ? `<section class="pd-points reveal" aria-labelledby="pd-points-title">
         <span class="pd-label">${p.category === "Development" ? "What it does" : "What I found"}</span>
         <h2 id="pd-points-title">${lb[0]}</h2>
         <ol>${p[lb[1]].map((t) => `<li>${t}</li>`).join("")}</ol>
       </section>`
    : "";

  const toolsHTML = (p.tools || []).map((t) => {
    const src = ICONS[t.toLowerCase()];
    return src
      ? `<span class="pd-tool"><img src="${esc(src)}" alt="" loading="lazy" data-drop>${t}</span>`
      : `<span class="pd-tool pd-tool--plain">${t}</span>`;
  }).join("");

  // Tombol link: mendukung array `links` (dan field lama `link` bertipe string)
  const links = (p.links && p.links.length) ? p.links : (p.link ? [{ label: "View project", url: p.link }] : []);
  const linksHTML = links
    .map((l, i) => `<a class="btn ${i === 0 ? "btn--primary" : ""}" href="${l.url}" target="_blank" rel="noopener"><span>${l.label}</span><span aria-hidden="true">↗</span></a>`)
    .join("");

  const galleryHTML = gallery.length
    ? `<section class="pd-gallery container" aria-labelledby="pd-gallery-title">
         <div class="pd-gallery__head reveal">
           <span class="pd-label">${pad(gallery.length)} images</span>
           <h2 id="pd-gallery-title">${GALLERY_TITLE[p.category] || "The gallery"}</h2>
         </div>
         <div class="pd-pane" data-pane="flow"></div>
       </section>`
    : "";

  const pagerCard = (item, dir) => `
    <a class="pd-pager__card pd-pager__card--${dir} reveal" href="project.html?id=${encodeURIComponent(item.id)}">
      <div class="pd-pager__thumb">${imageHTML(item.cover, item.title, item.title, 0)}</div>
      <div class="pd-pager__text"><span>${dir === "prev" ? "← Previous" : "Next →"}</span><strong>${item.title}</strong></div>
    </a>`;
  const pagerHTML = pool.length >= 2
    ? `<nav class="pd-pager container" aria-label="Project navigation">${pagerCard(prev, "prev")}${pagerCard(next, "next")}</nav>`
    : "";

  /* ================= SUSUN HALAMAN ================= */
  root.innerHTML = `
    <article class="pd pd--${cat.slug}">
      <header class="pd-hero">
        <span class="pd-hero__glow" aria-hidden="true"></span>
        <div class="container">
          <div class="pd-top">
            <a class="pd-back" href="projects.html?cat=${encodeURIComponent(p.category)}"><span aria-hidden="true">←</span>All ${p.category} projects</a>
            <div class="pd-eyebrow"><span class="pd-field"><i></i>${p.category}</span><span class="pd-count">${pad(pos + 1)} / ${pad(pool.length)}</span></div>
          </div>
          <div class="pd-head">
            <h1>${titleHTML}</h1>
            <p class="pd-lead">${p.summary}</p>
          </div>
        </div>
        <div class="pd-fan${fanCount === 1 ? " pd-fan--solo" : ""}" id="pd-fan">${fanHTML}</div>
        ${factsHTML ? `<div class="container"><dl class="pd-facts">${factsHTML}</dl></div>` : ""}
      </header>

      <div class="pd-body container">
        <div class="pd-main">
          <section class="pd-story reveal" aria-labelledby="pd-story-title">
            <span class="pd-label">The story</span>
            <h2 id="pd-story-title">Behind the <em>work</em></h2>
            ${paragraphs}
          </section>
          ${pointsHTML}
        </div>
        <aside class="pd-side reveal" aria-label="Project info">
          ${toolsHTML ? `<div class="pd-box"><h3>${TOOLS_TITLE[p.category] || "Tools"}</h3><div class="pd-tools">${toolsHTML}</div></div>` : ""}
          ${linksHTML ? `<div class="pd-box"><h3>Links</h3><div class="pd-actions">${linksHTML}</div></div>` : ""}
        </aside>
      </div>

      ${galleryHTML}
      ${pagerHTML}
    </article>

    <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Image preview">
      <button class="lightbox__btn lightbox__close" type="button" id="lightbox-close" aria-label="Close preview">✕</button>
      <button class="lightbox__btn lightbox__prev" type="button" id="lightbox-prev" aria-label="Previous image">←</button>
      <button class="lightbox__btn lightbox__next" type="button" id="lightbox-next" aria-label="Next image">→</button>
      <div class="lightbox__content" id="lightbox-content"></div>
      <div class="lightbox__count" id="lightbox-count" aria-live="polite"></div>
    </div>`;

  if (window.initReveal) window.initReveal(root);

  /* ================= LIGHTBOX =================
     Menampilkan `all` (cover + galeri). Fungsi openLightbox(i) dipakai oleh semua tampilan. */
  const lbox = document.getElementById("lightbox");
  const lbContent = document.getElementById("lightbox-content");
  const lbCount = document.getElementById("lightbox-count");
  const closeBtn = document.getElementById("lightbox-close");
  let lbIndex = 0, lastFocus = null;

  function showLb(i) {
    lbIndex = (i + all.length) % all.length;                 // memutar: setelah gambar terakhir kembali ke pertama
    lbContent.innerHTML = imageHTML(all[lbIndex], `${p.title} — image ${lbIndex}`, `${p.title} · ${lbIndex}`, 0, false);
    lbCount.textContent = `${pad(lbIndex + 1)} / ${pad(all.length)}`;
  }
  function openLightbox(i) {
    lastFocus = document.activeElement;
    showLb(i);
    lbox.classList.add("is-open");
    closeBtn.focus();
  }
  function closeLightbox() {
    lbox.classList.remove("is-open");
    lbContent.innerHTML = "";
    if (lastFocus) lastFocus.focus();
  }
  closeBtn.addEventListener("click", closeLightbox);
  document.getElementById("lightbox-prev").addEventListener("click", () => showLb(lbIndex - 1));
  document.getElementById("lightbox-next").addEventListener("click", () => showLb(lbIndex + 1));
  lbox.addEventListener("click", (e) => { if (e.target === lbox || e.target === lbContent) closeLightbox(); });
  document.addEventListener("keydown", (e) => {
    if (!lbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showLb(lbIndex - 1);
    if (e.key === "ArrowRight") showLb(lbIndex + 1);
  });
  let touchX = 0;
  lbox.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lbox.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) showLb(lbIndex + (dx < 0 ? 1 : -1));   // geser kiri = berikutnya
  });

  /* ================= HERO: rasio kartu + parallax mouse ================= */
  const fan = document.getElementById("pd-fan");
  fan.querySelectorAll(".fan-card").forEach((card, i) => {
    applyRatio(card, fanItems[i].src, 0.66, 1.45);            // tinggi kartu tetap, lebar mengikuti rasio gambar
    card.addEventListener("click", () => openLightbox(Number(card.dataset.lb)));
  });
  if (!reduceMotion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    fan.addEventListener("pointermove", (e) => {
      const r = fan.getBoundingClientRect();
      fan.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));   // -1 (kiri) .. 1 (kanan)
      fan.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
    fan.addEventListener("pointerleave", () => { fan.style.setProperty("--px", 0); fan.style.setProperty("--py", 0); });
  }

  /* ================= GALERI ================= */
  if (!gallery.length) return;
  const section = root.querySelector(".pd-gallery");
  const panes = {};
  section.querySelectorAll(".pd-pane").forEach((el) => { panes[el.dataset.pane] = el; });
  const lbIndexOf = (src) => all.indexOf(src);                // posisi gambar di daftar lightbox
  const slideLabel = (i) => `Open image ${i + 1} of ${p.title}`;

  /* ---------- FLOW: carousel 3D melengkung ---------- */
  function buildFlow(pane) {
    pane.innerHTML = `
      <div class="cf">
        <div class="cf__track" tabindex="0" aria-label="Gallery carousel. Use left and right arrow keys.">
          ${gallery.map((src, i) => `
            <button class="cf__slide" type="button" aria-label="${esc(slideLabel(i))}">
              ${imageHTML(src, `${p.title} — image ${i + 1}`, `${p.title} · ${i + 1}`, i, i > 2)}
            </button>`).join("")}
        </div>
        <div class="cf__bar">
          <button class="cf__btn" type="button" data-dir="-1" aria-label="Previous">←</button>
          <div class="cf__meter"><span class="cf__count" aria-live="polite"></span><span class="cf__line"><i></i></span></div>
          <button class="cf__btn" type="button" data-dir="1" aria-label="Next">→</button>
        </div>
        <p class="cf__hint">Drag, scroll sideways, or use ← → · click the centre card to enlarge</p>
      </div>`;
    const track = pane.querySelector(".cf__track");
    const slides = [...pane.querySelectorAll(".cf__slide")];
    const count = pane.querySelector(".cf__count");
    const line = pane.querySelector(".cf__line i");
    let active = 0, raf = 0;

    // Beri ruang kiri-kanan supaya slide pertama & terakhir bisa berada tepat di tengah
    function setPads() {
      const half = track.clientWidth / 2;
      track.style.paddingLeft = Math.max(16, half - slides[0].offsetWidth / 2) + "px";
      track.style.paddingRight = Math.max(16, half - slides[slides.length - 1].offsetWidth / 2) + "px";
    }
    // Hitung transformasi 3D tiap slide berdasarkan jaraknya dari tengah layar
    function update() {
      raf = 0;
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0, bestDist = Infinity;
      slides.forEach((s, i) => {
        const dist = s.offsetLeft + s.offsetWidth / 2 - mid;   // jarak pusat slide ke pusat layar (px)
        const d = dist / (s.offsetWidth * 0.9);                // dinormalisasi: 1 = kira-kira satu slide jauhnya
        const a = Math.min(Math.abs(d), 2.4);
        s.style.transform = `translateZ(${-a * 90}px) rotateY(${clamp(-d, -2, 2) * 32}deg) scale(${1 - a * 0.07})`;
        s.style.opacity = String(1 - Math.min(a, 2) * 0.3);
        s.style.zIndex = String(10 - Math.round(a));
        if (Math.abs(dist) < bestDist) { bestDist = Math.abs(dist); best = i; }
      });
      active = best;
      slides.forEach((s, i) => s.classList.toggle("is-active", i === active));
      count.textContent = `${pad(active + 1)} / ${pad(slides.length)}`;
      line.style.transform = `scaleX(${(active + 1) / slides.length})`;
    }
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    function goTo(i) {
      const s = slides[clamp(i, 0, slides.length - 1)];
      track.scrollTo({ left: s.offsetLeft + s.offsetWidth / 2 - track.clientWidth / 2, behavior: reduceMotion ? "auto" : "smooth" });
    }

    slides.forEach((s, i) => {
      applyRatio(s, gallery[i], 0.5, 1.9, () => { setPads(); queue(); });
      s.addEventListener("click", () => {
        if (moved > 6) return;                                 // habis di-drag, bukan klik
        if (i === active) openLightbox(lbIndexOf(gallery[i])); else goTo(i);
      });
    });
    pane.querySelectorAll(".cf__btn").forEach((b) => b.addEventListener("click", () => goTo(active + Number(b.dataset.dir))));
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(active + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(active - 1); }
    });
    track.addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", () => { setPads(); queue(); });

    // Drag dengan mouse (layar sentuh sudah bisa geser sendiri)
    let down = false, sx = 0, sl = 0, moved = 0;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      down = true; moved = 0; sx = e.clientX; sl = track.scrollLeft;
      track.classList.add("is-drag");
    });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      moved = Math.max(moved, Math.abs(dx));
      track.scrollLeft = sl - dx;
    });
    addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      track.classList.remove("is-drag");
      goTo(active);                                            // tarik ke slide terdekat
    });

    setPads(); update();
  }

  buildFlow(panes.flow);
})();