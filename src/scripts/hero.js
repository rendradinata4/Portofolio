/* hero.js — isi dinamis hero: kartu proyek melayang + bola titik (halftone) yang berputar.
   Pasang SESUDAH projects.js & home.js dan SEBELUM motion.js (motion.js membaca .hero__float untuk parallax). */
(function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- 0. Judul "Design Code & Data": diketik → jeda → dihapus → diketik lagi, gaya huruf tiap baris berganti ---------- */
  (function typeTitle() {
    const h1 = document.getElementById("hero-title");
    if (!h1 || reduce) return;                                   // "kurangi gerakan": judul tampil utuh
    const HOLD = 4500;                                           // jeda (ms) setelah selesai diketik, sebelum dihapus & diulang
    const STYLES = ["thin", "bold", "outline", "oblique"];       // tipis · tebal · garis tepi · miring (kelas .is-… di home.css)
    const lines = [...h1.children];
    const full = lines.map((l) => l.textContent);
    h1.setAttribute("aria-label", full.join(" "));               // pembaca layar membaca judul utuh, bukan huruf yang sedang diketik
    const styles = lines.map((l) => STYLES.find((s) => l.classList.contains("is-" + s)) || "thin");
    const setStyle = (i, s) => { STYLES.forEach((x) => lines[i].classList.toggle("is-" + x, x === s)); styles[i] = s; };
    const pickStyles = () => {                                   // tiap baris ganti ke gaya yang berbeda dari putaran sebelumnya; dalam satu judul minimal 2 gaya
      let next;
      do next = styles.map((cur) => { const o = STYLES.filter((s) => s !== cur); return o[(Math.random() * o.length) | 0]; });
      while (new Set(next).size < 2);
      return next;
    };

    const mk = (cls) => Object.assign(document.createElement("b"), { className: cls });
    const dEl = lines.map(() => mk("tp-d")), rEl = lines.map(() => mk("tp-r"));   // d = sudah diketik, r = sisa (tersembunyi tapi tetap memakan tempat → tata letak tidak bergeser)
    const caret = mk("tp-caret"); caret.setAttribute("aria-hidden", "true");
    const show = (i, k, withCaret) => {                          // tampilkan k huruf pertama baris i
      dEl[i].textContent = full[i].slice(0, k); rEl[i].textContent = full[i].slice(k);
      lines[i].textContent = ""; lines[i].append(dEl[i], rEl[i]);
      if (withCaret) lines[i].insertBefore(caret, rEl[i]);
    };
    const settle = (i, withCaret) => {                           // teks utuh tanpa pecahan (kerning normal); tanda "&" dibungkus agar bisa dianimasikan
      const l = lines[i]; l.textContent = "";
      if (full[i].startsWith("&")) l.append(mk("amp"), document.createTextNode(full[i].slice(1)));
      if (l.firstChild) l.firstChild.textContent = "&"; else l.textContent = full[i];
      if (withCaret) l.append(caret);
    };

    const wait = async (ms) => {                                 // jeda; menunggu selama tab tidak terlihat
      await new Promise((r) => setTimeout(r, ms));
      while (document.hidden) await new Promise((r) => setTimeout(r, 400));
    };
    async function cycle(first) {
      if (!first) pickStyles().forEach((s, i) => setStyle(i, s));   // baris masih kosong/tersembunyi, jadi pergantian gaya tidak terlihat
      lines.forEach((_, i) => show(i, 0, false));
      for (let i = 0; i < lines.length; i++) {                   // mengetik
        for (let k = 0; k <= full[i].length; k++) { show(i, k, true); await wait(k ? 70 + Math.random() * 70 : 220); }
        await wait(260);
      }
      lines.forEach((_, i) => settle(i, i === lines.length - 1));   // kursor berkedip di ujung baris terakhir, "&" mulai berputar
      await wait(HOLD);
      for (let i = lines.length - 1; i >= 0; i--) {              // menghapus dari belakang, lebih cepat dari mengetik
        for (let k = full[i].length; k >= 0; k--) { show(i, k, true); await wait(32); }
      }
      lines.forEach((_, i) => show(i, 0, false));
      await wait(700);
    }

    lines.forEach((_, i) => show(i, 0, i === 0));                // kosongkan judul SEKARANG (sebelum animasi masuk hero berjalan), jadi tidak sempat tampil utuh sebelum diketik
    const root = document.documentElement;
    const start = async () => { await wait(650); for (let first = true; ; first = false) await cycle(first); };
    if (root.classList.contains("is-loaded")) start();
    else new MutationObserver((_, o) => { if (root.classList.contains("is-loaded")) { o.disconnect(); start(); } }).observe(root, { attributes: true, attributeFilter: ["class"] });
  })();

  /* ---------- 1. Kartu proyek melayang di kiri & kanan judul ---------- */
  const FLOATS = [
    { id: "dies-natalis-69",   depth: 26,  speed: -0.05 },
    { id: "money-manager-web", depth: -18, speed: 0.04 },
    { id: "pdd-pos-2023",      depth: 20,  speed: -0.03 },
  ];
  const box = document.getElementById("hero-floats");
  if (box && typeof projects !== "undefined") {
    box.innerHTML = FLOATS.map((f, i) => {
      const p = projects.find((x) => x.id === f.id);
      if (!p) return "";
      return `<a class="hero__float hero__enter" style="--d:${(0.85 + i * 0.12).toFixed(2)}s" href="project.html?id=${encodeURIComponent(p.id)}" data-depth="${f.depth}" data-speed="${f.speed}" tabindex="-1" aria-hidden="true">
        <img src="${esc(p.cover)}" alt="" draggable="false" data-drop><span>${p.category}</span></a>`;
    }).join("");
  }

  /* ---------- 2. Bola titik halftone di dasar hero ---------- */
  const cv = document.querySelector(".hero__globe");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const stage = cv.parentElement;

  // Titik tersebar rata di permukaan bola (spiral Fibonacci). h = "ketinggian" halus 0..1 → titik besar/kecil seperti peta halftone
  const GA = Math.PI * (3 - Math.sqrt(5));
  let N = 0, PX, PY, PZ, PH;
  function buildPoints(n) {
    if (n === N) return;
    N = n; PX = new Float32Array(n); PY = new Float32Array(n); PZ = new Float32Array(n); PH = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = GA * i;
      const x = Math.cos(th) * r, z = Math.sin(th) * r;
      PX[i] = x; PY[i] = y; PZ[i] = z;
      PH[i] = 0.5 + 0.5 * Math.sin(x * 3.1 + Math.sin(y * 4.3) * 1.6) * Math.cos(z * 2.7 + y * 2.2);
    }
  }

  let W = 0, H = 0, R = 0, cx = 0, cy = 0;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = clamp(W * 0.55, 300, 720);                         // jari-jari bola
    cx = W / 2;
    cy = H * (W < 860 ? 0.7 : 0.66) + R;                  // puncak bola ±66% dari atas hero; sisanya tenggelam di bawah
    buildPoints(Math.round(clamp(0.0085 * 4 * Math.PI * R * R, 6000, 46000) / 500) * 500);   // jarak antar titik ±11px
    if (reduce) draw(0);
  }

  let mx = 0, my = 0, sx = 0, sy = 0;                      // posisi mouse (−0.5..0.5) & versi yang dihaluskan
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  const BUCKETS = 10, TAU = 6.2832, bucket = Array.from({ length: BUCKETS }, () => []);
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const yaw = t * 0.00008 + sx * 0.7, pitch = -0.42 + sy * 0.3;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    for (let k = 0; k < BUCKETS; k++) bucket[k].length = 0;
    for (let i = 0; i < N; i++) {
      const px0 = PX[i], py0 = PY[i], pz0 = PZ[i];
      const z1 = -px0 * syw + pz0 * cyw;                                   // putar sumbu Y
      const z2 = py0 * sp + z1 * cp;                                       // miringkan sumbu X
      if (z2 < 0) continue;                                                // sisi belakang bola tidak digambar
      const y2 = py0 * cp - z1 * sp;
      const py = cy - y2 * R;
      if (py > H + 4 || py < -4) continue;                                 // di luar hero
      const px = cx + (px0 * cyw + pz0 * syw) * R, h = PH[i];
      const rim = Math.pow(1 - z2, 2.2);                                   // dekat tepi bola = lebih terang (tepi bercahaya)
      const a = 0.14 + 0.62 * rim + 0.34 * z2 * h;
      const rad = (0.6 + h * h * 1.7) * (0.55 + 0.45 * z2);
      bucket[Math.min(BUCKETS - 1, (a * BUCKETS) | 0)].push(px, py, rad);
    }
    for (let k = 0; k < BUCKETS; k++) {                                    // satu path per tingkat transparansi → jauh lebih ringan
      const arr = bucket[k]; if (!arr.length) continue;
      const a = (k + 0.5) / BUCKETS, w = a * 80;                           // makin terang makin condong putih
      ctx.fillStyle = `rgba(${175 + w},${200 + w * 0.7},255,${a.toFixed(2)})`;
      ctx.beginPath();
      for (let j = 0; j < arr.length; j += 3) { ctx.moveTo(arr[j] + arr[j + 2], arr[j + 1]); ctx.arc(arr[j], arr[j + 1], arr[j + 2], 0, TAU); }
      ctx.fill();
    }
  }

  let visible = true;
  (function loop(t) {
    if (visible && !reduce) {
      sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05;
      draw(t);
    }
    requestAnimationFrame(loop);
  })(0);
  if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(stage);   // di luar layar: berhenti menggambar
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage); else addEventListener("resize", resize);
  resize();
})();