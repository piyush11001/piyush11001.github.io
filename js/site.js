/* Create~ website v2 — motion and interaction.
   GSAP + ScrollTrigger + SplitText (GreenSock standard licence) and Lenis smooth scroll (MIT), vendored in /vendor.
   Desktop gets the pinned, scrubbed scenes; phones get light reveals and native swipe rows;
   prefers-reduced-motion gets a still page. Every feature still works without GSAP. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const G = window.gsap, ST = window.ScrollTrigger, Split = window.SplitText;
  const motionOK = !!(G && ST && !reduce);

  // ---------------------------------------------------------------- downloads + version
  const ua = navigator.userAgent || "", plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
  const isMac = /Mac/i.test(plat) || /Macintosh/.test(ua);
  if (isMac) {
    $$(".dl-main").forEach((a) => { a.textContent = "Download for Mac"; a.href = "/download/mac"; });
    $$(".dl-alt").forEach((a) => { a.textContent = "Download for Windows"; a.href = "/download/windows"; });
  }
  const mobile = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.userAgentData && navigator.userAgentData.mobile);
  if (mobile) $$(".dl-fine").forEach((f) => {
    const note = document.createElement("p");
    note.className = "fine phone-note";
    note.textContent = "Create~ runs inside Premiere Pro, After Effects and DaVinci Resolve on a computer. Open this page on your Windows PC or Mac to install it.";
    f.parentNode.insertBefore(note, f);
  });
  if ($(".ver")) fetch("/api/version").then((r) => r.json()).then((v) => { if (v && v.version) $$(".ver").forEach((e) => (e.textContent = v.version)); }).catch(() => {});

  // ---------------------------------------------------------------- smooth scroll + header
  let lenis = null;
  if (motionOK && window.Lenis) {
    G.registerPlugin(ST);
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  } else if (G && ST) G.registerPlugin(ST);
  // in-page links glide with Lenis
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href"); if (id.length < 2) return;
    const t = $(id); if (!t) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { offset: -70, duration: 1.4 }); else t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }));
  const top = $(".top");
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    top.classList.toggle("scrolled", y > 20);
    top.classList.toggle("hide", y > 400 && y > lastY + 4);
    if (y < lastY - 4 || y < 400) top.classList.remove("hide");
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // key light follows the cursor
  $$(".hero, .w-hero").forEach((h) => h.addEventListener("pointermove", (e) => {
    const r = h.getBoundingClientRect();
    h.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
    h.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
  }));

  // ---------------------------------------------------------------- the playground (hero player)
  const TAKES = {
    hi: ["Hindi", "deva", [[["आज"], ["हम"]], [["कुछ"], ["नया", 1]], [["बनाएंगे"]]]],
    en: ["English", "", [[["Today"], ["we"]], [["will"]], [["create", 1]]]],
    hinglish: ["Hinglish", "", [[["Chalo"], ["shuru"]], [["karte"]], [["hain!", 1]]]],
    ta: ["Tamil", "taml", [[["இன்று"]], [["புதிதாக", 1]], [["செய்வோம்"]]]],
    bn: ["Bengali", "beng", [[["আজ"], ["আমরা"]], [["নতুন", 1]], [["কিছু"], ["করব"]]]],
    mr: ["Marathi", "deva", [[["चला"]], [["नवीन", 1]], [["काहीतरी"], ["बनवूया"]]]],
    gu: ["Gujarati", "gujr", [[["ચાલો"], ["કંઈક"]], [["નવું", 1]], [["બનાવીએ"]]]],
    pa: ["Punjabi", "guru", [[["ਆਓ"], ["ਕੁਝ"]], [["ਨਵਾਂ", 1]], [["ਬਣਾਈਏ"]]]],
    ur: ["Urdu", "urdu", [[["آؤ"], ["کچھ"]], [["نیا", 1]], [["بنائیں"]]]],
  };
  const ORDER = ["hi", "en", "hinglish", "ta", "bn", "mr"];
  const stack = $("#stack");
  let motion = "pop", autoplay = true, current = "hi", custom = null, timers = [], cycle = 0;
  const STEP = { pop: 0.32, bounce: 0.34, rise: 0.4, type: 0.42, zoom: 0.3, glitch: 0.3 };
  const graphemes = (t) => (window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(t), (s) => s.segment) : Array.from(t));
  function linesFromText(text) {
    const words = text.trim().split(/\s+/).filter(Boolean).slice(0, 10);
    if (!words.length) return null;
    const longest = words.reduce((b, w, i) => (w.length > words[b].length ? i : b), 0);
    const lines = []; let cur = [];
    words.forEach((w, i) => {
      if (cur.length && (cur.length >= 2 || (cur.join(" ") + " " + w).length > 12)) { lines.push(cur); cur = []; }
      cur.push(i === longest ? [w, 1] : [w]);
    });
    if (cur.length) lines.push(cur);
    return lines;
  }
  function fit() {
    if (!stack) return;
    const lines = $$(".line", stack), frameW = stack.clientWidth * 0.84;
    lines.forEach((l) => { l.style.fontSize = "100px"; const w = l.scrollWidth || 1; l.style.fontSize = Math.max(28, Math.min(132, (100 * frameW) / w)) + "px"; });
    const room = stack.clientHeight * 0.78, used = lines.reduce((a, l) => a + l.offsetHeight, 0);
    if (used > room) lines.forEach((l) => { l.style.fontSize = parseFloat(l.style.fontSize) * (room / used) + "px"; });
  }
  function play() {
    if (!stack) return;
    timers.forEach(clearTimeout); timers = [];
    const [name, cls, lines] = custom ? ["Your line", "", custom] : TAKES[current];
    stack.className = "stack " + cls + " m-" + motion;
    stack.dir = cls === "urdu" ? "rtl" : "ltr";
    stack.innerHTML = ""; $("#tlTrack").innerHTML = "";
    $("#langName").textContent = name;
    const words = [], step = STEP[motion] || 0.32;
    let t = 0;
    lines.forEach((ln) => {
      const lineEl = document.createElement("div");
      lineEl.className = "line";
      ln.forEach(([text, hero]) => {
        const w = document.createElement("span");
        w.className = "word" + (hero ? " key" : "");
        if (motion === "rise" || motion === "type") graphemes(text).forEach((g, gi) => { const s = document.createElement("i"); s.textContent = g; s.style.animationDelay = gi * (motion === "type" ? 55 : 35) + "ms"; w.appendChild(s); });
        else w.textContent = text;
        lineEl.appendChild(w);
        words.push({ el: w, t });
        t += step + (motion === "type" ? graphemes(text).length * 0.05 : 0);
      });
      stack.appendChild(lineEl);
    });
    fit();
    $("#stackText").textContent = lines.map((ln) => ln.map((x) => x[0]).join(" ")).join(" ");
    const last = words[words.length - 1].t, HOLD = 1.5, SPAN = last + HOLD + 0.2;
    words.forEach((w, i) => {
      const c = document.createElement("div");
      c.className = "clip";
      c.style.left = (w.t / SPAN) * 100 + "%";
      c.style.width = ((last + HOLD - w.t) / SPAN) * 100 + "%";
      c.style.top = (i % 3) * 13 + "px";
      $("#tlTrack").appendChild(c);
      w.clip = c;
    });
    if (reduce) { words.forEach((w) => { w.el.classList.add("in"); w.clip.classList.add("on"); }); return; }
    const t0 = performance.now(), head = $("#tlHead");
    (function tick() {
      const s = (performance.now() - t0) / 1000;
      head.style.left = `calc(10px + ${Math.min(1, s / SPAN)} * (100% - 20px))`;
      if (s < SPAN) requestAnimationFrame(tick);
    })();
    words.forEach((w) => timers.push(setTimeout(() => { w.el.classList.add("in"); w.clip.classList.add("on"); }, w.t * 1000)));
    timers.push(setTimeout(() => words.forEach((w) => w.el.classList.add("out")), (last + HOLD) * 1000));
    timers.push(setTimeout(() => { if (autoplay) { cycle = (cycle + 1) % ORDER.length; current = ORDER[cycle]; } play(); }, (last + HOLD + 0.4) * 1000));
  }
  if (stack) {
    const FAM = [["Bricolage", "Today"], ["Anek Devanagari", "आज"], ["Anek Tamil", "இன்று"], ["Anek Bangla", "আজ"], ["Anek Gujarati", "ચાલો"], ["Anek Gurmukhi", "ਆਓ"], ["Nastaliq", "نیا"]];
    Promise.all(document.fonts ? FAM.map(([f, t]) => document.fonts.load(`800 40px "${f}"`, t).catch(() => null)) : []).then(() => { play(); if (ST) ST.refresh(); });
    $("#motionChips").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      autoplay = false; motion = b.dataset.m;
      $$("#motionChips button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      play();
    });
    const go = () => { custom = linesFromText($("#tryText").value); if (custom) autoplay = false; play(); };
    $("#tryGo").addEventListener("click", go);
    $("#tryText").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    $("#frame").addEventListener("click", () => play());
    let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(fit, 120); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) timers.forEach(clearTimeout); else play(); });
    $$("#wall button").forEach((b) => b.addEventListener("click", () => {
      current = b.dataset.take; custom = null; autoplay = false; $("#tryText").value = "";
      if (lenis) lenis.scrollTo(0, { duration: 1.2 }); else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      setTimeout(play, reduce ? 0 : 700);
    }));
  }

  // ---------------------------------------------------------------- ElevenLabs demo
  const vdGo = $("#vdGo");
  if (vdGo) {
    const wave = $("#vdWave");
    for (let i = 0; i < 46; i++) { const b = document.createElement("i"); b.style.setProperty("--h", (18 + 80 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37 + 1))).toFixed(0) + "%"); wave.appendChild(b); }
    let busy = false;
    vdGo.addEventListener("click", async () => {
      if (busy) return; busy = true;
      const words = $$("#vdText span"), bars = $$("i", wave);
      words.forEach((w) => w.classList.remove("on")); bars.forEach((b) => b.classList.remove("on"));
      $("#vdAudio").classList.remove("in"); $("#vdDone").textContent = "";
      vdGo.textContent = "Making voiceover…"; vdGo.disabled = true;
      const total = reduce ? 0 : 1600;
      for (let i = 0; i < bars.length; i++) {
        bars[i].classList.add("on");
        const wi = Math.floor((i / bars.length) * words.length);
        words.forEach((w, j) => w.classList.toggle("on", j <= wi));
        if (total) await sleep(total / bars.length);
      }
      words.forEach((w) => w.classList.add("on"));
      $("#vdAudio").classList.add("in");
      await sleep(reduce ? 0 : 450);
      $("#vdDone").textContent = "Voiceover placed on A2. Captions re-timed to the voice.";
      vdGo.textContent = "Make another"; vdGo.disabled = false; busy = false;
    });
    const vio = new IntersectionObserver((en) => { if (en[0].isIntersecting) { vio.disconnect(); setTimeout(() => vdGo.click(), 400); } }, { threshold: 0.6 });
    vio.observe($(".vd-card"));
  }

  // ---------------------------------------------------------------- motion chips
  const mw = $("#motionWord");
  if (mw) {
    const set = (m) => { mw.className = "motion-word"; void mw.offsetWidth; mw.className = "motion-word mw-" + m; $$("#motionPick button").forEach((b) => b.classList.toggle("on", b.dataset.m === m)); };
    $$("#motionPick button").forEach((b) => ["mouseenter", "focus", "click"].forEach((ev) => b.addEventListener(ev, () => set(b.dataset.m))));
    set("pop");
  }

  // ---------------------------------------------------------------- portfolio videos
  $$(".w-card video").forEach((v) => {
    const card = v.closest(".w-card");
    const on = () => { v.play().catch(() => {}); }, off = () => { v.pause(); };
    card.addEventListener("mouseenter", on); card.addEventListener("mouseleave", off);
    card.addEventListener("focusin", on); card.addEventListener("focusout", off);
    card.addEventListener("click", (e) => { if (e.target.closest(".w-sound")) return; v.paused ? on() : off(); });
  });
  $$(".w-sound").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const v = b.parentElement.querySelector("video"), turnOn = v.muted;
    $$(".w-card video").forEach((o) => { if (o !== v) o.muted = true; });
    $$(".w-sound").forEach((o) => { o.setAttribute("aria-pressed", "false"); o.setAttribute("aria-label", "Sound on"); o.textContent = "Sound"; });
    v.muted = !turnOn;
    if (turnOn) { v.play().catch(() => {}); b.setAttribute("aria-pressed", "true"); b.setAttribute("aria-label", "Mute"); b.textContent = "Mute"; }
  }));

  // ================================================================ GSAP choreography
  if (!motionOK) return;
  const ease = "expo.out";

  // split headings: lines rise out of masks
  const splitIn = (el, opts = {}) => {
    if (!Split) return;
    const s = new Split(el, { type: "lines,words", linesClass: "sl" });
    G.from(s.words, { yPercent: 115, rotate: 4, opacity: 0, duration: 1.1, ease, stagger: 0.045, delay: opts.delay || 0,
      scrollTrigger: opts.now ? undefined : { trigger: el, start: "top 85%" } });
  };
  document.fonts.ready.then(() => {
    $$(".split").forEach((el) => splitIn(el, { now: !!el.closest(".hero, .w-hero"), delay: el.closest(".hero, .w-hero") ? 0.15 : 0 }));
    ST.refresh();
  });

  // hero entrance
  G.from(".hero .kicker, .w-hero .kicker", { y: 20, opacity: 0, duration: 0.9, ease, delay: 0.05 });
  G.from(".hero .lede, .hero .cta, .hero .fine, .w-hero-foot", { y: 30, opacity: 0, duration: 1, ease, stagger: 0.08, delay: 0.55 });
  G.from(".stage", { y: 60, opacity: 0, rotate: 2, duration: 1.4, ease, delay: 0.35 });

  // generic reveals
  ST.batch(".tile, .w-card, .cmp-row, .faq-list details, .vd-card, .voice-steps li, .w-facts div, .tools span, .w-product, .w-launch figure", {
    start: "top 88%",
    onEnter: (els) => G.from(els, { y: 50, opacity: 0, duration: 1, ease, stagger: 0.08, overwrite: true }),
  });
  $$(".sec-head h2, .bento h2, .compare h2, .tour h2, .faq h2, #launchH, #sdH, #projH").forEach((h) => {
    if (h.classList.contains("split")) return;
    G.from(h, { y: 60, opacity: 0, duration: 1.1, ease, scrollTrigger: { trigger: h, start: "top 88%" } });
  });

  // marquee: endless, and faster while you scroll
  $$(".mq-row").forEach((row) => {
    const track = $(".mq-track", row);
    track.innerHTML += track.innerHTML;     // seamless loop
    const dir = +row.dataset.dir || -1;
    const tween = G.fromTo(track, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 38, ease: "none", repeat: -1 });
    ST.create({ trigger: row, start: "top bottom", end: "bottom top",
      onUpdate: (self) => { const v = Math.min(5, 1 + Math.abs(self.getVelocity()) / 700); G.to(tween, { timeScale: v, duration: 0.3, overwrite: true }); G.to(tween, { timeScale: 1, duration: 1.2, delay: 0.3 }); } });
  });

  // finale: the giant wordmark settles as it arrives
  G.fromTo(".finale-word", { scale: 0.82, opacity: 0.2, letterSpacing: "0.02em" }, { scale: 1, opacity: 1, letterSpacing: "-0.06em", ease: "none",
    scrollTrigger: { trigger: ".finale", start: "top bottom", end: "center center", scrub: 1 } });

  const mm = G.matchMedia();
  mm.add("(min-width: 1021px)", () => {
    // reveal: the real panel tilts up out of the page and lands flat
    if ($(".reveal")) {
      const tl = G.timeline({ scrollTrigger: { trigger: ".reveal", start: "top top", end: "+=140%", scrub: 1, pin: ".reveal-pin" } });
      tl.fromTo(".reveal-shot", { rotateX: 42, scale: 0.72, y: 120, opacity: 0.4 }, { rotateX: 0, scale: 1, y: 0, opacity: 1, ease: "power2.out", duration: 1 })
        .fromTo(".reveal-title span", { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.15, duration: 0.4 }, 0)
        .fromTo(".glare", { xPercent: -100 }, { xPercent: 100, duration: 0.6, ease: "none" }, 0.55)
        .from(".reveal-notes li", { y: 20, opacity: 0, scale: 0.9, stagger: 0.15, duration: 0.35 }, 0.7)
        .to({}, { duration: 0.3 });
    }
    // layers: scroll is the playhead
    if ($(".layers")) {
      const tl = G.timeline({ scrollTrigger: { trigger: ".layers", start: "top top", end: "+=160%", scrub: 1, pin: ".layers-pin" } });
      const clips = [".ld-clip.c1", ".ld-clip.c2", ".ld-clip.c3", ".ld-clip.c4"], words = $$(".ld-stack span");
      tl.from(".ld-clip.footage", { scaleX: 0, transformOrigin: "0 50%", duration: 0.4 })
        .to(".ld-head", { left: "calc(100% - 20px)", ease: "none", duration: 2.4 }, 0.2);
      clips.forEach((c, i) => {
        tl.from(c, { xPercent: 60, opacity: 0, duration: 0.35, ease: "back.out(2)" }, 0.35 + i * 0.5)
          .from(words[i], { scale: 0.3, opacity: 0, duration: 0.3, ease: "back.out(3)" }, 0.4 + i * 0.5);
      });
    }
    // how: walk sideways through the real panel
    if ($(".how-track")) {
      const track = $(".how-track");
      G.to(track, { x: () => -(track.scrollWidth - window.innerWidth), ease: "none",
        scrollTrigger: { trigger: ".how", start: "top top", end: () => "+=" + (track.scrollWidth - window.innerWidth), scrub: 1, pin: ".how-pin", invalidateOnRefresh: true } });
    }
    // portfolio: the showreel grows from a card to full bleed
    if ($(".w-reel-box")) {
      G.fromTo(".w-reel-box", { width: "min(100%, 1100px)", borderRadius: 24 }, { width: "100vw", borderRadius: 0, ease: "none",
        scrollTrigger: { trigger: ".w-reel", start: "top 75%", end: "top 10%", scrub: 1 } });
      G.set(".w-reel", { paddingLeft: 0, paddingRight: 0 });
    }
    // slow parallax on bento visuals
    $$(".tile-vis").forEach((v) => G.fromTo(v, { y: 30 }, { y: -30, ease: "none", scrollTrigger: { trigger: v, start: "top bottom", end: "bottom top", scrub: true } }));
  });
  window.addEventListener("load", () => ST.refresh());
})();
