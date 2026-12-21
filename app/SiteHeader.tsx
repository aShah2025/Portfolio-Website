import Link from "next/link";

/** The floating bar on every page but the home page, which has its own with section links. */
export default function SiteHeader() {
  return (
    <header className="nav scrolled">
      <Link className="brand" href="/">aaditya</Link>
      <nav aria-label="Site" className="always">
        <Link href="/#work">Work</Link>
        <Link href="/#contact">Contact</Link>
      </nav>
    </header>
  );
}
