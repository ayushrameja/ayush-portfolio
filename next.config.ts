import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75, 85],
    // The hero stills carry a ?v=<modified time> so a replaced render is picked up at once
    // (components/hero/media.ts); only that folder may be resized.
    localPatterns: [{ pathname: "/assets/hero/**" }],
  },
};

export default nextConfig;
