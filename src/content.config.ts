import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** To publish a guide, add a Markdown file to src/content/guides. The file name is the URL. */
const guides = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guides' }),
  schema: z.object({
    /** Page heading. */
    title: z.string(),
    metaTitle: z.string().max(65),
    description: z.string().max(160),
    published: z.coerce.date(),
    updated: z.coerce.date(),
    /** The direct answer, shown first. */
    answer: z.string(),
    faqs: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    /** Slugs from src/data/landing.ts. */
    related: z.array(z.string()).default([]),
  }),
});

export const collections = { guides };
