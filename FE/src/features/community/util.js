import { Globe2, Lock, Users } from 'lucide-react'

export const VISIBILITY = [
  { value: 'private', label: 'Only me', icon: Lock },
  { value: 'connections', label: 'Connections', icon: Users },
  { value: 'public', label: 'Everyone', icon: Globe2 },
]

/** Deterministic hue from a string — for covers without an image. */
export function hueOf(s = '') {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}
