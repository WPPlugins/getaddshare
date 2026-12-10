'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  MORE_SHARE_NETWORKS,
  type DesktopDockPosition,
  type MoreNetworkId,
  type WidgetAppearance,
} from '@/components/addthis-model'
import {
  getWidgetButtonClassNames,
  getWidgetButtonStyle,
  getWidgetIconClassName,
  getWidgetIconVariant,
} from '@/components/addthis-widget-styles'
import { SocialNetworkIcon } from '@/components/social-network-icon'
import { translate, type Locale } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Placement = 'top' | 'bottom' | 'left' | 'right'

const MENU_GAP = 10
const MENU_MARGIN = 8
const MENU_MAX_WIDTH = 328
const COMPACT_BREAKPOINT = 240
const COMPACT_MARGIN = 4

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function getPlacementOrder(position: DesktopDockPosition, mobile: boolean): Placement[] {
  if (mobile) return ['top', 'bottom', 'left', 'right']
  if (position === 'right-center') return ['left', 'top', 'bottom', 'right']
  if (position === 'left-center') return ['right', 'top', 'bottom', 'left']
  return ['top', 'bottom', 'left', 'right']
}

function computeMenuPosition(
  trigger: DOMRect,
  menu: { width: number; height: number },
  order: Placement[],
) {
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const fits: Record<Placement, boolean> = {
    top: trigger.top - MENU_GAP - menu.height >= MENU_MARGIN,
    bottom: trigger.bottom + MENU_GAP + menu.height <= viewportHeight - MENU_MARGIN,
    left: trigger.left - MENU_GAP - menu.width >= MENU_MARGIN,
    right: trigger.right + MENU_GAP + menu.width <= viewportWidth - MENU_MARGIN,
  }
  const placement = order.find((candidate) => fits[candidate]) ?? 'top'
  const centeredLeft = trigger.left + trigger.width / 2 - menu.width / 2
  const centeredTop = trigger.top + trigger.height / 2 - menu.height / 2
  const horizontal = (left: number) =>
    clamp(left, MENU_MARGIN, viewportWidth - menu.width - MENU_MARGIN)
  const vertical = (top: number) =>
    clamp(top, MENU_MARGIN, viewportHeight - menu.height - MENU_MARGIN)

  if (placement === 'top') {
    return { left: horizontal(centeredLeft), top: vertical(trigger.top - MENU_GAP - menu.height) }
  }
  if (placement === 'bottom') {
    return { left: horizontal(centeredLeft), top: vertical(trigger.bottom + MENU_GAP) }
  }
  if (placement === 'left') {
    return { left: horizontal(trigger.left - MENU_GAP - menu.width), top: vertical(centeredTop) }
  }
  return { left: horizontal(trigger.right + MENU_GAP), top: vertical(centeredTop) }
}

