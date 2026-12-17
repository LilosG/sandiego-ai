/** Resolves page references to link cards. A wrong reference fails the build, so related links cannot break. */
import { getEntry } from 'astro:content';
import { landingBySlug } from '../data/landing';
import { corePages } from '../data/core';

export interface Card { href: string; title: string; text: string; meta?: string }

/** Accepts a landing slug ("ai-agents"), a core page ("fix"), or a guide ("guides/file-name"). */
export async function cardFor(ref: string): Promise<Card> {
  if (ref.startsWith('guides/')) {
    const guide = await getEntry('guides', ref.slice('guides/'.length));
    if (guide) return { href: `/guides/${guide.id}`, title: guide.data.title, text: guide.data.description, meta: 'Guide' };
  }
  const landing = landingBySlug(ref);
  if (landing) return { href: `/${landing.slug}`, title: landing.label, text: landing.blurb };
  const core = corePages.find((p) => p.href === `/${ref}`);
  if (core) return core;
  throw new Error(`Unknown page reference "${ref}"`);
}
export const cardsFor = (refs: readonly string[]) => Promise.all(refs.map(cardFor));
