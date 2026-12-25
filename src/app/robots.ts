import type { MetadataRoute } from "next";
import { baseUrl, isLive } from "@/lib/seo";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", ...(isLive ? { allow: "/" } : { disallow: "/" }) }, sitemap: `${baseUrl}/sitemap.xml` };
}
