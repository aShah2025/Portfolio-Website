"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Sound } from "./Sound";
import { Icon } from "./Icons";
import { awards, BUILT, featured, PEOPLE, projects } from "./content";

const AsciiPlane = dynamic(() => import("./AsciiPlane"), { ssr: false });
const InlineScene = dynamic(() => import("./InlineScene"), { ssr: false });
const AskAI = dynamic(() => import("./AskAI"), { ssr: false });
const ScrollFX = dynamic(() => import("./ScrollFX"), { ssr: false });


// What I actually build with, then what I'm still learning (shown dashed).
const LANGUAGES: [string, string?][] = [["Swift"], ["Python"], ["JavaScript"], ["Java", "learning"], ["C++", "learning"]];

// Opens under a language or tool chip: what it is, how it works, how to start, and where I use it.
type Info = { lead: string; how: string; use: string; mine: string };
const INFO: Record<string, Info> = {
  Swift: { lead: "Apple's language for iPhone, iPad and Mac apps.", how: "Swift compiles through LLVM straight to machine code, so it's fast. It's strictly typed, and optionals force you to handle missing values, which removes a whole class of crashes. Memory is managed with automatic reference counting. SwiftUI describes screens as views that redraw when their data changes.", use: "struct Hello: View {\n  var body: some View {\n    Text(\"hi\")\n  }\n}\n// Xcode → New Project → App → ⌘R", mine: "Sum, Kura, Canary and Refill." },
  Python: { lead: "A readable general-purpose language for scripts, servers and AI.", how: "CPython compiles your code to bytecode and runs it on an interpreter, so there's no build step. Types are checked at runtime. Most of its power is the package ecosystem from pip.", use: "python3 -m venv .venv\nsource .venv/bin/activate\npip install fastapi uvicorn\npython3 app.py", mine: "Wayfinder's backend: FastAPI, Valhalla routing and Gemini." },
  Java: { lead: "A typed, object-oriented language that runs anywhere there's a JVM.", how: "javac compiles source to bytecode. The Java Virtual Machine runs it and JIT-compiles hot code to machine code. Everything lives in classes, and a garbage collector cleans up memory.", use: "// Main.java\npublic class Main {\n  public static void main(String[] a) {\n    System.out.println(\"hi\");\n  }\n}\n\njavac Main.java && java Main", mine: "Learning it now with practice programs: classes, objects and the basics." },
  JavaScript: { lead: "The language of the web, in the browser and on servers.", how: "Engines like V8 JIT-compile it as it runs. It's single-threaded with an event loop, so slow work (network, timers) is handled with promises and async/await instead of blocking. Node.js runs the same language on servers.", use: "// in a page\n<script src=\"app.js\"></script>\n\n// or on a server\nnode app.js", mine: "CultureRisk, Wayfinder's map, ClearPath and this site (the last two in TypeScript, which is JavaScript with types)." },
  "C++": { lead: "A fast, low-level language used for games, engines and systems.", how: "It compiles ahead of time to machine code with no garbage collector, so you control memory directly. Templates generate code at compile time.", use: "// main.cpp\n#include <iostream>\nint main() { std::cout << \"hi\\n\"; }\n\nclang++ -std=c++20 main.cpp -o main && ./main", mine: "Learning it now, with practice problems so far." },
  Xcode: { lead: "Apple's IDE for building and shipping Apple apps.", how: "It compiles Swift, runs apps in the iOS Simulator or on a real phone, shows live SwiftUI previews, debugs with breakpoints, profiles with Instruments, and signs and uploads builds to the App Store.", use: "⌘R    run in the simulator\n⌘U    run tests\n⌘⇧K   clean build\n⌥⌘↩   show the preview canvas", mine: "Every iOS app I've built." },
  "VS Code": { lead: "A lightweight editor that becomes an IDE through extensions.", how: "It's built on Electron. Language servers give it autocomplete and errors for almost any language, and it has a built-in terminal, git and debugger.", use: "code .   open this folder\n⌘P       jump to a file\n⌘⇧P      command palette\n⌃`       terminal", mine: "Web projects like CultureRisk, ClearPath and this site." },
  PyCharm: { lead: "JetBrains' IDE made just for Python.", how: "It indexes the whole project, so autocomplete, refactoring and find-usages understand your code. It manages virtual environments and has a visual debugger and test runner.", use: "open a folder, set the interpreter to .venv\n⌃R   run\n⌃D   debug\n⇧⇧   search everything", mine: "Python work like Wayfinder's backend." },
  "Claude Code": { lead: "Anthropic's AI coding agent that works in the terminal.", how: "You describe a task in plain English. It reads the repo, plans, edits files, and runs commands like tests and builds, asking before anything risky. It works on the real project, not a copy.", use: "npm install -g @anthropic-ai/claude-code\ncd my-project\nclaude\n> add a dark mode toggle", mine: "This site." },
  Codex: { lead: "OpenAI's coding agent, in the terminal and the cloud.", how: "It reads your repo, makes changes in a sandbox, runs commands, and shows you the diff to accept. The cloud version can work on several tasks in parallel.", use: "npm install -g @openai/codex\ncd my-project\ncodex\n> fix the failing test", mine: "A second opinion on tricky bugs." },
};
const TOOLS = ["Xcode", "VS Code", "PyCharm", "Claude Code", "Codex"];

