/* home.js — render bagian dinamis Home dari src/data/*.js */
(function () {
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const tile = ([n, src]) => `<li class="tile"><span class="tile__icon"><img src="${src}" alt="" loading="lazy"></span>${n}</li>`;

  /* Stats */
  $("stats-list").innerHTML = STATS.map(([n, l]) => `<div class="stat"><strong>${n}</strong><span>${l}</span></div>`).join("");

  /* Skills: kartu bernomor */
  const cell = (n, cls, inner, id) => `<article class="cell ${cls} reveal"${id ? ` id="${id}"` : ""}><span class="num">${pad(n)}</span><div class="cell__body">${inner}</div></article>`;
  const spans = ["cell--3", "cell--3", "cell--2 cell--hl"];
  $("svc").innerHTML =
    SKILLS.map((s, i) => cell(i + 1, spans[i], `<h3>${s.title}${s.tag ? `<span class="tag">${s.tag}</span>` : ""}</h3><p>${s.desc}</p><ul class="chips">${s.chips.map((c) => `<li class="chip">${c}</li>`).join("")}</ul>`)).join("") +
    cell(4, "cell--4", `<h3>Software &amp; Tools</h3><ul class="tiles">${TOOLS.map(tile).join("")}</ul>`, "tools") +
    cell(5, "cell--6", `<h3>Programming Languages</h3><ul class="tiles">${LANGS.map(tile).join("")}</ul>`, "languages");

  /* Featured: FEATURED_COUNT proyek, digilir antar-bidang (desain → development → data → desain …),
     di tiap bidang urut dari yang terbaru. Ubah angkanya untuk menambah/mengurangi jumlah kartu. */
  const FEATURED_COUNT = 10;
  const AUTOPLAY_MS = 3500;          // jeda sebelum carousel geser sendiri ke kanan
  const PAUSE_ON_HOVER = true;       // berhenti sebentar saat kursor di atas carousel (mudah klik kartu)

  const perCat = Object.keys(CATEGORIES).map((cat) => projects.filter((p) => p.category === cat).reverse());
  const list = [];
  for (let i = 0; list.length < FEATURED_COUNT && perCat.some((a) => i < a.length); i++)
    perCat.forEach((a) => { if (a[i] && list.length < FEATURED_COUNT) list.push(a[i]); });
  const N = list.length;

  const track = $("car-track");
  const car = track.parentElement;
  const cardHTML = (p, i, clone) => {
    const c = categoryOf(p);
    return `<a class="pcard" href="project.html?id=${encodeURIComponent(p.id)}" draggable="false"${clone ? ' aria-hidden="true" tabindex="-1"' : ""}>
      <div class="pcard__thumb">${imageHTML(p.cover, `${p.title} — cover`, p.title, i)}</div>
      <div class="pcard__body">
        <div class="pcard__tags"><span class="tag tag--${c.slug}">${p.category}</span><span class="tag">${p.year}</span></div>
        <h3>${p.title}</h3><p>${p.summary}</p><span class="pcard__go">View case →</span>
      </div></a>`;
  };
  /* 3 salinan berurutan: posisi dijaga di salinan tengah, jadi saat sampai ujung terlihat menyambung tanpa putus */
  track.innerHTML = [0, 1, 2].map((copy) => list.map((p, i) => cardHTML(p, i, copy !== 1)).join("")).join("");

  if (N) (function carousel() {
    const cards = [...track.children];
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    let cw = 0, stride = 0, vw = 0;                 // lebar kartu, jarak antar kartu (lebar + gap), lebar area tampil
    let pos = 0, target = 0, activeIdx = -1;         // pos/target dalam satuan "kartu" (boleh pecahan)
    let dragging = false, running = false, last = 0;
    let hover = false, focused = false, inView = !("IntersectionObserver" in window);
    let timer = 0;

    const wrap = () => {                             // jaga pos di [0, N); target ikut digeser agar animasi tidak loncat
      if (pos >= 0 && pos < N) return;
      const s = Math.floor(pos / N) * N;
      pos -= s; target -= s;
    };
    function render() {
      track.style.transform = `translate3d(${vw / 2 - cw / 2 - (N + pos) * stride}px,0,0)`;
      const a = N + Math.round(pos);                 // kartu terdekat dengan tengah = kartu aktif
      if (a !== activeIdx) {
        if (cards[activeIdx]) cards[activeIdx].classList.remove("is-active");
        cards[a].classList.add("is-active");
        activeIdx = a;
      }
    }
    function measure() {
      cw = cards[0].offsetWidth;
      stride = cw + (parseFloat(getComputedStyle(track).columnGap) || 0);
      vw = car.clientWidth;
      render();
    }

    /* animasi menuju target (lerp berbasis waktu, sama halusnya di layar 60Hz maupun 144Hz) */
    function frame(now) {
      const dt = Math.min(now - (last || now - 16.7), 64); last = now;
      if (!dragging) {
        pos += (target - pos) * (1 - Math.pow(1 - 0.09, dt / 16.7));
        if (Math.abs(target - pos) < 0.001) { pos = target; running = false; }
      }
      wrap(); render();
      if (running) requestAnimationFrame(frame); else last = 0;
    }
    function kick() { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } }

    /* putar otomatis ke kanan, tanpa ujung */
    function schedule() {
      clearTimeout(timer);
      if (reduce || dragging || document.hidden || !inView || (PAUSE_ON_HOVER && hover) || focused) return;
      timer = setTimeout(() => go(1), AUTOPLAY_MS);
    }
    function go(n) { target = Math.round(target) + n; kick(); schedule(); }

    /* swipe dengan kursor / jari */
    let downOn = false, moved = false, suppress = false, pid = 0, sx = 0, startPos = 0, lx = 0, lt = 0, vel = 0;
    car.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      downOn = true; moved = false; suppress = false;
      pid = e.pointerId; sx = lx = e.clientX; lt = e.timeStamp; startPos = pos; vel = 0;
    });
    car.addEventListener("pointermove", (e) => {
      if (!downOn || e.pointerId !== pid) return;
      const dx = e.clientX - sx;
      if (!moved) {
        if (Math.abs(dx) < 6) return;                // di bawah 6px dianggap klik biasa, bukan geser
        moved = true; dragging = true; car.classList.add("is-dragging");
        try { car.setPointerCapture(pid); } catch (_) {}   // baru "menangkap" kursor saat benar-benar menggeser, agar klik kartu tetap jalan
        clearTimeout(timer);
      }
      const dt = e.timeStamp - lt;
      if (dt > 0) vel = vel * 0.6 + ((lx - e.clientX) / stride / dt) * 0.4;   // kecepatan (kartu/ms) untuk efek lempar
      lx = e.clientX; lt = e.timeStamp;
      pos = startPos - dx / stride; target = pos;
      wrap(); render();
    });
    function release(e) {
      if (!downOn || e.pointerId !== pid) return;
      downOn = false;
      if (!moved) return;
      suppress = true;                               // klik susulan setelah geser jangan membuka proyek
      dragging = false; car.classList.remove("is-dragging");
      const flick = e.timeStamp - lt > 80 ? 0 : clamp(vel * 220, -2, 2);       // berhenti dulu sebelum lepas = tanpa lemparan
      target = Math.round(pos + flick);
      kick(); schedule();
    }
    car.addEventListener("pointerup", release);
    car.addEventListener("pointercancel", release);
    car.addEventListener("click", (e) => { if (suppress) { suppress = false; e.preventDefault(); e.stopPropagation(); } }, true);
    car.addEventListener("dragstart", (e) => e.preventDefault());              // matikan drag-bawaan link/gambar

    /* geser horizontal di trackpad */
    let wheelT = 0;
    car.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;                    // scroll vertikal tetap menggulir halaman
      e.preventDefault();
      dragging = true; clearTimeout(timer);
      pos += e.deltaX / stride; wrap(); render();
      clearTimeout(wheelT);
      wheelT = setTimeout(() => { dragging = false; target = Math.round(pos); kick(); schedule(); }, 140);
    }, { passive: false });

    /* keyboard & fokus (aksesibilitas) */
    car.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    car.addEventListener("focusin", (e) => {
      focused = true; clearTimeout(timer);
      const i = cards.indexOf(e.target.closest(".pcard"));
      if (i < 0) return;
      let d = (i % N) - (((Math.round(target) % N) + N) % N);                  // kartu yang difokus dibawa ke tengah lewat jalur terpendek
      if (d > N / 2) d -= N; else if (d < -N / 2) d += N;
      target = Math.round(target) + d; kick();
    });
    car.addEventListener("focusout", (e) => { if (!car.contains(e.relatedTarget)) { focused = false; schedule(); } });

    /* jeda saat hover / tab tersembunyi / carousel di luar layar */
    car.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hover = true; clearTimeout(timer); } });
    car.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hover = false; schedule(); } });
    document.addEventListener("visibilitychange", schedule);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => { inView = en.isIntersecting; schedule(); }, { threshold: 0.2 }).observe(car);
    }
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(car); else addEventListener("resize", measure);

    measure();
    schedule();
  })();

  /* Deretan gambar semua proyek (berjalan, tile yang gambarnya hilang dibuang otomatis) */
  const tileHTML = (p, src) => `<a class="tile-i" href="project.html?id=${encodeURIComponent(p.id)}" aria-label="${esc(p.title)}"><img src="${esc(src)}" alt="" loading="lazy" data-drop></a>`;
  const row = (items) => { const h = items.join(""); return `<div class="rows__track" aria-hidden="true">${h}${h}</div>`; };
  $("rows").innerHTML =
    row(projects.map((p) => tileHTML(p, p.cover))) +
    row(projects.map((p) => tileHTML(p, (p.gallery && p.gallery[0]) || p.cover)));

  if (window.initReveal) window.initReveal(document);
})();