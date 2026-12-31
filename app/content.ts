// The facts the page shows and the on-device assistant answers from, kept in one place.

export type Project = {
  id: string;
  number: string;
  name: string;
  tag: string;
  color: string;
  text: string;
  short: string;
  description: string;
  stat: string;
  features: string[];
  facts: [string, string][];
  links?: [string, string][];
};

// People named in project descriptions get a link to their own site.
export const PEOPLE: Record<string, string> = { "Rishith Chennupati": "https://rishithc.com" };

export const featured = ["islanded", "kura", "canary", "culturerisk", "refill"];

export const projects: Project[] = [
  {
    id: "islanded", number: "07", name: "Islanded", tag: "Maps / Climate", color: "#4aa3c7", text: "#0f1418",
    short: "Who gets cut off when the king tide comes in.",
    description: "Flood maps show which streets get wet. Islanded asks who can still drive out. A dry street is still cut off when its only road is underwater, so I mapped 32 low-lying shorelines from Crescent City to Imperial Beach and let the sea rise on each one. A Python pipeline turns USGS lidar into the lowest water level at which the sea can reach every spot, and a graph search from the edge of the map finds the homes with no passable road left. Dijkstra's algorithm then finds the shortest stretches of road to raise to reconnect the most people. The site reads 15 NOAA tide gauges every six minutes and forecasts the next 48 hours, with no server behind it. I tested it on 13 road closures reported on five real flood days in Marin County, and it caught 11. Fifteen of the 32 areas failed one of my checks, so the site labels them low confidence and leaves them out of its totals. I built it on my own with Claude Code, and it won second place at UrbanForge.",
    stat: "2ND PLACE, URBANFORGE",
    features: ["Live map of who is cut off right now, plus the next 48 hours", "Replays any 15 minutes of the king tide season, with El Niño and storm scenarios", "Ranks the roads to raise by people reconnected per meter", "Pick a street and see when it gets cut off", "Every area says how far to trust it, and why"],
    facts: [["Award", "Second place, UrbanForge"], ["Covers", "32 California shorelines"], ["Stack", "Python / JavaScript"]],
    links: [["Live", "https://islanded.vercel.app"], ["Devpost", "https://devpost.com/software/islanded"], ["Code", "https://github.com/aShah2025/islanded"]],
  },
  {
    id: "wayfinder", number: "01", name: "Wayfinder", tag: "AI / Navigation", color: "#e07a5f", text: "#16120f",
    short: "Bike routes that actually listen.",
    description: "Type how you want to ride, like avoiding hills or a busy road, and Wayfinder turns it into a route you can check. I kept the AI to one job: Gemini fills in a typed form of ride preferences, and my code clamps every number to a safe range before using it. The planner then builds up to seven candidate routes with the Valhalla engine on OpenStreetMap data, measures climb, grade, busy roads and bike lanes street by street, and scores each one in penalty minutes with a weighted cost function. If a route touches a street you banned, it blocks that stretch and searches again. I wrote it with help from Claude Code, and 39 automated tests cover the logic.",
    stat: "IMPACTHACK 2026",
    features: ["Plain-English requests, and follow-ups that adjust your last ride", "Side-by-side routes with climb, busy-road miles and bike-lane %, plus an elevation chart", "Avoids any street by name, re-routing up to three times", "Explains its pick from measured numbers, including what you give up"],
    facts: [["Built for", "ImpactHack 2026"], ["Stack", "Python / Gemini / Valhalla"], ["Area", "California"]],
    links: [["Devpost", "https://devpost.com/software/wayfinder-wsea57"], ["Code", "https://github.com/aShah2025/Wayfinder"]],
  },
  {
    id: "culturerisk", number: "02", name: "CultureRisk", tag: "AI / Hackathon", color: "#7aa2f7", text: "#101417",
    short: "Know the audience before you greenlight.",
    description: "An autonomous research agent that tests whether a film's audience really exists, built on Qloo's taste graph. Give it a project and its comparable titles, and it plans, acts, observes and re-plans across four Qloo endpoints. When two films' audiences overlap by less than 35%, for example, it goes looking for a bridge title that fans of both would watch. I left language models out on purpose. The risk score is a deterministic weighted model, with cosine similarity comparing the demographics, so the same evidence always gives the same answer and every number traces back to a logged Qloo call. Claude Code helped write it, Codex reviewed how it handles data, and 66 tests cover it.",
    stat: "QLOO HACKATHON",
    features: ["Re-plans after every result, with branches triggered by the data", "0 to 100 risk score from partner alignment, audience overlap, concept fit and demographics", "Flags popularity traps: famous picks this audience is lukewarm on", "Runs as an MCP server, so other AI agents can call it as a tool"],
    facts: [["Built for", "Qloo Hackathon"], ["Stack", "JavaScript / Netlify"], ["License", "MIT"]],
    links: [["Live", "https://culturerisk.netlify.app"], ["Devpost", "https://devpost.com/software/culturerisk-ai"], ["Code", "https://github.com/aShah2025/CultureRisk"]],
  },
  {
    id: "sum", number: "03", name: "Sum", tag: "iOS / Finance", color: "#5fb8a5", text: "#12150f",
    short: "See what's left to spend and what to save.",
    description: "Rishith Chennupati and I built Sum after we both struggled to budget and save for things like phones and 3D printers. A five-step onboarding builds your profile, then the dashboard splits your monthly income 50/30/20 and shows what's left to spend. Every transaction is a SwiftData model, and adding or deleting one updates your balance and budget right away. The analytics screen works backward from today's balance to find where you started, replays each transaction in date order, and plots the curve in Swift Charts. We built it together in SwiftUI, using Claude Code to speed up the coding, and it stores your data on the phone.",
    stat: "TWO-PERSON TEAM",
    features: ["50/30/20 split worked out from your own income", "Balance history rebuilt from your transactions and charted", "Totals that update with every transaction, in your own currency"],
    facts: [["Platform", "iOS"], ["Team", "With Rishith C."], ["Language", "Swift"]],
  },
  {
    id: "kura", number: "04", name: "Kura", tag: "iOS / Health", color: "#7cc97a", text: "#14140e",
    short: "Calories and macros, without the clutter.",
    description: "An iPhone calorie and macro tracker I designed for the Congressional App Challenge 2025. Snap a photo of a meal and a two-step GPT-4o pipeline takes over: a vision call names each food, then a second call returns calories, protein, carbs, fat, fiber, sugar and sodium per 100 grams as JSON, which decodes straight into Swift types. Onboarding works out a daily calorie goal with the revised Harris-Benedict equation, scaled by how active you are. It also tracks fasts, diet plans and water, and reads steps, heart rate and workouts from Apple Health. Each meal is saved as a SwiftData record on the phone. I built it in SwiftUI with help from Claude Code.",
    stat: "BUILT FOR CAC 2025",
    features: ["Log a meal from a photo, even with several foods on the plate", "Protein, carbs, fat, fiber, sugar and sodium tracked together", "Calorie goal worked out from your height, weight, age and activity", "Six kinds of fast you can pause, and 14 preset diets", "A coach that answers questions about your own numbers"],
    facts: [["Platform", "iOS / SwiftUI"], ["Built for", "CAC 2025"], ["Focus", "Simplicity"]],
    links: [["Code", "https://github.com/aShah2025/Kura"], ["Devpost", "https://devpost.com/software/kura-5itfqw"]],
  },
  {
    id: "canary", number: "10", name: "Canary", tag: "iOS / AI Health", color: "#f2d64b", text: "#14130a",
    short: "Catches sleep and mood drift before you do.",
    description: "Rishith Chennupati and I built Canary for the Congressional App Challenge 2026. Each morning, a 30-second face read lays ARKit's 3D face mesh over the front camera and samples its blend shapes 60 times a second to measure eyelid openness and facial movement. It keeps only the numbers, never the video. Canary combines them with resting heart rate, HRV, breathing rate and sleep from Apple Health. It scores each signal against your own 28-day median, using median absolute deviation so one bad night can't distort your normal, and flags drift only when it shows up on at least three of the last five days. A two-process sleep model, the kind used in fatigue research, estimates your alertness for the next 18 hours. We designed the face read, the baseline and the drift rules, and built it with help from Claude Code and Codex. It all runs on the phone, with no account and no server.",
    stat: "BUILT FOR CAC 2026",
    features: ["Morning face read: live ARKit face mesh, eyelid openness and blink length", "Heart rate, HRV, breathing rate and sleep from Apple Health and Apple Watch", "Outlier-resistant drift detection against your own baseline", "Plans sleep around tests and deadlines from the school calendar", "Crisis-language check in English and Spanish catches all 269 test phrases"],
    facts: [["Built for", "CAC 2026"], ["Tech", "SwiftUI / ARKit / HealthKit"], ["Team", "With Rishith C."]],
  },
  {
    id: "refill", number: "05", name: "Refill", tag: "iOS / Education", color: "#a98cf0", text: "#ffffff",
    short: "No teacher should pay out of their own pocket.",
    description: "A SwiftUI app I built that turns a teacher's plain-English request into a structured classroom supply list. It talks to a Cloudflare Worker I wrote, which holds the API keys, pulls California listings from DonorsChoose, and makes an OpenRouter model answer in a strict JSON schema. The Worker checks every field and recomputes the total itself instead of trusting the model's math. If the AI is unavailable, a deterministic parser on the phone takes over. Listings are cached for 24 hours, and sample data is always labeled as sample data.",
    stat: "CLASSROOM SUPPLIES",
    features: ["Say or type a request and get items, quantities and estimated prices", "Browse California classroom projects", "Stripe test-mode checkout, with receipts verified on the server"],
    facts: [["Platform", "iOS 17+"], ["Backend", "Cloudflare Worker"], ["Data", "DonorsChoose"]],
    links: [["Code", "https://github.com/aShah2025/Refill"], ["Devpost", "https://devpost.com/software/refill-s0bd9a"]],
  },
  {
    id: "clearpath", number: "06", name: "ClearPath", tag: "AI / Civic", color: "#e9b44c", text: "#16120f",
    short: "Legal letters, in words you can act on.",
    description: "Snap a photo of an eviction notice, court paper or government letter, and ClearPath explains it in any of 150 languages. It turns the document into prioritized next steps, and Gemini has to answer in a strict schema and back up its steps with exact quotes. The server then searches the original text for every quote, drops any it can't find, and flags deadlines it can't confirm. For unpaid-rent notices, my code compares the notice period with the law in eight states and links the statute, so the AI reads the facts but never makes the legal call. I built it with Claude Code for the Code for Humanity hackathon, with more than 100 automated tests.",
    stat: "CODE FOR HUMANITY",
    features: ["Photo, PDF or pasted text in, plain language out, with read-aloud", "Quotes and deadlines checked against the original on the server", "Rent notices compared with the law in eight states", "Deadlines become countdowns and calendar reminders", "Works without an account; nothing is saved unless you choose"],
    facts: [["Built for", "Code for Humanity"], ["Stack", "Next.js / TypeScript / Gemini"], ["Note", "Explains, not legal advice"]],
    links: [["Live", "https://clrpath.vercel.app"], ["Devpost", "https://devpost.com/software/clearpath-understand-any-legal-notice"], ["Code", "https://github.com/aShah2025/clearpath"]],
  },
  {
    id: "adaptprep", number: "08", name: "AdaptPrep", tag: "iOS / Education", color: "#f0c948", text: "#14130a",
    short: "Practice what you're about to forget.",
    description: "An iPhone app for SAT and AP practice that predicts which topics are slipping and asks about those first. It uses half-life regression, a spaced-repetition model: your recall of a topic halves after a period that grows with accuracy and spaced reviews, and shrinks for hard or slow material. When you miss a question, it compares your time with the test's pace and how long you've been working, then calls it a careless rush, a concept gap or fatigue. A rushed mistake lowers your mastery less than a real gap does. Both predictions can switch to a trained Core ML model later without code changes. It all runs on the phone, with no outside packages. I built it in SwiftUI with Claude Code, with 61 tests. Its scores are study estimates, not official College Board ones.",
    stat: "SAT + AP PRACTICE",
    features: ["64 built-in questions across SAT Math, SAT Reading/Writing, AP Calculus and AP Computer Science A", "Predicted score with a likely range, and the topics closest to being forgotten", "Tells you why you missed each question, right after you answer", "Scans a printed or handwritten problem and suggests a topic"],
    facts: [["Platform", "iOS / SwiftUI"], ["Covers", "SAT and AP"], ["Runs", "On the phone"]],
    links: [["Code", "https://github.com/aShah2025/AdaptPrep"]],
  },
  {
    id: "weave", number: "09", name: "Weave", tag: "AI / Video", color: "#63d2c6", text: "#0f1514",
    short: "Ping a video crew, get a checked cut back.",
    description: "Rishith Chennupati and I built Weave with a third teammate for the Flip the Switch hackathon. You write a note in your team chat, and five Claude Code agents plan the edit, cut it, grade it and check every version before a person approves the final. I built the editor they work with: a timeline that never alters the original footage, the ffmpeg rendering and the editing tools, plus Weave Studio, a browser editor with live preview. Rishith built the agent crew and ran it in a real Slack channel, where it cut a short film into a 40-second trailer in 40 minutes, over four versions. It's plain Node with no npm packages. Claude Code helped write it, and 22 tests cover it.",
    stat: "FLIP THE SWITCH",
    features: ["Give notes in Slack and get a new checked version back in the thread", "31 editing tools, from cuts and transitions to color, captions and ducked music", "One agent only measures each version and passes or rejects it", "Weave Studio: a timeline editor in the browser, with undo for AI edits too"],
    facts: [["Built for", "Flip the Switch"], ["Team", "Three people"], ["Stack", "Node.js / ffmpeg"]],
    links: [["Demo video", "https://youtu.be/BdGCNu9Rnro"], ["Code", "https://github.com/aShah2025/Weave"]],
  },
  {
    id: "venturetrace", number: "11", name: "VentureTrace", tag: "Web / Finance", color: "#2f9e78", text: "#ffffff",
    short: "Will this startup make money before the cash runs out?",
    description: "Set seven numbers about a startup and VentureTrace plays out its next two years. It runs the same 24 months three ways, with your numbers, a better case and a worse one, and marks the month the money runs out. A second view follows 100 customers for a year to find when they pay back what it cost to win them. Then it writes a deal memo. To pick the fix it recommends, it improves churn, acquisition cost and fixed costs by the same 10%, re-runs the model for each, and ranks them by the cash left at the end. The memo follows fixed rules instead of a language model, so the same numbers always get the same verdict. I built it with Claude Code, and 21 tests cover the model.",
    stat: "STARTUP STRESS TEST",
    features: ["Lifetime value, acquisition cost and payback, explained in plain words", "24-month cash forecast with better and worse cases", "Grid showing how the ratio moves when churn or acquisition cost shifts by 10 or 20%", "Four example startups to begin from"],
    facts: [["Platform", "Web"], ["Stack", "Next.js / TypeScript"], ["Model", "24 months, 3 cases"]],
    links: [["Live", "https://venturetrace.vercel.app"], ["Code", "https://github.com/aShah2025/VentureTrace"]],
  },
];

