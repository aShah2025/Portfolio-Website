import type { Metadata } from "next";
import { Geist_Mono, Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";

const sans = Manrope({ variable: "--font-sans", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif", weight: "400", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const SITE_URL = "https://aadityashah.vercel.app";
const SITE_TITLE = "Aaditya | Apps, AI & Experiments";
const SITE_DESCRIPTION =
  "Aaditya is a high-school student in San Jose, Class of 2030, building iPhone apps, AI tools, websites, and hands-on experiments.";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profile-page`,
      url: SITE_URL,
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      dateCreated: "2026-08-21",
      dateModified: "2026-12-04",
      inLanguage: "en-US",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: { "@id": `${SITE_URL}/#aaditya` },
      hasPart: [
        { "@id": `${SITE_URL}/#kura` },
        { "@id": `${SITE_URL}/#wayfinder` },
        { "@id": `${SITE_URL}/#refill` },
        { "@id": `${SITE_URL}/#canary` },
        { "@id": `${SITE_URL}/#culturerisk` },
        { "@id": `${SITE_URL}/#sum` },
        { "@id": `${SITE_URL}/#clearpath` },
      ],
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#aaditya`,
      name: "Aaditya",
      alternateName: "aShah2025",
      url: SITE_URL,
      description: "Student app developer and web designer in San Jose, Class of 2030.",
      homeLocation: { "@type": "City", name: "San Jose, California" },
      knowsAbout: [
        "iOS app development",
        "Product design",
        "Web design",
        "AI-assisted routing",
        "3D printing",
        "Policy debate",
        "Congressional debate",
      ],
      sameAs: ["https://github.com/aShah2025"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Aaditya Portfolio",
      alternateName: "Aaditya",
      description: SITE_DESCRIPTION,
      inLanguage: "en-US",
      author: { "@id": `${SITE_URL}/#aaditya` },
      publisher: { "@id": `${SITE_URL}/#aaditya` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#kura`,
      name: "Kura",
      operatingSystem: "iOS",
      applicationCategory: "HealthApplication",
      description: "An iOS calorie and macro tracker created for CAC 2025.",
      creator: { "@id": `${SITE_URL}/#aaditya` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#wayfinder`,
      name: "Wayfinder",
      operatingSystem: "Web",
      applicationCategory: "NavigationApplication",
      description:
        "A web app that turns plain-English riding preferences into real bike routes across California, scored with Valhalla routing on OpenStreetMap data. Built for ImpactHack 2026.",
      creator: { "@id": `${SITE_URL}/#aaditya` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#refill`,
      name: "Refill",
      operatingSystem: "iOS",
      applicationCategory: "LifestyleApplication",
      description: "An iOS app for drafting classroom supply requests and helping supporters discover California classroom projects.",
      creator: { "@id": `${SITE_URL}/#aaditya` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#canary`,
      name: "Canary",
      operatingSystem: "iOS",
      applicationCategory: "HealthApplication",
      description: "An on-device iOS app that tracks sleep and mood drift against your own baseline, built with Rishith Chennupati for the Congressional App Challenge 2026.",
      creator: { "@id": `${SITE_URL}/#aaditya` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#clearpath`,
      name: "ClearPath",
      operatingSystem: "Web",
      applicationCategory: "UtilitiesApplication",
      description: "A web app that explains eviction notices, court papers and government letters in plain language, with next steps and deadlines, in 150 languages. Built for the Code for Humanity hackathon.",
      creator: { "@id": `${SITE_URL}/#aaditya` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#culturerisk`,
      name: "CultureRisk",
      operatingSystem: "Web",
      applicationCategory: "BusinessApplication",
      description: "An autonomous research agent for film-studio executives, built on Qloo's taste graph for the Qloo hackathon.",
      creator: { "@id": `${SITE_URL}/#aaditya` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#sum`,
      name: "Sum",
      operatingSystem: "iOS",
      applicationCategory: "FinanceApplication",
      description: "A student budgeting app built around saving for specific things, made with Rishith Chennupati.",
      creator: { "@id": `${SITE_URL}/#aaditya` },
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "Aaditya Portfolio",
  authors: [{ name: "Aaditya", url: SITE_URL }],
  creator: "Aaditya",
  publisher: "Aaditya",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  openGraph: {
    title: "Aaditya",
    description: SITE_DESCRIPTION,
    type: "website",
    url: SITE_URL,
    siteName: "Aaditya Portfolio",
    locale: "en_US",
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 800,
        alt: "Aaditya's portfolio: apps, AI tools, and experiments",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Aaditya",
    description: SITE_DESCRIPTION,
    images: ["/og.jpg"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
        {children}
      </body>
    </html>
  );
}
