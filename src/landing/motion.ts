import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createHeroField } from "./heroField";

gsap.registerPlugin(ScrollTrigger);

const $ = <T extends Element = HTMLElement>(s: string, c: ParentNode = document) => c.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, c: ParentNode = document) => [...c.querySelectorAll<T>(s)];

/** Split an element into masked lines, keeping inline <em>/<br>. */
function splitLines(el: HTMLElement): HTMLElement[] {
  const units: Node[] = [];
  [...el.childNodes].forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) {
      (n.textContent ?? "").split(/\s+/).filter(Boolean).forEach((w) => {
        const s = document.createElement("span");
        s.className = "w";
        s.textContent = w;
        units.push(s);
      });
    } else if (n.nodeName === "BR") {
      units.push(document.createElement("br"));
    } else {
      const s = document.createElement("span");
      s.className = "w";
      s.appendChild(n.cloneNode(true));
      units.push(s);
    }
  });
  el.innerHTML = "";
  units.forEach((u) => {
    el.appendChild(u);
    if (u.nodeName !== "BR") el.appendChild(document.createTextNode(" "));
  });

  const lines: HTMLElement[][] = [];
  let lastTop: number | null = null;
  $$<HTMLElement>(".w", el).forEach((w) => {
    const top = w.offsetTop;
    if (lastTop === null || Math.abs(top - lastTop) > 4) {
      lines.push([]);
      lastTop = top;
    }
    lines[lines.length - 1].push(w);
  });

  el.innerHTML = "";
  return lines.map((words) => {
    const line = document.createElement("span");
    line.className = "split-line";
    const inner = document.createElement("span");
    words.forEach((w, i) => {
      inner.appendChild(w);
      if (i < words.length - 1) inner.appendChild(document.createTextNode(" "));
    });
    line.appendChild(inner);
    el.appendChild(line);
    return inner;
  });
}

function splitWords(el: HTMLElement) {
  const words = (el.textContent ?? "").trim().split(/\s+/);
  el.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join("");
  return $$<HTMLElement>(".word", el);
}