const bar = (done: number, of: number) => `[${"#".repeat(done)}${"-".repeat(of - done)}]`;

const localTime = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" });

function LocalTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(localTime.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="local-time">{time}</span>;
}

const NAV: [string, string][] = [["Work", "#work"], ["Skills", "#skills"], ["Life", "#life"], ["Recognition", "#recognition"], ["Contact", "#contact"]];

function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const menu = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const targets = NAV.map(([, href]) => document.querySelector(href));
    const onScroll = () => {
      setScrolled(window.scrollY > 32);
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const current = targets.findLast((el) => el && el.getBoundingClientRect().top <= window.innerHeight * .34);
      setActive(atEnd ? "#contact" : current ? `#${current.id}` : "");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menu.current?.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        menu.current.focus();
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <header className={`nav${scrolled ? " scrolled" : ""}${open ? " expanded" : ""}`}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className="nav-inner">
        <a className="brand" href="#top" aria-label="Aaditya, back to top" onClick={() => setOpen(false)}>a<span>.</span></a>
        <button ref={menu} type="button" className="menu" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"} <span aria-hidden="true"/>
        </button>
        <nav id="nav-links" aria-label="Sections">
          {NAV.map(([label, href]) => <a key={href} href={href} aria-current={active === href ? "location" : undefined} onClick={() => setOpen(false)}>{label}</a>)}
        </nav>
        <Sound compact />
      </div>
    </header>
  );
}

type Item = { id: string; name: string; meta: string; summary?: string; body: React.ReactNode };

// Turns each name in PEOPLE into a link to that person's site.
function withPeople(text: string) {
  const names = Object.keys(PEOPLE);
  return text.split(new RegExp(`(${names.join("|")})`)).map((part, i) =>
    PEOPLE[part] ? <a key={i} href={PEOPLE[part]} target="_blank" rel="noopener noreferrer">{part}</a> : part);
}

