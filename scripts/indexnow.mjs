// Tells Bing and other IndexNow search engines which pages changed, right after a deploy.
// Usage: npm run indexnow   (reads the live sitemap and submits every URL in it)
const SITE = "https://aadityashah.vercel.app";
const KEY = "7c461185423a345b5a1e37cec159cc24"; // public by design: served at /7c461185423a345b5a1e37cec159cc24.txt so engines can verify the site

const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} URLs`);
if (!res.ok && res.status !== 202) process.exit(1);
