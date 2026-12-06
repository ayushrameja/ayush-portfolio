import type { MetadataRoute } from "next";
import { CASES } from "@/content/cases";
import { SITE_URL } from "@/content/profile";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_URL }, { url: `${SITE_URL}/resume` }, ...CASES.map((c) => ({ url: `${SITE_URL}/cases/${c.slug}` }))];
}