export default function Home() {
  const [openProject, setOpenProject] = useState<string | null>(null);
  const stunt = useRef(0);
  const focus = useRef<string | null>(null); // the open row, whose scene the plane canvas shows

  const work: Item[] = featured.map((id) => projects.find((p) => p.id === id)!).concat(projects.filter((p) => !featured.includes(p.id))).map((p) => ({
    id: p.id, name: p.name, meta: p.tag, summary: p.short,
    body: (
      <>
        <p className="stat">{p.stat.toLowerCase()}</p>
        <p>{withPeople(p.description)}</p>
        <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
        <dl>{p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {BUILT[p.id] && (
          <details className="made">
            <summary>Technical details</summary>
            <dl className="spec">{BUILT[p.id].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </details>
        )}
        {p.links && <p className="out">{p.links.map(([label, href]) => <a key={href} href={href} target="_blank" rel="noopener noreferrer">{label}</a>)}</p>}
      </>
    ),
  }));

  const life: Item[] = [
    {
      id: "flying", name: "Flying", meta: "Cessna 172",
      body: (
        <>
          <p className="lead">I want to earn my private pilot license.</p>
          <p>I practice in flight simulators for now. My goal is to fly the Cessna 172 you saw when you landed here.</p>
          <pre className="track">{`${bar(1, 10)} ground school\n${bar(0, 10)} first solo\n${bar(0, 10)} checkride`}</pre>
        </>
      ),
    },
    {
      id: "debate", name: "Debate", meta: "Policy / Congress",
      body: (
        <>
          <p className="lead">I compete in two kinds of debate.</p>
          <p><b>Policy</b> is two people on one resolution for a whole season: heavy research, tight evidence, fast delivery, and defending a side before flipping to attack it.</p>
          <p><b>Congress</b> is a mock legislature: speeches for and against real bills, questions from the floor, and persuading a room that doesn&apos;t have to agree with you.</p>
          <p>It&apos;s where I learned to explain a messy problem clearly, which is most of what building a useful app comes down to.</p>
        </>
      ),
    },
    {
      id: "kungfu", name: "Kung Fu", meta: "5 years",
      body: (
        <>
          <p className="lead">Red-black belt. I’m testing for my black belt in 2027.</p>
          <pre className="track">{`${bar(9, 10)} red-black belt\n${bar(0, 10)} black belt test in 2027`}</pre>
          <p>Five years of showing up, repeating the basics, and testing for the next belt.</p>
        </>
      ),
    },
    {
      id: "piano", name: "Piano", meta: "6 years / Classical",
      body: (
        <>
          <p className="lead">I’ve played classical piano for six years. I’m working on Level 9 repertoire.</p>
          <Sound />
        </>
      ),
    },
  ];

  // A link to a project or life row (#kura, from the recognition list or a shared URL) opens it.
  useEffect(() => {
    const ids = new Set([...projects.map((p) => p.id), "flying", "debate", "kungfu", "piano"]);
    const open = (id: string, smooth: boolean) => {
      setOpenProject(id);
      focus.current = id === "flying" ? null : id;
      // scroll once the row has expanded, so the browser isn't aiming at the old layout
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: smooth ? "auto" : "instant" }), 30);
    };
    const idOf = (hash: string) => { const id = decodeURIComponent(hash.slice(1)); return ids.has(id) ? id : null; };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href^='#']");
      const id = a && idOf(a.getAttribute("href")!);
      if (!id) return;
      e.preventDefault();
      history.pushState(null, "", `#${id}`);
      open(id, true);
    };
    const onPop = () => { const id = idOf(location.hash); if (id) open(id, false); };
    onPop();
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    return () => { document.removeEventListener("click", onClick); window.removeEventListener("popstate", onPop); };
  }, []);

  const toggle = (id: string) => {
    const opening = openProject !== id;
    setOpenProject(opening ? id : null);
    focus.current = opening && id !== "flying" ? id : null;
    if (opening && id === "flying") stunt.current += 1;
    if (opening) requestAnimationFrame(() => {
      const row = document.getElementById(id.replaceAll(" ", "-"));
      const top = row?.getBoundingClientRect().top ?? 0;
      if (top < 78 || top > window.innerHeight * 0.47) row?.scrollIntoView({ block: "start" });
    });
  };

  // a row of chips; clicking one opens its notes underneath
  const chips = (names: string[], notes: Record<string, string | undefined> = {}) => {
    const open = names.find((n) => openProject === `chip-${n}`);
    const info = open ? INFO[open] : undefined;
    return (
      <>
        <ul className="langs">
          {names.map((n) => (
            <li key={n} id={`chip-${n.replaceAll(" ", "-")}`} className={notes[n] ? "learning" : ""}>
              <button type="button" aria-expanded={open === n} className={open === n ? "on" : ""} onClick={() => toggle(`chip-${n}`)}>
                {n}{notes[n] && <small> {notes[n]}</small>}
              </button>
            </li>
          ))}
        </ul>
        {open && info && (
          <div className="chip-body">
            <p className="lead">{info.lead}</p>
            <p className="made-h">How it works</p>
            <p>{info.how}</p>
            <InlineScene id={`chip-${open}`} />
            <p className="made-h">Getting started</p>
            <pre className="code">{info.use}</pre>
            <p className="made-h">Where I use it</p>
            <p>{info.mine}</p>
          </div>
        )}
      </>
    );
  };

  const list = (items: Item[]) => (
    <ul className="project-list">
      {items.map((it) => {
        const isOpen = openProject === it.id;
        return (
          <li key={it.id} id={it.id} className={isOpen ? "open" : ""}>
            <button type="button" aria-expanded={isOpen} aria-controls={`${it.id}-body`} onClick={() => toggle(it.id)}>
              <Icon name={it.id} size={24} />
              <span className="row-title">
                <span className="name">{it.name}</span>
                {it.summary && <span className="summary">{it.summary}</span>}
              </span>
              <span className="meta">{it.meta}</span>
              <span className="plus" aria-hidden="true" />
            </button>
            <div className="body" id={`${it.id}-body`} hidden={!isOpen}>
              {isOpen && <InlineScene id={it.id} />}
              {it.body}
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
    <a className="skip" href="#work">Skip to work</a>
    <Nav />
    <main>
      <div className="landscape" aria-hidden="true" />
      <div className="flight" aria-hidden="true">
        <div className="still-plane" />
        <AsciiPlane stunt={stunt} focus={focus} />
      </div>

      {/* The section is taller than the screen so the stage stays pinned while the plane flies its turn. */}
      <section className="intro" id="top" aria-labelledby="h-name">
        <div className="stage">
          <div className="intro-copy">
            <p className="intro-lead">I build iPhone apps, AI tools, websites, and whatever I want to learn next.</p>
            <div className="actions">
              <a className="btn" href="#work">View work</a>
              <a className="github" href="https://github.com/aShah2025" target="_blank" rel="me noopener noreferrer"><Icon name="github" size={19} />GitHub</a>
            </div>
          </div>
          <div className="intro-foot">
            <span className="eyebrow">Student developer</span>
            <span className="location"><Icon name="location" size={16} />San Jose, CA <LocalTime /></span>
            <dl className="readout" aria-hidden="true">
              <div><dt>C172</dt><dd>Steep turn</dd></div>
              <div><dt>HDG</dt><dd data-hdg>270°</dd></div>
              <div><dt>Bank</dt><dd data-bank>0°</dd></div>
            </dl>
            <a className="scroll" href="#index">Scroll to fly<span aria-hidden="true" /></a>
          </div>
          <h1 id="h-name">Aaditya</h1>
        </div>
      </section>

      <div className="index" id="index">
        <section id="work" aria-labelledby="h-work">
          <h2 id="h-work">Selected <em>work</em></h2>
          {list(work)}
        </section>

        <section id="skills" aria-labelledby="h-lang">
          <h2 id="h-lang">Languages</h2>
          {chips(LANGUAGES.map(([n]) => n), Object.fromEntries(LANGUAGES))}
        </section>

        <section id="tools" aria-labelledby="h-tools">
          <h2 id="h-tools">Tools</h2>
          {chips(TOOLS)}
        </section>

        <section id="life" aria-labelledby="h-life">
          <h2 id="h-life">Off the <em>keyboard</em></h2>
          <p className="section-note">I’m a student at Leland High in San Jose, Class of 2030. Here’s what I do outside of coding.</p>
          {list(life)}
        </section>

        <section id="recognition" aria-labelledby="h-rec">
          <h2 id="h-rec">Recognition</h2>
          <ul className="awards">
            {awards.map((a) => (
              <li key={a.title}>
                <span className="yr">{a.year.toLowerCase()}</span>
                <span>
                  {a.href
                    ? <a className="award-link" href={a.href} {...(a.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}><b>{a.title}</b></a>
                    : <b>{a.title}</b>}
                  <span className="note">{a.note}</span>
                </span>
                <span className="kind">{a.kind.toLowerCase()}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>

    <footer className="foot" id="contact">
      <div className="foot-inner">
        <p className="eyebrow">Contact</p>
        <h2>Let’s <em>connect.</em></h2>
        <nav aria-label="Elsewhere" className="foot-links">
          <a href="https://github.com/aShah2025" target="_blank" rel="me noopener noreferrer"><Icon name="github" size={20} />GitHub</a>
          <a href="https://devpost.com/livable-stilted-0a" target="_blank" rel="me noopener noreferrer">Devpost</a>
        </nav>
        <div className="foot-base"><span>© 2026 Aaditya</span><a href="#top">Back to top</a></div>
      </div>
    </footer>
    <AskAI />
    <ScrollFX />
    </>
  );
}
