/* project-detail.js — render halaman detail via ?id=, field menyesuaikan bidang project.
   Butuh: site.js (TOOLS, LANGS), layout.js (imageHTML, esc), projects.js (projects, categoryOf). */

(function () {
  const root = document.getElementById("detail-root");
  if (!root) return;

  // Fakta singkat per bidang: [label, nama field]. Tools tidak di sini, karena tampil sebagai ikon di sidebar.
  const FACTS = {
    "Graphic Design": [["Role", "role"], ["Committee / Event", "client"], ["Year", "year"]],
    "Development":    [["Role", "role"], ["Project type", "client"], ["Year", "year"]],
    "Data Analytics": [["Role", "role"], ["Dataset", "dataset"], ["Year", "year"]]
  };
  // Judul sidebar untuk tools, judul galeri, dan blok daftar tambahan per bidang
  const TOOLS_TITLE = { "Graphic Design": "Tools used", "Development": "Tech stack", "Data Analytics": "Tools used" };
  const GALLERY_TITLE = { "Graphic Design": "Gallery", "Development": "Screenshots", "Data Analytics": "Charts & Dashboard" };
  const LIST_BLOCK = { "Development": ["Key Features", "features"], "Data Analytics": ["Key Insights", "insights"] };

  // Kamus ikon tools: nama (huruf kecil) -> path gambar, dari TOOLS dan LANGS di site.js
  const ICONS = {};
  [...TOOLS, ...LANGS].forEach(([name, src]) => { ICONS[name.toLowerCase()] = src; });

  const id = new URLSearchParams(location.search).get("id");
  const index = projects.findIndex((p) => p.id === id);

  // ---------- Project tidak ditemukan ----------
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
  const pad = (n) => String(n).padStart(2, "0");
  const gallery = p.gallery || [];

  // ---------- Potongan HTML ----------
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

  const toolsHTML = (p.tools || [])
    .map((t) => {
      const src = ICONS[t.toLowerCase()];
      return src
        ? `<span class="pd-tool"><img src="${esc(src)}" alt="" loading="lazy" data-drop>${t}</span>`
        : `<span class="pd-tool pd-tool--plain">${t}</span>`;
    })
    .join("");

  // Tombol link: mendukung array `links` (dan field lama `link` bertipe string)
  const links = (p.links && p.links.length) ? p.links : (p.link ? [{ label: "View project", url: p.link }] : []);
  const linksHTML = links
    .map((l, i) => `<a class="btn ${i === 0 ? "btn--primary" : ""}" href="${l.url}" target="_blank" rel="noopener"><span>${l.label}</span><span aria-hidden="true">↗</span></a>`)
    .join("");

  const galleryHTML = gallery.length
    ? `<section class="pd-gallery container" aria-labelledby="pd-gallery-title">
         <div class="pd-gallery__head reveal">
           <div><span class="pd-label">${pad(gallery.length)} images</span><h2 id="pd-gallery-title">${GALLERY_TITLE[p.category] || "Gallery"}</h2></div>
           <span>Click an image to enlarge</span>
         </div>
         <div class="gallery">
           ${gallery.map((src, i) => `
             <button class="gallery__item reveal" type="button" data-index="${i}" data-num="${pad(i + 1)}" aria-label="Open image ${i + 1} of ${esc(p.title)}">
               ${imageHTML(src, `${p.title} — image ${i + 1}`, `${p.title} · ${i + 1}`, index + i + 1)}
             </button>`).join("")}
         </div>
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

  // ---------- Susun halaman ----------
  root.innerHTML = `
    <article class="pd pd--${cat.slug}">
      <header class="pd-hero">
        <div class="container">
          <div class="pd-top">
            <a class="pd-back" href="projects.html?cat=${encodeURIComponent(p.category)}"><span aria-hidden="true">←</span>All ${p.category} projects</a>
            <div class="pd-eyebrow">
              <span class="pd-field"><i></i>${p.category}</span>
              <span class="pd-count">${pad(pos + 1)} / ${pad(pool.length)}</span>
            </div>
          </div>
          <h1>${p.title}</h1>
          <p class="pd-lead">${p.summary}</p>
          ${factsHTML ? `<dl class="pd-facts">${factsHTML}</dl>` : ""}
        </div>
      </header>

      <section class="pd-cover container reveal" aria-label="Cover">
        <div class="pd-cover__frame" style="--cover:url('${encodeURI(p.cover)}')">
          ${imageHTML(p.cover, `${p.title} — cover`, p.title, index, false)}
        </div>
      </section>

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

  // Galeri: baca rasio asli tiap foto agar tata letak rapi tanpa crop/stretch
  root.querySelectorAll(".gallery__item").forEach((item, i) => {
    const probe = new Image();
    probe.onload = () => {
      if (probe.naturalWidth && probe.naturalHeight) item.style.setProperty("--ar", (probe.naturalWidth / probe.naturalHeight).toFixed(4));
    };
    probe.src = gallery[i];
  });

  // ---------- Lightbox: tombol panah, keyboard (← → Esc), dan geser di layar sentuh ----------
  const lbox = document.getElementById("lightbox");
  const lbContent = document.getElementById("lightbox-content");
  const lbCount = document.getElementById("lightbox-count");
  const closeBtn = document.getElementById("lightbox-close");
  let current = 0, lastFocus = null;

  function show(i) {
    current = (i + gallery.length) % gallery.length;            // memutar: setelah gambar terakhir kembali ke pertama
    lbContent.innerHTML = imageHTML(gallery[current], `${p.title} — image ${current + 1}`, `${p.title} · ${current + 1}`, 0, false);
    lbCount.textContent = `${pad(current + 1)} / ${pad(gallery.length)}`;
  }
  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    lbox.classList.add("is-open");
    closeBtn.focus();
  }
  function close() {
    lbox.classList.remove("is-open");
    lbContent.innerHTML = "";
    if (lastFocus) lastFocus.focus();
  }
  root.querySelectorAll(".gallery__item").forEach((b) => b.addEventListener("click", () => open(Number(b.dataset.index))));
  closeBtn.addEventListener("click", close);
  document.getElementById("lightbox-prev").addEventListener("click", () => show(current - 1));
  document.getElementById("lightbox-next").addEventListener("click", () => show(current + 1));
  lbox.addEventListener("click", (e) => { if (e.target === lbox || e.target === lbContent) close(); });
  document.addEventListener("keydown", (e) => {
    if (!lbox.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
  let startX = 0;
  lbox.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  lbox.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));   // geser kiri = berikutnya
  });
})();