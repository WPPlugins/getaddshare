'use client'

import { Ellipsis, Link2, Mail, MessageSquareText } from 'lucide-react'
import {
  siBluesky,
  siFacebook,
  siFlipboard,
  siInstagram,
  siLine,
  siPinterest,
  siReddit,
  siTelegram,
  siThreads,
  siTiktok,
  siTumblr,
  siVk,
  siWhatsapp,
  siX,
  siXing,
  siYcombinator,
  siYoutube,
  type SimpleIcon,
} from 'simple-icons'

import type { SocialNetworkId } from '@/components/addthis-model'
import { cn } from '@/lib/utils'

export type SocialIconVariant = 'brand' | 'mono' | 'white'

type BrandNetworkId = Exclude<SocialNetworkId, 'email' | 'copy' | 'more' | 'sms'>

const brandIcons: Partial<Record<BrandNetworkId, SimpleIcon>> = {
  reddit: siReddit,
  tumblr: siTumblr,
  flipboard: siFlipboard,
  xing: siXing,
  vk: siVk,
  line: siLine,
  hackernews: siYcombinator,
  facebook: siFacebook,
  x: siX,
  whatsapp: siWhatsapp,
  pinterest: siPinterest,
  telegram: siTelegram,
  instagram: siInstagram,
  tiktok: siTiktok,
  youtube: siYoutube,
  threads: siThreads,
  bluesky: siBluesky,
}

const linkedinBrandColor = '#0A66C2'

export function SocialNetworkIcon({
  network,
  variant = 'brand',
  className,
}: {
  network: SocialNetworkId
  variant?: SocialIconVariant
  className?: string
}) {
  const lineIconColor = variant === 'white' ? '#ffffff' : undefined

  if (network === 'email') {
    return <Mail aria-hidden="true" className={className} color={lineIconColor} />
  }

  if (network === 'copy') {
    return <Link2 aria-hidden="true" className={className} color={lineIconColor} />
  }

  if (network === 'more') {
    return <Ellipsis aria-hidden="true" className={className} color={lineIconColor} />
  }

  if (network === 'sms') {
    return (
      <MessageSquareText
        aria-hidden="true"
        className={className}
        color={lineIconColor ?? (variant === 'brand' ? '#34C759' : undefined)}
      />
    )
  }

  const brandNetwork = network as BrandNetworkId
  const icon = brandIcons[brandNetwork]
  const iconColor =
    variant === 'white'
      ? '#ffffff'
      : variant === 'brand'
        ? icon
          ? `#${icon.hex}`
          : linkedinBrandColor
        : 'currentColor'

  if (brandNetwork === 'linkedin') {
    return (
      <span
        aria-hidden="true"
        className={cn('flex shrink-0 items-center justify-center font-sans text-[0.7em] font-extrabold leading-none', className)}
        style={{ color: iconColor }}
      >
        in
      </span>
    )
  }

  if (!icon) return <Link2 aria-hidden="true" className={className} />

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill={iconColor}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={icon.path} />
    </svg>
  )
}