export const awards: { year: string; title: string; note: string; kind: string; href?: string }[] = [
  { year: "2026", title: "UrbanForge, second place", note: "Devpost hackathon on engineering better cities, with Islanded", kind: "AWARD", href: "#islanded" },
  { year: "2026", title: "Congressional Recognition", note: "Congressional App Challenge (CAC) 2026, with Canary", kind: "AWARD", href: "#canary" },
  { year: "2026", title: "ImpactHack 2026", note: "Participant. Built Wayfinder", kind: "HACKATHON", href: "#wayfinder" },
  { year: "2025", title: "Congressional Recognition", note: "Congressional App Challenge (CAC) 2025, with Kura", kind: "AWARD", href: "#kura" },
  { year: "2026", title: "Qloo Agentic Hackathon", note: "Participant. Built CultureRisk, an agent on Qloo's taste graph", kind: "HACKATHON", href: "#culturerisk" },
  { year: "2026", title: "Code for Humanity", note: "Participant. Built ClearPath", kind: "HACKATHON", href: "#clearpath" },
  { year: "2026", title: "Flip the Switch", note: "Participant. Built Weave in a team of three", kind: "HACKATHON", href: "#weave" },
  { year: "NOW", title: "Leland Hackathon Club", note: "Exploring more", kind: "CLUB" },
];

