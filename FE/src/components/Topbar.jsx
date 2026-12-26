import { Menu, Search, Sun, Moon, LogOut, LayoutGrid } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useCommand } from '../context/CommandContext'
import { NotificationBell } from '../features/notifications/NotificationBell'
import { Button } from './ui/Button'
import { StudyTimerPill } from '../features/study/StudyTimerPill'
import { ThemePicker } from './ThemePicker'

export function Topbar({ onMenu, onLaunchpad }) {
  const { mode, toggle } = useTheme()
  const { user, logout } = useAuth()
  const command = useCommand()

  return (
    <header className="sticky top-0 z-30 flex h-[var(--topbar-h)] items-center gap-3 border-b border-hairline bg-bg-elevated/70 px-4 backdrop-blur-xl">
      <button
        onClick={onMenu}
        className="rounded-md p-1.5 text-muted hover:bg-surface-hover hover:text-ink lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={18} />
      </button>

      <button
        onClick={command.open}
        className="flex h-9 flex-1 max-w-md items-center gap-2 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-[13px] text-muted hover:text-ink-soft"
      >
        <Search size={15} />
        <span>Search or run a command</span>
        <kbd className="ml-auto rounded border border-hairline px-1.5 py-0.5 font-mono text-[11px] text-muted-soft">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <StudyTimerPill />
        <Button variant="ghost" size="icon" onClick={onLaunchpad} aria-label="Open desktop mode" title="Desktop mode (⌘⇧A)">
          <LayoutGrid size={16} />
        </Button>
        <NotificationBell />
        <ThemePicker />
        <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
          {mode === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </Button>
        {user && (
          <>
            <span className="hidden px-2 text-[13px] text-muted sm:inline">
              {user.name || user.email}
            </span>
            <Button variant="ghost" size="icon" onClick={logout} aria-label="Sign out">
              <LogOut size={16} />
            </Button>
          </>
        )}
      </div>
    </header>
  )
}
