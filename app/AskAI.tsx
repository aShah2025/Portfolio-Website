"use client";

import { useEffect, useRef, useState } from "react";
import { answer, NO_ANSWER } from "./answers";
import { ABOUT, awards, BUILT, projects, type Project } from "./content";

const FACTS = { projects, awards, built: BUILT, about: ABOUT };

// Everything the assistant knows, in one compact sheet. Small models stay accurate only when the answer
// is in front of them, so the sheet is the whole world and the prompt says so.
function factSheet() {
  const work = projects.map((p) => {
    const built = (BUILT[p.id] ?? []).map(([k, v]) => `${k}: ${v}`).join("; ");
    const links = (p.links ?? []).map(([k, v]) => `${k} ${v}`).join(", ");
    return `- ${p.name} (${p.tag}). ${p.description} ${built}${links ? `. Links: ${links}` : ""}`;
  }).join("\n");
  const wins = awards.map((a) => `- ${a.title} (${a.year.toLowerCase()}): ${a.note}`).join("\n");
  return `About: ${ABOUT.bio}\nLanguages: ${ABOUT.languages}\nTools: ${ABOUT.tools}\n\nProjects:\n${work}\n\nRecognition:\n${wins}\n\nOutside coding:\n${ABOUT.life.map((l) => `- ${l}`).join("\n")}\n\nContact: ${ABOUT.contact}`;
}

const SYSTEM = `You are the assistant on Aaditya's portfolio website. Answer visitors' questions about Aaditya using ONLY the facts below. Refer to him as Aaditya or "he". Keep answers to two or three short sentences of plain text, no markdown. If the facts don't contain the answer, say you don't know and suggest checking his GitHub. Never invent projects, awards, dates, schools, or contact details.\n\n${factSheet()}`;

const SUGGESTIONS = ["What has Aaditya built with AI?", "Which project should I look at first?", "What's he doing outside of coding?"];
const WEBLLM_MODEL = "Llama-3.2-1B-Instruct-q4f16_1-MLC";

type Msg = { role: "user" | "assistant"; content: string };
type Engine = { kind: "facts" | "builtin" | "webllm"; ask: (history: Msg[], onText: (t: string) => void) => Promise<void> };
type Status = "ready" | "loading" | "error";

// Chrome's built-in model (Gemini Nano, via the Prompt API). Typed loosely because it is still new.
type BuiltinSession = { promptStreaming(input: string): AsyncIterable<string> & ReadableStream<string>; destroy(): void };
type BuiltinApi = {
  availability(opts?: object): Promise<"unavailable" | "downloadable" | "downloading" | "available">;
  create(opts: object): Promise<BuiltinSession>;
};
const builtinApi = () => (globalThis as unknown as { LanguageModel?: BuiltinApi }).LanguageModel;
const LANG = { expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] };

async function hasWebGPU() {
  const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  try { return !!gpu && !!(await gpu.requestAdapter()); } catch { return false; }
}

// Links in an answer, shown without the https:// and safe to click.
const linked = (text: string) => text.split(/(https?:\/\/[^\s,]+)/).map((part, i) =>
  i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part.replace(/^https?:\/\/(www\.)?/, "")}</a> : part);

const turn = (history: Msg[]) => history.slice(-6); // the fact sheet needs most of the 4k context

