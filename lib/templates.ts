// Saved reply templates: canned replies an analyst picks from the Respond menu,
// with placeholders filled in for the response at hand. A few come built in;
// ones the analyst writes are kept in the browser (see useTemplates).
import type { Sentiment } from './data';

export type ReplyTemplate = {
  id: string;
  name: string;
  body: string;
  for?: Sentiment | 'review'; // what it's written for; shown first when it fits
  custom?: boolean; // written by the analyst
};

export const PLACEHOLDERS = [
  { key: 'first_name', label: 'First name' },
  { key: 'location', label: 'Location' },
  { key: 'brand', label: 'Brand' },
  { key: 'agent', label: 'Your name' },
] as const;
export type PlaceholderKey = (typeof PLACEHOLDERS)[number]['key'];

export const BUILT_IN_TEMPLATES: ReplyTemplate[] = [
  {
    id: 'thanks',
    name: 'Thank you',
    for: 'positive',
    body: 'Hi {first_name},\n\nThank you for taking the time to share this. It means a lot to the team at {location}, and we’ll make sure they hear it.\n\nSee you soon,\n{agent}, {brand}',
  },
  {
    id: 'apology',
    name: 'Apology and follow-up',
    for: 'negative',
    body: 'Hi {first_name},\n\nI’m sorry, this isn’t the experience we want anyone to have at {location}. I’ve shared your feedback with the team, and I’d like to put it right. Could you reply with the best time to reach you?\n\n{agent}, {brand}',
  },
  {
    id: 'check-in',
    name: 'Checking in',
    for: 'neutral',
    body: 'Hi {first_name},\n\nThanks for your feedback. We’re always looking to do better at {location}, and what you said helps. If there’s anything we could have done to make it a great visit, I’d love to hear it.\n\n{agent}, {brand}',
  },
  {
    id: 'public-review',
    name: 'Public review reply',
    for: 'review',
    body: 'Thank you for your review, {first_name}. We’ve passed your comments to the team at {location}. If you’d like to talk it through, please reach out to us directly and ask for {agent}.\n\n— The {brand} team',
  },
];

/** The template with its placeholders filled; an unknown placeholder is left as written. */
export function fillTemplate(body: string, values: Record<PlaceholderKey, string>): string {
  return body.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? values[k as PlaceholderKey] : m));
}

/**
 * Templates in the order the Respond menu lists them: ones written for this
 * kind of response first (a review's reply, else its sentiment), then the rest.
 */
export function orderTemplates(all: ReplyTemplate[], fit: { sentiment: Sentiment; review: boolean }): ReplyTemplate[] {
  const fits = (t: ReplyTemplate) => (fit.review ? t.for === 'review' : t.for === fit.sentiment);
  return [...all.filter(fits), ...all.filter((t) => !fits(t))];
}

export const TEMPLATES_KEY = 'sentia.replyTemplates';

/** Built-in templates plus the analyst's own, parsed from storage. */
export function parseTemplates(stored: string | null): ReplyTemplate[] {
  let mine: ReplyTemplate[] = [];
  try {
    const v = stored ? JSON.parse(stored) : [];
    if (Array.isArray(v)) mine = v.filter((t) => t && typeof t.name === 'string' && typeof t.body === 'string');
  } catch {
    /* unreadable: just the built-ins */
  }
  return [...BUILT_IN_TEMPLATES, ...mine.map((t) => ({ ...t, custom: true }))];
}
