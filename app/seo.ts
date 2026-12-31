// Everything search engines and AI crawlers read about the site, built from content.ts so the
// structured data, sitemap and llms.txt never drift from what the page shows.
import { ABOUT, awards, BUILT, PEOPLE, projects } from "./content";

export const SITE_URL = "https://aadityashah.vercel.app";
export const SITE_UPDATED = "2026-12-31";
// <title> carries the search keywords; social cards keep the shorter brand line.
export const SITE_TITLE = "Aaditya | Student iOS & AI Developer, San Jose";
export const SOCIAL_TITLE = "Aaditya | Apps, AI & Experiments";
export const SITE_NAME = "Aaditya Portfolio";
export const SITE_DESCRIPTION =
  "Aaditya, a San Jose high-school student, builds iPhone apps, AI tools and websites: Islanded, Kura, Canary, Wayfinder, CultureRisk and ClearPath.";
export const OG_IMAGE = { url: "/og.jpg", width: 1200, height: 800, type: "image/jpeg", alt: "Aaditya's portfolio: apps, AI tools, and experiments" };
export const GITHUB = "https://github.com/aShah2025";
export const DEVPOST = "https://devpost.com/livable-stilted-0a";

export const KEYWORDS = [
  "Aaditya",
  "aShah2025",
  "student developer",
  "high school developer",
  "iOS developer",
  "SwiftUI",
  "AI tools",
  "web developer",
  "San Jose",
  "Leland High School",
  "Congressional App Challenge",
  "hackathon projects",
  "portfolio",
  ...projects.map((p) => p.name),
];

const id = (fragment: string) => `${SITE_URL}/#${fragment}`;

// Each project also has its own page, so it can rank and be cited on its own.
export const projectPath = (projectId: string) => `/work/${projectId}`;
export const projectUrl = (projectId: string) => `${SITE_URL}${projectPath(projectId)}`;
const kind = (p: (typeof projects)[number]) => (BUILT[p.id]?.find(([l]) => l === "Type")?.[1] ?? p.tag).split(",")[0];
export const projectTitle = (p: (typeof projects)[number]) => `${p.name}, ${kind(p)} | Aaditya`;
export function projectDescription(p: (typeof projects)[number]) {
  // Add whole sentences while they fit; cut the first one only if even it is too long.
  const sentences = p.description.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [p.description];
  let text = `${p.short} ${sentences[0].trim()}`;
  for (const s of sentences.slice(1)) {
    if (`${text} ${s.trim()}`.length > 160) {
      if (text.length < 120) text = `${text} ${s.trim()}`; // too short alone: take part of the next one
      break;
    }
    text = `${text} ${s.trim()}`;
  }
  return text.length <= 160 ? text : `${text.slice(0, 157).replace(/\s+\S*$/, "").replace(/[,;:]$/, "")}...`;
}
const link = (links: [string, string][] | undefined, label: string) => links?.find(([l]) => l === label)?.[1];
const built = (projectId: string, label: string) => BUILT[projectId]?.find(([l]) => l === label)?.[1];

const CATEGORY: Record<string, string> = {
  islanded: "TravelApplication",
  wayfinder: "TravelApplication",
  culturerisk: "BusinessApplication",
  sum: "FinanceApplication",
  kura: "HealthApplication",
  canary: "HealthApplication",
  clearpath: "UtilitiesApplication",
  refill: "EducationalApplication",
  adaptprep: "EducationalApplication",
  weave: "MultimediaApplication",
  venturetrace: "BusinessApplication",
};

const personId = (name: string) => id(name.toLowerCase().replace(/[^a-z]+/g, "-"));

