import Image from 'next/image'

import { withBasePath } from '@/lib/base-path'
import { cn } from '@/lib/utils'

type BrandLogoProps = {
  className?: string
  imageSrc?: string
  priority?: boolean
}

export function BrandLogo({ className, imageSrc, priority = false }: BrandLogoProps) {
  return (
    <Image
      alt=""
      className={cn('block h-auto object-contain', className)}
      height={224}
      priority={priority}
      sizes="(max-width: 640px) 160px, 208px"
      src={imageSrc ?? withBasePath('/images/getaddshare-logo-transparent.png')}
      unoptimized
      width={954}
    />
  )
}
