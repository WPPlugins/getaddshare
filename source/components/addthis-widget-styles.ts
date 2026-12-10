import type { CSSProperties } from 'react'

import type {
  SocialNetworkId,
  WidgetAppearance,
} from '@/components/addthis-model'
import { cn } from '@/lib/utils'

const platformColors: Partial<Record<SocialNetworkId, string>> = {
  facebook: '#1877F2',
  x: '#000000',
  linkedin: '#0A66C2',
  whatsapp: '#25D366',
  pinterest: '#BD081C',
  telegram: '#229ED9',
  instagram: '#C13584',
  tiktok: '#000000',
  youtube: '#FF0033',
  threads: '#000000',
  bluesky: '#0085FF',
  reddit: '#FF4500',
  tumblr: '#36465D',
  flipboard: '#E12828',
  xing: '#006567',
  vk: '#0077FF',
  line: '#06C755',
  hackernews: '#FF6600',
  sms: '#34C759',
}

const sizeClasses = {
  small: 'min-h-8 gap-2 px-2.5 text-sm',
  medium: 'min-h-10 gap-2.5 px-3 text-sm',
  large: 'min-h-12 gap-3 px-4 text-base',
}

const iconSizes = {
  small: 'size-4',
  medium: 'size-4',
  large: 'size-5',
}

export function getWidgetButtonClassNames(
  appearance: WidgetAppearance,
  showLabels = appearance.showLabels,
  mobile = false,
) {
  const shapeClass =
    appearance.shape === 'circle'
      ? showLabels
        ? 'rounded-full'
        : 'aspect-square rounded-full px-0'
      : appearance.shape === 'square'
        ? 'rounded-md'
        : 'rounded-xl'

  const styleClass = {
    brand: 'text-card hover:opacity-90',
    filled: 'bg-primary text-primary-foreground hover:bg-primary/90',
    outline: 'border border-border bg-card text-foreground hover:bg-muted',
    minimal: 'bg-transparent text-foreground hover:bg-muted',
  }[appearance.style]

  const iconOnlyCircleSize = {
    small: 'size-8',
    medium: 'size-10',
    large: 'size-12',
  }[appearance.size]

  return cn(
    'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    mobile && !showLabels
      ? 'aspect-square w-full min-w-0 px-0'
      : showLabels || appearance.shape !== 'circle'
        ? sizeClasses[appearance.size]
        : iconOnlyCircleSize,
    shapeClass,
    styleClass,
  )
}

export function getWidgetButtonStyle(
  appearance: WidgetAppearance,
  network: SocialNetworkId,
): CSSProperties | undefined {
  if (appearance.style !== 'brand') return undefined

  return { backgroundColor: platformColors[network] ?? 'var(--primary)' }
}

export function getWidgetIconClassName(appearance: WidgetAppearance, mobile = false) {
  return `${mobile ? 'size-[56%]' : iconSizes[appearance.size]} shrink-0`
}

export function getWidgetIconVariant(
  appearance: WidgetAppearance,
): 'brand' | 'mono' | 'white' {
  if (appearance.style === 'brand' || appearance.style === 'filled') return 'white'
  return appearance.iconColor
}
