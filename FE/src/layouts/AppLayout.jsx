import { useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Sidebar } from '../components/Sidebar'
import { Topbar } from '../components/Topbar'
import { Assistant } from '../components/Assistant'
import { CommandProvider } from '../context/CommandContext'
import { SocketProvider } from '../context/SocketContext'
import { StudyTimerProvider } from '../context/StudyTimerContext'
import { useTrackRecentPages } from '../hooks/useRecentPages'
import { useHotkey } from '../hooks/useHotkey'
import { usePageMotion } from '../hooks/usePageMotion'
import { SceneBackdrop } from '../components/SceneBackdrop'
import { SceneContext } from '../context/SceneContext'
import { sceneFor } from '../lib/images'

// Inside a desktop-mode window (same-origin iframe): render the page only.
const EMBEDDED = typeof window !== 'undefined' && window.self !== window.top

function AppLayoutInner() {
  const [navOpen, setNavOpen] = useState(false)
  const mainRef = useRef(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  usePageMotion(mainRef, pathname)
  const scene = sceneFor(pathname)
  useTrackRecentPages()
  useHotkey('mod+shift+a', () => navigate('/desktop'))

  if (EMBEDDED) {
    return (
      <SceneContext.Provider value={null}>
        <div className="min-h-dvh bg-bg">
          <div className="ambient" aria-hidden />
          <main ref={mainRef} className="mx-auto max-w-[1240px] px-3 py-4 sm:px-5">
            <Outlet />
          </main>
        </div>
      </SceneContext.Provider>
    )
  }

  return (
    <SceneContext.Provider value={scene}>
    <div className="min-h-dvh bg-bg">
      <div className="ambient" aria-hidden />
      <SceneBackdrop src={scene} />
      <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />

      {navOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setNavOpen(false)}
        />
      )}

      <div className="relative z-[1] lg:pl-[var(--sidebar-w)]">
        <Topbar onMenu={() => setNavOpen(true)} onLaunchpad={() => navigate('/desktop')} />
        <main ref={mainRef} className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>

      <Assistant />
    </div>
    </SceneContext.Provider>
  )
}

export function AppLayout() {
  return (
    <SocketProvider>
      <CommandProvider>
        <StudyTimerProvider>
          <AppLayoutInner />
        </StudyTimerProvider>
      </CommandProvider>
    </SocketProvider>
  )
}
