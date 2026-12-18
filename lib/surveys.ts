// The questionnaire behind each survey program, and the starting point for a
// new one. Wording follows the vertical (a hotel asks about a stay, a retailer
// about a purchase). Type-only imports keep this file free of the dataset so it
// can be unit tested on its own (surveys.test.ts).
import type { Program } from './data';

export type QType = 'nps' | 'rating' | 'effort' | 'choice' | 'text' | 'yesno';

export type Question = {
  id: string;
  type: QType;
  text: string;
  required: boolean;
  options?: string[];
  skip: string | null; // answer that jumps to the end
};

export type Survey = { name: string; questions: Question[] };

// What the wording needs from the vertical: the moment a transactional survey
// follows ('purchase', 'stay', 'visit') and the usual reasons for a score.
export type SurveyContext = { moment: string; reasons: string[] };

export const TOKEN_KEYS = ['{{first_name}}', '{{location}}', '{{brand}}'] as const;

export const DEFAULT_TEXT: Record<QType, string> = {
  nps: 'How likely are you to recommend {{brand}} to a friend or colleague?',
  rating: 'How satisfied were you with your visit to {{location}}?',
  effort: 'How easy was it to get what you needed from {{brand}}?',
  choice: 'What was the main reason for your score, {{first_name}}?',
  text: 'What could we have done better?',
  yesno: 'Was your issue resolved on the first contact?',
};

const q = (n: number, type: QType, text: string, extra: Partial<Question> = {}): Question => ({
  id: `q${n}`,
  type,
  text,
  required: true,
  skip: null,
  ...extra,
});

/** A blank-slate survey for a new program. */
export function newSurvey(ctx: SurveyContext): Survey {
  return {
    name: `Post-${ctx.moment} experience survey`,
    questions: [
      q(1, 'nps', DEFAULT_TEXT.nps),
      q(2, 'choice', DEFAULT_TEXT.choice, { options: [...ctx.reasons] }),
      q(3, 'text', 'Anything else you’d like to share, {{first_name}}?', { required: false }),
    ],
  };
}

/**
 * The live questionnaire for a program, or null for a listening program,
 * which collects reviews and posts rather than asking anything.
 */
export function surveyFor(program: Program, ctx: SurveyContext): Survey | null {
  const name = program.name;
  switch (name) {
    case 'Relationship NPS':
      return {
        name,
        questions: [
          q(1, 'nps', DEFAULT_TEXT.nps),
          q(2, 'choice', 'What matters most to you about {{brand}}?', { options: [...ctx.reasons] }),
          q(3, 'text', 'What’s one thing we could do better?', { required: false }),
        ],
      };
    case 'Post-purchase NPS':
      return {
        name,
        questions: [
          q(1, 'nps', `Based on your recent ${ctx.moment}, how likely are you to recommend {{brand}} to a friend?`),
          q(2, 'choice', DEFAULT_TEXT.choice, { options: [...ctx.reasons] }),
          q(3, 'text', 'Anything else you’d like to share, {{first_name}}?', { required: false }),
        ],
      };
    case 'Support CSAT':
      return {
        name,
        questions: [
          q(1, 'rating', 'How satisfied were you with the help you got today, {{first_name}}?'),
          q(2, 'yesno', DEFAULT_TEXT.yesno),
          q(3, 'text', DEFAULT_TEXT.text, { required: false }),
        ],
      };
    case 'Onboarding CES':
      return {
        name,
        questions: [
          q(1, 'effort', 'How easy was it to get set up with {{brand}}?'),
          q(2, 'choice', 'Where did you get stuck, if anywhere?', {
            options: ['Creating an account', 'Adding my details', 'Finding my way around', 'Nowhere, it was easy'],
            skip: 'Nowhere, it was easy',
          }),
          q(3, 'text', 'What slowed you down?', { required: false }),
        ],
      };
    case 'Website feedback':
      return {
        name,
        questions: [
          q(1, 'rating', 'How would you rate your visit to our website today?'),
          q(2, 'choice', 'What did you come to do?', {
            options: ['Look around', 'Find information', 'Buy or book', 'Get help'],
          }),
          q(3, 'text', 'Anything we could improve?', { required: false }),
        ],
      };
  }
  if (program.type === 'Listening') return null;
  // A survey program without a bespoke questionnaire falls back to the default.
  return { ...newSurvey(ctx), name };
}
