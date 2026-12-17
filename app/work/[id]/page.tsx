import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BUILT, PEOPLE, projects } from "../../content";
import { OG_IMAGE, SITE_NAME, projectDescription, projectPath, projectStructuredData, projectTitle } from "../../seo";

// One static page per project, so each can be found, linked and cited on its own.
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

type Props = { params: Promise<{ id: string }> };

const find = (id: string) => projects.find((p) => p.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = find((await params).id);
  if (!p) return {};
  const title = projectTitle(p);
  const description = projectDescription(p);
  return {
    title,
    description,
    alternates: { canonical: projectPath(p.id) },
    openGraph: { title, description, url: projectPath(p.id), type: "website", siteName: SITE_NAME, locale: "en_US", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE] },
  };
}

// Turns each name in PEOPLE into a link to that person's site.
function withPeople(text: string) {
  const names = Object.keys(PEOPLE);
  return text.split(new RegExp(`(${names.join("|")})`)).map((part, i) =>
    PEOPLE[part] ? <a key={i} href={PEOPLE[part]} target="_blank" rel="noopener noreferrer">{part}</a> : part);
}

export default async function ProjectPage({ params }: Props) {
  const p = find((await params).id);
  if (!p) notFound();
  const others = projects.filter((o) => o.id !== p.id);

  return (
    <>
      <header className="nav scrolled">
        <a className="brand" href="/">aaditya</a>
        <nav aria-label="Site">
          <a href="/#work">Work</a>
          <a href="/#contact">Contact</a>
        </nav>
      </header>

      <main className="proj">
        <nav aria-label="Breadcrumb" className="crumbs">
          <ol>
            <li><a href="/">Aaditya</a></li>
            <li><a href={`/#${p.id}`}>Work</a></li>
            <li aria-current="page">{p.name}</li>
          </ol>
        </nav>

        <article className="proj-body">
          <p className="stat">{p.tag}</p>
          <h1>{p.name}</h1>
          <p className="lead">{p.short}</p>
          <p>{withPeople(p.description)}</p>

          <h2>What it does</h2>
          <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>

          <h2>At a glance</h2>
          <dl className="spec">{p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

          {BUILT[p.id] && (
            <>
              <h2>How it&apos;s built</h2>
              <dl className="spec">{BUILT[p.id].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </>
          )}

          {p.links && (
            <p className="out">
              {p.links.map(([label, href]) => <a key={href} href={href} target="_blank" rel="noopener noreferrer">{label === "Live" ? `Try ${p.name}` : label}</a>)}
            </p>
          )}

          <p className="byline">Built by <a href="/" rel="author">Aaditya</a>, a student developer in San Jose, CA.</p>
        </article>

        <section aria-labelledby="h-more" className="proj-more">
          <h2 id="h-more">More projects</h2>
          <ul>
            {others.map((o) => (
              <li key={o.id}><a href={projectPath(o.id)}><b>{o.name}</b> <span>{o.short}</span></a></li>
            ))}
          </ul>
        </section>
      </main>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectStructuredData(p)).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
