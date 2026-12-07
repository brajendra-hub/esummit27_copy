const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Set the event start to enable the countdown, e.g. "2027-03-20T09:00:00+05:30"
const EVENT_DATE = "";

// Meteors
const met = document.createElement("div"); met.className = "meteors"; $(".hero").prepend(met);
for (let i = 0; i < 16; i++) {
  const s = document.createElement("span");
  s.style.cssText = `left:${(i * 53) % 110}%;animation-delay:${(i * .37) % 5}s;animation-duration:${3 + i % 5}s`; met.append(s);
}

// Floating nav (hides on scroll down) + scroll progress bar
const nav = $(".nav"), bar = $(".progress"); let last = 0;
addEventListener("scroll", () => {
  const y = scrollY; nav.classList.toggle("hide", y > 80 && y > last); last = y;
  bar.style.width = (y / (document.body.scrollHeight - innerHeight)) * 100 + "%";
}, { passive: true });

// Cursor glow
const glow = $(".cursor");
addEventListener("mousemove", e => glow.style.transform = `translate(${e.clientX - 150}px,${e.clientY - 150}px)`);

// Blur-in text + reveal on scroll
$$(".gen").forEach(p => p.innerHTML = p.textContent.trim().split(" ").map((w, i) => `<span style="transition-delay:${i * 25}ms">${w}</span>`).join(" "));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .15 });
$$(".gen,.reveal").forEach(el => io.observe(el));

// Animated counters
const co = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; co.unobserve(e.target);
  const to = +e.target.dataset.to, t0 = performance.now();
  (function step(t) { const p = Math.min((t - t0) / 1200, 1); e.target.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
}), { threshold: .6 });
$$(".count").forEach(el => co.observe(el));

// Spotlight-follow cards + 3D tilt
$$(".card").forEach(c => {
  c.addEventListener("mousemove", e => {
    const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    c.style.setProperty("--mx", x + "px"); c.style.setProperty("--my", y + "px");
    if (c.classList.contains("tilt")) c.style.transform = `perspective(900px) rotateX(${(.5 - y / r.height) * 12}deg) rotateY(${(x / r.width - .5) * 12}deg)`;
  });
  c.addEventListener("mouseleave", () => c.style.transform = "");
});

// Magnetic buttons
$$(".magnet").forEach(b => {
  b.addEventListener("mousemove", e => {
    const r = b.getBoundingClientRect();
    b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .25}px)`;
  });
  b.addEventListener("mouseleave", () => b.style.transform = "");
});

// Countdown
const cd = $("#countdown");
if (!EVENT_DATE) cd.innerHTML = `<p class="dim">Dates announcing soon</p>`;
else (function tick() {
  const d = Math.max(0, new Date(EVENT_DATE) - Date.now()), u = [["Days", 864e5], ["Hrs", 36e5], ["Min", 6e4], ["Sec", 1e3]];
  cd.innerHTML = u.map(([n, m], i) => `<div><b>${String(Math.floor(d / m) % (i ? [0, 24, 60, 60][i] : 1e9)).padStart(2, "0")}</b><small>${n}</small></div>`).join("");
  setTimeout(tick, 1000);
})();

// ===== Rocket orbit (JS moves the rocket; CSS drives flame/smoke) =====
(() => {
  const st = $(".stage"), rk = $(".rocket");
  if (!st || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const T = 18000, num = k => parseFloat(getComputedStyle(st).getPropertyValue(k));

  // ?tune: freeze the loop; click the logo where the flame should start, ←/→ = angle
  if (location.search.includes("tune")) {
    st.classList.add("tune");
    const lab = document.body.appendChild(document.createElement("div"));
    lab.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:200;background:#000;color:#0f0;padding:8px 12px;font:13px monospace;border:1px solid #0f0";
    const show = () => lab.textContent = ["--tx", "--ty", "--ax"].map(k => `${k}:${getComputedStyle(st).getPropertyValue(k).trim()}`).join("  ") + "   | click logo = flame origin, ←/→ = angle";
    st.addEventListener("click", e => {
      const b = $(".logo").getBoundingClientRect();
      st.style.setProperty("--tx", ((e.clientX - b.left) / b.width * 100).toFixed(1) + "%");
      st.style.setProperty("--ty", ((e.clientY - b.top) / b.height * 100).toFixed(1) + "%"); show();
    });
    addEventListener("keydown", e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        st.style.setProperty("--ax", num("--ax") + (e.key === "ArrowRight" ? 1 : -1)); show();
      }
    });
    show(); return;
  }

  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  let t0;
  requestAnimationFrame(now => { t0 = now - T * num("--skip"); st.classList.add("go"); requestAnimationFrame(frame); });
  function frame(now) {
    const p = ((now - t0) % T) / T, a = num("--ax") * Math.PI / 180;
    const r = Math.min(innerWidth * .42, innerHeight * 1.1);          // loop radius
    const d = [Math.cos(a), -Math.sin(a)], s = [Math.sin(a), Math.cos(a)];
    let th = 0, y = 0;
    if (p < .26) y = Math.sin(now / 650) * 3;                          // idle hover
    else if (p >= .38 && p < .88) th = 2 * Math.PI * ease((p - .38) / .5); // flight
    else if (p >= .88 && p < .96) { const q = (p - .88) / .08; y = 7 * Math.sin(q * 2 * Math.PI) * (1 - q); } // landing bounce
    const x0 = r * (s[0] * (Math.cos(th) - 1) + d[0] * Math.sin(th));
    const y0 = r * (s[1] * (Math.cos(th) - 1) + d[1] * Math.sin(th)) + y;
    rk.style.transform = `translate(${x0}px,${y0}px) rotate(${-th * 180 / Math.PI}deg)`;
    requestAnimationFrame(frame);
  }
})();