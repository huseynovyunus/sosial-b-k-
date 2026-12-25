import { Cpu, Flag, Globe2, Landmark, Trophy, Users } from 'lucide-react';
import type { ConnectAvatarTone, ConnectCategory } from '../../types/connect';

export const CONNECT_CATEGORY_LIST: ConnectCategory[] = [
  'Dünya',
  'Azərbaycan',
  'Texnologiya',
  'Cəmiyyət',
  'İdman',
  'Mədəniyyət',
];

export const AVATAR_TONE_CLASSES: Record<ConnectAvatarTone, string> = {
  blue: 'bg-gradient-to-br from-[#0E62EC] to-[#073BA3] text-white',
  emerald: 'bg-gradient-to-br from-[#16B947] to-[#0B8A32] text-white',
  purple: 'bg-gradient-to-br from-[#7C2AE8] to-[#5614B0] text-white',
  indigo: 'bg-gradient-to-br from-[#4F46E5] to-[#312E81] text-white',
  rose: 'bg-gradient-to-br from-[#F43F5E] to-[#BE123C] text-white',
  teal: 'bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white',
};

export const AVATAR_TONE_LABELS: Record<ConnectAvatarTone, string> = {
  blue: 'Mavi',
  emerald: 'Yaşıl',
  purple: 'Bənövşəyi',
  indigo: 'İndiqo',
  rose: 'Mərcan',
  teal: 'Firuzəyi',
};

export function ConnectAvatar({
  initials,
  tone,
  size = 'md',
}: {
  initials: string;
  tone: ConnectAvatarTone;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-16 w-16 text-xl'
        : 'h-11 w-11 text-sm';

  return (
    <div
      className={`flex shrink-0 select-none items-center justify-center rounded-full font-bold tracking-tight shadow-sm ${sizeClass} ${AVATAR_TONE_CLASSES[tone]}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

export function CategoryIcon({
  category,
  className = 'h-3.5 w-3.5',
}: {
  category: ConnectCategory;
  className?: string;
}) {
  switch (category) {
    case 'Azərbaycan':
      return <Flag className={`${className} text-[#00A8E8]`} aria-hidden="true" />;
    case 'Texnologiya':
      return <Cpu className={`${className} text-[#475569] dark:text-slate-300`} aria-hidden="true" />;
    case 'Cəmiyyət':
      return <Users className={`${className} text-[#0B63F6]`} aria-hidden="true" />;
    case 'İdman':
      return <Trophy className={`${className} text-[#D97706]`} aria-hidden="true" />;
    case 'Mədəniyyət':
      return <Landmark className={`${className} text-[#7C3AED]`} aria-hidden="true" />;
    default:
      return <Globe2 className={`${className} text-[#64748B]`} aria-hidden="true" />;
  }
}

export function VerifiedBadge() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Təsdiqlənmiş hesab"
      className="shrink-0"
    >
      <path
        d="M12 2.2l2.4 1.9 3.1-.1 1.2 2.8 2.8 1.2-.1 3.1 1.9 2.4-1.9 2.4.1 3.1-2.8 1.2-1.2 2.8-3.1-.1-2.4 1.9-2.4-1.9-3.1.1-1.2-2.8-2.8-1.2.1-3.1L.7 13.5l1.9-2.4-.1-3.1 2.8-1.2 1.2-2.8 3.1.1L12 2.2z"
        fill="#1D88FF"
      />
      <path
        d="M8.5 12.2l2.3 2.3 4.8-5"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