export function MoreShareMenu({
  appearance,
  desktopPosition,
  label,
  labelPlacement,
  layoutKey,
  locale,
  mobile,
  onBlur,
  onHover,
  onOpenChange,
  onSelect,
  showLabel,
}: {
  appearance: WidgetAppearance
  desktopPosition: DesktopDockPosition
  label: string
  labelPlacement: 'left' | 'right'
  layoutKey: string
  locale: Locale
  mobile: boolean
  onBlur: () => void
  onHover: () => void
  onOpenChange: (open: boolean) => void
  onSelect: (network: MoreNetworkId) => void
  showLabel: boolean
}) {
  const t = (source: string) => translate(locale, source)
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null)
  const [compact, setCompact] = useState(false)
  const compactRef = useRef(false)
  const networks = MORE_SHARE_NETWORKS.filter((network) => network.id !== 'sms' || mobile)

  useEffect(() => {
    setPortalTarget(document.body)
  }, [])

  function changeOpen(next: boolean) {
    setOpen(next)
    if (!next) {
      setPosition(null)
      setCompact(false)
      compactRef.current = false
    }
    onOpenChange(next)
  }

  useLayoutEffect(() => {
    if (!open) return

    let frameRequest = 0

    function place(final: boolean) {
      const trigger = triggerRef.current
      const menu = menuRef.current
      if (!trigger || !menu) return

      if (window.innerWidth < COMPACT_BREAKPOINT) {
        // The embedding frame is still dock-sized. Give the host a moment to enlarge it;
        // if it never does (outdated loader script), fall back to an icon column inside the frame.
        if (!final) return
        compactRef.current = true
        setCompact(true)
        setPosition({ left: COMPACT_MARGIN, top: COMPACT_MARGIN })
        return
      }

      if (compactRef.current) {
        // Re-measure after the menu has switched back to its regular width.
        compactRef.current = false
        setCompact(false)
        frameRequest = window.requestAnimationFrame(() => place(false))
        return
      }

      setPosition(
        computeMenuPosition(
          trigger.getBoundingClientRect(),
          { width: menu.offsetWidth, height: menu.offsetHeight },
          getPlacementOrder(desktopPosition, mobile),
        ),
      )
    }

    const handleResize = () => place(false)
    place(false)
    // The embedding frame resizes to the full viewport right after opening, which moves the trigger.
    const settleTimer = window.setTimeout(() => place(false), 120)
    const fallbackTimer = window.setTimeout(() => place(true), 450)
    window.addEventListener('resize', handleResize)
    return () => {
      window.clearTimeout(settleTimer)
      window.clearTimeout(fallbackTimer)
      window.cancelAnimationFrame(frameRequest)
      window.removeEventListener('resize', handleResize)
    }
  }, [open, desktopPosition, mobile, layoutKey])

  const placed = position !== null

  useEffect(() => {
    if (!open || !placed) return
    // A visibility:hidden menu cannot take focus, so wait until it has been positioned.
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true })
  }, [open, placed])

  useEffect(() => {
    if (!open) return
    return () => onOpenChange(false)
    // Only the unmount cleanup is wanted here, so a still-open menu releases the embedding frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      changeOpen(false)
      triggerRef.current?.focus()
      return
    }

    if (event.key === 'Tab') {
      changeOpen(false)
      return
    }

    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    )
    const current = items.indexOf(document.activeElement as HTMLElement)
    let next = -1
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (current + 1) % items.length
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      next = (current - 1 + items.length) % items.length
    }
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = items.length - 1
    if (next === -1) return
    event.preventDefault()
    items[next]?.focus()
  }

  return (
    <>
      <button
        ref={triggerRef}
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={open ? t('Weitere Netzwerke schließen') : t('Weitere Netzwerke öffnen')}
        className={cn(
          getWidgetButtonClassNames(appearance, showLabel, mobile),
          showLabel && labelPlacement === 'left' && 'flex-row-reverse',
          'shrink-0',
        )}
        onBlur={onBlur}
        onClick={() => changeOpen(!open)}
        onFocus={onHover}
        onMouseEnter={onHover}
        style={getWidgetButtonStyle(appearance, 'more')}
        type="button"
      >
        <SocialNetworkIcon
          className={getWidgetIconClassName(appearance, mobile)}
          network="more"
          variant={getWidgetIconVariant(appearance)}
        />
        {showLabel && <span className="whitespace-nowrap">{label}</span>}
      </button>
      {open && portalTarget
        ? createPortal(
            <>
              <div
                aria-hidden="true"
                className="fixed inset-0 z-[60]"
                onContextMenu={(event) => event.preventDefault()}
                onPointerDown={() => changeOpen(false)}
              />
              <div
                ref={menuRef}
                aria-label={t('Weitere Netzwerke zum Teilen')}
                className="fixed z-[61] flex max-h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xl"
                id={menuId}
                onKeyDown={handleMenuKeyDown}
                role="menu"
                style={{
                  left: position?.left ?? 0,
                  top: position?.top ?? 0,
                  visibility: position ? 'visible' : 'hidden',
                  maxHeight: compact ? `calc(100dvh - ${COMPACT_MARGIN * 2}px)` : undefined,
                  width: compact
                    ? `calc(100vw - ${COMPACT_MARGIN * 2}px)`
                    : `min(${MENU_MAX_WIDTH}px, calc(100vw - ${MENU_MARGIN * 2}px))`,
                }}
              >
                {!compact && (
                  <p className="border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t('Weitere Netzwerke')}
                  </p>
                )}
                <div
                  className={cn(
                    'grid gap-1 overflow-y-auto',
                    compact ? 'grid-cols-1 p-1' : 'grid-cols-2 p-2',
                  )}
                >
                  {networks.map((network) => (
                    <button
                      key={network.id}
                      aria-label={`${t('Seite teilen über')} ${network.label}`}
                      className={cn(
                        'flex min-h-11 items-center gap-2.5 rounded-lg py-2 text-left text-sm font-medium transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        compact ? 'justify-center px-0' : 'px-3',
                      )}
                      title={compact ? network.label : undefined}
                      onClick={() => {
                        changeOpen(false)
                        onSelect(network.id)
                      }}
                      role="menuitem"
                      tabIndex={-1}
                      type="button"
                    >
                      <SocialNetworkIcon
                        className="size-5 shrink-0"
                        network={network.id}
                        variant="brand"
                      />
                      {!compact && <span className="truncate">{network.label}</span>}
                    </button>
                  ))}
                </div>
              </div>
            </>,
            portalTarget,
          )
        : null}
    </>
  )
}
