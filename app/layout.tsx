import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Sora } from "next/font/google";
import "./globals.css";
import { ENTRIES, PROFILE, SITE_URL } from "@/content/profile";
import { HERO_FILES } from "@/components/hero/config";
import SmoothScroll from "@/components/SmoothScroll";
import Dock from "@/components/Dock";

/*
 * Type, in the family of the sister site (arnold.templio.app) without copying it: a geometric display
 * sans (Sora here, Outfit there), an italic serif for accent words (Instrument Serif), a mono for the
 * data readouts (JetBrains Mono) and Google Sans Flex for body text.
 */
const sora = Sora({ subsets: ["latin"], variable: "--font-sora" });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
});
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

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
      className={`${sora.variable} ${instrument.variable} ${jetbrains.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- Google Sans Flex isn't in next/font yet */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght@6..144,1..1000&display=swap"
        />
      </head>
      <body className="min-h-dvh overflow-x-clip font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON_LD) }}
        />
        <SmoothScroll>{children}</SmoothScroll>
        <Dock />
      </body>
    </html>
  );
}
