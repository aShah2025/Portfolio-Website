# aadityashah.vercel.app

Aaditya's portfolio. A Cessna 172 flies down the page as you scroll, turns into ASCII, and lands on runway 09 at the bottom.

Live at https://aadityashah.vercel.app

## Run it

Needs Node.js 22.13 or newer.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # builds the site, then checks the rendered pages
npm run lint
```

Vercel builds `main` with `next build`. Local development and the tests use [vinext](https://github.com/cloudflare/vinext).

## Where things are

| File | What it does |
| --- | --- |
| `app/content.ts` | Projects, awards and the facts about Aaditya. Start here to change the words. |
| `app/page.tsx` | The home page |
| `app/work/[id]/page.tsx` | One page per project, built from `content.ts` |
| `app/AsciiPlane.tsx` | The plane that follows you down the page |
| `app/Landing.tsx`, `app/airfield.ts` | The landing: the shader and scroll, and the 3D airfield |
| `app/AskAI.tsx`, `app/answers.ts` | "Ask about me": instant answers from the site's facts, with an optional on-device model |
| `app/seo.ts` | Titles, descriptions, structured data and `llms.txt` |

## Add a project

1. Add it to `projects` (and `BUILT`) in `app/content.ts`.
2. Draw a scene for it in `app/asciiScenes.ts`, using the same id.
3. Update `SITE_UPDATED` in `app/seo.ts`.
4. After it's live, run `npm run indexnow` to tell Bing about it.

The page, sitemap, structured data and assistant answers follow from that.

## Credits

The Cessna model's source and changes are in [`public/models/README.md`](public/models/README.md).
