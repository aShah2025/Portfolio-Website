"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { flight } from "./flight";

// Wraps each letter of a heading in spans so it can roll up into place, keeping the heading's
// accessible name whole.
function split(el: HTMLElement) {
  if (el.dataset.split === "done") return;
  el.setAttribute("aria-label", (el.textContent ?? "").replace(/\s+/g, " ").trim());
  let i = 0;
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType !== Node.TEXT_NODE) { walk(child); continue; }
      const out = document.createDocumentFragment();
      for (const word of (child.textContent ?? "").split(/(\s+)/)) {
        if (!word) continue;
        if (/^\s+$/.test(word)) { out.append(" "); continue; }
        const w = document.createElement("span");
        w.className = "w"; w.setAttribute("aria-hidden", "true");
        for (const ch of word) {
          const c = document.createElement("span");
          c.className = "c"; c.textContent = ch; c.style.setProperty("--i", String(i++));
          w.append(c);
        }
        out.append(w);
      }
      child.replaceWith(out);
    }
  };
  walk(el);
  el.dataset.split = "done";
}

export default function ScrollFX() {
  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Inertial scrolling: the wheel eases the page toward where you're going instead of jumping.
    const lenis = reduced ? null : new Lenis({ autoRaf: true, lerp: 0.09, wheelMultiplier: 0.95 });
    const onAnchor = (e: MouseEvent) => {
      // Runs on window, after the page's own handler, so rows it opens are left alone.
      if (!lenis || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href^='#']");
      const href = a?.getAttribute("href");
      if (!href) return;
      const target = href === "#top" ? 0 : document.querySelector<HTMLElement>(href);
      if (target === null) return;
      e.preventDefault();
      history.pushState(null, "", href);
      lenis.scrollTo(target, { offset: href === "#top" ? 0 : -90, duration: 1.4 });
    };
    window.addEventListener("click", onAnchor);

    // Scroll progress for CSS (--p, in viewport heights) and the cockpit readout.
    const hdg = document.querySelector<HTMLElement>("[data-hdg]");
    const bank = document.querySelector<HTMLElement>("[data-bank]");
    const intro = document.getElementById("top");
    let raf = 0;
    const update = () => {
      raf = 0;
      const H = window.innerHeight, y = Math.max(0, window.scrollY);
      root.style.setProperty("--p", Math.min(3, y / H).toFixed(4));
      const pin = intro ? Math.max(0, intro.offsetHeight - H) : 0;
      const f = flight(pin ? Math.min(1, y / pin) : 0);
      if (hdg) hdg.textContent = `${String(f.heading).padStart(3, "0")}°`;
      if (bank) bank.textContent = f.degrees ? `${f.degrees}° L` : "0°";
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    // Headings roll in letter by letter; rows rise in one after another.
    const observer = reduced ? null : new IntersectionObserver((entries) => {
      // Anything already scrolled past (a jump to a link or a deep link) shows at once too.
      for (const entry of entries) if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) { (entry.target as HTMLElement).dataset.in = ""; observer?.unobserve(entry.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.15 });
    if (observer) {
      root.classList.add("js-reveal");
      document.querySelectorAll<HTMLElement>(".index h2, .foot h2").forEach((h) => { split(h); h.dataset.split = "done"; observer.observe(h); });
      document.querySelectorAll<HTMLElement>(".project-list, .awards, .langs").forEach((list) => {
        [...list.children].forEach((item, n) => {
          (item as HTMLElement).dataset.rise = ""; (item as HTMLElement).style.setProperty("--d", `${Math.min(n, 7) * 70}ms`);
          observer.observe(item);
        });
      });
      document.querySelectorAll<HTMLElement>(".section-note, .foot-links").forEach((el) => { el.dataset.rise = ""; observer.observe(el); });
    }

    return () => {
      lenis?.destroy(); observer?.disconnect(); cancelAnimationFrame(raf);
      window.removeEventListener("click", onAnchor);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.classList.remove("js-reveal");
    };
  }, []);
  return null;
}
