import type { Metadata, Viewport } from "next";
import { Caveat, IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import { PROFILE, SITE_URL } from "@/content/profile";

const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
});
const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});
const caveat = Caveat({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-caveat",
});

const TITLE = `${PROFILE.name} · ${PROFILE.role}`;
const DESCRIPTION =
  "Ayush Kakkar is a data scientist in Toronto turning messy operational data into models, pipelines and dashboards people act on.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f3ec",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s · ${PROFILE.name}` },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: PROFILE.name,
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: "/photos/graduation.jpg",
        width: 840,
        height: 1440,
        alt: "Ayush Kakkar, smiling, in a navy blazer",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};

const PERSON_LD = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: PROFILE.name,
  jobTitle: PROFILE.role,
  url: SITE_URL,
  image: `${SITE_URL}/photos/graduation.jpg`,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Toronto",
    addressRegion: "ON",
    addressCountry: "CA",
  },
  alumniOf: "University of Windsor",
  sameAs: [PROFILE.linkedin],
  knowsAbout: [
    "Data science",
    "NLP",
    "Machine learning",
    "Snowflake",
    "Python",
    "SQL",
    "Power BI",
    "AWS",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${schibsted.variable} ${plex.variable} ${caveat.variable}`}
    >
      <body className="graph-paper min-h-dvh overflow-x-clip font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON_LD) }}
        />
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