export default function AskAI() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("ready");
  const [progress, setProgress] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  // Answers come from the site's own facts straight away; a language model can take over if there is one.
  const topic = useRef<Project | undefined>(undefined);
  const engine = useRef<Engine>({
    kind: "facts",
    ask: async (history, onText) => {
      const found = answer(history[history.length - 1].content, FACTS, topic.current);
      if (found?.project) topic.current = found.project;
      onText(found?.text ?? NO_ANSWER);
    },
  });
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const [kind, setKind] = useState<Engine["kind"]>("facts");
  const [canUpgrade, setCanUpgrade] = useState(false);
  const checked = useRef(false);

  // The first time the panel opens, use Chrome's built-in model if it's already on this device. Otherwise
  // offer the bigger one, but never start a download nobody asked for.
  const prepare = async () => {
    checked.current = true;
    const api = builtinApi();
    if (api && (await api.availability(LANG).catch(() => "unavailable" as const)) === "available") {
      try {
        const session = await api.create({ ...LANG, initialPrompts: [{ role: "system", content: SYSTEM }] });
        engine.current = {
          kind: "builtin",
          // The session keeps its own history, so only the newest question is sent.
          ask: async (history, onText) => { let text = ""; for await (const chunk of session.promptStreaming(history[history.length - 1].content)) { text += chunk; onText(text); } },
        };
        setKind("builtin");
        return;
      } catch { /* keep the instant answers */ }
    }
    setCanUpgrade(await hasWebGPU());
  };

  const loadWebLLM = async () => {
    setStatus("loading"); setProgress("Starting…");
    try {
      const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
      const mlc = await CreateMLCEngine(WEBLLM_MODEL, { initProgressCallback: (r) => setProgress(r.progress < 1 ? `Downloading model… ${Math.round(r.progress * 100)}%` : "Loading model onto your GPU…") });
      engine.current = {
        kind: "webllm",
        ask: async (history, onText) => {
          const stream = await mlc.chat.completions.create({ messages: [{ role: "system", content: SYSTEM }, ...turn(history)], stream: true, temperature: 0.2, max_tokens: 220 });
          let text = "";
          for await (const chunk of stream) { text += chunk.choices[0]?.delta?.content ?? ""; onText(text); }
        },
      };
      setKind("webllm"); setStatus("ready"); setProgress(""); setCanUpgrade(false);
    } catch (error) {
      console.error("Local model failed to load", error);
      setStatus("error"); setProgress("");
    }
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy || status === "loading") return;
    const history: Msg[] = [...messages, { role: "user", content: q }];
    setMessages([...history, { role: "assistant", content: "" }]); setDraft(""); setBusy(true);
    const show = (t: string) => setMessages([...history, { role: "assistant", content: t.replace(/\*\*/g, "") }]);
    try { await engine.current.ask(history, show); }
    catch (error) { console.error(error); show("Sorry, something went wrong running the model. Try again?"); }
    finally { setBusy(false); input.current?.focus(); }
  };

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages]);
  useEffect(() => { if (open && status === "ready") input.current?.focus(); }, [open, status]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); toggleRef.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button ref={toggleRef} type="button" className="ask-toggle" aria-expanded={open} aria-controls="ask-panel" onClick={() => { if (!open && !checked.current) prepare(); setOpen(!open); }}>
        {open ? "Close" : <><span aria-hidden="true">✦</span> Ask about me</>}
      </button>
      {open && (
        <section id="ask-panel" className="ask" role="dialog" aria-label="Ask about Aaditya">
          <div className="ask-head">
            <b>Ask about Aaditya</b>
            <small>Answers come from this site. Nothing you type leaves your browser.</small>
          </div>
          <div className="ask-log" ref={log} aria-live="polite">
            {messages.length === 0 && status === "ready" && (
              <div className="ask-suggest">
                {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => send(s)}>{s}</button>)}
              </div>
            )}
            {messages.map((m, i) => <p key={i} className={`ask-msg ${m.role}`}>{m.content ? linked(m.content) : <span className="ask-dots" aria-label="Thinking">···</span>}</p>)}
            {status === "loading" && <p className="ask-note">{progress}<br /><small>Keep this tab open. The first load takes a minute or two.</small></p>}
            {status === "error" && <div className="ask-note"><p>The model couldn&apos;t start, possibly because of low GPU memory. You can still ask questions and get the site&apos;s own answers.</p><button type="button" className="btn btn-quiet" onClick={loadWebLLM}>Try again</button></div>}
          </div>
          <form className="ask-form" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
            <input ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={status === "loading" ? "Waiting for the model" : "Ask a question"} disabled={status === "loading"} aria-label="Your question" maxLength={300} />
            <button type="submit" className="btn" disabled={status === "loading" || busy || !draft.trim()}>Ask</button>
          </form>
          {status !== "loading" && (
            <p className="ask-foot">
              {kind !== "facts" ? `${kind === "builtin" ? "Chrome's built-in model" : "Llama 3.2 1B, running on your GPU"}. Small models can be wrong.`
                : canUpgrade ? <button type="button" onClick={loadWebLLM}>Chat with a full AI model instead (0.9 GB download)</button> : "Ask about projects, skills, recognition or hobbies."}
            </p>
          )}
        </section>
      )}
    </>
  );
}
