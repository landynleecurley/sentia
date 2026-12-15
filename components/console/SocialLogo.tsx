import type { IconType } from 'react-icons';
import { FcGoogle } from 'react-icons/fc';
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
} from 'react-icons/si';
import type { SocialSource } from '@/lib/data';

// Authentic brand marks (react-icons) per review source, in brand colour.
// Amazon / OpenTable were removed from Simple Icons, so they use a monogram.
const LOGO: Record<SocialSource, { Icon?: IconType; color: string; mono?: string }> = {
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
};

export function SocialLogo({ source, className = 'h-4 w-4' }: { source: SocialSource; className?: string }) {
  const l = LOGO[source];
  if (l.Icon) {
    return <l.Icon className={className} color={l.color || undefined} title={`${source} review`} aria-label={`${source} review`} />;
  }
  return (
    <span role="img" className={`grid place-items-center ${className}`} title={`${source} review`} aria-label={`${source} review`}>
      <span aria-hidden className="text-[10px] font-extrabold leading-none" style={{ color: l.color }}>
        {l.mono}
      </span>
    </span>
  );
}
