/* layout.js — navbar, footer, helper gambar (butuh src/data/site.js) */
function getCurrentPage() {
  const f = (location.pathname.split("/").pop() || "index").replace(".html", "");
  if (f === "projects" || f === "project") return "projects";
  return f === "index" ? "home" : "other"; // "other" = 404 dan halaman lain
}

// Di halaman 404 link harus absolut ("/"), karena URL-nya bisa bertingkat
const BASE = () => (getCurrentPage() === "other" ? "/" : "");

// Logo: huruf A berbentuk panah naik + titik. Memakai currentColor supaya warnanya mengikuti CSS.
const LOGO = `<svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M28 4h8l26 56H44L32 34 20 60H2z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle class="logo-mark__dot" cx="32" cy="51" r="4.5" fill="currentColor"/></svg>`;

function renderNavbar() {
  const mount = document.getElementById("site-header");
  if (!mount) return;
  const page = getCurrentPage();
  const onHome = page === "home";
  const home = onHome ? "#top" : `${BASE()}index.html`;
  const about = onHome ? "#about" : `${BASE()}index.html#about`;
  const contact = onHome ? "#contact" : `${BASE()}index.html#contact`;
  const key = (k) => (page === "projects" && k === "projects") || (onHome && k === "home") ? "is-active" : "";
  const soon = `data-coming-soon="CV is coming soon ✦ Stay tuned!"`;
  mount.innerHTML = `
    <nav class="navbar" aria-label="Main navigation"><div class="container">
      <div class="navbar__row">
        <a class="navbar__logo" href="${BASE()}index.html" aria-label="${SITE.name} — Home">${LOGO}</a>
        <div class="navbar__menu">
          <a class="navbar__link ${key("home")}" data-key="home" href="${home}">Home</a>
          <a class="navbar__link" data-key="about" href="${about}">About</a>
          <a class="navbar__link ${key("projects")}" data-key="projects" href="${BASE()}projects.html">Projects</a>
          <a class="navbar__link" data-key="contact" href="${contact}">Contact</a>
        </div>
        <a class="navbar__cta" href="#${SITE.cv}" ${soon} aria-label="Download CV" title="Download CV">CV</a>
        <button class="navbar__toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Toggle menu"><span></span><span></span><span></span></button>
      </div>
      <div class="mobile-menu" id="mobile-menu">
        <a href="${home}">Home</a><a href="${about}">About</a><a href="${BASE()}projects.html">Projects</a><a href="${contact}">Contact</a>
        <a href="#${SITE.cv}" ${soon}>Download CV ↓</a>
      </div>
    </div></nav>`;

  /* menu mobile */
  const toggle = mount.querySelector(".navbar__toggle");
  const menu = mount.querySelector("#mobile-menu");
  const close = () => { menu.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); };
  toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", String(menu.classList.toggle("is-open"))));
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));

  /* scrollspy (hanya Home): link aktif mengikuti bagian yang sedang dilihat */
  if (onHome) {
    const links = [...mount.querySelectorAll(".navbar__link")];
    const map = [["about", "about"], ["featured", "projects"], ["skills", "about"], ["contact", "contact"]];
    let raf = 0;
    const spy = () => {
      raf = 0;
      let cur = "home";
      map.forEach(([id, k]) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < innerHeight * 0.4) cur = k; });
      links.forEach((l) => l.classList.toggle("is-active", l.dataset.key === cur));
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
    spy();
  }
}

function renderFooter() {
  const mount = document.getElementById("site-footer");
  if (!mount) return;
  const onHome = getCurrentPage() === "home";
  const contact = onHome ? "#contact" : `${BASE()}index.html#contact`;
  const socials = SITE.socials.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.label}</a></li>`).join("");
  // Kartu ajakan (CTA) hanya di halaman selain Home, karena Home sudah punya bagian Contact sendiri
  const cta = onHome ? "" : `
    <div class="cta-card footer__top">
      <div class="cta-card__text">
        <h2>Have a project in <em>mind?</em></h2>
        <p>Looking for a designer, a developer, or someone learning data? Let's make something together.</p>
      </div>
      <a class="btn btn--primary" href="${contact}">Get in touch →</a>
      <span class="ribbon" aria-hidden="true"></span>
    </div>`;
  mount.innerHTML = `
    <footer class="footer"><div class="container">${cta}
      <div class="footer__grid">
        <div class="footer__brand">
          <div class="footer__name">${LOGO}<span>${SITE.monogram}</span></div>
          <p class="footer__desc">Design, code and data projects by an Information Systems student.</p>
        </div>
        <nav class="footer__col" aria-label="Footer">
          <h3>Pages</h3>
          <ul><li><a href="${BASE()}index.html">Home</a></li><li><a href="${BASE()}projects.html">Projects</a></li><li><a href="${contact}">Contact</a></li></ul>
        </nav>
        <div class="footer__col">
          <h3>Fields</h3>
          <ul>
            <li><a href="${BASE()}projects.html?cat=Graphic%20Design">Graphic Design</a></li>
            <li><a href="${BASE()}projects.html?cat=Development">Development</a></li>
            <li><a href="${BASE()}projects.html?cat=Data%20Analytics">Data Analytics</a></li>
          </ul>
        </div>
        <div class="footer__col"><h3>Socials</h3><ul>${socials}</ul></div>
      </div>
      <div class="footer__bottom">
        <span>© ${new Date().getFullYear()} ${SITE.name}. All rights reserved.</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </div></footer>`;
}

/* Helper gambar: fallback placeholder lewat satu listener (tanpa setTimeout / id acak) */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
function placeholderHTML(label) {
  return `<div class="ph" role="img" aria-label="${esc(label)}">${esc(label)}</div>`;
}
function imageHTML(src, alt, label, index, lazy = true) {
  return `<img src="${esc(src)}" alt="${esc(alt)}" ${lazy ? 'loading="lazy" ' : ""}data-label="${esc(label || alt)}">`;
}
document.addEventListener("error", (e) => {
  const i = e.target;
  if (!i || i.tagName !== "IMG") return;
  if (i.dataset.drop !== undefined) { const t = i.closest(".tile-i, .hero__float"); if (t) t.remove(); return; }
  if (i.dataset.label !== undefined) i.outerHTML = placeholderHTML(i.dataset.label);
}, true);

renderNavbar();
renderFooter();