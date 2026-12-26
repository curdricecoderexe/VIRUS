import { createContext, useContext, useMemo, useState } from 'react'
import { useHotkey } from '../hooks/useHotkey'
import { CommandPalette } from '../components/CommandPalette'

const CommandContext = createContext(null)

/**
 * Owns the command-palette open state and the ⌘K / Ctrl+K shortcut. Any
 * component can call `useCommand().open()` (e.g. the topbar search button or a
 * future "quick add" FAB).
 */
export function CommandProvider({ children }) {
  const [open, setOpen] = useState(false)

  const value = useMemo(
    () => ({
      open: () => setOpen(true),
      close: () => setOpen(false),
      toggle: () => setOpen((v) => !v),
      isOpen: open,
    }),
    [open],
  )

  useHotkey(
    'mod+k',
    (e) => {
      e.preventDefault()
      setOpen((v) => !v)
    },
    { allowInInput: true },
  )

  return (
    <CommandContext.Provider value={value}>
      {children}
      {open && <CommandPalette onClose={() => setOpen(false)} />}
    </CommandContext.Provider>
  )
}

export function useCommand() {
  const ctx = useContext(CommandContext)
  if (!ctx) throw new Error('useCommand must be used within CommandProvider')
  return ctx
}
