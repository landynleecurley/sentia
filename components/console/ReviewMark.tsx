import type { Sentiment, Channel, SocialSource } from '@/lib/data';
import { RETAIL_SOURCES } from '@/lib/data';
import { sourceDetail } from '@/lib/sources';
import { LuMessageCircle, LuStar } from 'react-icons/lu';
import { ScoreFace } from './ScoreFace';
import { SocialLogo } from './SocialLogo';

// A response's identity mark, titled with where it came from ("Comment on our
// Instagram post"). Resolved source first, then channel:
//  - a known platform → its logo (generic phone-with-star for app stores)
//  - Social / Review with no known platform → a generic bubble / star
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
  sources?: SocialSource[];
  ring?: 'sentiment' | 'neutral';
  className?: string;
}) {
  const isPlatform = channel === 'Social' || channel === 'Review';
  if (!isPlatform) return <ScoreFace sentiment={sentiment} className={className} />;

  const d = sourceDetail({ id, channel, program }, sources)!;
  const source = d.platform;
  const noun = d.detail;
  const ringClass =
    ring === 'neutral'
      ? 'ring-1 ring-line'
      : `ring-2 ${sentiment === 'positive' ? 'ring-pos/70' : sentiment === 'neutral' ? 'ring-neu/70' : 'ring-neg/70'}`;
  const Generic = channel === 'Social' ? LuMessageCircle : LuStar;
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
