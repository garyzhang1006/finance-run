"use strict";
/* =================================================================
   FINANCE RUN: screens, HUD, panels, input, and the main loop.
   DOM text always goes through textContent (no innerHTML).
   ================================================================= */
function el(tag, cls, txt) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt != null) n.textContent = txt;
  return n;
}
/* "text with *emphasis*": starred words become <strong> */
function rich(tag, cls, str) {
  const n = el(tag, cls);
  str.split("*").forEach((part, i) => {
    if (!part) return;
    if (i % 2) n.appendChild(el("strong", null, part)); else n.appendChild(document.createTextNode(part));
  });
  return n;
}
function btn(cls, txt, onClick, art) {
  const b = el("button", cls); b.type = "button"; b.addEventListener("click", onClick);
  if (art) b.appendChild(Art.svg(art));
  b.appendChild(document.createTextNode(txt));
  return b;
}
/* Each stamp is cut to its real size with one mask. Repeating a small tile looks the same in Chrome,
   but Safari rounds the tiles and the holes drift inward. */
const cutStamp = window.ResizeObserver && new ResizeObserver(list => {
  for (const { target: s } of list) {
    const w = s.offsetWidth, h = s.offsetHeight;
    if (!w || !h) continue;
    const r = parseFloat(getComputedStyle(s).getPropertyValue("--hole")) || 3;
    const url = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none"><path d="${Art.edge(w, h, r)}"/></svg>`)}")`;
    s.style.webkitMaskImage = url; s.style.maskImage = url;
  }
});
/* a perforated stamp holding a picture on a colored ground */
function stamp(cls, art, tint) {
  const s = el("span", "stamp " + (cls || "")), g = el("span", "ground");
  if (tint) g.style.background = tint;
  if (art) g.appendChild(typeof art === "string" ? Art.svg(art) : art);
  s.appendChild(g);
  if (cutStamp) cutStamp.observe(s);
  return s;
}
/* a round postmark: words around the ring, something big in the middle, wavy cancel lines on the side */
let markCount = 0;
function postmark(cls, top, mid, bottom, waves) {
  const NS = "http://www.w3.org/2000/svg", id = "pm" + markCount++;
  const mk = (tag, at, txt) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); if (txt != null) n.textContent = txt; return n; };
  const v = mk("svg", { viewBox: waves ? "0 0 190 110" : "0 0 110 110", class: "postmark " + (cls || ""), "aria-hidden": "true" });
  const g = mk("g", { fill: "none", stroke: "currentColor", "stroke-width": 2.6 });
  g.append(mk("circle", { cx: 55, cy: 55, r: 51 }), mk("circle", { cx: 55, cy: 55, r: 33 }));
  if (waves) for (const y of [28, 46, 64, 82]) g.append(mk("path", { d: `M${y === 28 || y === 82 ? 100 : 108} ${y}q9-9 18 0t18 0 18 0 18 0`, "stroke-linecap": "round" }));
  g.append(mk("path", { id: id + "a", d: "M17.5 55a37.5 37.5 0 0 1 75 0", stroke: "none" }), mk("path", { id: id + "b", d: "M9 55a46 46 0 0 0 92 0", stroke: "none" }));
  v.append(g);
  const ring = (ref, words) => { const t = mk("text", { class: "pm-ring", "text-anchor": "middle" }), p = mk("textPath", { href: "#" + ref, startOffset: "50%" }, words); t.append(p); return t; };
  if (top) v.append(ring(id + "a", top));
  if (bottom) v.append(ring(id + "b", bottom));
  v.append(mk("text", { class: "pm-mid", x: 55, y: 57, "text-anchor": "middle", "dominant-baseline": "central" }, mid));
  return v;
}

const UI = (() => {
  let toastTimer = null, bannerTimer = null, prev = {};
  const pref = { runner: store.get("runner", "penny"), goal: store.get("goal", "bike"), sound: store.get("sound", true), music: store.get("music", true) };
  Sfx.setSfx(pref.sound); Sfx.setMusic(false); // music starts on the first click
  let musicWanted = pref.music;
  const TINT = { bike: "#bfe2ea", puppy: "#f9cfd7", console: "#cfe3b4" };
  const WORLD_TINT = ["#bfe2d8", "#f8c79c", "#bfe8d4", "#a9cbdc"];

  // the strip grows a row on phones when investments or debt show up, and everything below it moves down
  const strip = document.querySelector(".hud");
  if (window.ResizeObserver) new ResizeObserver(() => $("stage-wrap").style.setProperty("--hud", strip.offsetHeight + "px")).observe(strip);

  document.querySelectorAll("[data-art]").forEach(n => n.appendChild(Art.svg(n.dataset.art)));
  for (let i = 0; i < 10; i++) $("h-goal-stamps").appendChild(el("i")).appendChild(el("em"));

  function show(id) {
    $("screen-title").classList.toggle("on", id === "screen-title");
    document.body.dataset.screen = id === "screen-title" ? "title" : "game";
    Render.resize();
  }

  /* ---------- title screen ---------- */
  function buildPicker(boxId, items, key, render) {
    const box = $(boxId); box.replaceChildren();
    const choose = b => {
      pref[key] = b.dataset.id; store.set(key, b.dataset.id); Sfx.unlock(); Sfx.play("click");
      box.querySelectorAll(".pick").forEach(p => { p.setAttribute("aria-checked", String(p === b)); p.tabIndex = p === b ? 0 : -1; });
    };
    items.forEach(it => {
      const b = el("button", "pick"); b.type = "button"; b.dataset.id = it.id;
      const on = pref[key] === it.id;
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1;
      render(b, it);
      b.addEventListener("click", () => choose(b));
      // a radio group is one Tab stop; the arrow keys move inside it
      b.addEventListener("keydown", ev => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
        if (!step) return;
        ev.preventDefault();
        const all = [...box.children], next = all[(all.indexOf(b) + step + all.length) % all.length];
        choose(next); next.focus();
      });
      box.appendChild(b);
    });
  }
  const runnerNow = () => RUNNERS.find(r => r.id === pref.runner) || RUNNERS[0];
  function buildTitle() {
    buildPicker("pick-goal", GOALS, "goal", (b, g) => {
      const s = stamp("", g.art, TINT[g.id]);
      s.firstChild.appendChild(el("span", "price", fmt(cents(g.price))));
      b.appendChild(s); b.appendChild(el("span", "nm", g.name));
      b.title = g.blurb;
    });
    buildPicker("pick-runner", RUNNERS, "runner", (b, rn) => {
      const c = el("canvas"); Render.portrait(c, rn);
      b.appendChild(stamp("", c, { penny: "#f9cfd7", nico: "#bfe2ea", buck: "#cfe3b4" }[rn.id])); b.appendChild(el("span", "nm", rn.name));
    });
    const owned = store.get("badges", []).length;
    $("badge-count").textContent = `${owned} of ${BADGES.length}`;
    const best = store.get("best", null);
    $("best").textContent = best != null ? `Best net worth so far: ${fmt(best)}` : "";
    syncSoundBtn();
  }
  function syncSoundBtn() {
    const b = $("btn-sound");
    b.replaceChildren(Art.svg(pref.sound ? "sound" : "mute"), document.createTextNode(pref.sound ? "Sound on" : "Sound off"));
    b.setAttribute("aria-pressed", String(pref.sound));
  }

  /* ---------- HUD ---------- */
  function bump(id, now) {
    const was = prev[id];
    prev[id] = now;
    if (was == null || was === now) return;
    const chip = $(id).closest(".chip");
    if (!chip) return;
    chip.classList.remove("pop", "drop"); void chip.offsetWidth;
    chip.classList.add(now > was ? "pop" : "drop");
  }
  /* swap a picture only when it changes, so the HUD never rebuilds SVGs mid-run for nothing */
  function setArt(node, name) { if (node.dataset.now !== name) { node.dataset.now = name; node.replaceChildren(Art.svg(name)); } }
  function hud() {
    $("h-wallet").textContent = fmt(S.wallet); bump("h-wallet", S.wallet);
    $("h-savings").textContent = fmt(S.savings); bump("h-savings", S.savings);
    $("h-rate").textContent = S.rate ? `+${Math.round(S.rate * 100)}%` : "";
    $("c-invest").hidden = !(S.invest > 0); $("h-invest").textContent = fmt(S.invest);
    $("c-debt").hidden = !(S.debt > 0); $("h-debt").textContent = fmt(S.debt);
    setArt($("h-goal-pic"), S.goal.art);
    const gp = cents(S.goal.price), have = goalFund(), tenths = clamp(have / gp * 10, 0, 10);
    [...$("h-goal-stamps").children].forEach((n, i) => {
      const part = clamp(tenths - i, 0, 1);
      n.firstChild.style.transform = `scaleY(${part.toFixed(3)})`;
      n.classList.toggle("full", part === 1);
    });
    $("h-goal-text").textContent = `${fmt(have)} of ${fmt(gp)}`;
    const hh = $("h-hearts");
    if (hh.dataset.n !== String(S.hearts)) {
      hh.dataset.n = S.hearts;
      hh.replaceChildren(...[0, 1, 2].map(i => Art.svg(i < S.hearts ? "heart" : "heartEmpty")));
      hh.setAttribute("aria-label", S.hearts === 1 ? "1 heart" : `${S.hearts} hearts`);
    }
    $("h-joy").textContent = String(Math.round(S.joy));
    $("c-streak").hidden = S.combo < 2;
    $("h-streak").textContent = String(S.combo);
    $("h-mult").textContent = streakTier() ? "×" + streakMult().toFixed(2) : "";
    setArt($("h-joy-ic"), S.joy >= 70 ? "joyHigh" : S.joy >= 40 ? "joyMid" : "joyLow");
    document.body.dataset.world = S.world;
    $("trip-label").textContent = `${WORLDS[S.world].name}, payday ${Math.min(S.stretch + 1, STRETCHES)} of ${STRETCHES}`;
  }
  let lastPowers = "", lastTrip = null;
  function tick() {
    const p = S.stretchStart != null ? clamp((S.dist - S.stretchStart) / S.stretchLen, 0, 1) : 0;
    $("trip-fill").style.transform = `scaleX(${p.toFixed(4)})`;
    if (lastTrip !== S.stretchStart && S.gates) {
      lastTrip = S.stretchStart;
      const at = wx => ((wx - S.stretchStart) / S.stretchLen * 100).toFixed(1) + "%";
      document.querySelectorAll(".gate-mark").forEach((m, i) => { m.hidden = !S.gates[i]; if (S.gates[i]) m.style.left = at(S.gates[i].wx); });
      $("rush-mark").hidden = !S.rush;
      if (S.rush) $("rush-mark").style.left = at(S.rush.start);
    }
    const parts = [];
    if (S.shield > 0) parts.push(["shield", S.shield > 1 ? "2 shields" : "1 shield"]);
    if (S.x2 > 0) parts.push(["x2", `Double coins ${Math.ceil(S.x2)}s`]);
    if (S.magnet > 0) parts.push(["magnet", `Magnet ${Math.ceil(S.magnet)}s`]);
    const key = parts.join("|");
    if (key !== lastPowers) {
      lastPowers = key;
      $("powers").replaceChildren(...parts.map(([art, t]) => { const d = el("div", "power"); d.append(Art.svg(art), t); return d; }));
    }
  }

  /* toasts sit under the quiz banner (or in its slot) so they never cover a lane */
  function toast(msg, kind, ms = 1900, art) {
    const t = $("toast"), bn = $("banner");
    t.style.top = bn.classList.contains("on") ? (bn.offsetTop + bn.offsetHeight + 8) + "px" : "";
    t.replaceChildren(Art.svg(art || (kind === "bad" ? "cross" : "check")), el("span", null, msg));
    t.className = "toast show" + (kind ? " " + kind : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), ms);
  }

  /* the first tier-up explains the compounding rule; later ones only celebrate milestones */
  function streakUp(tier) {
    Sfx.play("power");
    const c = $("c-streak"); c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop");
    const mult = "×" + streakMult().toFixed(2);
    if (!S.streakTold) { S.streakTold = true; toast(`Streak! Coins grow 10% for every ${STREAK_STEP} in a row. That’s compounding!`, "good", 3200, "flame"); }
    else if (tier === 4 || tier === STREAK_TIERS) toast(`${S.combo} in a row! Every coin is worth ${mult}`, "good", 1900, "flame");
  }

  function rush(R) {
    const c = $("countdown");
    // the Go! animation already ran on this element, so reset the class before replaying it
    c.replaceChildren(el("span", null, "Final rush!")); c.className = "countdown"; void c.offsetWidth; c.className = "countdown go rush";
    setTimeout(() => { if (c.textContent === "Final rush!") c.replaceChildren(); }, 1100);
    toast(`${R.name}: ${R.tip}`, "good", 3000, "bolt");
  }

  function banner(g, ok, msg) {
    const b = $("banner");
    clearTimeout(bannerTimer);
    if (!g) { b.className = "banner"; return; }
    b.replaceChildren();
    if (ok === undefined) {
      b.className = "banner on";
      b.appendChild(el("div", "bq", g.q));
      const opts = el("div", "bq-opts");
      ["Top lane", "Middle lane", "Bottom lane"].forEach((lane, i) => {
        const o = el("span", "bq-opt"); o.appendChild(el("small", null, lane)); o.appendChild(el("b", null, g.answers[i])); opts.appendChild(o);
      });
      b.appendChild(opts);
      b.appendChild(el("div", "bq-hint", "Run through the right answer for $2"));
    } else {
      b.className = "banner on answer " + (ok ? "good" : "bad");
      b.append(Art.svg(ok ? "check" : "cross"), el("div", "bq-why", msg));
      bannerTimer = setTimeout(() => { b.classList.remove("on"); }, 3600);
    }
  }

  function countdown(txt, go) {
    const c = $("countdown");
    if (c.textContent === txt && !go) return;
    c.replaceChildren(...(txt ? [el("span", null, txt)] : []));
    c.className = "countdown" + (go ? " go" : "");
    if (go) { void c.offsetWidth; setTimeout(() => { if (c.textContent === "GO!") c.replaceChildren(); }, 650); }
  }

  /* ---------- overlay panels ---------- */
  let keyChoices = null;
  function openPanel(build, cls) {
    const p = $("panel");
    const fresh = !$("overlay").classList.contains("on");
    p.replaceChildren();
    p.className = "panel" + (cls ? " " + cls : "") + (fresh ? " enter" : "");
    keyChoices = null;
    build(p);
    for (const id of ["screen-game", "screen-title"]) $(id).inert = true;
    $("overlay").classList.add("on");
    $("overlay").scrollTop = 0;
    const f = p.querySelector("[data-focus]") || p.querySelector("button:not(:disabled)");
    if (f) f.focus({ preventScroll: true });
  }
  function closePanel() {
    $("overlay").classList.remove("on"); keyChoices = null;
    for (const id of ["screen-game", "screen-title"]) $(id).inert = false;
    // a still-focused hidden button would eat the Space key meant for jumping
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  }
  const title = (t, cls) => { const h = el("h2", cls, t); h.id = "panel-title"; return h; };
  const actions = (...list) => { const a = el("div", "p-actions"); a.append(...list); return a; };
  const worldStamp = (i, cls) => { const c = el("canvas"); Render.view(c, i, 300, 210); return stamp("world " + (cls || ""), c); };

  function showPlan() {
    const w = WORLDS[S.world];
    Sfx.setRoot(S.world);
    document.body.dataset.world = S.world;
    openPanel(p => {
      const head = el("div", "p-head");
      const words = el("div");
      words.appendChild(title(w.name));
      words.appendChild(el("p", "p-body", w.intro));
      words.appendChild(el("p", "p-rule", w.rule));
      const pic = el("div", "pic"); pic.append(worldStamp(S.world), postmark("on-stamp", "WORLD", `${S.world + 1}/${WORLDS.length}`, "FINANCE RUN", true));
      head.append(pic, words); p.appendChild(head);
      p.appendChild(el("h3", "sec-hd", "How much of your pay goes straight to savings?"));
      const box = el("div", "plan-opts");
      const opts = [
        [0.1, "Chill", "10%", "More to spend, slower goal"],
        [0.25, "Balanced", "25%", "A good mix"],
        [0.5, "Super saver", "50%", "Goal fast, less fun money"]
      ];
      keyChoices = opts.map(([rate, nm, pct, sub], i) => {
        const b = el("button", "plan-opt"); b.type = "button";
        // ten coins of pay: the pink ones go to the pig
        const row = el("span", "ten"); row.setAttribute("aria-hidden", "true");
        for (let k = 0; k < 10; k++) { const d = el("i"); d.style.setProperty("--f", clamp(rate * 10 - k, 0, 1) * 100 + "%"); row.appendChild(d); }
        b.append(el("span", "pct", pct), el("span", "nm", nm), row, el("span", "sub", sub), el("span", "key", String(i + 1)));
        if (Math.abs(rate - S.saveRate) < 0.01) b.dataset.focus = "1";
        const go = () => { Sfx.play("pick"); closePanel(); beginWorld(rate); };
        b.addEventListener("click", go);
        box.appendChild(b);
        return go;
      });
      p.appendChild(box);
      p.appendChild(el("p", "p-note", "It moves at every payday, before you can spend it."));
    }, "plan");
  }

  function showPayday(sum, card) {
    openPanel(p => {
      const left = el("section", "page-l"), right = el("section", "page-r");
      const hd = el("div", "ledger-hd"), words = el("div");
      words.append(el("h3", "sec-hd", `Payday ${S.stretch + 1} of ${STRETCHES}`), el("p", "p-note", WORLDS[S.world].name));
      hd.append(words, postmark("", "PAYDAY", String(S.stretch + 1), `WORLD ${S.world + 1}`, true));
      left.appendChild(hd);
      // the payday math counts in one line at a time, each with its own sound
      const led = el("div", "tally"), lines = [];
      const line = (ic, label, amt, cls, sfx) => {
        const d = el("div", "tline " + cls), a = el("span", "ti"); a.appendChild(Art.svg(ic));
        d.append(a, el("span", "tl", label), el("b", null, amt));
        d.style.animationDelay = (lines.length * 0.22) + "s";
        lines.push(sfx); led.appendChild(d);
      };
      line("coin", "Coins you grabbed", "+" + fmt(sum.coins), "up", "coin");
      line("briefcase", S.incomeBonus ? "Allowance and your jobs" : "Allowance", "+" + fmt(sum.income), "up", "coin");
      if (sum.interest) line("bank", "Interest: the bank paid you for saving", "+" + fmt(sum.interest), "up star", "star");
      if (sum.saved) line("pig", `Moved to savings (your ${Math.round(S.saveRate * 100)}% plan)`, fmt(sum.saved), "save", "cash");
      if (sum.invest) line("sprout", sum.rebound ? "Investments bounced back" : `Investments went ${sum.invest > 0 ? "up" : "down"}`,
        (sum.invest > 0 ? "+" : "") + fmt(sum.invest), sum.invest > 0 ? "up" : "down", sum.invest > 0 ? "coin" : "wrong");
      if (sum.debt) line("bill", "Debt grew (10% interest)", "+" + fmt(sum.debt), "down", "wrong");
      if (sum.joy) line("joyMid", "Fun fades a little", `${sum.joy} joy`, "down", "tick");
      left.appendChild(led);
      const bal = el("dl", "balance");
      const pair = (k, v) => { const d = el("div"); d.append(el("dt", null, k), el("dd", null, v)); bal.appendChild(d); };
      pair("In your wallet", fmt(S.wallet)); pair("In savings", fmt(S.savings));
      left.appendChild(bal);
      lines.forEach((name, i) => setTimeout(() => { if (S.mode === "payday") Sfx.play(name, i * 4); }, 350 + i * 220));

      const story = el("div", "story"), say = el("div");
      say.append(title(card.t), el("p", "p-body", card.b));
      story.append(stamp("pic-stamp", card.art, WORLD_TINT[S.world]), say);
      right.appendChild(story);
      const box = el("div", "choices");
      const buttons = [];
      keyChoices = card.c.map((c, i) => {
        const b = el("button", "choice"); b.type = "button";
        b.append(el("span", "key", String(i + 1)), el("span", "ctext", c.l));
        const cost = costOf(c.e), ok = canAfford(c.e);
        if (!ok) {
          const need = S.savings < cost.savings ? `Need ${fmt(cost.savings)} saved` : `Need ${fmt(cost.wallet)}`;
          const tagEl = el("span", "cost"); tagEl.append(Art.svg("lock"), need); b.appendChild(tagEl);
          b.classList.add("locked"); b.setAttribute("aria-disabled", "true");
        } else if (cost.wallet) b.appendChild(el("span", "cost", `${fmt(cost.wallet)} from wallet`));
        const go = () => {
          if (b.disabled) return;
          if (!canAfford(c.e)) { Sfx.play("wrong"); toast("Not enough money for that one. Pick another!", "bad"); return; }
          choose(card, c, b, buttons, right);
        };
        b.addEventListener("click", go);
        buttons.push(b); box.appendChild(b);
        return go;
      });
      right.appendChild(box);
      p.append(left, right);
      const firstOk = buttons.find(b => !b.classList.contains("locked"));
      if (firstOk) firstOk.dataset.focus = "1";
    }, "book");
  }

  function choose(card, c, b, buttons, p) {
    const noDebt = S.debt === 0;
    const deltas = applyChoice(c.e);
    if (c.tag && !S.tags.includes(c.tag)) S.tags.push(c.tag);
    keyChoices = null;
    Sfx.play("pick");
    // the picked coupon tears off the strip; the others leave so the lesson has the page
    buttons.forEach(x => { x.disabled = true; x.classList.toggle("picked", x === b); x.classList.toggle("faded", x !== b); });
    const box = el("div", "lesson");
    box.setAttribute("role", "status");
    const tagRow = el("h3", "ltag"); tagRow.append(Art.svg("bulb"), c.tag || "Money lesson");
    box.appendChild(tagRow);
    box.appendChild(rich("p", null, noDebt && c.x0 ? c.x0 : c.x));
    if (deltas.length) {
      const d = el("div", "deltas");
      for (const [label, v, money, invert, unit] of deltas) {
        const good = invert ? v < 0 : v > 0;
        const txt = money ? `${label} ${v > 0 ? "+" : "-"}${fmt(Math.abs(v))}` : `${label} ${v > 0 ? "+" : ""}${v}${unit || ""}`;
        d.appendChild(el("span", "delta " + (good ? "up" : "down"), txt));
      }
      box.appendChild(d);
    }
    const cont = btn("btn btn-primary", S.hearts <= 0 ? "See results" : "Keep running", () => { Sfx.play("click"); closePanel(); afterLesson(); });
    box.appendChild(actions(cont));
    p.appendChild(box);
    cont.focus({ preventScroll: true });
    box.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
  }

  const checkRow = (ul, art, text) => { const li = el("li"); li.append(Art.svg(art, null, art === "open" ? "Not yet" : "Done"), text); ul.appendChild(li); };
  function showClear(r) {
    const w = WORLDS[S.world];
    openPanel(p => {
      const head = el("div", "p-head"), words = el("div");
      const pic = el("div", "pic"); pic.append(worldStamp(S.world), postmark("on-stamp slam", "CLEARED", `${S.world + 1}/${WORLDS.length}`, "FINANCE RUN", true));
      words.appendChild(title(`${w.name} is done`));
      const n = r.stars.filter(Boolean).length, st = el("div", "stars");
      st.setAttribute("role", "img"); st.setAttribute("aria-label", `${n} of 3 stars`);
      r.stars.forEach((on, i) => {
        st.appendChild(Art.svg(on ? "star" : "starEmpty"));
        setTimeout(() => { if (S.mode === "clear") Sfx.play(on ? "star" : "tick"); }, 250 + i * 200);
      });
      words.appendChild(st);
      const ul = el("ul", "checks");
      checkRow(ul, "check", "Finished all 5 paydays");
      checkRow(ul, r.stars[1] ? "check" : "open", `Quiz gates: ${S.worldQuizRight} of ${gatesPerWorld()} right (need ${Math.ceil(gatesPerWorld() * 0.8)})`);
      checkRow(ul, r.stars[2] ? "check" : "open", `Goal money grew ${fmt(r.grew)} in this world (need $20)`);
      if (r.healed) checkRow(ul, "heart", "Rested up: +1 heart");
      words.appendChild(ul);
      head.append(pic, words); p.appendChild(head);
      p.appendChild(el("p", "p-rule", w.rule));
      p.appendChild(actions(r.last ? btn("btn btn-primary", "See my report card", () => { closePanel(); endRun("done"); })
        : btn("btn btn-primary", "Visit the shop", () => { Sfx.play("click"); showShop(); })));
    }, "plan");
    confetti(60);
  }

  function showShop() {
    openPanel(p => {
      const hd = el("div", "shop-hd"), words = el("div");
      words.append(title("Spend, save, or give?"), el("p", "p-body", "Everything here costs money from your wallet. Some things are needs, some are wants. Every dollar you skip stays yours."));
      const bal = el("dl", "balance");
      const pair = (k, v) => { const d = el("div"); d.append(el("dt", null, k), el("dd", null, v)); bal.appendChild(d); };
      pair("Wallet", fmt(S.wallet)); pair("Savings", fmt(S.savings));
      hd.append(words, bal); p.appendChild(hd);
      const grid = el("div", "shop");
      for (const it of SHOP) {
        const b = el("button", "item"); b.type = "button";
        const full = it.hat && S.hat === it.hat ? "Wearing it" : it.id === "heart" && S.hearts >= 3 ? "Hearts full"
          : it.id === "shield" && S.shield >= 2 ? "Shields full" : "";
        const short = cents(it.price) - S.wallet;
        const later = S.rate > 0 ? Math.round(cents(it.price) * Math.pow(1 + S.rate, paydaysLeft())) : 0;
        const pic = el("span", "ie"); pic.appendChild(Art.svg(it.art));
        b.append(pic, el("span", "iprice", full || fmt(cents(it.price))), el("span", "in", it.name), el("span", "inote", `${it.kind}. ${it.note}`),
          el("span", "iopp", !full && short > 0 ? `You need ${fmt(short)} more.` : later ? `Saved instead, it grows to about ${fmt(later)} by the end.` : `That’s ${fmt(cents(it.price))} less for later.`));
        if (full) b.classList.add("bought");
        b.disabled = !!full || S.wallet < cents(it.price);
        b.addEventListener("click", () => {
          if (buy(it)) { Sfx.play("cash"); toast(`Bought: ${it.name}`, "good", 1900, it.art); showShop(); }
        });
        grid.appendChild(b);
      }
      p.appendChild(grid);
      p.appendChild(el("p", "p-note", "What you give up when you buy something is called its opportunity cost."));
      const done = btn("btn btn-primary", "Go to the next world", () => { Sfx.play("click"); nextWorld(); });
      done.dataset.focus = "1";
      p.appendChild(actions(done));
    }, "wide");
  }

  function showPause(on) {
    if (!on) { closePanel(); return; }
    openPanel(p => {
      p.appendChild(title("Paused"));
      const tip = el("p", "p-body tip"); tip.append(Art.svg("bulb"), el("span", null, pickOne(TIPS)));
      p.appendChild(tip);
      const resume = btn("btn btn-primary", "Keep running", () => togglePause());
      resume.dataset.focus = "1";
      const label = (b, art, t) => b.replaceChildren(Art.svg(art), document.createTextNode(t));
      const snd = btn("btn btn-small", "", () => { setSound(!pref.sound); sync(); });
      const mus = btn("btn btn-small", "", () => { setMusic(!musicWanted); sync(); });
      const sync = () => { label(snd, pref.sound ? "sound" : "mute", pref.sound ? "Sound on" : "Sound off"); label(mus, "music", musicWanted ? "Music on" : "Music off"); };
      sync();
      p.appendChild(actions(resume));
      const more = el("div", "p-more"); more.append(snd, mus, btn("btn btn-small", "Quit to menu", () => { quitToMenu(); }, "home"));
      p.appendChild(more);
    }, "small");
  }

  /* ---------- report card ---------- */
  function badgeGrid(have, fresh) {
    const bg = el("ul", "badges");
    for (const b of BADGES) {
      const got = have.has(b.id), isNew = !!fresh && fresh.includes(b.id);
      const d = el("li", "badge" + (got ? "" : " lockedb") + (isNew ? " new" : ""));
      d.appendChild(got ? stamp("", b.art) : el("span", "slot"));
      d.appendChild(el("span", "bn", b.name));
      d.appendChild(rich("span", "bh", isNew ? "*New!* " + b.how : b.how));
      bg.appendChild(d);
    }
    return bg;
  }
  function showEnd(r) {
    const gp = cents(S.goal.price), have = goalFund(), reached = have >= gp;
    openPanel(p => {
      const top = el("div", "report-top");
      // the goal picture prints in from the bottom up, as far as the money got
      const pic = el("div", "pic goal-pic-big"), gs = stamp("", S.goal.art, TINT[S.goal.id]);
      gs.firstChild.appendChild(el("span", "price", fmt(gp)));
      const veil = el("span", "veil"); veil.style.transform = `scaleY(${(1 - clamp(have / gp, 0, 1)).toFixed(3)})`; gs.firstChild.appendChild(veil);
      const m = postmark("medal slam", "MONEY REPORT", r.grade.g, "FINANCE RUN", false); m.removeAttribute("aria-hidden"); m.setAttribute("role", "img"); m.setAttribute("aria-label", "Grade " + r.grade.g);
      pic.append(gs, m);
      const words = el("div");
      words.appendChild(title(r.finished ? "Your money report card" : "Scams got your last heart"));
      words.appendChild(el("p", "goal-result", reached
        ? `You saved enough for your ${S.goal.name.toLowerCase()}! ${fmt(have)} of ${fmt(gp)}.`
        : `You saved ${fmt(have)} of ${fmt(gp)} for your ${S.goal.name.toLowerCase()}. Only ${fmt(gp - have)} to go.`));
      if (!r.finished) words.appendChild(el("p", "p-body", "Scam pop-ups cost a heart. Switch lanes to dodge them, and grab an emergency fund for protection."));
      const nw = el("p", "networth"); nw.append(el("b", null, fmt(r.nw)), el("span", null, "net worth: what you own minus what you owe"));
      if (r.isBest) nw.appendChild(el("em", null, "New best"));
      words.appendChild(nw);
      top.append(pic, words);
      p.appendChild(top);

      const led = el("div", "ledger");
      const row = (ic, k, v) => { const d = el("div", "lrow"), a = el("span", "ti"); a.appendChild(Art.svg(ic)); d.append(a, el("span", "tl", k), el("b", null, v)); led.appendChild(d); };
      row("wallet", "Wallet", fmt(S.wallet));
      row("pig", "Savings", fmt(S.savings));
      if (S.invest) row("sprout", "Investments", fmt(S.invest));
      if (S.debt) row("bill", "Debt (you owe)", "-" + fmt(S.debt));
      row("bank", "Interest you earned", fmt(S.interestEarned));
      row("gift", "Given to others", fmt(S.gave));
      row("question", "Quiz gates right", `${S.quizRight} of ${S.quizTotal}`);
      row("trap", "Scams dodged", String(S.scamsDodged));
      row("flame", "Best coin streak", String(S.bestCombo));
      if (S.rushesRun) row("bolt", "Perfect final rushes", `${S.perfectRushes} of ${S.rushesRun}`);
      p.appendChild(led);
      if (S.wallet >= cents(20)) { const t = el("p", "p-body tip"); t.append(Art.svg("bulb"), rich("span", null, `You ended with *${fmt(S.wallet)} in your wallet* and no job for it. Next time, give every dollar a job: save it, invest it, give it, or plan something fun.`)); p.appendChild(t); }

      const again = btn("btn btn-primary", "Play again", () => { Sfx.play("click"); startGame(); });
      again.dataset.focus = "1";
      p.appendChild(actions(again, btn("btn btn-small", "Back to menu", () => quitToMenu(), "home")));

      p.appendChild(el("h3", "sec-hd", `Badges this run: ${r.badges.length} of ${BADGES.length}`));
      p.appendChild(badgeGrid(new Set(r.badges), r.fresh));

      p.appendChild(el("h3", "sec-hd", "Money rules you practiced"));
      const ul = el("ul", "rules");
      WORLDS.slice(0, S.world + 1).forEach(w => ul.appendChild(el("li", null, w.rule)));
      p.appendChild(ul);
      if (S.tags.length) p.appendChild(el("p", "p-note", "Topics: " + S.tags.join(", ")));
    }, "wide");
    if (r.finished && reached) confetti(120);
  }

  /* ---------- title modals ---------- */
  function showHowTo(then) {
    openPanel(p => {
      p.appendChild(title("How to play"));
      const grid = el("div", "howto-grid");
      const how = (a, t) => { const d = el("div", "how"); d.append(Art.svg(a), rich("span", null, t)); grid.appendChild(d); };
      how("coin", "*Coins (25¢) and $1 bills* go in your wallet. Every 5 in a row, coins grow 10%. Miss one or hit a trap and the streak resets.");
      how("cart", "*BUY NOW carts* are impulse buys. Jump over them or they take money from your wallet.");
      how("trap", "*Scam pop-ups* cost money and a heart. You can’t jump them, so switch lanes.");
      how("question", "*Quiz gates* ask a question. Run through the lane with the right answer.");
      how("shield", "*Emergency fund* blocks one trap. *Double* doubles coins. *Magnet* pulls coins in.");
      how("briefcase", "*Payday* comes 5 times per world: your allowance, interest, and a big money choice.");
      how("bolt", "*Final rush* ends every world: gold coins in one lane, traps in the others. No hits pays $5.");
      p.appendChild(grid);
      const keys = el("ul", "keys");
      const key = (names, what) => { const li = el("li"); names.forEach(n => li.appendChild(el("kbd", null, n))); li.appendChild(document.createTextNode(what)); keys.appendChild(li); };
      key(["▲", "▼"], "switch lanes"); key(["Space"], "jump"); key(["1", "2", "3"], "pick a choice"); key(["P"], "pause"); key(["M"], "mute");
      p.appendChild(keys);
      p.appendChild(el("p", "p-note", "On a phone or tablet, swipe up or down to switch lanes and tap to jump."));
      const go = btn("btn btn-primary", then ? "Got it, start running" : "Got it", () => { store.set("seenHow", true); closePanel(); if (then) then(); });
      go.dataset.focus = "1";
      p.appendChild(actions(go));
    }, "wide");
  }
  function showBadges() {
    const owned = new Set(store.get("badges", []));
    openPanel(p => {
      p.appendChild(title("Your badge album"));
      p.appendChild(el("p", "p-body", `${owned.size} of ${BADGES.length} collected. Badges stay in the album between runs.`));
      p.appendChild(badgeGrid(owned));
      const c = btn("btn btn-primary", "Back", () => { closePanel(); $("btn-badges").focus(); });
      c.dataset.focus = "1"; p.appendChild(actions(c));
    }, "wide");
  }

  /* the little round chads that fall out when stamps are perforated */
  function confetti(n) {
    if (reducedMotion) return;
    const cols = [INK.pink, INK.sky, INK.gold, INK.leaf, INK.red, INK.paper];
    for (let i = 0; i < n; i++) {
      const b = el("i", "confetti-bit");
      b.style.left = Math.random() * 100 + "%";
      b.style.background = pickOne(cols);
      b.style.animationDuration = rand(1.8, 3.4) + "s";
      b.style.animationDelay = rand(0, 0.8) + "s";
      $("overlay").prepend(b);
      setTimeout(() => b.remove(), 4400);
    }
  }

  /* ---------- sound prefs ---------- */
  function setSound(on) { pref.sound = on; store.set("sound", on); Sfx.setSfx(on); syncSoundBtn(); if (on) Sfx.play("click"); }
  function setMusic(on) { musicWanted = on; store.set("music", on); Sfx.setMusic(on, S.world || 0); }

  /* ---------- flow ---------- */
  function startGame() {
    Sfx.unlock();
    const goal = GOALS.find(g => g.id === pref.goal) || GOALS[0];
    newRun(goal, runnerNow());
    Render.clearFx();
    show("screen-game");
    S.py = laneY(1);
    prev = {}; lastPowers = ""; lastTrip = null;
    document.querySelectorAll(".gate-mark, .rush-mark").forEach(m => { m.hidden = true; });
    banner(null); countdown("");
    hud();
    if (musicWanted) Sfx.setMusic(true, 0);
    showPlan();
  }
  function quitToMenu() {
    closePanel(); banner(null); countdown("");
    Sfx.stopMusic();
    S.mode = "title";
    buildTitle();
    show("screen-title");
    $("btn-play").focus();
  }

  return { hud, tick, toast, streakUp, rush, banner, countdown, showPlan, showPayday, showClear, showShop, showPause, showEnd,
           showHowTo, showBadges, startGame, setSound, buildTitle, runnerNow, get keyChoices() { return keyChoices; },
           get musicWanted() { return musicWanted; }, setMusic, prefs: pref };
})();

/* ---------- input ---------- */
const overlayOpen = () => $("overlay").classList.contains("on");
addEventListener("keydown", ev => {
  const k = ev.key;
  if ((k === "m" || k === "M") && !ev.metaKey && !ev.ctrlKey) { UI.setSound(!UI.prefs.sound); return; }
  if (S.mode === "run" || S.mode === "countdown") {
    if (k === "ArrowUp" || k === "w" || k === "W") { laneMove(-1); ev.preventDefault(); }
    else if (k === "ArrowDown" || k === "s" || k === "S") { laneMove(1); ev.preventDefault(); }
    else if (k === " " || k === "Spacebar") { jump(); ev.preventDefault(); }
    else if (k === "p" || k === "P" || k === "Escape") { togglePause(); ev.preventDefault(); }
    return;
  }
  if (S.mode === "paused" && (k === "p" || k === "P" || k === "Escape")) { togglePause(); ev.preventDefault(); return; }
  if (overlayOpen() && UI.keyChoices && /^[1-9]$/.test(k)) {
    const fn = UI.keyChoices[+k - 1];
    if (fn) { fn(); ev.preventDefault(); }
  }
});

(() => {
  const cv = $("stage");
  let start = null;
  cv.addEventListener("pointerdown", ev => { start = { x: ev.clientX, y: ev.clientY, t: performance.now() }; });
  cv.addEventListener("pointerup", ev => {
    if (!start) return;
    const dx = ev.clientX - start.x, dy = ev.clientY - start.y, quick = performance.now() - start.t < 350;
    start = null;
    if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx)) laneMove(dy < 0 ? -1 : 1);
    else if (quick && Math.abs(dx) < 20 && Math.abs(dy) < 20) jump();
  });
  cv.addEventListener("pointercancel", () => { start = null; });
  const hold = (id, fn) => $(id).addEventListener("pointerdown", ev => { ev.preventDefault(); fn(); });
  hold("t-up", () => laneMove(-1));
  hold("t-down", () => laneMove(1));
  hold("t-jump", () => jump());
})();

$("btn-pause").addEventListener("click", () => { togglePause(); });
$("btn-play").addEventListener("click", () => {
  Sfx.unlock(); Sfx.play("go");
  if (!store.get("seenHow", false)) UI.showHowTo(UI.startGame); else UI.startGame();
});
$("btn-howto").addEventListener("click", () => { Sfx.unlock(); Sfx.play("click"); UI.showHowTo(null); });
$("btn-badges").addEventListener("click", () => { Sfx.unlock(); Sfx.play("click"); UI.showBadges(); });
$("btn-sound").addEventListener("click", () => { Sfx.unlock(); UI.setSound(!UI.prefs.sound); });

/* leaving the tab or window pauses the run instead of letting traps hit */
document.addEventListener("visibilitychange", () => { Sfx.setHidden(document.hidden); if (document.hidden) togglePause(true); });
addEventListener("blur", () => togglePause(true));
addEventListener("resize", () => Render.resize());

/* ---------- main loop: one loop for the whole app ---------- */
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (S.mode !== "title" && S.goal) {
    update(dt);
    if (S.hudDirty) { S.hudDirty = false; UI.hud(); }
    UI.tick();
    Render.draw(dt);
  } else if (S.mode === "title") Render.title(dt, UI.runnerNow());
  requestAnimationFrame(frame);
}
Render.resize();
UI.buildTitle();
requestAnimationFrame(frame);
