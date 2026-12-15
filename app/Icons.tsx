import type { ReactNode } from "react";

// Single-stroke marks keep the project and interest lists legible even without color.
const marks: Record<string, ReactNode> = {
  kura: <><path d="M12 8c-6-5-11 1-8 8 2.5 7 5 5 8 4 3 1 5.5 3 8-4 3-7-2-13-8-8Z"/><path d="M12 8c-.5-4 2-6 5.5-6-.5 3.5-2 5-5.5 6Zm0 0L8 4"/></>,
  canary: <><path d="M2 13h5l3-9 4 16 3-10 2 3h3"/></>,
  culturerisk: <><circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="7" cy="20" r="2.5"/><circle cx="20" cy="18" r="2"/><path d="m7 7 3 3m4 0 3-2M8.5 18l2-3.5M15 14l3 3"/></>,
  refill: <path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zm7-3v15m6-12v15"/>,
  wayfinder: <><circle cx="12" cy="12" r="10"/><path d="m17 7-3 7-7 3 3-7z"/></>,
  sum: <><rect x="3" y="6" width="18" height="14" rx="3"/><path d="m4 7 12-4a2 2 0 0 1 2 2v1m3 5h-5a2 2 0 0 0 0 4h5"/></>,
  clearpath: <path d="M5 3h9l5 5v13H5zM14 3v5h5M8 12h8m-8 4h5"/>,
  flying: <path d="m2 14 8-4 1-6q1-4 2 0l1 6 8 4v1l-8-1-1 5 3 2h-8l3-2-1-5-8 1z" transform="rotate(34 12 12)"/>,
  debate: <path d="M4 17H2V4h16v10H8l-4 3zm7 1h6l4 3v-3h1V8m-16 0h8m-8 3h4"/>,
  kungfu: <path d="m2 8 8 1 2-2 2 2 8-1v5l-8 1 5 6-5 1-2-7-2 7-5-1 5-6-8-1zM10 9l-1 3 3 2 3-2-1-3"/>,
  piano: <><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 5v14m5-14v14m5-14v14M7 5v8m10-8v8"/><path d="M7 6v6m10-6v6" strokeWidth="3.4"/></>,
  location: <><path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></>,
  github: <path stroke="none" fill="currentColor" d="M12 .8a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.55v-2.14c-3.2.7-3.87-1.35-3.87-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.3-5.23-1.28-5.23-5.7 0-1.25.44-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.09 0 4.43-2.7 5.4-5.25 5.69.41.36.78 1.05.78 2.13v3.15c0 .3.2.66.79.55A11.5 11.5 0 0 0 12 .8Z"/>,
};

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">{marks[name]}</svg>;
}
