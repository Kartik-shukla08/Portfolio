import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";

export default defineConfig({
  adapter: vercel(),
  integrations: [mdx(), react()],
  devToolbar: {
    enabled: false,
  },
  markdown: {
    syntaxHighlight: false,
  },
});
