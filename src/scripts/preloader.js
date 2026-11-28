/* preloader.js — logika layar loading (lihat preloader.css).
   - Progres = gabungan waktu minimum (agar animasinya sempat terlihat) + kesiapan halaman (event load & font).
   - Hanya tampil sekali per sesi tab; tambahkan ?preload di URL untuk memaksa tampil lagi (berguna saat mengedit).
   - Saat selesai, mengirim event "preloader:done" → motion.js baru memulai animasi masuk hero.
   Pasang SEBELUM site.js di index.html (paling awal di antara <script>). */
(function () {
  "use strict";
  const root = document.documentElement;
  const el = document.getElementById("preloader");
  if (!el) return;
  if (!root.classList.contains("is-preloading")) { el.remove(); return; }       // sudah pernah tampil / kurangi gerakan

  let unlock = () => {};
  const finishNow = () => { unlock(); root.classList.remove("is-preloading"); el.remove(); dispatchEvent(new Event("preloader:done")); };

  try {
    const MIN = 2600;                                                            // durasi minimum (ms)
    const FAIL = 9000;                                                           // jaring pengaman: jangan menunggu lebih dari ini
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const ease = (x) => -(Math.cos(Math.PI * x) - 1) / 2;                        // easeInOutSine

    const cv = el.querySelector(".pl__globe"), ctx = cv.getContext("2d");
    const digits = [...el.querySelectorAll(".pl__d")];
    const words = [...el.querySelectorAll(".pl__words span")];

    /* kunci scroll selama loading (smooth-scroll motion.js memakai scrollTo, jadi overflow:hidden saja tidak cukup) */
    const KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"];
    const stop = (e) => {
      if (e.type === "keydown" && !KEYS.includes(e.key)) return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    const EVS = ["wheel", "touchmove", "keydown"];
    EVS.forEach((t) => addEventListener(t, stop, { capture: true, passive: false }));
    unlock = () => EVS.forEach((t) => removeEventListener(t, stop, { capture: true }));

    /* ---------- bola titik halftone (spiral Fibonacci, seperti hero.js) ---------- */
    const N = 2400, GA = Math.PI * (3 - Math.sqrt(5));
    const PX = new Float32Array(N), PY = new Float32Array(N), PZ = new Float32Array(N), PH = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = GA * i;
      PX[i] = Math.cos(th) * r; PY[i] = y; PZ[i] = Math.sin(th) * r;
      PH[i] = 0.5 + 0.5 * Math.sin(PX[i] * 3.1 + Math.sin(y * 4.3) * 1.6) * Math.cos(PZ[i] * 2.7 + y * 2.2);
    }
    let W = 0, H = 0, R = 0, cx = 0, cy = 0;
    function size() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * d; cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      R = W * 0.42; cx = W / 2; cy = H / 2;
    }
    size();
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(cv); else addEventListener("resize", size);

    const BUCKETS = 10, TAU = 6.2832, bucket = Array.from({ length: BUCKETS }, () => []);
    function draw(t, p) {
      ctx.clearRect(0, 0, W, H);
      const level = -1.08 + 2.16 * p;                                            // tinggi "cairan cahaya" (−1 dasar … 1 puncak)
      const yaw = t * 0.00045, pitch = -0.38 + Math.sin(t * 0.0004) * 0.06;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      for (let k = 0; k < BUCKETS; k++) bucket[k].length = 0;
      for (let i = 0; i < N; i++) {
        const px0 = PX[i], py0 = PY[i], pz0 = PZ[i];
        const z1 = -px0 * syw + pz0 * cyw, z2 = py0 * sp + z1 * cp;
        if (z2 < 0) continue;                                                    // sisi belakang tidak digambar
        const y2 = py0 * cp - z1 * sp, h = PH[i];
        const lit = clamp((level - y2) / 0.16, 0, 1);                            // titik di bawah garis air menyala
        const rim = Math.pow(1 - z2, 2.2);
        const a = clamp(0.1 + 0.3 * rim + 0.1 * z2 * h + lit * (0.32 + 0.4 * z2 * (0.5 + h) + 0.25 * rim), 0, 1);
        const rad = (0.6 + h * h * 1.5) * (0.55 + 0.45 * z2) * (1 + lit * 0.3);
        bucket[Math.min(BUCKETS - 1, (a * BUCKETS) | 0)].push(cx + (px0 * cyw + pz0 * syw) * R, cy - y2 * R, rad);
      }
      for (let k = 0; k < BUCKETS; k++) {
        const arr = bucket[k]; if (!arr.length) continue;
        const a = (k + 0.5) / BUCKETS, w = a * 80;
        ctx.fillStyle = `rgba(${175 + w},${200 + w * 0.7},255,${a.toFixed(2)})`;
        ctx.beginPath();
        for (let j = 0; j < arr.length; j += 3) { ctx.moveTo(arr[j] + arr[j + 2], arr[j + 1]); ctx.arc(arr[j], arr[j + 1], arr[j + 2], 0, TAU); }
        ctx.fill();
      }
      if (p > 0.01 && p < 0.995) {                                               // garis air bercahaya mengikuti progres
        const ly = cy - level * R, half = Math.sqrt(Math.max(0, R * R - level * level * R * R)) * 1.04;
        const g = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
        g.addColorStop(0, "#8fb4e300"); g.addColorStop(0.5, "#cfe3ffcc"); g.addColorStop(1, "#8fb4e300");
        ctx.fillStyle = g; ctx.fillRect(cx - half, ly - 0.5, half * 2, 1);
      }
    }

    /* ---------- tampilan angka, kata, garis progres ---------- */
    let lastPct = -1, lastWord = -1;
    function ui(p) {
      const v = Math.round(p * 100);
      if (v !== lastPct) {
        lastPct = v;
        const s = String(v).padStart(3, "0");
        digits.forEach((d, i) => { d.textContent = s[i]; d.classList.toggle("is-dim", i < 2 && /^0+$/.test(s.slice(0, i + 1))); });
      }
      const w = p >= 0.999 ? -1 : p < 0.34 ? 0 : p < 0.67 ? 1 : 2;               // -1 = semua kata menyala saat 100%
      if (w !== lastWord) { lastWord = w; words.forEach((s, i) => s.classList.toggle("is-on", w === -1 || i === w)); }
      el.style.setProperty("--p", p.toFixed(4));
      el.classList.toggle("pl-full", p >= 0.999);
    }

    /* ---------- loop utama ---------- */
    const t0 = performance.now();
    let loaded = false, p = 0, last = t0, state = "run";                         // run → hold → exit
    Promise.all([
      new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r, { once: true }))),
      document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : null,
    ]).then(() => { loaded = true; });

    function startExit() {
      state = "exit";
      try { sessionStorage.setItem("pl-seen", "1"); } catch (e) {}
      el.classList.add("pl-exit");
      setTimeout(() => {                                                         // layar mulai terbelah → hero boleh mulai beranimasi
        unlock(); root.classList.remove("is-preloading");
        el.style.pointerEvents = "none";
        dispatchEvent(new Event("preloader:done"));
      }, 520);
      setTimeout(() => { state = "gone"; el.remove(); }, 2000);
    }

    function frame(now) {
      if (state === "gone") return;
      const elapsed = now - t0, dt = Math.min(now - last, 64); last = now;
      if (state === "run") {
        const timeP = ease(clamp(elapsed / MIN, 0, 1));
        const goal = loaded || elapsed > FAIL ? timeP : Math.min(timeP, 0.9);    // tertahan di 90% sampai halaman benar-benar siap
        p += (goal - p) * (1 - Math.pow(0.9, dt / 16.7));
        if (goal >= 1 && p > 0.995) { p = 1; state = "hold"; setTimeout(startExit, 420); }   // jeda sejenak di 100%
      }
      ui(p); draw(now, p);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  } catch (err) {
    finishNow();                                                                 // apa pun yang salah: jangan sampai situs terkunci
  }
})();