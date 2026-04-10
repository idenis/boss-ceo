import { type ReactNode } from 'react';
import { cx } from './cx';

const sizeStyles = {
  xs:  { wrapper: 'size-6 text-[10px]', status: 'size-1.5 ring-[1.5px]' },
  sm:  { wrapper: 'size-8 text-xs',     status: 'size-2 ring-[1.5px]' },
  md:  { wrapper: 'size-10 text-sm',    status: 'size-2.5 ring-2' },
  lg:  { wrapper: 'size-12 text-base',  status: 'size-3 ring-2' },
  xl:  { wrapper: 'size-14 text-lg',    status: 'size-3.5 ring-2' },
  '2xl': { wrapper: 'size-16 text-xl', status: 'size-4 ring-2' },
} as const;

export type AvatarSize = keyof typeof sizeStyles;

const statusColors = {
  online:  'bg-emerald-500',
  offline: 'bg-gray-300',
  busy:    'bg-red-500',
  away:    'bg-amber-400',
} as const;

export type AvatarStatus = keyof typeof statusColors;

export interface AvatarProps {
  src?: string;
  alt?: string;
  initials?: string;
  size?: AvatarSize;
  status?: AvatarStatus;
  verified?: boolean;
  className?: string;
  color?: string; // background color for initials
  children?: ReactNode;
}

function getInitialsBg(initials: string): string {
  const colors = [
    'bg-[#5DCAA5]/20 text-[#0F8A8A]',
    'bg-violet-100 text-violet-700',
    'bg-amber-100 text-amber-700',
    'bg-blue-100 text-blue-700',
    'bg-pink-100 text-pink-700',
    'bg-orange-100 text-orange-700',
  ];
  const idx = (initials.charCodeAt(0) || 0) % colors.length;
  return colors[idx];
}

export const Avatar = ({
  src,
  alt,
  initials,
  size = 'md',
  status,
  verified,
  className,
  color,
}: AvatarProps) => {
  const { wrapper, status: statusSize } = sizeStyles[size];
  const initialsColor = color || (initials ? getInitialsBg(initials) : 'bg-gray-100 text-gray-600');

  return (
    <div className={cx('relative inline-flex shrink-0', className)}>
      <div
        className={cx(
          'flex items-center justify-center rounded-full overflow-hidden font-semibold',
          wrapper,
          !src && initialsColor,
        )}
      >
        {src ? (
          <img src={src} alt={alt || initials || ''} className="size-full object-cover" />
        ) : (
          <span>{initials || '?'}</span>
        )}
      </div>

      {/* Status indicator */}
      {status && (
        <span
          className={cx(
            'absolute bottom-0 right-0 rounded-full ring-white',
            statusSize,
            statusColors[status],
          )}
        />
      )}

      {/* Verified badge */}
      {verified && (
        <span className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-[#0F8A8A] ring-2 ring-white">
          <svg viewBox="0 0 12 12" className="size-2.5 text-white" fill="none">
            <path d="M2 6l2.5 2.5L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </div>
  );
};

Avatar.displayName = 'Avatar';
