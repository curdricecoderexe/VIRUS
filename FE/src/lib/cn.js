import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merge conditional class lists, de-duplicating conflicting Tailwind utilities. */
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}
