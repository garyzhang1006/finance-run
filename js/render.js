"use strict";
/* =================================================================
   FINANCE RUN: canvas drawing. The road, the scenery, and the kids
   are flat shapes in a few print inks per world, like a set of old
   children's stamps. Everything is drawn in logical units (height
   >= 540) and scaled, so every screen size plays the same.
   ================================================================= */
const Render = (() => {
  const cv = $("stage");
  let cx = cv.getContext("2d");
  const DISPLAY = "Ranchers,'Arial Rounded MT Bold','Trebuchet MS',sans-serif";
  const I = INK, TAU = Math.PI * 2;
  /* sky runs top to horizon in flat bands; roads stay mid-dark so coins and traps read in every world */
  const THEMES = [
    { sky: ["#9fd3da", "#bfe2d8", "#e2eecb"], sun: "#ffbb24", ring: "#fbe39b", far: "#9ccf9b", mid: "#5fae76", road: "#426c79", band: "#4a7683", line: "#fff6db", kerb: "#fff1cf", verge: "#2b8a57", under: "#22704a", decor: "street" },
    { sky: ["#f49a86", "#f8b78c", "#fbd79a"], sun: "#d8392b", ring: "#f58f62", far: "#c9657a", mid: "#2a7f95", road: "#6b4557", band: "#754d60", line: "#fff6db", kerb: "#ffd48a", verge: "#7c3f35", under: "#1f6579", decor: "harbor" },
    { sky: ["#7fd0c8", "#a9e0cb", "#dcf0c8"], sun: "#fff1b0", ring: "#c9ecc0", far: "#4fae9e", mid: "#2b9c97", road: "#17706f", band: "#1d7b79", line: "#fff6db", kerb: "#ffe2a0", verge: "#f0b45a", under: "#e09a44", decor: "island" },
    { sky: ["#12283f", "#193a53", "#255466"], sun: "#fff6db", ring: "#2f5f70", far: "#1d4358", mid: "#17364b", road: "#2b2e5c", band: "#333769", line: "#fff6db", kerb: "#8fcde0", verge: "#c93a66", under: "#8e2850", decor: "city" }
  ];
  const TITLE_DROP = 186;   // how far the title screen lowers the road to leave sky for the words
  let fx = [], clock = 0, titleDist = 0, base = 0, cam = 0, px = 0, chads = null;
  const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const mod = (a, n) => ((a % n) + n) % n;

  function resize() {
    const r = cv.parentElement.getBoundingClientRect();
    G.dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.W = Math.max(1, r.width); G.H = Math.max(1, r.height);
    cv.width = Math.round(G.W * G.dpr); cv.height = Math.round(G.H * G.dpr);
    let scale = G.H / 540, lw = G.W / scale;
    if (lw < 600) { scale = G.W / 600; lw = 600; }
    G.speedScale = clamp(lw / 900, 0.66, 1);
    G.scale = scale; G.LW = lw; G.LH = G.H / scale;
    G.PX = Math.min(200, Math.max(150, lw * 0.16));
    if (S.mode && S.mode !== "title") S.py = laneY(S.lane);
  }

  /* ---------- small drawing helpers ---------- */
  const fill = f => { cx.fillStyle = f; cx.fill(); };
  const box = (x, y, w, h, f) => { cx.fillStyle = f; cx.fillRect(x, y, w, h); };
  function disc(x, y, r, f) { cx.beginPath(); cx.arc(x, y, r, 0, TAU); fill(f); }
  function oval(x, y, a, b, f, rot = 0) { cx.beginPath(); cx.ellipse(x, y, a, b, rot, 0, TAU); fill(f); }
  function poly(pts, f) { cx.beginPath(); for (let i = 0; i < pts.length; i += 2) cx.lineTo(pts[i], pts[i + 1]); cx.closePath(); fill(f); }
  function rr(x, y, w, h, r) {
    cx.beginPath(); cx.moveTo(x + r, y);
    cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath();
  }
  function limb(pts, w, color) {
    cx.beginPath(); cx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) cx.lineTo(pts[i], pts[i + 1]);
    cx.lineWidth = w; cx.lineCap = cx.lineJoin = "round"; cx.strokeStyle = color; cx.stroke();
  }
  function text(t, x, y, size, color, align = "center") {
    cx.font = `${size}px ${DISPLAY}`; cx.textAlign = align; cx.textBaseline = "middle";
    cx.fillStyle = color; cx.fillText(t, x, y);
  }
  function fitText(t, x, y, maxW, size, color) {
    cx.font = `${size}px ${DISPLAY}`;
    while (size > 11 && cx.measureText(t).width > maxW) { size -= 1; cx.font = `${size}px ${DISPLAY}`; }
    text(t, x, y, size, color);
  }
  /* a stamp: straight paper edges bitten by a row of half circles */
  const stampPaths = {};
  function stamp(x, y, w, h, f, r = 3) {
    const key = w + "x" + h + "x" + r;
    let q = stampPaths[key];
    if (!q) {
      q = stampPaths[key] = new Path2D();
      const nx = Math.round(w / (r * 3)), ny = Math.round(h / (r * 3)), sx = w / nx, sy = h / ny;
      q.moveTo(0, 0);
      for (let i = 1; i < nx; i++) q.arc(i * sx, 0, r, Math.PI, 0, true);
      q.lineTo(w, 0);
      for (let i = 1; i < ny; i++) q.arc(w, i * sy, r, -Math.PI / 2, Math.PI / 2, true);
      q.lineTo(w, h);
      for (let i = nx - 1; i > 0; i--) q.arc(i * sx, h, r, 0, Math.PI, true);
      q.lineTo(0, h);
      for (let i = ny - 1; i > 0; i--) q.arc(0, i * sy, r, Math.PI / 2, -Math.PI / 2, true);
      q.closePath();
    }
    cx.save(); cx.translate(x, y); cx.fillStyle = f; cx.fill(q); cx.restore();
  }
  /* flecks of bare paper showing through a flat ink, the way cheap color printing does */
  function flecks() {
    if (chads) return chads;
    const c = document.createElement("canvas"); c.width = c.height = 220;
    const g = c.getContext("2d"); g.fillStyle = "#fff";
    for (let i = 0; i < 260; i++) {
      g.globalAlpha = 0.05 + hash(i + 7) * 0.1;
      g.fillRect(hash(i) * 220, hash(i + 400) * 220, 1 + hash(i + 90) * 3.5, 1 + hash(i + 50) * 1.2);
    }
    return (chads = cx.createPattern(c, "repeat"));
  }
  function printed(x, y, w, h, scroll) {
    cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip();
    cx.translate(-mod(scroll, 220), 0); cx.fillStyle = flecks(); cx.fillRect(x - 220, y, w + 660, h); cx.restore();
  }

  /* ---------- scenery ---------- */
  function drawWorld(th, dist) {
    const { LW, LH } = G, top = trackTop();
    // tall phones get taller scenery instead of an empty sky
    const k = clamp(top / 290, 1, 1.7);
    const hi = -TITLE_DROP - 40, span = top - hi;
    box(0, hi, LW, span + 4, th.sky[0]);
    box(0, top - Math.min(span * 0.52, 260 * k), LW, 260 * k + 4, th.sky[1]);
    box(0, top - Math.min(span * 0.28, 140 * k), LW, 140 * k + 4, th.sky[2]);

    const night = th.decor === "city", sunX = LW * 0.62, sunY = th.decor === "harbor" ? top - 40 * k : top - 165 * k;
    disc(sunX, sunY, 62 * k, th.ring); disc(sunX, sunY, 42 * k, th.sun);
    if (night) {
      disc(sunX + 15 * k, sunY - 9 * k, 34 * k, th.ring);
      for (let i = 0; i < 38; i++) {
        const x = mod(hash(i) * LW * 1.2 - dist * 0.02, LW), y = hi + 30 + hash(i + 99) * (span - 170), z = 1.4 + hash(i + 31) * 2.4;
        cx.globalAlpha = reducedMotion ? 0.8 : 0.45 + 0.5 * Math.abs(Math.sin(clock * 0.9 + i));
        box(x - z, y - 0.6, z * 2, 1.2, "#fff6db"); box(x - 0.6, y - z, 1.2, z * 2, "#fff6db");
      }
      cx.globalAlpha = 1;
    } else {
      // the first three drift low, clear of the paper strip; the rest fill the title's tall sky
      for (let i = 0; i < 6; i++) {
        const w = LW + 320, x = mod((i * 0.37 + hash(i + 3) * 0.2) * w - dist * (0.04 + i * 0.008) - clock * 3, w) - 170, y = top - (i < 3 ? 118 + i * 24 : 215 + i * 34) * k;
        cloud(x, y, 0.8 + hash(i + 21) * 0.5);
      }
    }
    if (th.decor === "harbor" || th.decor === "island") for (let i = 0; i < 3; i++) gull(mod(i * 330 + 90 - dist * 0.07 - clock * 9, LW + 120) - 60, top - (150 + i * 31) * k, i);

    // far shapes
    const ft = 190 * k, fo = mod(dist * 0.14, ft), fb = Math.floor(dist * 0.14 / ft);
    for (let i = -1; i * ft - fo < LW + ft; i++) far(th, i * ft - fo, top, ft, k, fb + i);
    if (th.decor === "harbor" || th.decor === "island") {
      const sea = 46 * k;
      box(0, top - sea, LW, sea, th.mid);
      for (let i = 0; i < 16; i++) { const x = mod(hash(i) * LW * 1.4 - dist * 0.2 + Math.sin(clock + i) * 5, LW + 90) - 60; cx.globalAlpha = 0.5; box(x, top - sea + 6 + (i % 5) * 8 * k, 20 + hash(i + 5) * 34, 2.2, i % 5 ? th.sky[2] : th.sun); }
      cx.globalAlpha = 1;
    } else if (th.decor === "street") {
      const ht = 330, ho = mod(dist * 0.26, ht);
      for (let i = -1; i * ht - ho < LW + ht; i++) oval(i * ht - ho + 120, top + 10, 230, 62 * k, th.mid);
    }

    // near scenery, scaled from the ground line
    const mt = 196 * k, mo = mod(dist * 0.45, mt), mb = Math.floor(dist * 0.45 / mt);
    for (let i = -1; i * mt - mo < LW + mt; i++) {
      cx.save(); cx.translate(i * mt - mo, top); cx.scale(k, k); NEAR[th.decor](th, mb + i); cx.restore();
    }

    // verge, kerb, and the three lanes
    const lanesTop = laneY(0) - 42, laneH = 84, bot = lanesTop + 3 * laneH;
    box(0, top - 7, LW, 12, th.verge);
    box(0, top + 5, LW, lanesTop - top - 5, th.kerb);
    box(0, lanesTop, LW, laneH * 3, th.road); box(0, lanesTop + laneH, LW, laneH, th.band);
    cx.fillStyle = "rgba(10,24,32,.13)"; cx.fillRect(0, lanesTop, LW, 5);
    if (th.decor === "harbor") { cx.fillStyle = "rgba(20,10,20,.16)"; for (let x = -mod(dist, 66); x < LW; x += 66) cx.fillRect(x, lanesTop, 2.5, laneH * 3); }
    printed(0, lanesTop, LW, laneH * 3, dist);
    cx.fillStyle = th.line;
    for (let l = 1; l < 3; l++) for (let x = -mod(dist, 78); x < LW; x += 78) cx.fillRect(x, lanesTop + l * laneH - 2, 38, 4);
    box(0, bot, LW, 8, th.kerb); box(0, bot + 8, LW, Math.max(0, LH - bot) + TITLE_DROP, th.under);
    // the near edge: grass, ripples, sand, or paving stones
    for (let x = -mod(dist, 58); x < LW; x += 58) {
      if (th.decor === "street") poly([x, bot + 25, x + 5, bot + 13, x + 9, bot + 21, x + 15, bot + 15, x + 19, bot + 25], th.verge);
      else if (th.decor === "harbor") { box(x, bot + 16, 26, 2.4, th.mid); box(x + 30, bot + 24, 16, 2.4, th.mid); }
      else if (th.decor === "island") { oval(x + 8, bot + 18, 4, 1.8, th.verge); oval(x + 34, bot + 24, 6, 2, th.verge); }
      else box(x, bot + 8, 3, 90, th.verge);
    }
  }

  function cloud(x, y, z) {
    cx.save(); cx.translate(x, y); cx.scale(z, z); cx.globalAlpha = 0.92;
    rr(0, 0, 96, 15, 7.5); fill(I.paper); rr(18, -13, 58, 15, 7.5); fill(I.paper); rr(-20, 13, 74, 12, 6); fill(I.paper);
    cx.restore();
  }
  function gull(x, y, i) {
    const f = reducedMotion ? 0 : Math.sin(clock * 5 + i * 2) * 3;
    cx.beginPath(); cx.moveTo(x - 13, y - 4 - f); cx.quadraticCurveTo(x - 6, y - 8, x, y); cx.quadraticCurveTo(x + 6, y - 8, x + 13, y - 4 - f);
    cx.strokeStyle = I.paper; cx.lineWidth = 3; cx.lineCap = "round"; cx.stroke();
  }
  function far(th, x, top, w, k, seed) {
    const h = (62 + hash(seed) * 62) * k;
    if (th.decor === "city") {
      box(x, top - h - 46 * k, w * 0.42, h + 46 * k, th.far); box(x + w * 0.46, top - h * 0.8, w * 0.3, h, th.far); box(x + w * 0.8, top - h - 12 * k, w * 0.16, h + 12 * k, th.far);
    } else if (th.decor === "island") {
      if (mod(seed, 2)) { poly([x - w * 0.2, top, x + w * 0.36, top - h - 44 * k, x + w * 0.56, top - h - 44 * k, x + w * 1.2, top], th.far); poly([x + w * 0.36, top - h - 44 * k, x + w * 0.56, top - h - 44 * k, x + w * 0.66, top - h - 14 * k, x + w * 0.5, top - h - 26 * k, x + w * 0.4, top - h - 10 * k, x + w * 0.26, top - h - 16 * k], I.red); }
    } else if (th.decor === "harbor") {
      cx.beginPath(); cx.moveTo(x - 10, top); cx.lineTo(x + w * 0.3, top - h * 0.8); cx.lineTo(x + w * 0.55, top - h * 0.45); cx.lineTo(x + w * 0.8, top - h * 0.95); cx.lineTo(x + w * 1.25, top); fill(th.far);
    } else oval(x + w / 2, top + 12, w * 0.78, h, th.far);
  }

  const pickHue = (seed, list) => list[mod(Math.floor(hash(seed * 1.7) * 97), list.length)];
  const windowAt = (x, y, w, h, glass) => { box(x, y, w, h, I.paper); box(x + 2, y + 2, w - 4, h - 4, glass); box(x + w / 2 - 0.8, y, 1.6, h, I.paper); box(x, y + h / 2 - 0.8, w, 1.6, I.paper); };
  function tree(x, h, a, b) {
    box(x - 2, -h * 0.5, 4, h * 0.5, I.brown);
    cx.beginPath(); cx.moveTo(x, -h); cx.quadraticCurveTo(x + h * 0.36, -h * 0.5, x, -h * 0.2); cx.quadraticCurveTo(x - h * 0.36, -h * 0.5, x, -h); fill(a);
    cx.beginPath(); cx.moveTo(x, -h); cx.quadraticCurveTo(x + h * 0.36, -h * 0.5, x, -h * 0.2); fill(b);
  }
  const NEAR = {
    street(th, seed) {
      const v = mod(seed, 4), wall = [["#f7aebd", "#e78fa2"], ["#fff1cf", "#f0d9a4"], ["#f2c14e", "#dfa52f"], ["#8fcde0", "#6fb4ca"]][mod(seed, 4)], roof = [I.red, I.blue, I.brown, I.red][mod(seed, 4)];
      tree(150, 84, "#3d9a63", "#2b7d50"); tree(176, 62, "#8dc26f", "#6da552");
      if (v === 0 || v === 2) {
        box(92, -112, 12, 28, I.brown);
        box(20, -66, 100, 66, wall[0]); box(84, -66, 36, 66, wall[1]);
        poly([10, -64, 34, -104, 106, -104, 130, -64], roof);
        cx.fillStyle = "rgba(10,20,30,.14)"; for (let y = -96; y < -66; y += 10) cx.fillRect(16, y, 108, 2);
        windowAt(30, -52, 22, 24, "#bfe2ea"); windowAt(92, -52, 20, 24, "#ffe9a8");
        box(60, -40, 18, 40, v ? I.green : I.blue); disc(74, -20, 1.8, I.gold);
      } else if (v === 1) {
        box(26, -104, 58, 104, wall[0]); box(66, -104, 18, 104, wall[1]); poly([18, -102, 55, -140, 92, -102], roof);
        disc(55, -114, 7, I.paper); disc(55, -114, 4.5, "#bfe2ea");
        for (const y of [-88, -54]) { windowAt(34, y, 16, 22, "#bfe2ea"); windowAt(60, y, 16, 22, "#ffe9a8"); }
        box(46, -26, 16, 26, I.red); box(90, -44, 40, 44, wall[1]); poly([84, -42, 96, -62, 136, -62, 136, -42], roof);
      } else {
        // the corner shop
        box(14, -84, 118, 84, wall[0]); box(14, -92, 118, 12, I.ink); text("CANDY", 73, -85.5, 11, I.paper);
        for (let i = 0; i < 8; i++) { cx.beginPath(); cx.moveTo(10 + i * 15.75, -76); cx.lineTo(25.75 + i * 15.75, -76); cx.lineTo(25.75 + i * 15.75, -60); cx.arc(17.875 + i * 15.75, -60, 7.875, 0, Math.PI); cx.closePath(); fill(i % 2 ? I.paper : I.red); }
        box(24, -46, 58, 32, "#ffe9a8"); disc(38, -26, 6, I.rose); disc(53, -26, 6, I.green); disc(68, -26, 6, I.blue); box(24, -14, 58, 3, I.brown);
        box(94, -46, 26, 46, I.blue); box(98, -42, 18, 22, "#bfe2ea");
      }
      cx.fillStyle = I.paper;
      for (let i = 0; i < 6; i++) { const x = 136 + i * 11; cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x, -15); cx.lineTo(x + 3, -19); cx.lineTo(x + 6, -15); cx.lineTo(x + 6, 0); cx.fill(); }
      cx.fillRect(132, -12, 68, 2.5);
    },
    harbor(th, seed) {
      const v = mod(seed, 4), bob = reducedMotion ? 0 : Math.sin(clock * 1.6 + seed) * 2.5;
      if (v === 0 || v === 2) {
        const hull = v ? I.blue : I.red;
        cx.save(); cx.translate(0, bob);
        box(76, -122, 3.5, 96, I.ink); poly([81, -118, 126, -38, 81, -38], I.paper); poly([81, -118, 126, -38, 104, -38], "#f3dcae"); poly([74, -104, 38, -38, 74, -38], v ? I.gold : I.pink);
        poly([24, -32, 142, -32, 122, -6, 40, -6], hull); box(24, -32, 118, 6, I.paper); disc(56, -18, 3.5, I.gold); disc(76, -18, 3.5, I.gold); disc(96, -18, 3.5, I.gold);
        cx.restore();
      } else if (v === 1) {
        // the lemonade stand
        box(30, -96, 6, 96, I.brown); box(134, -96, 6, 96, I.brown); box(24, -44, 122, 44, I.gold); box(24, -44, 122, 7, I.paper); text("LEMONADE", 85, -18, 19, I.ink);
        for (let i = 0; i < 9; i++) { cx.beginPath(); cx.moveTo(18 + i * 15, -102); cx.lineTo(33 + i * 15, -102); cx.lineTo(33 + i * 15, -84); cx.arc(25.5 + i * 15, -84, 7.5, 0, Math.PI); cx.closePath(); fill(i % 2 ? I.paper : I.green); }
        box(48, -62, 12, 18, "#ffe27a"); box(66, -58, 9, 14, I.paper); Art.draw(cx, "lemon", 112, -57, 24);
      } else {
        poly([66, 0, 74, -128, 100, -128, 108, 0], I.paper);
        poly([67.4, -22, 69.4, -50, 104.6, -50, 106.6, -22], I.red); poly([71, -78, 73, -104, 101, -104, 103, -78], I.red);
        box(68, -134, 38, 7, I.ink); box(76, -152, 22, 18, "#ffe27a"); poly([72, -152, 87, -168, 102, -152], I.red);
        box(116, -38, 56, 38, "#c9657a"); poly([110, -36, 144, -58, 178, -36], I.ink); windowAt(134, -28, 20, 18, "#ffe27a");
      }
      for (const x of [6, 186]) { box(x - 4, -20, 8, 20, I.brown); box(x - 5, -23, 10, 4, I.ink); }
      cx.strokeStyle = I.paper; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(6, -15); cx.quadraticCurveTo(96, 8, 186, -15); cx.stroke();
    },
    island(th, seed) {
      const v = mod(seed, 3), sway = reducedMotion ? 0 : Math.sin(clock * 1.2 + seed) * 0.04;
      const palm = (x, h, lean) => {
        cx.beginPath(); cx.moveTo(x - 6, 0); cx.quadraticCurveTo(x - 4 + lean * 0.2, -h * 0.5, x + lean - 2, -h); cx.lineTo(x + lean + 3, -h); cx.quadraticCurveTo(x + 5 + lean * 0.2, -h * 0.5, x + 6, 0); fill(I.brown);
        cx.save(); cx.translate(x + lean, -h); cx.rotate(sway);
        [[-2.9, I.green], [-0.25, I.green], [-2.3, "#1f7049"], [-0.85, "#1f7049"], [-1.57, I.green]].forEach(([a, f]) => {
          cx.save(); cx.rotate(a); cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(26, -17, 52, 9); cx.quadraticCurveTo(24, 5, 0, 0); fill(f); cx.restore();
        });
        disc(-5, 5, 5.5, I.amber); disc(6, 6, 5.5, I.gold); cx.restore();
      };
      if (v === 0) { palm(52, 118, 16); palm(132, 86, -14); }
      else if (v === 1) {
        for (const x of [40, 118]) box(x, -34, 5, 34, I.brown);
        box(32, -62, 98, 34, "#f0b45a"); for (let x = 40; x < 130; x += 9) box(x, -62, 1.5, 34, "#d3923d"); box(66, -54, 24, 26, I.ink); windowAt(102, -54, 18, 16, "#bfe2ea");
        poly([18, -58, 58, -98, 104, -98, 144, -58], I.brown); poly([26, -62, 62, -90, 100, -90, 136, -62], "#a5613c"); palm(168, 112, 12);
      } else {
        palm(150, 104, 16);
        box(56, -74, 4, 74, I.paper); cx.save(); cx.translate(58, -70);
        ["#d8392b", "#fffdf6", "#d8392b", "#fffdf6", "#d8392b"].forEach((f, i) => { cx.beginPath(); cx.moveTo(0, -18); cx.arc(0, 0, 46, Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5); cx.closePath(); fill(f); });
        cx.restore(); poly([76, 0, 84, -18, 116, -18, 124, 0], I.blue); disc(34, -9, 9, I.gold); poly([34, -18, 41, -3, 27, -3], I.red);
      }
    },
    city(th, seed) {
      const v = mod(seed, 4), tone = ["#2a69ac", "#c93a66", "#2b8a8c", "#d08a2e"][v], h = 96 + hash(seed) * 46, lit = (x, y) => hash(x * 7.3 + y * 3.1 + seed) > 0.42;
      box(14, -h, 72, h, tone); box(66, -h, 20, h, "rgba(8,16,34,.22)"); box(20, -h - 8, 60, 8, tone);
      for (let y = -h + 10; y < -22; y += 17) for (let x = 22; x < 80; x += 15) box(x, y, 8, 10, lit(x, y) ? "#ffd766" : "#14283f");
      box(40, -20, 18, 20, "#ffd766");
      const h2 = 58 + hash(seed + 9) * 34; box(96, -h2, 88, h2, "#1f4a62");
      for (let y = -h2 + 10; y < -12; y += 16) for (let x = 104; x < 176; x += 14) box(x, y, 8, 8, lit(x, y) ? "#8fcde0" : "#14283f");
      const on = reducedMotion || Math.sin(clock * 2 + seed * 2) > -0.7;
      if (v === 1) { box(100, -h2 - 34, 3, 34, I.ink); box(176, -h2 - 34, 3, 34, I.ink); box(94, -h2 - 54, 90, 28, I.rose); text("SAVE UP", 139, -h2 - 39.5, 20, on ? "#fff6db" : "#e08aa3"); }
      else if (v === 2) { box(136, -h2 - 40, 3, 40, "#8fcde0"); disc(137.5, -h2 - 42, 4, on ? I.red : I.brick); }
      else if (v === 3) { cx.beginPath(); cx.arc(140, -h2, 26, Math.PI, 0); fill("#8fcde0"); cx.beginPath(); cx.moveTo(140, -h2); cx.arc(140, -h2, 26, -Math.PI / 2, 0); fill("#5ea6bd"); }
      else { Art.draw(cx, "coin", 50, -h - 32, 46); box(48.5, -h - 12, 3, 6, I.ink); }
    }
  };

  /* ---------- things on the road ---------- */
  const shadow = (x, y, w) => oval(x, y, w, w * 0.2, "rgba(8,22,30,.26)");
  function coin(x, y, phase, gold) {
    const r = gold ? 20 : 15, turn = reducedMotion ? 1 : Math.abs(Math.cos(clock * 3.6 + phase)), w = Math.max(0.16, turn);
    oval(x + 2.5 * (1 - w), y, r * w + 1, r, I.amber); oval(x, y, r * w * 0.94, r * 0.94, I.gold);
    if (w > 0.3) {
      oval(x, y, r * w * 0.7, r * 0.7, gold ? "#fff1b8" : "#ffd36b");
      cx.save(); cx.translate(x, y + 1); cx.scale(w, 1); if (gold) Art.draw(cx, "star", 0, -1.5, 24); else text("$", 0, 0, 19, I.brown); cx.restore();
    }
  }
  function drawEnt(e, sx) {
    const y = laneY(e.lane), bob = reducedMotion ? 0 : Math.sin(clock * 3.6 + e.wx * 0.012) * 3, ground = y + 30;
    if (e.k === "coin") {
      // air coins float above a cart's sale sign so the sign stays readable
      const cy = y - (e.air ? 80 : 2) + bob;
      if (!e.air) shadow(sx, ground, 11);
      return coin(sx, cy, e.wx * 0.02, e.gold);
    }
    if (e.k === "cash") {
      shadow(sx, ground, 22);
      cx.save(); cx.translate(sx, y - 4 + bob); cx.rotate(reducedMotion ? -0.08 : Math.sin(clock * 2.4 + e.wx) * 0.12); Art.draw(cx, "note", 0, 0, 62); cx.restore(); return;
    }
    if (e.k === "power") {
      shadow(sx, ground, 18);
      cx.save(); cx.translate(sx, y - 6 + bob); disc(0, 0, 27, I.paper); disc(0, 0, 23.5, e.p === "shield" ? "#d5ebf0" : e.p === "x2" ? "#fdeec4" : "#f9dfe3");
      Art.draw(cx, e.p, 0, 0, 33); cx.restore(); return;
    }
    if (e.k === "cart") {
      shadow(sx, ground - 1, 34);
      cx.save(); cx.translate(sx, y); Art.draw(cx, "cartRoad", 0, 0, 68);
      box(18, -44, 3.5, 32, I.paper); cx.rotate(-0.06); rr(-42, -64, 84, 27, 3); fill(I.paper);
      fitText(e.label, 0, -49.5, 74, 18, I.red); cx.restore(); return;
    }
    if (e.k === "scam") {
      const jit = reducedMotion ? 0 : Math.sin(clock * 9 + e.wx) * 1.2;
      shadow(sx, ground, 34);
      cx.save(); cx.translate(sx + jit, y - 12 + bob * 0.6);
      rr(-46, -39, 92, 76, 5); fill(I.paper); rr(-46, -39, 92, 19, 5); fill(I.rose); box(-46, -28, 92, 9, I.rose);
      limb([34, -33, 40, -26], 2.4, I.paper); limb([40, -33, 34, -26], 2.4, I.paper);
      cx.fillStyle = I.ink;
      cx.beginPath(); cx.moveTo(-23, -14); cx.lineTo(-5, -8); cx.quadraticCurveTo(-13, 3, -23, -14); cx.fill();
      cx.beginPath(); cx.moveTo(23, -14); cx.lineTo(5, -8); cx.quadraticCurveTo(13, 3, 23, -14); cx.fill();
      box(-38, 8, 76, 21, I.rose); fitText(e.label, 0, 19.5, 68, 17, I.paper); cx.restore(); return;
    }
    if (e.k === "gate") {
      const cols = [I.pink, I.sky, I.gold], top = trackTop();
      box(sx - 3, top - 26, 6, laneY(2) + 40 - top + 26, I.ink); disc(sx, top - 28, 7, I.gold);
      for (let l = 0; l < 3; l++) {
        const ly = laneY(l) - 10, good = e.done && l === e.okLane, bad = e.done && l !== e.okLane;
        cx.globalAlpha = bad ? 0.45 : 1;
        stamp(sx - 79, ly - 27, 158, 54, I.paper); box(sx - 72, ly - 20, 144, 40, good ? I.green : cols[l]);
        fitText(e.answers[l], good ? sx + 11 : sx, ly + 1, good ? 108 : 132, 23, good ? I.paper : I.ink);
        if (good) { limb([sx - 60, ly + 1, sx - 54, ly + 8, sx - 43, ly - 7], 5, I.paper); }
        cx.globalAlpha = 1;
      }
    }
  }

  /* ---------- the runners ---------- */
  /* two-part limb from a joint: returns the elbow or knee and the hand or foot */
  const joint = (x, y, a, b, l1, l2) => { const kx = x + Math.sin(a) * l1, ky = y + Math.cos(a) * l1; return [kx, ky, kx + Math.sin(b) * l2, ky + Math.cos(b) * l2]; };
  /* pose: phase (stride angle), run (0 standing, 1 running), air (0..1 off the ground), pig (piggy bank size), blink, cheer, hat */
  function kid(rn, o) {
    const ph = o.phase || 0, run = o.run || 0, air = o.air || 0, bounce = run * Math.abs(Math.sin(ph)) * 3.5;
    cx.save(); cx.translate(0, -bounce); cx.rotate(run * 0.07);
    const leg = (p, tone, shoe) => {
      const swing = Math.sin(p) * 0.95 * run, lift = Math.max(0, Math.cos(p)) * 1.35 * run;
      let a = swing, b = swing - lift;
      if (air > 0) { a = p === ph ? 1.05 : -0.3; b = p === ph ? -0.25 : -1.3; }
      const [kx, ky, fxx, fy] = joint(0, 4, a, b, 12.5, 12.5);
      limb([0, 4, kx, ky, fxx, fy], 8, tone);
      cx.save(); cx.translate(fxx, fy); cx.rotate(clamp(-b * 0.7, -0.3, 0.9));
      cx.beginPath(); cx.moveTo(-5, -4); cx.lineTo(3, -4); cx.quadraticCurveTo(11, -2, 11, 4); cx.lineTo(-6, 4); cx.closePath(); fill(shoe); box(-6, 3, 17, 2.2, I.paper); cx.restore();
    };
    const arm = (p, sleeve) => {
      const sw = Math.sin(p) * 0.85 * run; let a = sw + 0.05, b = sw + 1.45 * run + 0.12;
      if (air > 0 || o.cheer) { a = p === ph ? 2.3 : 2.7; b = a + 0.45; }
      const [ex, ey, hx, hy] = joint(0, -20, a, b, 9.5, 9.5);
      limb([0, -20, ex, ey, hx, hy], 6.5, sleeve); disc(hx, hy, 4, rn.skin);
    };
    const flip = run ? Math.sin(ph * 2) : Math.sin(clock * 1.5) * 0.3;
    arm(ph, rn.shade); leg(ph + Math.PI, rn.legsShade, rn.shoe);
    // the piggy bank rides along and gets rounder as savings grow
    const z = 0.85 + 0.45 * (o.pig || 0);
    cx.save(); cx.translate(-15 - 4 * z, -12 + flip * 1.2); cx.scale(z, z); cx.rotate(-0.12);
    oval(0, 0, 13, 11.5, I.pink); oval(-11, 1, 3.6, 4.6, I.rose); disc(-6, -4, 1.5, I.ink); poly([-7, -8, -3, -14, 0, -9], I.rose); box(-1, -12.5, 8, 2.4, I.ink); cx.restore();
    leg(ph, rn.legs, rn.shoe);
    // jumper
    cx.beginPath(); cx.moveTo(-9, -27); cx.quadraticCurveTo(0, -31, 9, -26); cx.lineTo(12, 7); cx.quadraticCurveTo(0, 11, -12, 7); cx.closePath(); fill(rn.body);
    cx.save(); cx.clip(); if (rn.stripe) { box(-14, -19, 30, 4.5, rn.trim); box(-14, -9, 30, 4.5, rn.trim); box(-14, 1, 30, 4.5, rn.trim); } else { rr(-3, -11, 13, 11, 2); fill(rn.trim); } cx.restore();
    limb([-7, -26, -9, -4], 2.6, I.brown);
    arm(ph + Math.PI, rn.body);
    // head
    cx.save(); cx.translate(2, -43); cx.rotate(run ? Math.sin(ph * 2) * 0.03 : flip * 0.04);
    if (rn.style === "pony") {
      cx.save(); cx.translate(-15, -5); cx.rotate(0.5 + flip * 0.22); cx.beginPath(); cx.moveTo(2, -5); cx.quadraticCurveTo(-24, -12, -25, 12); cx.quadraticCurveTo(-13, 5, 2, 6); cx.closePath(); fill(rn.hair); cx.restore(); disc(-15.5, -5, 3.6, rn.body);
    }
    if (rn.style === "afro") { disc(-4, -6, 22, rn.hair); disc(-13, 4, 12, rn.hair); }
    disc(0, 0, 17, rn.skin); disc(-5, 3, 4, rn.ear);
    disc(7, 7, 4, "rgba(216,57,43,.28)");
    if (o.blink) limb([7, -2, 12, -2], 2.4, I.ink); else oval(9.5, -2, 2.3, 3.3, I.ink);
    cx.beginPath(); cx.arc(7.5, 3.2, 5.6, 0.3, 1.7); cx.strokeStyle = I.ink; cx.lineWidth = 2.2; cx.lineCap = "round"; cx.stroke();
    cx.beginPath();
    if (rn.style === "pony") { cx.arc(0, 0, 18, 2.7, 5.95); cx.quadraticCurveTo(9, -9, 1, -8); cx.quadraticCurveTo(-8, -6, -11, 7); cx.closePath(); fill(rn.hair); }
    else if (rn.style === "cap") {
      for (const [a, b, q] of [[-14, 3, 6], [-15, -4, 6], [-10, 8, 5]]) disc(a, b, q, rn.hair);
      cx.beginPath(); cx.arc(0, -3, 18, Math.PI * 1.02, Math.PI * 1.98); cx.closePath(); fill(rn.trim); cx.beginPath(); cx.moveTo(4, -9); cx.quadraticCurveTo(22, -10, 29, -2); cx.lineTo(4, -3); cx.closePath(); fill(rn.brim); disc(0, -21, 2.5, rn.brim);
    } else { cx.arc(0, 0, 18, 2.9, 5.75); cx.quadraticCurveTo(2, -13, -9, -3); cx.closePath(); fill(rn.hair); }
    if (o.hat === "shades") { rr(3, -6.5, 15, 8.5, 3); fill(I.ink); box(-10, -5.5, 14, 2.4, I.ink); limb([7, -4.5, 10, -1], 1.6, I.sky); }
    if (o.hat === "crown") Art.draw(cx, "crown", 0, -22, 27);
    cx.restore(); cx.restore();
  }

  function drawPlayer() {
    const h = jumpH(), x = px, ground = S.py + 30, live = S.mode === "run";
    cx.save(); cx.globalAlpha = 1 - h / 170; shadow(x, ground + 1, 25 * (1 - h / 260)); cx.restore();
    const tier = live ? streakTier() : 0;
    if (tier >= 2 && !reducedMotion) for (let i = 0; i < 3; i++) {
      const len = 10 + tier * 5 + Math.sin(clock * 17 + i * 2) * 5, yy = S.py - h - 26 + i * 17;
      limb([x - 44, yy, x - 44 - len, yy], 5 - i * 0.8, [I.gold, I.amber, I.red][i]);
    }
    if (S.invuln > 0 && !reducedMotion && Math.sin(clock * 38) > 0.3) return;
    cx.save(); cx.translate(x, S.py - h);
    const goal = S.goal ? clamp(goalFund() / cents(S.goal.price), 0, 1) : 0;
    kid(S.runner, { phase: live && !reducedMotion ? S.t * 11.5 : 0.9, run: live ? 1 : 0, air: h > 4 ? 1 : 0, pig: goal, hat: S.hat, blink: mod(clock, 3.7) < 0.12, cheer: S.cheer > 0 });
    cx.restore();
    if (S.shield > 0 || S.magnet > 0) {
      cx.lineWidth = 4; cx.lineCap = "round"; cx.setLineDash([0.1, 9]);
      const ring = (r, col, dir) => { cx.strokeStyle = col; cx.lineDashOffset = reducedMotion ? 0 : clock * 22 * dir; cx.beginPath(); cx.arc(x, S.py - h - 18, r, 0, TAU); cx.stroke(); };
      if (S.shield > 0) ring(50, "#bfe6f2", 1); if (S.shield > 1) ring(58, "#bfe6f2", -1); if (S.magnet > 0) ring(66, "#f7aebd", 1);
      cx.setLineDash([]);
    }
  }

  /* final rush start arch and checkered finish line */
  function rushMarks(R) {
    const top = trackTop(), bot = laneY(2) + 42;
    const sign = (x, label, f, ink) => {
      for (const d of [-78, 72]) box(x + d, top - 62, 6, 62, I.ink);
      stamp(x - 96, top - 92, 192, 46, I.paper); box(x - 89, top - 85, 178, 32, f); text(label, x, top - 68, 25, ink);
    };
    const a = G.PX + (R.start - 260 - S.dist);
    if (a > -130 && a < G.LW + 140) sign(a, "Final rush", I.gold, I.ink);
    const f = G.PX + (R.end - S.dist), sq = 14;
    if (f > -130 && f < G.LW + 140) {
      for (let yy = top + 8, r = 0; yy < bot; yy += sq, r++) for (let c = 0; c < 3; c++) box(f - sq * 1.5 + c * sq, yy, sq, Math.min(sq, bot - yy), (r + c) % 2 ? I.ink : I.paper);
      sign(f, "Finish", I.green, I.paper);
    }
  }

  /* ---------- effects ---------- */
  function stepFx(dt) {
    for (const f of fx) {
      f.life -= dt;
      if (f.kind === "txt") f.y -= 52 * dt;
      else { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.kind === "conf" ? 420 : 700) * dt; f.rot = (f.rot || 0) + dt * 8; }
    }
    fx = fx.filter(f => f.life > 0);
  }
  function drawFx() {
    for (const f of fx) {
      cx.globalAlpha = clamp(f.life / 0.3, 0, 1);
      if (f.kind === "txt") {
        cx.font = `21px ${DISPLAY}`; const w = cx.measureText(f.txt).width + 16;
        rr(f.x - w / 2, f.y - 14, w, 27, 4); fill(I.paper); text(f.txt, f.x, f.y + 0.5, 21, f.color);
      } else if (f.kind === "conf") { cx.save(); cx.translate(f.x, f.y); cx.rotate(f.rot); cx.scale(1, Math.abs(Math.sin(f.rot)) * 0.8 + 0.2); disc(0, 0, f.r, f.color); cx.restore(); }
      else disc(f.x, f.y, f.r, f.color);
    }
    cx.globalAlpha = 1;
  }

  /* the camera glides from the title view (road low, runner centered) into the playing view */
  function glide(dt, dropTo, xTo) {
    const k = reducedMotion ? 1 : 1 - Math.pow(0.004, dt);
    cam += (dropTo - cam) * k; if (Math.abs(dropTo - cam) < 0.3) cam = dropTo;
    px += (xTo - px) * k; if (Math.abs(xTo - px) < 0.3) px = xTo;
  }

  /* the title screen: the chosen runner jogging down the first street */
  function title(dt, runner) {
    if (!reducedMotion) { clock += dt; titleDist += 190 * dt; }
    // on a tall phone the runner jogs in the gap between the start button and the small buttons
    const phone = cv.clientWidth <= 700, drop = phone && G.H > 780 ? 238 - 128 / G.scale : TITLE_DROP;
    const home = G.LW * (phone ? 0.42 : G.H < 520 ? 0.57 : 0.5);
    if (!px) { px = home; cam = drop; }
    glide(dt, drop, home);
    cx.setTransform(G.dpr * G.scale, 0, 0, G.dpr * G.scale, 0, 0);
    cx.save(); cx.translate(0, cam);
    drawWorld(THEMES[0], titleDist);
    for (let i = 0; i < 7; i++) {
      const sx = G.LW + 120 - mod(titleDist + i * 58, G.LW + 900);
      if (sx > px + 20) coin(sx, laneY(0) - 2, i * 0.9, false);
    }
    shadow(px, laneY(0) + 31, 25);
    cx.save(); cx.translate(px, laneY(0));
    kid(runner, { phase: reducedMotion ? 0.9 : clock * 9.5, run: 1, pig: 0.3, blink: mod(clock, 3.7) < 0.12 });
    cx.restore(); cx.restore();
    base = titleDist;
  }

  function draw(dt) {
    const live = S.mode === "run";
    if (!reducedMotion && S.mode !== "paused") clock += dt;
    if (S.cheer > 0) S.cheer -= dt;
    if (live || S.mode === "countdown") stepFx(dt);
    glide(live ? Infinity : dt, 0, G.PX);
    cx.setTransform(G.dpr * G.scale, 0, 0, G.dpr * G.scale, 0, 0);
    cx.save(); cx.translate(0, cam);
    if (S.shake > 0) {
      cx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
      // decays in every mode, so a hit that ends the run doesn't leave the report card shaking forever
      S.shake *= Math.pow(0.02, dt); if (S.shake < 0.4) S.shake = 0;
    }
    drawWorld(THEMES[S.world] || THEMES[0], (S.dist || 0) + base);
    if (S.rush) rushMarks(S.rush);
    const rushing = rushLive();
    if ((S.x2 > 0 || rushing) && !reducedMotion) {
      const step = Math.floor(clock * 14);
      for (let i = 0; i < (rushing ? 11 : 6); i++) {
        const yy = laneY(0) - 40 + hash(i + step) * 250, xx = hash(i * 3 + step) * G.LW;
        cx.globalAlpha = 0.45; box(xx, yy, 60 + hash(i + 8) * 70, 3, rushing ? I.gold : I.paper); cx.globalAlpha = 1;
      }
    }
    const ents = S.ents || [];
    for (let lane = 0; lane < 3; lane++) {
      for (const e of ents) if (e.k !== "gate" && e.lane === lane) { const sx = G.PX + (e.wx - S.dist); if (sx < G.LW + 80) drawEnt(e, sx); }
      if (S.runner && lane === S.lane) drawPlayer();
    }
    for (const e of ents) if (e.k === "gate") { const sx = G.PX + (e.wx - S.dist); if (sx < G.LW + 100) drawEnt(e, sx); }
    drawFx();
    cx.restore();
  }

  /* draw something else with the same tools on another canvas, in its own small logical space */
  function onto(canvas, w, h, paint) {
    const d = Math.min(window.devicePixelRatio || 1, 2), keep = cx;
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    cx = canvas.getContext("2d"); cx.scale(d, d);
    try { paint(); } finally { cx = keep; }
  }
  /* head and shoulders for the picker stamps */
  function portrait(canvas, rn) { onto(canvas, 96, 96, () => { cx.translate(43, 124); cx.scale(1.62, 1.62); kid(rn, { pig: 0 }); }); }
  /* a still view of one world for the world stamps */
  function view(canvas, world, w, h) {
    onto(canvas, w, h, () => {
      const old = { LW: G.LW, LH: G.LH }, z = h / 250;
      cx.scale(z, z); G.LW = w / z; G.LH = 250 + 236;
      try { drawWorld(THEMES[world], [150, 480, 520, 330][world]); } finally { Object.assign(G, old); }
    });
  }

  return {
    resize, draw, title, portrait, view,
    float(x, y, txt, color) { if (!reducedMotion) fx.push({ kind: "txt", x, y, txt, color, life: 0.9 }); },
    burst(x, y, color, n) {
      if (reducedMotion) return;
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = rand(110, 280); fx.push({ kind: "dot", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140, color, r: rand(2, 4.5), life: rand(0.3, 0.6) }); }
    },
    confetti(x, y) {
      if (reducedMotion) return;
      const cols = [I.pink, I.sky, I.gold, I.leaf, I.red, I.paper];
      for (let i = 0; i < 40; i++) fx.push({ kind: "conf", x: x + rand(-30, 30), y: y - 40, vx: rand(-160, 360), vy: rand(-520, -220), color: pickOne(cols), r: rand(3, 5.5), life: rand(0.9, 1.5) });
    },
    clearFx() { fx = []; }
  };
})();
