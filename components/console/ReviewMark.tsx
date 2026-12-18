import type { Sentiment, Channel } from '@/lib/data';
import { RETAIL_SOURCES } from '@/lib/data';
import { sourceDetail, type ReviewConfig } from '@/lib/sources';
import { LuStar } from 'react-icons/lu';
import { ScoreFace } from './ScoreFace';
import { SocialLogo } from './SocialLogo';

// A response's identity mark, titled with where it came from ("Review on our
// Google Business Profile"). Resolved source first, then channel:
//  - a known platform → its logo (App Store or Google Play for app reviews)
//  - a review with no known site → a generic star
//  - our own channels (email, SMS, in-app, web, phone) → a sentiment face
// Platform marks are ringed in the sentiment colour so lists read at a glance;
// ring="neutral" drops that where the score is already shown beside it.
// `sources` is the vertical's review sites and online store (defaults to retail);
// `segment` picks the location, so an online-store review isn't on Google.
export function ReviewMark({
  sentiment,
  channel,
  program,
  id,
  segment,
  sources = { reviewSources: RETAIL_SOURCES },
  ring = 'sentiment',
  className = 'h-9 w-9',
}: {
  sentiment: Sentiment;
  channel: Channel;
  program: string;
  id: string;
  segment?: string;
  sources?: ReviewConfig;
  ring?: 'sentiment' | 'neutral';
  className?: string;
}) {
  const ringClass =
    ring === 'neutral'
      ? 'ring-1 ring-inset ring-line'
      : `ring-2 ring-inset ${sentiment === 'positive' ? 'ring-pos/70' : sentiment === 'neutral' ? 'ring-neu/70' : 'ring-neg/70'}`;

  if (channel !== 'Review') return <ScoreFace sentiment={sentiment} className={className} />;

  const d = sourceDetail({ id, channel, program, segment }, sources)!;
  const source = d.mark;
  const noun = d.detail;
  const Generic = LuStar;
  return (
    <span title={noun} className={`grid shrink-0 place-items-center rounded-full bg-white ${ringClass} ${className}`}>
      {source ? (
        <SocialLogo source={source} label={noun} className="h-[62%] w-[62%]" />
      ) : (
        <Generic className="h-[58%] w-[58%] text-muted" role="img" aria-label={noun} />
      )}
    </span>
  );
}
