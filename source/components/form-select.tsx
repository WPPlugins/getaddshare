'use client'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type FormSelectOption = { value: string; label: string }

type FormSelectProps = {
  id?: string
  value: string
  onChange: (value: string) => void
  options: FormSelectOption[]
  className?: string
  invalid?: boolean
  describedBy?: string
  ariaLabel?: string
}

export function FormSelect({ id, value, onChange, options, className, invalid, describedBy, ariaLabel }: FormSelectProps) {
  const selected = options.find((option) => option.value === value)

  return (
    <Select items={options} onValueChange={(next) => onChange(next ?? '')} value={value}>
      <SelectTrigger
        aria-describedby={describedBy}
        aria-invalid={invalid ? true : undefined}
        aria-label={ariaLabel}
        className={cn(
          'min-h-10 w-full rounded-lg border-border bg-background px-3 font-sans text-sm text-foreground',
          !value && 'text-muted-foreground',
          className,
        )}
        id={id}
      >
        <SelectValue>{selected?.label ?? ''}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-72 font-sans">
        {options.map((option) => (
          <SelectItem className="min-h-9 text-sm" key={option.value || '__empty'} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
