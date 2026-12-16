"use client";

import { useEffect } from "react";
import Lenis from "lenis";

// Wraps each word of a heading in a mask and each letter in a span, so the letters can slide up
// into place. The heading keeps its full text as its accessible name.
function split(el: HTMLElement) {
  if ("split" in el.dataset) return;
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
  el.dataset.split = "";
}

/** Orange Panda style motion: inertial scrolling, letters that slide up, and rows that rise in. */
export default function ScrollFX() {
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The wheel eases the page along instead of stepping it.
    const lenis = new Lenis({ autoRaf: true, lerp: 0.1 });
    const onAnchor = (e: MouseEvent) => {
      // On window, so it runs after the page's own handler and leaves the rows it opens alone.
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = (e.target as Element).closest?.("a[href^='#']")?.getAttribute("href");
      if (!href) return;
      const target = href === "#top" || href === "#" ? 0 : document.querySelector<HTMLElement>(href);
      if (target === null) return;
      e.preventDefault();
      history.pushState(null, "", href);
      lenis.scrollTo(target, { offset: target === 0 ? 0 : -96, duration: 1.3 });
    };
    window.addEventListener("click", onAnchor);

    // Everything that animates in. Its state lives in data attributes, which React never rewrites,
    // so opening or closing a row can't reset it.
    root.classList.add("js-motion");
    const items: HTMLElement[] = [];
    document.querySelectorAll<HTMLElement>(".index h2, .foot h2, .foot-mark").forEach((h) => { split(h); items.push(h); });
    document.querySelectorAll<HTMLElement>(".project-list, .langs, .awards").forEach((list) => {
      [...list.children].forEach((child, n) => {
        const el = child as HTMLElement;
        el.dataset.rise = ""; el.style.setProperty("--d", `${Math.min(n, 8) * 55}ms`);
        items.push(el);
      });
    });
    document.querySelectorAll<HTMLElement>(".section-note, .aside, .foot-top p, .foot-links").forEach((el) => { el.dataset.rise = ""; items.push(el); });

    // Checked against the screen on every scroll frame rather than with an observer, so a jump past
    // something (a link to a section) still shows it.
    let raf = 0;
    const reveal = () => {
      raf = 0;
      const line = window.innerHeight * 0.9;
      for (const el of items) if (!("in" in el.dataset) && el.getBoundingClientRect().top < line) el.dataset.in = "";
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(reveal); };
    reveal();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      lenis.destroy(); cancelAnimationFrame(raf);
      window.removeEventListener("click", onAnchor);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.classList.remove("js-motion");
    };
  }, []);
  return null;
}