// What each project is made of, read from its repo on github.com/aShah2025. Projects whose code isn't public
// only list what's already known about them.
export const BUILT: Record<string, [string, string][]> = {
  islanded: [["Platform", "Web"], ["Type", "Live map of who a flood cuts off"], ["Languages", "Python, JavaScript"], ["Pipeline", "rasterio, scikit-image and GeoPandas"], ["Frontend", "MapLibre GL, no framework and no server"], ["Data", "USGS lidar, NOAA tides, OpenStreetMap, US Census"], ["Live feeds", "15 NOAA gauges and National Weather Service alerts"], ["Hosting", "Vercel and GitHub Pages"]],
  wayfinder: [["Platform", "Web"], ["Type", "AI route planner"], ["Languages", "Python, JavaScript"], ["Backend", "FastAPI on Uvicorn"], ["Routing", "Valhalla (pyvalhalla) on OpenStreetMap"], ["AI", "Google Gemini with structured output, checked by Pydantic"], ["Frontend", "HTML / CSS / JS with MapLibre GL and a 3D hill preview"], ["Hosting", "Set up for Vercel, Python serverless"], ["Tests", "39 with pytest"]],
  culturerisk: [["Platform", "Web"], ["Type", "AI research agent, also an MCP tool"], ["Language", "JavaScript (Node 20)"], ["Frontend", "Plain HTML / CSS / JS, no framework"], ["Backend", "Netlify Functions (serverless)"], ["Data", "Qloo taste-graph API through a server-side bridge"], ["Tests", "66 with node:test, GitHub Actions CI"]],
  sum: [["Platform", "iOS"], ["Type", "Budgeting app"], ["Language", "Swift"], ["UI", "SwiftUI"], ["Data", "SwiftData, stored on the phone"], ["Charts", "Swift Charts with Catmull-Rom smoothing"], ["Built in", "Xcode"]],
  kura: [["Platform", "iOS"], ["Type", "Health / nutrition app"], ["Language", "Swift"], ["UI", "SwiftUI"], ["AI", "GPT-4o vision through OpenAI's API"], ["Health data", "HealthKit"], ["Charts", "Swift Charts"], ["Data", "SwiftData, food log stored on the phone"], ["Built in", "Xcode"]],
  canary: [["Platform", "iOS"], ["Type", "On-device health app"], ["Language", "Swift"], ["UI", "SwiftUI"], ["Sensors", "ARKit face tracking"], ["Health data", "HealthKit"], ["Tests", "310 in a standalone Swift package"], ["Code", "Private for now"]],
  clearpath: [["Platform", "Web"], ["Type", "AI document explainer"], ["Language", "TypeScript (strict)"], ["Framework", "Next.js 16, React 19, Tailwind CSS v4"], ["AI", "Google Gemini with structured output, plus a fallback model when busy"], ["Data", "Prisma on Supabase Postgres, row-level security"], ["Sign-in", "Optional Supabase email links"], ["Tests", "100+ with Vitest"]],
  refill: [["Platform", "iOS 17+"], ["Type", "Classroom-supply app for teachers and parents"], ["App", "Swift / SwiftUI"], ["Voice", "Speech + AVFoundation for spoken requests"], ["Sign-in", "Sign in with Apple"], ["Backend", "TypeScript Cloudflare Worker (Wrangler), 29 Vitest tests"], ["Payments", "Stripe"], ["Data", "DonorsChoose"], ["AI", "OpenRouter model with strict JSON schema output"]],
  adaptprep: [["Platform", "iOS 27+"], ["Type", "Adaptive SAT and AP practice app"], ["Language", "Swift"], ["UI", "SwiftUI"], ["Charts", "Swift Charts"], ["Scanning", "Vision text recognition, on the phone"], ["Prediction", "Half-life regression, with Core ML hooks"], ["Data", "One JSON file on the phone"], ["Tests", "61 with Swift Testing"]],
  weave: [["Platform", "Web and team chat"], ["Type", "AI video-editing crew"], ["Language", "JavaScript (Node 22)"], ["Video", "ffmpeg"], ["AI", "Five Claude Code agents in a Switch room"], ["Chat", "Slack or Mattermost, through Switch"], ["Frontend", "Plain HTML / CSS / JS, no framework"], ["Tests", "22 with node:test, GitHub Actions CI"]],
  venturetrace: [["Platform", "Web"], ["Type", "Startup finance simulator"], ["Language", "TypeScript"], ["Framework", "Next.js 16, React 19, Tailwind CSS v4"], ["Charts", "Recharts"], ["Model", "Pure functions, kept apart from the interface"], ["Tests", "21 with Vitest"]],
};

