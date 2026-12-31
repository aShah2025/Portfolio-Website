// Instant answers for the assistant: no model and no download, just the site's own facts matched to the
// question. Everything it can say comes from content.ts, so it can't make anything up.
import type { Project } from "./content";

export type Facts = {
  projects: Project[];
  awards: { year: string; title: string; note: string; kind: string }[];
  built: Record<string, [string, string][]>;
  about: { bio: string; languages: string; tools: string; life: string[]; contact: string };
};

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const named = (items: Project[]) => list(items.map((p) => p.name));
// The first `n` whole sentences. A full stop only ends one when a capital follows, so "Next.js" survives.
const sentences = (text: string, n: number) => text.split(/(?<=[.!?])\s+(?=[A-Z])/).slice(0, n).join(" ");
// Descriptions are written in the first person; the assistant talks about him.
const third = (text: string) => text
  .replace(/\bRishith Chennupati and I\b/g, "Rishith Chennupati and Aaditya")
  .replace(/\bWe\b/g, "They").replace(/\bwe\b/g, "they").replace(/\bourselves\b/g, "themselves")
  .replace(/\bI\b/g, "he").replace(/\bmy own\b/g, "his own").replace(/\bmy\b/g, "his").replace(/\bMy\b/g, "His")
  .replace(/(^|[.!?]\s+)he\b/g, "$1He");

/** True when two words are the same or one small typo apart. */
function close(a: string, b: string) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

export function findProject(question: string, projects: Project[]) {
  const words = question.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const joined = words.map((w, i) => w + (words[i + 1] ?? "")); // "culture risk", "clear path"
  return projects.find((p) => {
    const name = p.name.toLowerCase();
    // "Sum" is also an ordinary word, so it only counts when written as the name.
    if (name.length < 4) return new RegExp(`\\b${p.name}\\b`).test(question) || new RegExp(`\\b${name}( app)?\\??$|\\babout ${name}\\b`).test(question.toLowerCase().trim());
    return words.some((w) => close(w, name)) || joined.includes(name);
  });
}

