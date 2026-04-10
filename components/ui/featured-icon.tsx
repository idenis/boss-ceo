import { type FC, type HTMLAttributes, type ReactNode, isValidElement } from 'react';
import { cx } from './cx';

// ── Size styles ───────────────────────────────────────────────────────────────
const iconSizes = {
  sm: { wrapper: 'size-8', icon: 'size-4' },
  md: { wrapper: 'size-10', icon: 'size-5' },
  lg: { wrapper: 'size-12', icon: 'size-6' },
  xl: { wrapper: 'size-14', icon: 'size-7' },
} as const;

// ── Theme + color combinations ────────────────────────────────────────────────
const themeStyles = {
  light: {
    base: 'rounded-full',
    colors: {
      brand:   'bg-[#5DCAA5]/15 text-[#0F8A8A]',
      teal:    'bg-[#5DCAA5]/15 text-[#5DCAA5]',
      gray:    'bg-gray-100 text-gray-600',
      error:   'bg-red-100 text-red-600',
      warning: 'bg-amber-100 text-amber-600',
      success: 'bg-emerald-100 text-emerald-600',
      purple:  'bg-violet-100 text-violet-600',
      blue:    'bg-blue-100 text-blue-600',
      pink:    'bg-pink-100 text-pink-600',
      orange:  'bg-orange-100 text-orange-600',
      amber:   'bg-amber-100 text-amber-600',
      coral:   'bg-orange-100 text-orange-700',
    },
  },
  dark: {
    base: 'text-white shadow-sm',
    colors: {
      brand:   'bg-[#0F8A8A] rounded-lg',
      teal:    'bg-[#5DCAA5] rounded-lg',
      gray:    'bg-gray-700 rounded-lg',
      error:   'bg-red-600 rounded-lg',
      warning: 'bg-amber-500 rounded-lg',
      success: 'bg-emerald-600 rounded-lg',
      purple:  'bg-violet-600 rounded-lg',
      blue:    'bg-blue-600 rounded-lg',
      pink:    'bg-pink-600 rounded-lg',
      orange:  'bg-orange-600 rounded-lg',
      amber:   'bg-amber-500 rounded-lg',
      coral:   'bg-orange-700 rounded-lg',
    },
  },
  modern: {
    base: 'bg-white shadow-sm ring-1 ring-gray-200 ring-inset rounded-lg',
    colors: {
      brand:   'text-[#0F8A8A]',
      teal:    'text-[#5DCAA5]',
      gray:    'text-gray-500',
      error:   'text-red-600',
      warning: 'text-amber-600',
      success: 'text-emerald-600',
      purple:  'text-violet-600',
      blue:    'text-blue-600',
      pink:    'text-pink-600',
      orange:  'text-orange-600',
      amber:   'text-amber-600',
      coral:   'text-orange-700',
    },
  },
  outline: {
    base: 'rounded-full',
    colors: {
      brand:   'text-[#0F8A8A]',
      teal:    'text-[#5DCAA5]',
      gray:    'text-gray-500',
      error:   'text-red-600',
      warning: 'text-amber-600',
      success: 'text-emerald-600',
      purple:  'text-violet-600',
      blue:    'text-blue-600',
      pink:    'text-pink-600',
      orange:  'text-orange-600',
      amber:   'text-amber-600',
      coral:   'text-orange-700',
    },
  },
} as const;

export type FeaturedIconTheme = keyof typeof themeStyles;
export type FeaturedIconColor = keyof (typeof themeStyles)['light']['colors'];
export type FeaturedIconSize = keyof typeof iconSizes;

export interface FeaturedIconProps {
  icon?: FC<HTMLAttributes<SVGElement>> | ReactNode;
  size?: FeaturedIconSize;
  color?: FeaturedIconColor;
  theme?: FeaturedIconTheme;
  className?: string;
  children?: ReactNode;
}

export const FeaturedIcon = ({
  icon: Icon,
  size = 'md',
  color = 'brand',
  theme = 'light',
  className,
  children,
}: FeaturedIconProps) => {
  const themeBase = themeStyles[theme].base;
  const colorClass = (themeStyles[theme].colors as Record<string, string>)[color] ?? themeStyles[theme].colors.brand;
  const { wrapper, icon: iconSize } = iconSizes[size];

  return (
    <div
      data-featured-icon
      className={cx(
        'relative flex shrink-0 items-center justify-center',
        wrapper,
        themeBase,
        colorClass,
        className,
      )}
    >
      {Icon && typeof Icon === 'function' && (
        <Icon className={cx(iconSize, 'shrink-0')} />
      )}
      {Icon && isValidElement(Icon) && Icon}
      {children}
    </div>
  );
};

FeaturedIcon.displayName = 'FeaturedIcon';