export function initLandingMotion(root: HTMLElement, reduceMotion: boolean) {
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const cleanups: (() => void)[] = [];
  const on = <K extends keyof WindowEventMap>(t: Window | Document | HTMLElement, type: K, fn: (e: WindowEventMap[K]) => void) => {
    t.addEventListener(type, fn as EventListener);
    cleanups.push(() => t.removeEventListener(type, fn as EventListener));
  };

  /* ---------- Lenis ---------- */
  let lenis: Lenis | null = null;
  let scrollVelocity = 0;
  const lenisRaf = (time: number) => lenis?.raf(time * 1000);
  const decay = () => {
    scrollVelocity *= 0.92;
  };
  if (!reduceMotion) {
    lenis = new Lenis({ duration: 1.25, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on("scroll", (e: Lenis) => {
      ScrollTrigger.update();
      scrollVelocity = e.velocity;
    });
    gsap.ticker.add(lenisRaf);
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  gsap.ticker.add(decay);

  // In-page scroll links (data-scroll="#id") — keeps the URL hash free for routing
  $$<HTMLElement>("[data-scroll]", root).forEach((a) => {
    on(a, "click", (e) => {
      e.preventDefault();
      const target = $(a.dataset.scroll!, root);
      if (!target) return;
      if (lenis) lenis.scrollTo(target as HTMLElement, { duration: 1.8 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ---------- Clock ---------- */
  const clock = $("#ks-clock", root);
  const tick = () => {
    if (clock) clock.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Hong_Kong", hour12: false });
  };
  tick();
  const clockId = window.setInterval(tick, 1000);
  cleanups.push(() => clearInterval(clockId));

  /* ---------- Hero particles ---------- */
  const field = createHeroField($<HTMLCanvasElement>("#ks-hero-gl", root)!, reduceMotion);
  if (field) cleanups.push(field.destroy);
  const introState = { v: reduceMotion ? 1 : 0 };

  const ctx = gsap.context(() => {
    gsap.defaults({ ease: "expo.out", duration: 1.2 });

    /* ---------- Cursor ---------- */
    if (finePointer) {
      const cursor = $("#ks-cursor", root)!;
      const dot = $(".ks-cursor__dot", cursor)!;
      const ring = $(".ks-cursor__ring", cursor)!;
      const label = $("#ks-cursor-label", root)!;
      gsap.set([dot, ring], { xPercent: -50, yPercent: -50, x: innerWidth / 2, y: innerHeight / 2 });
      const dx = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3" });
      const dy = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3" });
      const rx = gsap.quickTo(ring, "x", { duration: 0.55, ease: "power3" });
      const ry = gsap.quickTo(ring, "y", { duration: 0.55, ease: "power3" });
      on(window, "pointermove", (e) => {
        dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      });
      on(document, "mouseover", (e) => {
        const t = e.target as HTMLElement;
        const view = t.closest<HTMLElement>("[data-cursor]");
        const hover = t.closest("a, button, .ks-index__row, .ks-service");
        cursor.classList.toggle("is-view", !!view);
        cursor.classList.toggle("is-hover", !view && !!hover);
        if (view) label.textContent = view.dataset.cursor ?? "";
      });

      /* Magnetic */
      $$<HTMLElement>(".ks-magnetic", root).forEach((el) => {
        const strength = parseFloat(el.dataset.strength ?? "") || 0.35;
        const inner = el.querySelector<HTMLElement>(".ks-magnetic__inner");
        const xTo = gsap.quickTo(el, "x", { duration: 1, ease: "elastic.out(1, 0.35)" });
        const yTo = gsap.quickTo(el, "y", { duration: 1, ease: "elastic.out(1, 0.35)" });
        const ixTo = inner ? gsap.quickTo(inner, "x", { duration: 1, ease: "elastic.out(1, 0.35)" }) : null;
        const iyTo = inner ? gsap.quickTo(inner, "y", { duration: 1, ease: "elastic.out(1, 0.35)" }) : null;
        on(el, "mousemove", (e) => {
          const r = el.getBoundingClientRect();
          const mx = e.clientX - (r.left + r.width / 2);
          const my = e.clientY - (r.top + r.height / 2);
          xTo(mx * strength); yTo(my * strength);
          ixTo?.(mx * strength * 0.5); iyTo?.(my * strength * 0.5);
        });
        on(el, "mouseleave", () => {
          xTo(0); yTo(0); ixTo?.(0); iyTo?.(0);
        });
      });

      /* Hover reveal */
      const list = $("#ks-index-list", root)!;
      const reveal = $("#ks-reveal", root)!;
      const img = $<HTMLImageElement>("#ks-reveal-img", root)!;
      gsap.set(reveal, { xPercent: -50, yPercent: -50, scale: 0.6, opacity: 0 });
      const rvx = gsap.quickTo(reveal, "x", { duration: 0.7, ease: "power3" });
      const rvy = gsap.quickTo(reveal, "y", { duration: 0.7, ease: "power3" });
      const rvr = gsap.quickTo(reveal, "rotation", { duration: 0.8, ease: "power3" });
      let lastX = 0;
      on(list, "mousemove", (e) => {
        rvx(e.clientX); rvy(e.clientY);
        rvr(gsap.utils.clamp(-14, 14, (e.clientX - lastX) * 0.6));
        lastX = e.clientX;
      });
      $$<HTMLElement>(".ks-index__row", list).forEach((row) => {
        on(row, "mouseenter", () => {
          const src = row.dataset.img!;
          if (!img.src.endsWith(src)) {
            img.src = src;
            gsap.fromTo(img, { scale: 1.4 }, { scale: 1, duration: 1 });
          }
          gsap.to(reveal, { opacity: 1, scale: 1, duration: 0.6 });
        });
      });
      on(list, "mouseleave", () => {
        gsap.to(reveal, { opacity: 0, scale: 0.6, duration: 0.5, ease: "power3.out" });
        rvr(0);
      });
    }

    /* ---------- Marquee ---------- */
    const track = $("#ks-marquee-track", root)!;
    const group = $(".ks-marquee__group", track)!;
    for (let i = 0; i < 3; i++) track.appendChild(group.cloneNode(true));
    let mx = 0;
    let dir = -1;
    let gw = group.offsetWidth;
    on(window, "resize", () => { gw = group.offsetWidth; });
    const skewTo = gsap.quickTo(track, "skewX", { duration: 0.6, ease: "power3" });
    const marquee = (_t: number, delta: number) => {
      const v = scrollVelocity;
      if (v > 0.5) dir = -1;
      else if (v < -0.5) dir = 1;
      const speed = reduceMotion ? 0 : (0.9 + Math.min(Math.abs(v), 60) * 0.35) * (delta / 16.67);
      mx += dir * speed;
      if (mx <= -gw) mx += gw;
      if (mx > 0) mx -= gw;
      gsap.set(track, { x: mx });
      skewTo(gsap.utils.clamp(-10, 10, -v * 0.35));
    };
    gsap.ticker.add(marquee);
    cleanups.push(() => gsap.ticker.remove(marquee));

    if (reduceMotion) return;

    /* ---------- Scroll choreography ---------- */
    gsap.to("#ks-hero-title", {
      yPercent: -30, opacity: 0.15, ease: "none",
      scrollTrigger: { trigger: "#ks-hero", start: "top top", end: "bottom top", scrub: true },
    });
    gsap.to("#ks-hero-gl", {
      scale: 1.15, ease: "none",
      scrollTrigger: { trigger: "#ks-hero", start: "top top", end: "bottom top", scrub: true },
    });

    $$<HTMLElement>(".ks-split", root).forEach((el) => {
      gsap.from(splitLines(el), {
        yPercent: 115, rotate: 3, duration: 1.4, stagger: 0.1,
        scrollTrigger: { trigger: el, start: "top 85%" },
      });
    });
    $$<HTMLElement>(".ks-label", root).forEach((el) => {
      gsap.from(el, { y: 20, opacity: 0, duration: 1, scrollTrigger: { trigger: el, start: "top 90%" } });
    });

    gsap.to(splitWords($("#ks-statement", root)!), {
      opacity: 1, ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: "#ks-statement", start: "top 80%", end: "bottom 45%", scrub: true },
    });

    $$<HTMLElement>(".ks-stat__num", root).forEach((el) => {
      const obj = { v: 0 };
      gsap.to(obj, {
        v: Number(el.dataset.count), duration: 2.2, ease: "power3.out",
        onUpdate: () => { el.textContent = String(Math.round(obj.v)); },
        scrollTrigger: { trigger: el, start: "top 88%" },
      });
    });
    gsap.from(".ks-stat", { y: 60, opacity: 0, stagger: 0.12, duration: 1.3, scrollTrigger: { trigger: ".ks-stats", start: "top 85%" } });

    // Experience timeline: line draws, items slide in
    gsap.from(".ks-exp__line i", {
      scaleY: 0, ease: "none", transformOrigin: "top",
      scrollTrigger: { trigger: ".ks-exp", start: "top 70%", end: "bottom 60%", scrub: true },
    });
    $$<HTMLElement>(".ks-exp__item", root).forEach((item) => {
      gsap.from(item, { x: 60, opacity: 0, duration: 1.3, scrollTrigger: { trigger: item, start: "top 82%" } });
    });

    // Horizontal work gallery
    const wtrack = $("#ks-work-track", root)!;
    const distance = () => wtrack.scrollWidth - window.innerWidth;
    const horizontal = gsap.to(wtrack, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: "#ks-work",
        pin: true,
        start: "top top",
        end: () => "+=" + distance(),
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set("#ks-work-progress", { scaleX: self.progress }),
      },
    });
    $$<HTMLElement>(".ks-card", root).forEach((card, i) => {
      const img = $("img", card);
      if (img) {
        gsap.fromTo(img, { xPercent: -8 }, {
          xPercent: 8, ease: "none",
          scrollTrigger: { trigger: card, containerAnimation: horizontal, start: "left right", end: "right left", scrub: true },
        });
      }
      if (i > 1) {
        gsap.from(card, {
          y: 140, rotate: 6, opacity: 0.2, ease: "none",
          scrollTrigger: { trigger: card, containerAnimation: horizontal, start: "left 115%", end: "left 65%", scrub: true },
        });
      }
    });
    gsap.from($$(".ks-card", root).slice(0, 2), {
      y: 120, opacity: 0, stagger: 0.12, duration: 1.4, scrollTrigger: { trigger: "#ks-work", start: "top 70%" },
    });

    gsap.from(".ks-vendor__card", { y: 80, opacity: 0, stagger: 0.12, duration: 1.3, scrollTrigger: { trigger: ".ks-vendor__grid", start: "top 85%" } });
    gsap.from(".ks-index__row", { yPercent: 60, opacity: 0, stagger: 0.08, duration: 1.2, scrollTrigger: { trigger: "#ks-index-list", start: "top 85%" } });
    gsap.from(".ks-service", { y: 100, opacity: 0, stagger: 0.12, duration: 1.4, scrollTrigger: { trigger: ".ks-services__grid", start: "top 85%" } });
    gsap.from("#ks-footer-cta", {
      scale: 0, rotate: -45, duration: 1.6, ease: "elastic.out(1, 0.6)",
      scrollTrigger: { trigger: "#ks-footer-cta", start: "top 92%" },
    });
    gsap.from("#ks-footer-giant span", {
      yPercent: 110, ease: "none", stagger: 0.05,
      scrollTrigger: { trigger: "#ks-footer-giant", start: "top bottom", end: "bottom bottom", scrub: 1 },
    });
  }, root);

  /* ---------- Preloader → hero intro ---------- */
  const preloader = $("#ks-preloader", root);
  const finish = () => {
    root.classList.remove("is-loading");
    lenis?.start();
    ScrollTrigger.refresh();
  };

  let introTl: gsap.core.Timeline | null = null;
  if (reduceMotion || !preloader) {
    preloader?.remove();
    field?.setIntro(1);
    finish();
  } else {
    const heroLines = $$(".ks-hero__title .line__inner", root);
    const fades = $$("[data-hero-fade]", root);
    const header = $(".ks-header", root);
    const words = $$(".ks-preloader__words span", root);
    const countEl = $("#ks-preloader-count", root)!;
    const count = { v: 0 };

    gsap.set(heroLines, { yPercent: 115, rotate: 4 });
    gsap.set(fades, { y: 30, opacity: 0 });
    gsap.set(header, { yPercent: -100, opacity: 0 });
    gsap.set(words, { yPercent: 110 });

    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    introTl = tl;
    words.forEach((w, i) => {
      tl.to(w, { yPercent: 0, duration: 0.6 }, i * 0.5);
      if (i < words.length - 1) tl.to(w, { yPercent: -110, duration: 0.6, ease: "expo.in" }, i * 0.5 + 0.28);
    });
    const total = words.length * 0.5;
    tl.to(count, { v: 100, duration: total, ease: "power2.inOut", onUpdate: () => { countEl.textContent = String(Math.round(count.v)); } }, 0);
    tl.to("#ks-preloader-bar", { scaleX: 1, duration: total, ease: "power2.inOut" }, 0);
    tl.to(preloader, { clipPath: "inset(0 0 100% 0)", duration: 1.2, ease: "expo.inOut" }, "+=0.25");
    tl.add(finish, "-=0.6");
    tl.to(introState, { v: 1, duration: 2.4, ease: "power2.out", onUpdate: () => field?.setIntro(introState.v) }, "-=0.7");
    tl.from("#ks-hero-gl", { scale: 1.35, duration: 2.4 }, "<");
    tl.to(heroLines, { yPercent: 0, rotate: 0, duration: 1.6, stagger: 0.12 }, "<0.15");
    tl.to(fades, { y: 0, opacity: 1, duration: 1.2, stagger: 0.1 }, "<0.5");
    tl.to(header, { yPercent: 0, opacity: 1, duration: 1.2 }, "<");
    tl.add(() => preloader.remove());
  }

  const onLoad = () => ScrollTrigger.refresh();
  window.addEventListener("load", onLoad);
  cleanups.push(() => window.removeEventListener("load", onLoad));

  return () => {
    introTl?.kill();
    ctx.revert();
    ScrollTrigger.getAll().forEach((st) => st.kill());
    gsap.ticker.remove(lenisRaf);
    gsap.ticker.remove(decay);
    lenis?.destroy();
    cleanups.forEach((fn) => fn());
  };
}