/** An answer, or null when nothing on the site covers the question. */
export function answer(question: string, { projects, awards, built, about }: Facts, last?: Project): { text: string; project?: Project } | null {
  const q = question.toLowerCase();
  const has = (...patterns: string[]) => patterns.some((p) => new RegExp(`\\b(?:${p})`).test(q));
  const life = (start: string) => about.life.find((l) => l.startsWith(start))?.replace(/^[^:]+:\s*/, "") ?? "";
  const about1 = (text: string) => `Aaditya ${text.replace(/^(does|has|working|five)/, (w) => ({ working: "is working", five: "has trained for five" } as Record<string, string>)[w] ?? w)}`;

  // "it" and "that one" mean the project we were just talking about.
  const p = findProject(question, projects) ?? (has("it\\b", "that (one|app|project)", "this (one|app|project)") ? last : undefined);
  if (p) {
    const link = (label: string) => p.links?.find(([l]) => l === label)?.[1];
    if (has("link", "url", "try", "demo", "live", "download", "where can", "see it", "code", "source", "repo", "github", "devpost", "app store")) {
      const links = p.links?.map(([l, href]) => `${l}: ${href}`).join("\n");
      return { project: p, text: links ? `${link("Live") ? `You can try ${p.name} now.` : link("Demo video") ? `You can watch ${p.name} work in its demo video.` : `${p.name} has no public demo right now, but here's where to look.`}\n${links}` : `${p.name} has no public links yet.` };
    }
    if (has("built with", "made with", "stack", "tech", "language", "framework", "how (was|is|did|does)", "work", "made of", "tools?\\b", "database", "backend")) {
      return { project: p, text: `${p.name} is made of:\n${(built[p.id] ?? p.facts).map(([k, v]) => `${k}: ${v}`).join("\n")}` };
    }
    if (has("feature", "what can", "do\\b", "does")) return { project: p, text: `${p.short} ${p.name} has:\n${p.features.map((f) => `- ${f}`).join("\n")}` };
    if (has("who", "team", "alone", "partner", "with whom")) {
      return { project: p, text: p.description.includes("Rishith Chennupati") ? `Aaditya built ${p.name} with Rishith Chennupati (rishithc.com)${p.description.includes("a third teammate") ? " and a third teammate" : ""}.` : `Aaditya built ${p.name} himself.` };
    }
    return { project: p, text: `${p.name}: ${p.short} ${third(sentences(p.description, 2))}` };
  }

  if (has("email", "contact", "reach", "hire", "message", "get in touch", "talk to", "linkedin", "instagram", "phone")) return { text: about.contact };
  if (has("fly", "flight", "flies", "pilot", "plane", "cessna", "aviation", "airplane", "licen[cs]e")) return { text: about1(life("Flying")) };
  if (has("debate", "policy", "congress(ional)? debate", "speech")) return { text: about1(life("Debate")) };
  if (has("kung", "martial", "belt", "karate")) return { text: about1(life("Kung Fu")) };
  if (has("piano", "music", "chopin", "instrument", "nocturne")) return { text: about1(life("Piano")) };
  if (has("outside", "hobb", "fun\\b", "free time", "interests?\\b", "besides", "when he.s not")) return { text: "Outside of coding, Aaditya is working toward a private pilot licence, does Policy and Congressional debate, has trained in Kung Fu for five years, and plays classical piano." };
  if (has("award", "won\\b", "win", "recogni", "prize", "congressional", "achiev", "hackathon")) {
    return { text: `${awards.filter((a) => a.kind === "AWARD").map((a) => `${a.title}: ${a.note}.`).join("\n")}\nHe has also entered ${list(awards.filter((a) => a.kind === "HACKATHON").map((a) => a.title))}, and is competing again in 2026 with Canary.` };
  }
  if (has("which .*(first|start|best|favou?rite)", "(first|start|best|favou?rite|impressive|recommend)", "should i (look|see|try)")) {
    return { text: "Start with Islanded, which won second place at UrbanForge. It shows who gets cut off when a king tide floods the California coast, and you can try it now at islanded.vercel.app. For an iPhone app, look at Canary, which catches sleep and mood drift from a 30-second face scan and Apple Health data.", project: projects.find((x) => x.id === "islanded") };
  }
  if (has("ai\\b", "a\\.i", "artificial", "agent", "llm", "machine learning", "gemini")) {
    return { text: projects.filter((x) => /\bAI\b/.test(x.tag)).map((x) => `${x.name}: ${x.short}`).join("\n") };
  }
  if (has("ios", "iphone", "swift", "mobile", "phone app")) return { text: `Aaditya's iPhone apps are ${named(projects.filter((x) => /iOS/.test(x.tag)))}, all built in Swift and SwiftUI.` };
  if (has("this (web)?site", "this page", "portfolio")) return { text: "Aaditya built this site with Claude Code, in TypeScript with Next.js and three.js. The Cessna 172 is a real 3D model, redrawn as ASCII while you scroll." };
  if (has("tools?\\b", "editor", "ide\\b", "xcode", "claude", "codex", "software")) return { text: `He uses ${about.tools}` };
  if (has("language", "skill", "program", "stack", "tech", "python", "java", "typescript", "c\\+\\+", "learning", "know\\b")) return { text: about.languages.replace(/^Builds/, "Aaditya builds").replace("Learning", "He's learning") };
  if (has("project", "built", "build", "made", "make", "apps?\\b", "work\\b", "website")) return { text: `Aaditya has built ${projects.length} projects:\n${projects.map((x) => `${x.name}: ${x.short}`).join("\n")}` };
  if (has("who", "about", "school", "old", "age\\b", "grade", "where", "live", "from\\b", "student", "study", "leland", "san jose", "aaditya", "class of", "graduat", "college")) return { text: sentences(about.bio, 2) };
  if (/^\s*(hi|hey|hello|yo|sup)\b/.test(q)) return { text: "Hi! Ask me about Aaditya's projects, how he builds them, or what he does outside of coding." };
  return null;
}

export const NO_ANSWER = "That isn't covered on this site. I can tell you about his projects, what they're built with, his recognition, or flying, debate, Kung Fu and piano.";
