import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProjectArt from "../../ProjectArt";
import SiteHeader from "../../SiteHeader";
import { BUILT, PEOPLE, projects } from "../../content";
import { OG_IMAGE, SITE_NAME, projectDescription, projectPath, projectStructuredData, projectTitle } from "../../seo";

// One static page per project, so each can be found, linked and cited on its own.
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

// Screenshots of the projects that are live on the web.
const SHOTS: Record<string, { src: string; alt: string }> = {
  islanded: { src: "/work/islanded.webp", alt: "The Islanded map of the Mill Valley and Sausalito shoreline, with flooded roads in red and streets that are cut off in purple" },
  culturerisk: { src: "/work/culturerisk.webp", alt: "The CultureRisk site, where you enter a film project and its comparable titles" },
  clearpath: { src: "/work/clearpath.webp", alt: "The ClearPath site, which explains legal and government letters in plain language" },
  venturetrace: { src: "/work/venturetrace.webp", alt: "The VentureTrace site, with sliders for a startup's numbers and a forecast of when it breaks even" },
};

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
  const shot = SHOTS[p.id];
  const others = projects.filter((o) => o.id !== p.id);

  return (
    <>
      <SiteHeader />

      <main className="proj with-art">
        <nav aria-label="Breadcrumb" className="crumbs">
          <ol>
            <li><Link href="/">Aaditya</Link></li>
            <li><Link href="/#work">Work</Link></li>
            <li aria-current="page">{p.name}</li>
          </ol>
        </nav>

        <ProjectArt id={p.id} label={`An animated ASCII drawing for ${p.name}`} />

        <article className="proj-body">
          <p className="stat">{p.tag}</p>
          <h1>{p.name}</h1>
          <p className="lead">{p.short}</p>
          <p>{withPeople(p.description)}</p>

          {shot && (
            <figure className="proj-shot">
              <Image src={shot.src} width={1280} height={800} alt={shot.alt} sizes="(max-width: 700px) 92vw, 640px" />
            </figure>
          )}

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

          <p className="byline">Built by <Link href="/" rel="author">Aaditya</Link>, a student developer in San Jose, CA.</p>
        </article>

        <section aria-labelledby="h-more" className="proj-more">
          <h2 id="h-more">More projects</h2>
          <ul>
            {others.map((o) => (
              <li key={o.id}><Link href={projectPath(o.id)}><b>{o.name}</b> <span>{o.short}</span></Link></li>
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
