import type { Metadata } from "next";
import Link from "next/link";
import { projects } from "./content";
import { projectPath } from "./seo";
import SiteHeader from "./SiteHeader";

export const metadata: Metadata = { title: "Page not found | Aaditya", robots: { index: false }, alternates: { canonical: null } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="proj">
        <div className="proj-body">
          <h1>Off course</h1>
          <p className="lead">There&apos;s no page at this address. It may have moved, or the link has a typo.</p>
          <p className="out"><Link href="/">Go to the home page</Link></p>
        </div>
        <section aria-labelledby="h-more" className="proj-more">
          <h2 id="h-more">Or open a project</h2>
          <ul>{projects.map((p) => <li key={p.id}><Link href={projectPath(p.id)}><b>{p.name}</b> <span>{p.short}</span></Link></li>)}</ul>
        </section>
      </main>
    </>
  );
}