// Plain-text versions of the rest of the page, for the assistant. Keep these in step with page.tsx.
export const ABOUT = {
  bio: "Aaditya is a high-school student at Leland High School in San Jose, California, Class of 2030. He builds iPhone apps, AI tools, and websites; his code is on GitHub (github.com/aShah2025). Hackathon projects are on Devpost.",
  languages: "Builds with Swift (his iPhone apps), Python (Wayfinder and Islanded) and JavaScript/TypeScript (CultureRisk, ClearPath, Weave, VentureTrace and this site). Learning Java and C++.",
  tools: "Xcode, VS Code, PyCharm, Claude Code, Codex. This website was built with Claude Code.",
  life: [
    "Flying: working toward a private pilot licence. Ground school is the first step, then first solo, then the checkride; for now it's flight simulators. The Cessna 172 on the site is his goal plane.",
    "Debate: does Policy debate (two-person team, one resolution per season), Congressional debate (mock legislature with speeches on real bills) and extemp, short for extemporaneous speaking (pick one of three current-events questions, prepare for 30 minutes, then give a seven-minute speech that answers it).",
    "Kung Fu: five years, currently a red-black belt, testing for his black belt in 2027.",
    "Piano: has played classical piano for six years, at Level 9 repertoire. The site plays Chopin's Nocturne in C-sharp minor, B. 49 (Op. posth.).",
  ],
  contact: "Reach him through GitHub (github.com/aShah2025) or Devpost.",
};