export function app(p: (typeof projects)[number]) {
  const live = link(p.links, "Live");
  const devpost = link(p.links, "Devpost");
  const code = link(p.links, "Code");
  const collaborators = Object.keys(PEOPLE).filter((name) => p.description.includes(name));
  return {
    "@type": "SoftwareApplication",
    "@id": id(p.id),
    name: p.name,
    alternativeHeadline: p.short,
    description: p.description,
    url: live ?? projectUrl(p.id),
    mainEntityOfPage: projectUrl(p.id),
    operatingSystem: (built(p.id, "Platform") ?? "Web").replace(/\s*\d+\+$/, ""),
    applicationCategory: CATEGORY[p.id] ?? "UtilitiesApplication",
    applicationSubCategory: p.tag,
    featureList: p.features,
    keywords: [p.tag, ...(BUILT[p.id] ?? []).filter(([l]) => /Language|Framework|UI|AI|Platform/.test(l)).map(([, v]) => v)].join(", "),
    isAccessibleForFree: true,
    creator: { "@id": id("aaditya") },
    author: [{ "@id": id("aaditya") }, ...collaborators.map((name) => ({ "@id": personId(name) }))],
    sameAs: [devpost, code].filter(Boolean),
  };
}

function sourceCode(p: (typeof projects)[number]) {
  const code = link(p.links, "Code");
  if (!code) return [];
  const language = built(p.id, "Language") ?? built(p.id, "Languages") ?? built(p.id, "App");
  return [
    {
      "@type": "SoftwareSourceCode",
      "@id": id(`${p.id}-code`),
      name: `${p.name} source code`,
      codeRepository: code,
      ...(language ? { programmingLanguage: language } : {}),
      targetProduct: { "@id": id(p.id) },
      author: { "@id": id("aaditya") },
    },
  ];
}

export function structuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": id("profile-page"),
        url: SITE_URL,
        name: SITE_TITLE,
        description: SITE_DESCRIPTION,
        dateCreated: "2026-08-21",
        dateModified: SITE_UPDATED,
        inLanguage: "en-US",
        isPartOf: { "@id": id("website") },
        mainEntity: { "@id": id("aaditya") },
        about: { "@id": id("aaditya") },
        primaryImageOfPage: { "@id": id("og-image") },
        hasPart: [{ "@id": id("projects") }, ...projects.map((p) => ({ "@id": id(p.id) }))],
      },
      {
        "@type": "ImageObject",
        "@id": id("og-image"),
        url: `${SITE_URL}/og.jpg`,
        contentUrl: `${SITE_URL}/og.jpg`,
        width: 1200,
        height: 800,
        caption: "Aaditya's portfolio: apps, AI tools, and experiments",
      },
      {
        "@type": "Person",
        "@id": id("aaditya"),
        name: "Aaditya",
        alternateName: "aShah2025",
        url: SITE_URL,
        mainEntityOfPage: { "@id": id("profile-page") },
        jobTitle: "Student developer",
        description: ABOUT.bio,
        affiliation: {
          "@type": "HighSchool",
          name: "Leland High School",
          address: { "@type": "PostalAddress", addressLocality: "San Jose", addressRegion: "CA", addressCountry: "US" },
        },
        homeLocation: {
          "@type": "Place",
          address: { "@type": "PostalAddress", addressLocality: "San Jose", addressRegion: "CA", addressCountry: "US" },
        },
        knowsLanguage: "en",
        knowsAbout: [
          "iOS app development",
          "Swift",
          "SwiftUI",
          "SwiftData",
          "Python",
          "JavaScript",
          "TypeScript",
          "Next.js",
          "AI agents",
          "Large language models",
          "Route planning",
          "Product design",
          "Web design",
          "3D printing",
          "Aviation",
          "Classical piano",
          "Policy debate",
          "Congressional debate",
          "Extemporaneous speaking",
          "Kung Fu",
        ],
        award: awards.filter((a) => a.kind === "AWARD").map((a) => `${a.title}: ${a.note}`),
        sameAs: [GITHUB, DEVPOST],
      },
      ...Object.entries(PEOPLE).map(([name, url]) => ({
        "@type": "Person",
        "@id": personId(name),
        name,
        url,
        sameAs: [url],
      })),
      {
        "@type": "WebSite",
        "@id": id("website"),
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: ["Aaditya", "aadityashah.vercel.app"],
        description: SITE_DESCRIPTION,
        inLanguage: "en-US",
        author: { "@id": id("aaditya") },
        publisher: { "@id": id("aaditya") },
        copyrightHolder: { "@id": id("aaditya") },
      },
      {
        "@type": "ItemList",
        "@id": id("projects"),
        name: "Projects by Aaditya",
        url: id("work"),
        numberOfItems: projects.length,
        itemListElement: projects.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: projectUrl(p.id),
          item: { "@id": id(p.id) },
        })),
      },
      ...projects.map(app),
      ...projects.flatMap(sourceCode),
    ],
  };
}

