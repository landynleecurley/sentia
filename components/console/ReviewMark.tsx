import type { Sentiment, Channel, SocialSource } from '@/lib/data';
import { sourceForChannel } from '@/lib/data';
import { ScoreFace } from './ScoreFace';
import { SocialLogo } from './SocialLogo';

// A response's identity mark: a sentiment face (green smile / amber flat / rose
// frown) for survey channels, or the source platform's logo for social/online
// reviews — always ringed in the sentiment colour so it reads at a glance.
// `sources` is the vertical's review-platform whitelist (defaults to retail).
export function ReviewMark({
  sentiment,
  channel,
  id,
  sources,
  className = 'h-9 w-9',
}: {
  sentiment: Sentiment;
  channel: Channel;
  id: string;
  sources?: SocialSource[];
  className?: string;
}) {
  const source = sourceForChannel(channel, id, sources);
  if (!source) return <ScoreFace sentiment={sentiment} className={className} />;

  const ring =
    sentiment === 'positive' ? 'ring-pos/70' : sentiment === 'neutral' ? 'ring-neu/70' : 'ring-neg/70';
  return (
    <span
      title={`${source} review`}
      className={`grid shrink-0 place-items-center rounded-full bg-white ring-2 ${ring} ${className}`}
    >
      <SocialLogo source={source} className="h-[62%] w-[62%]" />
    </span>
  );
}
