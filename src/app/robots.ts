import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://siamxo.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard",
          "/dashboard/",
          "/login",
          "/match",
          "/favorites",
          "/*?sort=*",
          "/*?min_price=*",
          "/*?max_price=*",
          "/*?includeSold=*",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
