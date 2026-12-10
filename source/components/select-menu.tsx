'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'

export type SelectMenuOption = {
  value: string
  label: string
  labelClassName?: string
}

type SelectMenuProps = {
  id?: string
  value: string
  options: SelectMenuOption[]
  onChange: (value: string) => void
  ariaLabel?: string
  containerClassName?: string
  triggerClassName?: string
  menuClassName?: string
  renderValue?: (selected: SelectMenuOption | undefined) => ReactNode
  hideChevron?: boolean
}

export function SelectMenu({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  containerClassName,
  triggerClassName,
  menuClassName,
  renderValue,
  hideChevron = false,
}: SelectMenuProps) {
  const generatedId = useId()
  const listId = `${generatedId}-list`
  const containerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const selectedIndex = options.findIndex((option) => option.value === value)
  const [activeIndex, setActiveIndex] = useState(Math.max(selectedIndex, 0))
  const selected = options[selectedIndex]

  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePress)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress)
  }, [open])

  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex])

  const openMenu = () => {
    setActiveIndex(Math.max(selectedIndex, 0))
    setOpen(true)
  }

  const choose = (index: number) => {
    const option = options[index]
    if (option) onChange(option.value)
    setOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.nativeEvent.isComposing) return
    const last = options.length - 1

    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault()
        openMenu()
      }
      return
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((index) => Math.min(index + 1, last))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((index) => Math.max(index - 1, 0))
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(last)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(activeIndex)
        break
      case 'Escape':
        event.preventDefault()
        setOpen(false)
        break
      case 'Tab':
        setOpen(false)
        break
    }
  }

  return (
    <div className={cn('relative', containerClassName)} ref={containerRef}>
      <button
        aria-activedescendant={open ? `${generatedId}-option-${activeIndex}` : undefined}
        aria-controls={listId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        className={cn(
          'flex w-full cursor-pointer items-center justify-between gap-2 text-left font-sans focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          triggerClassName,
        )}
        id={id}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        role="combobox"
        type="button"
      >
        {renderValue ? (
          renderValue(selected)
        ) : (
          <span className="min-w-0 flex-1 truncate">{selected?.label}</span>
        )}
        {!hideChevron && (
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform',
              open && 'rotate-180',
            )}
          />
        )}
      </button>

      {open && (
        <ul
          className={cn(
            'absolute left-0 top-full z-50 mt-1.5 max-h-72 min-w-full overflow-y-auto rounded-xl border border-border bg-card p-1 font-sans text-sm text-foreground shadow-lg',
            menuClassName,
          )}
          id={listId}
          ref={listRef}
          role="listbox"
          tabIndex={-1}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value
            return (
              <li
                aria-selected={isSelected}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2',
                  index === activeIndex && 'bg-muted',
                  isSelected && 'font-semibold',
                )}
                data-index={index}
                id={`${generatedId}-option-${index}`}
                key={option.value || 'empty'}
                onClick={() => choose(index)}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                role="option"
              >
                <span className={cn('whitespace-nowrap', option.labelClassName)}>{option.label}</span>
                {isSelected && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
