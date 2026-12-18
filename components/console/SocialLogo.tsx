import type { IconType } from 'react-icons';
import { FcGoogle } from 'react-icons/fc';
import { LuMessageSquareText } from 'react-icons/lu';
import {
  SiFacebook,
  SiYelp,
  SiTrustpilot,
  SiAirbnb,
  SiDoordash,
  SiTripadvisor,
  SiBookingdotcom,
  SiExpedia,
  SiAppstore,
} from 'react-icons/si';
import type { AppPlatform, ResponseSource } from '@/lib/sources';

// Brand marks (react-icons) per review source, in brand colour. A brand logo
// is shown only when the response's source *is* that brand. App reviews show
// the store they were left on (App Store or Google Play); a bare 'App store'
// falls back to a neutral speech bubble, as does anything not in this map.
// Amazon / OpenTable were removed from Simple Icons, so they use a monogram.
type Logo = { Icon?: IconType; color: string; mono?: string };
const LOGO: Partial<Record<ResponseSource | AppPlatform, Logo>> = {
  'App Store': { Icon: SiAppstore, color: '#0D96F6' },
  'Google Play': { Icon: GooglePlay, color: '' },
  Google: { Icon: FcGoogle, color: '' },
  Trustpilot: { Icon: SiTrustpilot, color: '#00B67A' },
  Amazon: { color: '#FF9900', mono: 'a' },
  Facebook: { Icon: SiFacebook, color: '#1877F2' },
  Yelp: { Icon: SiYelp, color: '#FF1A1A' },
  Tripadvisor: { Icon: SiTripadvisor, color: '#00AF87' },
  'Booking.com': { Icon: SiBookingdotcom, color: '#003B95' },
  Expedia: { Icon: SiExpedia, color: '#1D3C6E' },
  Airbnb: { Icon: SiAirbnb, color: '#FF5A5F' },
  OpenTable: { color: '#DA3743', mono: 'OT' },
  DoorDash: { Icon: SiDoordash, color: '#FF3008' },
};
const FALLBACK: Logo = { Icon: LuMessageSquareText, color: '#64748b' };

export function SocialLogo({
  source,
  label = `${source} review`,
  className = 'h-4 w-4',
}: {
  source: ResponseSource | AppPlatform;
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

// Google Play's four-colour play mark (Simple Icons only has it in one colour).
function GooglePlay({ className, title, ...rest }: React.SVGProps<SVGSVGElement> & { title?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" {...rest}>
      {title && <title>{title}</title>}
      <path d="M3.6 2.3 13.4 12l-9.8 9.7a1.6 1.6 0 0 1-.6-1.3V3.6c0-.5.2-1 .6-1.3Z" fill="#4285F4" />
      <path d="M3.6 2.3c.5-.4 1.2-.4 1.8-.1L16.7 8.7 13.4 12Z" fill="#34A853" />
      <path d="M3.6 21.7 13.4 12l3.3 3.3-11.3 6.5c-.6.3-1.3.3-1.8-.1Z" fill="#EA4335" />
      <path d="m16.7 8.7 3.6 2a1.5 1.5 0 0 1 0 2.6l-3.6 2L13.4 12Z" fill="#FBBC04" />
    </svg>
  );
}
