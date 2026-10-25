import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://instasave.app";
  const locales = ["en", "ru", "uz"];
  const routes = [
    "",
    "/instagram-reels-downloader",
    "/instagram-photo-downloader",
    "/instagram-carousel-downloader",
    "/how-to-download-instagram-videos",
    "/faq",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/copyright",
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const route of routes) {
      entries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: route === "" ? "daily" : "weekly",
        priority: route === "" ? 1.0 : 0.8,
      });
    }
  }

  return entries;
}
