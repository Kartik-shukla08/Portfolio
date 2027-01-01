import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const writing = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/writing" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      year: z.number(),
      readTime: z.string(),
      contextTag: z.string(),
      kickerSuffix: z.string().optional(),
      repoUrl: z.string().url().optional(),
      indexTag: z.string().optional(),
      homeTeaser: z.string().optional(),
      teaser: z.string(),
      tldr: z.string(),
      order: z.number(),
      previewImage: image().optional(),
      prevSlug: z.string().optional(),
      nextSlug: z.string().optional(),
      nextLabel: z.string().optional(),
      signoffLead: z.string().optional(),
      signoffText: z.string().optional(),
      signoffIncludeGithub: z.boolean().optional(),
    }),
});

export const collections = { writing };
