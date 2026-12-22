// Code-and-gears backdrop: symbols light up and scatter around the pointer,
// clicks send a shockwave, and the gears spin faster the more you move.
(() => {
  const canvas = document.getElementById("backdrop");
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const GLYPHS = "01{}[]<>/\\;:=+*#$&";
  const touch = matchMedia("(pointer: coarse)").matches;
  const GAP = touch ? 36 : 28, REACH = 180, MAX_SPARKS = touch ? 60 : 160;
  const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

  let w, h, cells = [], trail = [], waves = [];
  let bg, px = -999, py = -999, energy = 0, angle = 0, then = performance.now();

  function resize() {
    const dpr = touch ? 1 : Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#0c1030");
    bg.addColorStop(1, "#1b1550");
    cells = [];
    for (let y = GAP / 2; y < h; y += GAP)
      for (let x = GAP / 2; x < w; x += GAP) cells.push({ x, y, c: pick() });
    if (still.matches) draw(then);
  }

  function gear(x, y, r, teeth, turn, colour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      ctx.arc(0, 0, r, a, a + step * 0.45);
      ctx.arc(0, 0, r * 0.87, a + step * 0.55, a + step * 0.95);
    }
    ctx.closePath();
    ctx.stroke();
    for (const k of [0.62, 0.18]) { ctx.beginPath(); ctx.arc(0, 0, r * k, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath(); ctx.moveTo(r * 0.18, 0); ctx.lineTo(r * 0.62, 0); ctx.stroke();
    }
    ctx.restore();
  }

  function draw(now) {
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;
    angle += dt * (0.12 + energy);
    energy *= 0.96;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (px > -999) {
      const glow = ctx.createRadialGradient(px, py, 0, px, py, REACH * 2);
      glow.addColorStop(0, "rgba(86, 104, 255, .42)");
      glow.addColorStop(1, "rgba(86, 104, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    const big = Math.min(w, h) * 0.26;
    gear(0, h, big, 28, angle, "rgba(140, 160, 255, .28)");
    gear(big * 1.22, h - big * 0.62, big * 0.42, 12, -angle * 28 / 12, "rgba(255, 177, 0, .35)");
    gear(w, 0, big * 1.15, 32, -angle, "rgba(140, 160, 255, .22)");

    ctx.font = '13px "Martian Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    waves = waves.filter((v) => (v.r += dt * 620) < Math.hypot(w, h));
    for (const cell of cells) {
      let { x, y } = cell;
      const dx = x - px, dy = y - py, d = Math.hypot(dx, dy) || 1;
      let heat = Math.max(0, 1 - d / REACH);
      if (heat) {
        const push = heat * heat * 26;
        x += (dx / d) * push; y += (dy / d) * push;
        if (Math.random() < heat * 0.12) cell.c = pick();
      }
      let wave = 0;
      for (const v of waves) wave = Math.max(wave, 1 - Math.abs(Math.hypot(cell.x - v.x, cell.y - v.y) - v.r) / 46);
      const lit = Math.max(heat, wave);
      ctx.fillStyle = lit > 0.55 ? `rgba(255, 190, 40, ${lit})` : `rgba(150, 175, 255, ${0.13 + lit * 0.9})`;
      ctx.fillText(cell.c, x, y - wave * 7);
    }

    trail = trail.filter((t) => (t.life -= dt * 1.4) > 0);
    ctx.font = '700 15px "Martian Mono", monospace';
    for (const t of trail) {
      t.x += t.vx * dt; t.y += t.vy * dt; t.vy += 140 * dt;
      ctx.fillStyle = `hsla(${t.hue}, 100%, 66%, ${t.life})`;
      ctx.fillText(t.c, t.x, t.y);
    }
  }

  function spark(x, y, speed) {
    const a = Math.random() * Math.PI * 2;
    trail.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 1, c: pick(),
                 hue: [42, 188, 320][(Math.random() * 3) | 0] });
    if (trail.length > MAX_SPARKS) trail.shift();
  }

  addEventListener("pointermove", (e) => {
    if (still.matches) return;
    const moved = px > -999 ? Math.hypot(e.clientX - px, e.clientY - py) : 0;
    px = e.clientX; py = e.clientY;
    energy = Math.min(2.5, energy + moved * 0.004);
    if (moved > 3) spark(px, py, 40);
  });
  addEventListener("pointerdown", (e) => {
    if (still.matches) return;
    waves.push({ x: e.clientX, y: e.clientY, r: 0 });
    energy = 2.5;
    for (let i = 0; i < 22; i++) spark(e.clientX, e.clientY, 90 + Math.random() * 190);
  });
  document.documentElement.addEventListener("pointerleave", () => (px = py = -999));
  // A lifted finger has no resting position, so let the glow go with it.
  const lift = (e) => { if (e.pointerType === "touch") px = py = -999; };
  addEventListener("pointerup", lift);
  addEventListener("pointercancel", lift);
  addEventListener("resize", resize);

  function loop(now) {
    // Full speed only while something is reacting; a slow tick is enough for idle gears.
    const busy = waves.length || trail.length || energy > 0.05;
    if (!still.matches && now - then >= (busy ? (touch ? 30 : 0) : 60)) draw(now);
    requestAnimationFrame(loop);
  }
  resize();
  requestAnimationFrame(loop);
})();