// Plain-text summary for AI assistants and answer engines (https://llmstxt.org).
export function llmsText() {
  const lines = [
    "# Aaditya",
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    ABOUT.bio,
    "",
    `- Site: ${SITE_URL}`,
    `- GitHub: ${GITHUB}`,
    `- Devpost: ${DEVPOST}`,
    `- Last updated: ${SITE_UPDATED}`,
    "",
    // Short, self-contained answers to the questions people ask assistants about a developer.
    "## Quick answers",
    "",
    "**Who is Aaditya?**",
    `Aaditya (GitHub: aShah2025) is a student developer at Leland High School in San Jose, California, Class of 2030. He builds iPhone apps in SwiftUI, AI tools, and websites.`,
    "",
    "**What has Aaditya built?**",
    `${projects.length} projects: ${projects.map((p) => `${p.name} (${p.tag}): ${p.short.replace(/\.$/, "")}`).join("; ")}.`,
    "",
    "**Which of his apps run on iPhone?**",
    `${projects.filter((p) => /iOS/.test(p.tag)).map((p) => p.name).join(", ").replace(/, ([^,]+)$/, " and $1")}, all written in Swift and SwiftUI.`,
    "",
    "**Has he won anything?**",
    `${awards.filter((a) => a.kind === "AWARD").map((a) => `${a.title} (${a.year}): ${a.note}`).join(". ")}. He has also built projects at ${awards.filter((a) => a.kind === "HACKATHON").map((a) => a.title).join(", ").replace(/, ([^,]+)$/, " and $1")}.`,
    "",
    "**How do I contact him?**",
    ABOUT.contact,
    "",
    "## Projects",
    "",
  ];
  for (const p of projects) {
    lines.push(`### ${p.name} (${p.tag})`, "", `${p.short} ${p.description}`, "");
    for (const f of p.features) lines.push(`- ${f}`);
    lines.push("");
    for (const [k, v] of [...p.facts, ...(BUILT[p.id] ?? [])]) lines.push(`- ${k}: ${v}`);
    for (const [label, href] of p.links ?? []) lines.push(`- [${label}](${href})`);
    lines.push(`- [Project page](${projectUrl(p.id)})`, "");
  }
  lines.push("## Recognition", "");
  for (const a of awards) lines.push(`- ${a.year}: ${a.title}. ${a.note}`);
  lines.push("", "## Skills", "", `- Languages: ${ABOUT.languages}`, `- Tools: ${ABOUT.tools}`, "", "## Off the keyboard", "");
  for (const l of ABOUT.life) lines.push(`- ${l}`);
  lines.push("", "## Contact", "", ABOUT.contact, "");
  return lines.join("\n");
}

// Structured data for a project's own page: the page, its breadcrumb trail, and the app it describes.
export function projectStructuredData(p: (typeof projects)[number]) {
  const url = projectUrl(p.id);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: projectTitle(p),
        description: projectDescription(p),
        inLanguage: "en-US",
        dateModified: SITE_UPDATED,
        isPartOf: { "@id": id("website") },
        about: { "@id": id(p.id) },
        mainEntity: { "@id": id(p.id) },
        author: { "@id": id("aaditya") },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        primaryImageOfPage: { "@id": id("og-image") },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Aaditya", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Work", item: id("work") },
          { "@type": "ListItem", position: 3, name: p.name, item: url },
        ],
      },
    ],
  };
}
