import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Newsreader, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { ENTRIES, PROFILE, SITE_URL } from "@/content/profile";
import { HERO_FILES } from "@/components/hero/config";

const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
});
const newsreader = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-newsreader",
});
const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

const CITY = PROFILE.location.split(",")[0];
const TITLE = `${PROFILE.name} · ${PROFILE.role}`;
const DESCRIPTION = `${PROFILE.name}, ${PROFILE.role} in ${CITY}. ${PROFILE.line} ${PROFILE.now}`;
const PHOTO = HERO_FILES.hero;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#b0bdc9", // the top of the sky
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
        url: PHOTO.file,
        width: PHOTO.width,
        height: PHOTO.height,
        alt: `${PROFILE.name}, ${PROFILE.role}`,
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
  image: `${SITE_URL}${PHOTO.file}`,
  address: {
    "@type": "PostalAddress",
    addressLocality: CITY,
    addressRegion: "ON",
    addressCountry: "CA",
  },
  worksFor: { "@type": "Organization", name: ENTRIES[0].org },
  alumniOf: "University of Windsor",
  sameAs: [PROFILE.linkedin],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${schibsted.variable} ${newsreader.variable} ${plex.variable}`}
    >
      <body className="min-h-dvh overflow-x-clip font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON_LD) }}
        />
        {children}
      </body>
    </html>
  );
}
