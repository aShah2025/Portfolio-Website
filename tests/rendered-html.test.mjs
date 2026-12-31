import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

// Every project the site shows, by id and name.
const PROJECTS = {
  islanded: "Islanded",
  wayfinder: "Wayfinder",
  culturerisk: "CultureRisk",
  sum: "Sum",
  kura: "Kura",
  canary: "Canary",
  refill: "Refill",
  clearpath: "ClearPath",
  adaptprep: "AdaptPrep",
  weave: "Weave",
  venturetrace: "VentureTrace",
};
const COUNT = Object.keys(PROJECTS).length;

async function render(path = "/", accept = "text/html") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders Aaditya's portfolio and SEO metadata", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /Aaditya \| Apps, AI &amp; Experiments/);
  assert.match(html, /<h1\b[^>]*>Aaditya<\/h1>/);
  assert.match(html, /Class of 2030/);
  assert.match(html, /whatever I want to learn next/);
  assert.match(html, /Wayfinder/);
  assert.match(html, /I kept the AI to one job/);
  assert.match(html, /<a href="https:\/\/rishithc\.com"/);
  assert.match(html, /ClearPath/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /rel="canonical" href="https:\/\/aadityashah\.vercel\.app"/);
  assert.doesNotMatch(html, /Your site is taking shape|codex-preview/);
  assert.doesNotMatch(html, /Aaditya Shah|aaditya shah|Formula Racer|formula-racer|WingLab|Turbo Lane|CourseFit|Top 10%|Who built what/);

  const work = html.match(/<section\b[^>]*\bid="work"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(work, "the work section must render");
  const projectIds = [...work.matchAll(/<li\b[^>]*\bid="([^"]+)"/g)].map(([, id]) => id);
  assert.deepEqual(projectIds.toSorted(), Object.keys(PROJECTS).toSorted(), "the shipped projects must render exactly once, including the featured projects");

  const schema = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap(([, json]) => JSON.parse(json)["@graph"] ?? []);
  assert.equal(schema.find((entity) => entity["@type"] === "Person")?.name, "Aaditya");
  assert.ok(!schema.some((entity) => /formula-racer|turbo-lane|winglab|coursefit/i.test(JSON.stringify(entity))), "removed projects must not remain in structured data");
  const apps = schema.filter((entity) => entity["@type"] === "SoftwareApplication");
  assert.deepEqual(apps.map((a) => a.name).toSorted(), Object.values(PROJECTS).toSorted());
  assert.equal(apps.find((a) => a.name === "ClearPath").url, "https://clrpath.vercel.app");
  assert.ok(schema.some((entity) => entity["@type"] === "ItemList" && entity.numberOfItems === COUNT), "projects must be listed as an ItemList");
  assert.ok(!JSON.stringify(schema).includes("Shah\""), "structured data must not spell out the surname");
  assert.match(html, /<meta name="description" content="[^"]*Kura[^"]*ClearPath/);
  assert.match(html, /<meta property="og:title" content="Aaditya \| Apps, AI &amp; Experiments"/);
  assert.match(html, /<meta name="theme-color" content="#fdfcf9"/);
  assert.match(html, /rel="manifest"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(html, /rel="me noopener noreferrer"/);
});

test("serves crawler files built from the same content", async () => {
  const llms = await render("/llms.txt", "text/plain");
  assert.equal(llms.status, 200);
  const text = await llms.text();
  assert.match(text, /^# Aaditya/);
  for (const name of Object.values(PROJECTS)) assert.match(text, new RegExp(`### ${name}`));
  assert.match(text, /https:\/\/clrpath\.vercel\.app/);
  assert.doesNotMatch(text, /Aaditya Shah|Motorsport/);

  const sitemap = await (await render("/sitemap.xml", "application/xml")).text();
  assert.match(sitemap, /<image:loc>https:\/\/aadityashah\.vercel\.app\/og\.jpg<\/image:loc>/);

  const manifest = await render("/manifest.webmanifest", "application/manifest+json");
  assert.equal(manifest.status, 200);
  assert.equal((await manifest.json()).short_name, "Aaditya");
});

test("keeps the oversized interactive project list and recognition in source", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(page, /className="project-list"/);
  assert.match(page, /setOpenProject/);
  assert.match(page, /Congressional/);
  assert.match(page, /aria-expanded/);
  assert.match(css, /\.sky \{/);
  assert.match(css, /prefers-reduced-motion/);
});

test("gives every project its own crawlable page", async () => {
  for (const id of Object.keys(PROJECTS)) {
    const res = await render(`/work/${id}`);
    assert.equal(res.status, 200, `/work/${id} must render`);
    const html = await res.text();
    assert.match(html, new RegExp(`rel="canonical" href="https://aadityashah\\.vercel\\.app/work/${id}"`));
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, `/work/${id} needs exactly one h1`);
    const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
    assert.ok(description.length >= 100 && description.length <= 160, `/work/${id} description is ${description.length} chars`);
    assert.match(html, /"@type":"BreadcrumbList"/);
    assert.match(html, /<meta property="og:image" content="https:\/\/aadityashah\.vercel\.app\/og\.jpg"/);
    assert.doesNotMatch(html, /Aaditya Shah/);
  }
  assert.equal((await render("/work/not-a-project")).status, 404);
  const home = await (await render("/")).text();
  assert.match(home, /href="\/work\/kura"/, "the home page must link to the project pages");
  const { SCENES } = await import("../app/asciiScenes.ts");
  for (const id of Object.keys(PROJECTS)) assert.equal(typeof SCENES[id], "function", `${id} needs an ASCII drawing`);
  const sitemap = await (await render("/sitemap.xml", "application/xml")).text();
  assert.equal((sitemap.match(/\/work\//g) ?? []).length, COUNT);
});

test("answers questions from the site's own facts", async () => {
  const { answer } = await import("../app/answers.ts");
  const { ABOUT, awards, BUILT, projects } = await import("../app/content.ts");
  const facts = { projects, awards, built: BUILT, about: ABOUT };
  const ask = (q, last) => answer(q, facts, last);
  for (const p of projects) assert.equal(ask(`tell me about ${p.name}`)?.project?.id, p.id, `${p.name} must be recognised`);
  assert.equal(ask("whats culturrisk")?.project?.id, "culturerisk", "a small typo still matches");
  const canary = projects.find((p) => p.id === "canary");
  assert.match(ask("what is it built with?", canary).text, /ARKit/, "follow-ups keep the subject");
  assert.match(ask("does he fly?").text, /pilot/);
  assert.match(ask("what is extemp?").text, /extemporaneous speaking.*30 minutes/, "extemp must be explained");
  assert.match(ask("has he won anything?").text, /UrbanForge, second place.*Islanded/, "wins must name the project");
  assert.match(ask("has he won anything?").text, /CAC\) 2026, with Canary[^]*CAC\) 2025, with Kura/, "both years of Congressional recognition must be listed");
  assert.match(ask("who built Weave?").text, /Rishith Chennupati.*third teammate/, "teammates must be credited");
  assert.match(ask("is there a demo of Weave?").text, /^You can watch Weave/, "a demo video counts as a demo");
  assert.equal(ask("what's the weather"), null, "it must not guess");
  assert.equal(ask("whats the sum of 2 and 2"), null, "\"sum\" is also an ordinary word");
});

test("gives a lost visitor a way back", async () => {
  const res = await render("/no-such-page");
  assert.equal(res.status, 404);
  const html = await res.text();
  assert.match(html, /Off course/);
  assert.match(html, /<a[^>]*href="\/"/);
  assert.match(html, /href="\/work\/canary"/);
});

test("only points at files that exist", async () => {
  const sources = await Promise.all(["Landing.tsx", "AsciiPlane.tsx", "cessna172.ts", "work/[id]/page.tsx"].map((f) => readFile(new URL(`../app/${f}`, import.meta.url), "utf8")));
  const files = [...new Set(sources.join("\n").match(/\/(?:models|work)\/[\w.-]+\.(?:glb|webp)/g))];
  assert.ok(files.length >= 4, `expected the models and screenshots, found ${files}`);
  for (const f of files) await assert.doesNotReject(access(new URL(`../public${f}`, import.meta.url)), `${f} is missing`);
});
