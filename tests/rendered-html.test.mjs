import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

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
  assert.deepEqual(projectIds.toSorted(), ["canary", "clearpath", "culturerisk", "kura", "refill", "sum", "wayfinder"], "the shipped projects must render exactly once, including the featured projects");

  const schema = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap(([, json]) => JSON.parse(json)["@graph"] ?? []);
  assert.equal(schema.find((entity) => entity["@type"] === "Person")?.name, "Aaditya");
  assert.ok(!schema.some((entity) => /formula-racer|turbo-lane|winglab|coursefit/i.test(JSON.stringify(entity))), "removed projects must not remain in structured data");
  const apps = schema.filter((entity) => entity["@type"] === "SoftwareApplication");
  assert.deepEqual(apps.map((a) => a.name).toSorted(), ["Canary", "ClearPath", "CultureRisk", "Kura", "Refill", "Sum", "Wayfinder"]);
  assert.equal(apps.find((a) => a.name === "ClearPath").url, "https://clrpath.vercel.app");
  assert.ok(schema.some((entity) => entity["@type"] === "ItemList" && entity.numberOfItems === 7), "projects must be listed as an ItemList");
  assert.ok(!JSON.stringify(schema).includes("Shah\""), "structured data must not spell out the surname");
  assert.match(html, /<meta name="description" content="[^"]*Kura[^"]*ClearPath/);
  assert.match(html, /<meta property="og:title" content="Aaditya \| Apps, AI &amp; Experiments"/);
  assert.match(html, /<meta name="theme-color" content="#080d16"/);
  assert.match(html, /rel="manifest"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(html, /rel="me noopener noreferrer"/);
});

test("serves crawler files built from the same content", async () => {
  const llms = await render("/llms.txt", "text/plain");
  assert.equal(llms.status, 200);
  const text = await llms.text();
  assert.match(text, /^# Aaditya/);
  for (const name of ["Wayfinder", "CultureRisk", "ClearPath", "Kura", "Canary", "Sum", "Refill"]) assert.match(text, new RegExp(`### ${name}`));
  assert.match(text, /https:\/\/clrpath\.vercel\.app/);
  assert.doesNotMatch(text, /Aaditya Shah|Motorsport/);

  const sitemap = await (await render("/sitemap.xml", "application/xml")).text();
  assert.match(sitemap, /<image:loc>https:\/\/aadityashah\.vercel\.app\/og\.jpg<\/image:loc>/);

  const manifest = await render("/manifest.webmanifest", "application/manifest+json");
  assert.equal(manifest.status, 200);
  assert.equal((await manifest.json()).short_name, "Aaditya");
});

test("keeps the interactive projects, recognition links and opt-in sound", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(page, /className="project-list"/);
  assert.match(page, /setOpenProject/);
  const html = await (await render()).text();
  const recognition = html.match(/<section[^>]+id="recognition"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(recognition);
  assert.match(recognition, /href="#kura"[^>]*><b>Congressional Recognition<\/b>/);
  assert.match(recognition, /href="#canary"[^>]*><b>Congressional App Challenge<\/b>/);
  assert.match(html, /aria-pressed="false" aria-label="Play Chopin"/);
  assert.match(html, /href="#work">View work<\/a>/);
  assert.match(html, /<summary>Technical details<\/summary>/);
  assert.match(page, /aria-expanded/);
  assert.match(css, /\.sky \{/);
  assert.match(css, /prefers-reduced-motion/);
});
