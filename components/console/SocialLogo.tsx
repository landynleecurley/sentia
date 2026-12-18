import type { IconType } from 'react-icons';
import { FcGoogle } from 'react-icons/fc';
import { LuMessageSquareText } from 'react-icons/lu';
import { TbDeviceMobileStar } from 'react-icons/tb';
import {
  SiFacebook,
  SiInstagram,
  SiYelp,
  SiTrustpilot,
  SiAirbnb,
  SiDoordash,
  SiTripadvisor,
  SiBookingdotcom,
  SiExpedia,
  SiTiktok,
  SiX,
} from 'react-icons/si';
import type { ResponseSource } from '@/lib/sources';

// Brand marks (react-icons) per review source, in brand colour. A brand logo
// is shown only when the response's source *is* that brand. App store reviews
// get a generic phone-with-star (no Apple or Google marks), and anything not in
// this map gets a neutral speech bubble.
// Amazon / OpenTable were removed from Simple Icons, so they use a monogram.
const LOGO: Record<ResponseSource, { Icon?: IconType; color: string; mono?: string }> = {
  'App store': { Icon: TbDeviceMobileStar, color: '#475569' },
  Google: { Icon: FcGoogle, color: '' },
  Trustpilot: { Icon: SiTrustpilot, color: '#00B67A' },
  Amazon: { color: '#FF9900', mono: 'a' },
  Facebook: { Icon: SiFacebook, color: '#1877F2' },
  Instagram: { Icon: SiInstagram, color: '#E4405F' },
  Yelp: { Icon: SiYelp, color: '#FF1A1A' },
  Tripadvisor: { Icon: SiTripadvisor, color: '#00AF87' },
  'Booking.com': { Icon: SiBookingdotcom, color: '#003B95' },
  Expedia: { Icon: SiExpedia, color: '#1D3C6E' },
  Airbnb: { Icon: SiAirbnb, color: '#FF5A5F' },
  OpenTable: { color: '#DA3743', mono: 'OT' },
  DoorDash: { Icon: SiDoordash, color: '#FF3008' },
  TikTok: { Icon: SiTiktok, color: '#000000' },
  X: { Icon: SiX, color: '#000000' },
};
const FALLBACK = { Icon: LuMessageSquareText, color: '#64748b' };

export function SocialLogo({
  source,
  label = `${source} review`,
  className = 'h-4 w-4',
}: {
  source: ResponseSource;
  label?: string;
  className?: string;
}) {
  const l = LOGO[source] ?? FALLBACK;
  if (l.Icon) {
    return <l.Icon className={className} color={l.color || undefined} title={label} aria-label={label} />;
  }
  return (
    <span role="img" className={`grid place-items-center ${className}`} title={label} aria-label={label}>
      <span aria-hidden className="text-[10px] font-extrabold leading-none" style={{ color: l.color }}>
        {l.mono}
      </span>
    </span>
  );
}
