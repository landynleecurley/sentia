import type { Sentiment, Channel, ReviewSite } from '@/lib/data';
import { RETAIL_SOURCES } from '@/lib/data';
import { sourceDetail } from '@/lib/sources';
import { LuStar } from 'react-icons/lu';
import { ScoreFace } from './ScoreFace';
import { SocialLogo } from './SocialLogo';

// A response's identity mark, titled with where it came from ("Review on our
// Google Business Profile"). Resolved source first, then channel:
//  - a known platform → its logo (generic phone-with-star for app stores)
//  - a review with no known site → a generic star
//  - our own channels (email, SMS, in-app, web, phone) → a sentiment face
// Platform marks are ringed in the sentiment colour so lists read at a glance;
// ring="neutral" drops that where the score is already shown beside it.
// `sources` is the vertical's review-platform whitelist (defaults to retail).
export function ReviewMark({
  sentiment,
  channel,
  program,
  id,
  sources = RETAIL_SOURCES,
  ring = 'sentiment',
  className = 'h-9 w-9',
}: {
  sentiment: Sentiment;
  channel: Channel;
  program: string;
  id: string;
  sources?: ReviewSite[];
  ring?: 'sentiment' | 'neutral';
  className?: string;
}) {
  if (channel !== 'Review') return <ScoreFace sentiment={sentiment} className={className} />;

  const d = sourceDetail({ id, channel, program }, sources)!;
  const source = d.platform;
  const noun = d.detail;
  const ringClass =
    ring === 'neutral'
      ? 'ring-1 ring-line'
      : `ring-2 ${sentiment === 'positive' ? 'ring-pos/70' : sentiment === 'neutral' ? 'ring-neu/70' : 'ring-neg/70'}`;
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
