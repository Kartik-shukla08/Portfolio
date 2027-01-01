import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";

export default defineConfig({
  // Update this single line (and public/robots.txt) when you attach a custom domain
  site: "https://kartik-shukla08.vercel.app",
  adapter: vercel(),
  integrations: [
    mdx(),
    react(),
    sitemap({
      filter: (page) => !page.includes("/api/"),
    }),
  ],
  devToolbar: {
    enabled: false,
  },
  markdown: {
    syntaxHighlight: false,
  },
});
