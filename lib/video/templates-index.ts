// ─────────────────────────────────────────────────────────────
// BOSS Video · Template Index
// Unified export of all video template categories.
// ─────────────────────────────────────────────────────────────

import { BUSINESS_TEMPLATES } from './templates-business';
import { SOCIAL_TEMPLATES } from './templates-social';
import { MARKETING_TEMPLATES } from './templates-marketing';
import { EDUCATION_TEMPLATES } from './templates-education';
import { REALESTATE_TEMPLATES } from './templates-realestate';
import { EVENT_TEMPLATES } from './templates-events';
import { INTROS_TEMPLATES } from './templates-intros';

export type { VideoTemplate, TemplateScene } from './templates-business';

export {
  BUSINESS_TEMPLATES,
  SOCIAL_TEMPLATES,
  MARKETING_TEMPLATES,
  EDUCATION_TEMPLATES,
  REALESTATE_TEMPLATES,
  EVENT_TEMPLATES,
  INTROS_TEMPLATES,
};

export const ALL_TEMPLATES = [
  ...BUSINESS_TEMPLATES,
  ...SOCIAL_TEMPLATES,
  ...MARKETING_TEMPLATES,
  ...EDUCATION_TEMPLATES,
  ...REALESTATE_TEMPLATES,
  ...EVENT_TEMPLATES,
  ...INTROS_TEMPLATES,
];

export const TEMPLATE_CATEGORIES = [
  { id: 'business',   name: 'Business',         icon: '💼', count: 20 },
  { id: 'social',     name: 'Social Media',      icon: '📱', count: 20 },
  { id: 'marketing',  name: 'Marketing',         icon: '📣', count: 15 },
  { id: 'education',  name: 'Education',         icon: '🎓', count: 10 },
  { id: 'realestate', name: 'Real Estate',       icon: '🏠', count: 10 },
  { id: 'events',     name: 'Events',            icon: '🎉', count: 10 },
  { id: 'intros',     name: 'Intros & Outros',   icon: '🎬', count: 10 },
] as const;

export type TemplateCategoryId = typeof TEMPLATE_CATEGORIES[number]['id'];

/** Return all templates in a given category. */
export function getTemplatesByCategory(category: string) {
  return ALL_TEMPLATES.filter((t) => t.category === category);
}

/** Return all templates matching a tier ('free' or 'pro'). */
export function getTemplatesByTier(tier: 'free' | 'pro') {
  return ALL_TEMPLATES.filter((t) => t.tier === tier);
}

/** Full-text search across name, description, and tags. */
export function searchTemplates(query: string) {
  const q = query.toLowerCase().trim();
  if (!q) return ALL_TEMPLATES;
  return ALL_TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.tags.some((tag) => tag.toLowerCase().includes(q))
  );
}

/** Look up a single template by its ID. Returns undefined if not found. */
export function getTemplateById(id: string) {
  return ALL_TEMPLATES.find((t) => t.id === id);
}

/** Return templates filtered by aspect ratio. */
export function getTemplatesByAspectRatio(ratio: '16:9' | '9:16' | '1:1') {
  return ALL_TEMPLATES.filter((t) => t.aspectRatio === ratio);
}

/** Return templates filtered by animation style ID. */
export function getTemplatesByStyle(styleId: string) {
  return ALL_TEMPLATES.filter((t) => t.style === styleId);
}

/** Return templates whose total duration falls within a range (seconds, inclusive). */
export function getTemplatesByDuration(minSeconds: number, maxSeconds: number) {
  return ALL_TEMPLATES.filter(
    (t) => t.duration >= minSeconds && t.duration <= maxSeconds
  );
}
