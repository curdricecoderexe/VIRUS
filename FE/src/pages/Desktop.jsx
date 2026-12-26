import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import {
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  ImageIcon,
  Lock,
  LogOut,
  Moon,
  Power,
  Search,
  Settings,
  SquareTerminal,
  Sun,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { APPS, DOCK_DEFAULT, WALLPAPERS, appById, searchApps } from '../features/desktop/apps'
import { Window } from '../features/desktop/Window'
import { Terminal } from '../features/desktop/Terminal'
import { Avatar } from '../features/community/bits'
import { NAV_SECTIONS } from '../lib/nav'
import { photo } from '../lib/images'
import { cn } from '../lib/cn'

const PANEL_H = 34
const DOCK_H = 84
const WORKSPACES = 3
const SESSION_KEY = 'pos.desktop.session.v1'
const PREFS_KEY = 'pos.desktop.prefs.v1'
const DESKTOP_ICONS = ['dashboard', 'brain', 'explore', 'library', 'connect', 'terminal']

const load = (k, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fallback
  } catch {
    return fallback
  }
}
const save = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* private mode */
  }
}

function useViewport() {
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return vp
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])
  return now
}

function useBattery() {
  const [b, setB] = useState(null)
  useEffect(() => {
    let batt
    const upd = () => setB({ level: batt.level, charging: batt.charging })
    navigator.getBattery?.().then((x) => {
      batt = x
      upd()
      x.addEventListener('levelchange', upd)
      x.addEventListener('chargingchange', upd)
    })
    return () => {
      batt?.removeEventListener('levelchange', upd)
      batt?.removeEventListener('chargingchange', upd)
    }
  }, [])
  return b
}

function useOnline() {
  const [on, setOn] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOn(true)
    const down = () => setOn(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  return on
}

function AppIcon({ app, size = 48, className }) {
  const Icon = app.icon
  return (
    <span
      className={cn('relative grid shrink-0 place-items-center rounded-[28%] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_8px_20px_-8px_rgba(0,0,0,.6)]', className)}
      style={{ width: size, height: size, background: `linear-gradient(145deg, ${app.tint[0]}, ${app.tint[1]})` }}
    >
      <Icon size={size * 0.48} strokeWidth={1.8} />
      <span className="pointer-events-none absolute inset-0 rounded-[28%] bg-gradient-to-b from-white/25 to-transparent to-50%" />
    </span>
  )
}

function MiniCalendar({ now }) {
  const [month, setMonth] = useState(() => startOfMonth(now))
  const days = []
  for (let d = startOfWeek(month, { weekStartsOn: 1 }); d <= endOfWeek(endOfMonth(month), { weekStartsOn: 1 }); d = addDays(d, 1)) days.push(d)
  return (
    <div className="w-72">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[13px] font-semibold">{format(month, 'MMMM yyyy')}</p>
        <div className="flex gap-1">
          <button type="button" onClick={() => setMonth((m) => startOfMonth(addDays(m, -1)))} className="grid h-6 w-6 place-items-center rounded-md hover:bg-white/10" aria-label="Previous month">
            <ChevronLeft size={14} />
          </button>
          <button type="button" onClick={() => setMonth((m) => startOfMonth(addDays(endOfMonth(m), 1)))} className="grid h-6 w-6 place-items-center rounded-md hover:bg-white/10" aria-label="Next month">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[11.5px]">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className="py-1 text-white/45">
            {d}
          </span>
        ))}
        {days.map((d) => (
          <span key={d.toISOString()} className={cn('grid h-8 place-items-center rounded-lg', isSameDay(d, now) ? 'bg-[#e95420] font-semibold text-white' : isSameMonth(d, month) ? 'text-white/85 hover:bg-white/10' : 'text-white/25')}>
            {format(d, 'd')}
          </span>
        ))}
      </div>
    </div>
  )
}

export function Desktop() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { mode, setPreference } = useTheme()
  const vp = useViewport()
  const now = useClock()
  const battery = useBattery()
  const online = useOnline()
  const mobile = vp.w < 768
  const [startedAt] = useState(() => Date.now())

  const prefs0 = useMemo(() => load(PREFS_KEY, {}), [])
  const [wall, setWall] = useState(prefs0.wall ?? 0)
  const [dock, setDock] = useState(prefs0.dock ?? DOCK_DEFAULT)
  const [windows, setWindows] = useState(() => load(SESSION_KEY, []).filter((w) => appById(w.appId)))
  const [focusId, setFocusId] = useState(null)
  const [ws, setWs] = useState(0)
  const [overview, setOverview] = useState(false)
  const [query, setQuery] = useState('')
  const [menu, setMenu] = useState(null) // { kind: 'desktop'|'dock'|'power'|'clock', x, y, appId }
  const [interacting, setInteracting] = useState(false)
  const [snapHint, setSnapHint] = useState(null)
  const [locked, setLocked] = useState(false)
  const [toast, setToast] = useState(() => ({ id: 1, title: `Welcome, ${(user?.name || '').split(' ')[0] || 'friend'}`, body: 'Press the Super key, Ctrl+Space or Activities to search every app.' }))
  const [selectedIcon, setSelectedIcon] = useState(null)
  const searchRef = useRef(null)

  const bounds = useMemo(() => ({ left: 0, top: PANEL_H, width: vp.w, height: vp.h - PANEL_H - (mobile ? DOCK_H - 8 : 0) }), [vp, mobile])

  useEffect(() => save(PREFS_KEY, { wall, dock }), [wall, dock])
  useEffect(() => save(SESSION_KEY, windows.map(({ appId, x, y, w, h, ws: s, max, min }) => ({ appId, id: `${appId}-${Math.random().toString(36).slice(2, 7)}`, x, y, w, h, ws: s, max, min, z: 10 }))), [windows])
  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(t)
  }, [toast])

  /* ── window management ──────────────────────────────── */
  const topZ = (list) => Math.max(10, ...list.map((w) => w.z || 10)) + 1
  const focus = useCallback((id) => {
    setWindows((list) => {
      const z = topZ(list)
      return list.map((w) => (w.id === id ? { ...w, z, min: false } : w))
    })
    setFocusId(id)
  }, [])

  const open = useCallback(
    (appId) => {
      const app = appById(appId)
      if (!app) return
      setOverview(false)
      setMenu(null)
      setQuery('')
      const count = windows.filter((w) => w.ws === ws && !w.min).length
      const w = Math.min(app.size?.w || 1120, vp.w - 40)
      const h = Math.min(app.size?.h || 740, vp.h - PANEL_H - DOCK_H - 20)
      const x = Math.max(10, (vp.w - w) / 2 + (count % 6) * 28 - 70)
      const y = Math.max(PANEL_H + 8, PANEL_H + (vp.h - PANEL_H - DOCK_H - h) / 2 + (count % 6) * 26 - 40)
      const id = `${appId}-${Date.now().toString(36)}`
      setWindows((list) => [...list, { id, appId, x, y, w, h, z: topZ(list), ws, max: false, min: false, snap: null, rev: 0 }])
      setFocusId(id)
    },
    [windows, ws, vp],
  )

  const patch = (id, p) => setWindows((list) => list.map((w) => (w.id === id ? { ...w, ...p } : w)))
  const close = (id) => {
    setWindows((list) => list.filter((w) => w.id !== id))
    if (focusId === id) setFocusId(null)
  }
  const visible = windows.filter((w) => w.ws === ws)
  const focused = windows.find((w) => w.id === focusId && w.ws === ws && !w.min)
  const focusedApp = focused ? appById(focused.appId) : null

  const activateApp = (appId) => {
    const mine = visible.filter((w) => w.appId === appId)
    if (!mine.length) return open(appId)
    const top = [...mine].sort((a, b) => b.z - a.z)[0]
    if (top.id === focusId && !top.min) patch(top.id, { min: true })
    else focus(top.id)
  }

  const applySnap = (id, edge) => {
    setSnapHint(null)
    if (!edge) return
    if (edge === 'max') patch(id, { max: true, snap: null })
    else {
      const half = bounds.width / 2
      patch(id, { snap: edge, snapRect: { x: edge === 'left' ? 0 : half, y: bounds.top, w: half, h: bounds.height } })
    }
  }

  /* ── keyboard ───────────────────────────────────────── */
  useEffect(() => {
    let superDown = false
    let other = false
    const down = (e) => {
      if (e.key === 'Meta' || e.key === 'OS') {
        superDown = true
        other = false
        return
      }
      other = true
      if (e.key === 'Escape') {
        setOverview(false)
        setMenu(null)
      } else if ((e.ctrlKey && e.code === 'Space') || (e.altKey && e.code === 'Space')) {
        e.preventDefault()
        setOverview((v) => !v)
      } else if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault()
        open('terminal')
      } else if (e.ctrlKey && e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault()
        setWs((w) => (w + (e.key === 'ArrowRight' ? 1 : WORKSPACES - 1)) % WORKSPACES)
      }
    }
    const up = (e) => {
      if ((e.key === 'Meta' || e.key === 'OS') && superDown && !other) setOverview((v) => !v)
      if (e.key === 'Meta' || e.key === 'OS') superDown = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [open])

  useEffect(() => {
    if (overview) setTimeout(() => searchRef.current?.focus(), 30)
  }, [overview])

  const results = useMemo(() => searchApps(query), [query])
  const running = new Set(windows.map((w) => w.appId))
  const dockApps = [...dock, ...[...running].filter((id) => !dock.includes(id))].map(appById).filter(Boolean)
  const wallUrl = photo(WALLPAPERS[wall % WALLPAPERS.length], 2400, 1500)
  const nextWall = () => setWall((w) => (w + 1) % WALLPAPERS.length)
  const BatteryIcon = !battery ? BatteryFull : battery.level < 0.25 ? BatteryLow : battery.level < 0.7 ? BatteryMedium : BatteryFull

  const openMenu = (e, kind, extra = {}) => {
    e.preventDefault()
    e.stopPropagation()
    const r = e.currentTarget.getBoundingClientRect?.()
    setMenu({ kind, x: e.clientX || r?.left || 0, y: e.clientY || r?.bottom || 0, ...extra })
  }

  return (
    <div
      className={cn('desktop fixed inset-0 select-none overflow-hidden bg-black text-white', interacting && 'desktop-busy')}
      onContextMenu={(e) => e.target === e.currentTarget && openMenu(e, 'desktop')}
      onPointerDown={() => menu && setMenu(null)}
    >
      {/* wallpaper */}
      <img key={wallUrl} src={wallUrl} alt="" className="desktop-wall absolute inset-0 h-full w-full object-cover" draggable={false} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/35" />

      {/* desktop surface (icons + context menu) */}
      <div className="absolute inset-0" style={{ top: PANEL_H }} onContextMenu={(e) => openMenu(e, 'desktop')} onPointerDown={() => setSelectedIcon(null)}>
        {!mobile && (
          <div className="absolute left-3 top-3 grid grid-flow-row gap-1">
            {DESKTOP_ICONS.map(appById).map((a) => (
              <button
                key={a.id}
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation()
                  setSelectedIcon(a.id)
                }}
                onDoubleClick={() => open(a.id)}
                onKeyDown={(e) => e.key === 'Enter' && open(a.id)}
                className={cn('flex w-[88px] flex-col items-center gap-1.5 rounded-xl p-2 text-center outline-none transition-colors', selectedIcon === a.id ? 'bg-[#e95420]/35 ring-1 ring-[#e95420]/70' : 'hover:bg-white/10')}
              >
                <AppIcon app={a} size={46} />
                <span className="line-clamp-2 text-[11.5px] leading-tight text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9)]">{a.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* snap preview */}
      {snapHint && (
        <div
          className="pointer-events-none absolute z-[9000] rounded-2xl border-2 border-white/50 bg-white/15 backdrop-blur-sm transition-all"
          style={snapHint === 'max' ? { left: 6, top: PANEL_H + 6, right: 6, bottom: 6 } : snapHint === 'left' ? { left: 6, top: PANEL_H + 6, width: vp.w / 2 - 12, bottom: 6 } : { right: 6, top: PANEL_H + 6, width: vp.w / 2 - 12, bottom: 6 }}
        />
      )}

      {/* windows */}
      {visible.map((w) => {
        const app = appById(w.appId)
        return (
          <Window
            key={w.id}
            win={w}
            app={app}
            focused={w.id === focusId}
            bounds={bounds}
            mobile={mobile}
            onFocus={() => w.id !== focusId && focus(w.id)}
            onClose={() => close(w.id)}
            onMinimize={() => patch(w.id, { min: true })}
            onToggleMax={() => patch(w.id, { max: !w.max, snap: null })}
            onRect={(r) => patch(w.id, r)}
            onReload={() => patch(w.id, { rev: (w.rev || 0) + 1 })}
            onInteract={setInteracting}
            onSnap={(edge, done) => {
              if (done) return applySnap(w.id, edge)
              setSnapHint(edge)
            }}
          >
            {app.native === 'terminal' ? (
              <Terminal
                user={user}
                startedAt={startedAt}
                onOpen={open}
                onClose={() => close(w.id)}
                onTheme={(m) => setPreference(m)}
                onWallpaper={nextWall}
              />
            ) : app.native === 'about' ? (
              <div className="grid h-full place-items-center bg-gradient-to-br from-[#1a1033] to-[#0d1b2a] p-6 text-center text-white">
                <div>
                  <div className="mx-auto grid h-20 w-20 place-items-center rounded-[26%] bg-gradient-to-br from-[#e95420] to-[#c13a8b] font-display text-[40px] shadow-2xl">P</div>
                  <p className="mt-4 font-display text-[28px]">PersonalOS</p>
                  <p className="text-[12.5px] text-white/60">Aurora desktop · liquid glass</p>
                  <dl className="mx-auto mt-5 grid max-w-xs grid-cols-2 gap-x-4 gap-y-1.5 text-left text-[12.5px]">
                    <dt className="text-white/50">User</dt>
                    <dd className="truncate">{user?.name}</dd>
                    <dt className="text-white/50">Apps</dt>
                    <dd>{APPS.length}</dd>
                    <dt className="text-white/50">Display</dt>
                    <dd>
                      {vp.w}×{vp.h}
                    </dd>
                    <dt className="text-white/50">Theme</dt>
                    <dd className="capitalize">{mode}</dd>
                  </dl>
                </div>
              </div>
            ) : (
              <iframe key={w.rev || 0} title={app.name} src={app.route} className="h-full w-full border-0 bg-[var(--bg)]" />
            )}
          </Window>
        )
      })}

      {/* top panel */}
      <header className="absolute inset-x-0 top-0 z-[9500] flex items-center justify-between bg-black/55 px-2 text-[13px] backdrop-blur-xl" style={{ height: PANEL_H }}>
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <button type="button" onClick={() => setOverview((v) => !v)} className={cn('flex h-7 items-center gap-2 rounded-full px-3 font-medium transition-colors', overview ? 'bg-white/20' : 'hover:bg-white/10')}>
            <span className="flex items-center gap-1">
              {Array.from({ length: WORKSPACES }).map((_, i) => (
                <span key={i} className={cn('h-1.5 rounded-full bg-white transition-all', i === ws ? 'w-4' : 'w-1.5 opacity-50')} />
              ))}
            </span>
            <span className="hidden sm:inline">Activities</span>
          </button>
          {focusedApp && (
            <span className="hidden min-w-0 items-center gap-1.5 truncate px-2 font-semibold md:flex">
              <AppIcon app={focusedApp} size={18} /> {focusedApp.name}
            </span>
          )}
        </div>
        <button type="button" onClick={(e) => openMenu(e, 'clock')} className="h-7 shrink-0 rounded-full px-3 font-semibold tabular-nums hover:bg-white/10">
          <span className="hidden sm:inline">{format(now, 'EEE d MMM')}&nbsp;&nbsp;</span>
          {format(now, 'HH:mm')}
        </button>
        <div className="flex flex-1 justify-end">
          <button type="button" onClick={(e) => openMenu(e, 'power')} className="flex h-7 items-center gap-2.5 rounded-full px-3 hover:bg-white/10" aria-label="System menu">
            {online ? <Wifi size={15} /> : <WifiOff size={15} className="text-[#ff8f8f]" />}
            <Volume2 size={15} className="hidden sm:block" />
            <span className="flex items-center gap-1">
              <BatteryIcon size={17} />
              {battery && <span className="hidden text-[11.5px] tabular-nums sm:inline">{Math.round(battery.level * 100)}%</span>}
            </span>
            <Power size={14} />
          </button>
        </div>
      </header>

      {/* dock */}
      {!overview && (
        <nav className="absolute inset-x-0 bottom-2 z-[9400] flex justify-center px-2" aria-label="Dock">
          <div className="dock no-scrollbar flex max-w-full items-end gap-1 overflow-x-auto rounded-[22px] border border-white/15 bg-white/10 p-1.5 shadow-[0_20px_50px_-15px_rgba(0,0,0,.7)] backdrop-blur-2xl sm:gap-1.5 sm:p-2">
            {dockApps.map((a) => {
              const n = windows.filter((w) => w.appId === a.id && w.ws === ws).length
              const isFocused = focusedApp?.id === a.id
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => activateApp(a.id)}
                  onContextMenu={(e) => openMenu(e, 'dock', { appId: a.id })}
                  className="dock-item group relative flex shrink-0 flex-col items-center"
                  aria-label={a.name}
                >
                  <span className="pointer-events-none absolute -top-9 hidden whitespace-nowrap rounded-lg bg-black/80 px-2.5 py-1 text-[11.5px] opacity-0 transition-opacity group-hover:opacity-100 sm:block">{a.name}</span>
                  <AppIcon app={a} size={mobile ? 42 : 48} className={cn('transition-transform duration-200', isFocused && 'ring-2 ring-white/60')} />
                  <span className="mt-1 flex h-1 gap-0.5">
                    {Array.from({ length: Math.min(n, 3) }).map((_, i) => (
                      <span key={i} className={cn('h-1 rounded-full', isFocused ? 'w-3 bg-[#e95420]' : 'w-1 bg-white/85')} />
                    ))}
                  </span>
                </button>
              )
            })}
            <span className="mx-1 mb-3 h-10 w-px self-center bg-white/20" />
            <button type="button" onClick={() => setOverview(true)} className="dock-item group relative flex shrink-0 flex-col items-center" aria-label="Show apps">
              <span className="pointer-events-none absolute -top-9 hidden whitespace-nowrap rounded-lg bg-black/80 px-2.5 py-1 text-[11.5px] opacity-0 transition-opacity group-hover:opacity-100 sm:block">Show apps</span>
              <span className="grid place-items-center rounded-[28%] bg-white/15 text-white" style={{ width: mobile ? 42 : 48, height: mobile ? 42 : 48 }}>
                <Grid3x3 size={22} />
              </span>
              <span className="mt-1 h-1" />
            </button>
          </div>
        </nav>
      )}

      {/* activities overview */}
      {overview && (
        <div className="overview absolute inset-0 z-[9300] flex flex-col overflow-y-auto bg-black/45 px-4 pb-10 backdrop-blur-2xl" style={{ paddingTop: PANEL_H + 18 }} onPointerDown={(e) => e.target === e.currentTarget && setOverview(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (results[0]) open(results[0].id)
            }}
            className="mx-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-white/20 bg-white/15 px-4 py-2.5 shadow-xl"
          >
            <Search size={16} className="text-white/70" />
            <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type to search apps…" className="w-full bg-transparent text-[14px] text-white outline-none placeholder:text-white/50" />
            <kbd className="hidden rounded bg-white/15 px-1.5 text-[10.5px] text-white/70 sm:block">Enter</kbd>
          </form>

          {!query && (
            <div className="mx-auto mt-6 flex w-full max-w-4xl justify-center gap-3">
              {Array.from({ length: WORKSPACES }).map((_, i) => {
                const list = windows.filter((w) => w.ws === i)
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setWs(i)
                      setOverview(false)
                    }}
                    className={cn('relative aspect-video w-[30%] max-w-56 overflow-hidden rounded-xl border-2 transition-all', i === ws ? 'border-[#e95420] shadow-[0_0_0_4px_rgba(233,84,32,.25)]' : 'border-white/20 hover:border-white/50')}
                  >
                    <img src={photo(WALLPAPERS[wall % WALLPAPERS.length], 400, 225)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    <span className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-1 bg-black/25 p-2">
                      {list.slice(0, 6).map((w) => (
                        <AppIcon key={w.id} app={appById(w.appId)} size={22} />
                      ))}
                    </span>
                    <span className="absolute bottom-1 left-1.5 text-[10.5px] font-medium [text-shadow:0_1px_2px_#000]">Workspace {i + 1}</span>
                  </button>
                )
              })}
            </div>
          )}

          {!query && visible.length > 0 && (
            <div className="mx-auto mt-6 flex w-full max-w-5xl flex-wrap justify-center gap-4">
              {visible.map((w) => {
                const a = appById(w.appId)
                return (
                  <div key={w.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        focus(w.id)
                        setOverview(false)
                      }}
                      className="flex h-36 w-56 flex-col overflow-hidden rounded-xl border border-white/20 bg-[#1b1d23]/90 shadow-2xl transition-transform hover:scale-[1.04] hover:border-white/50"
                    >
                      <span className="flex h-7 items-center gap-1.5 bg-black/40 px-2 text-[11.5px]">
                        <AppIcon app={a} size={14} /> {a.name}
                      </span>
                      <span className="grid flex-1 place-items-center" style={{ background: `linear-gradient(145deg, ${a.tint[0]}33, ${a.tint[1]}22)` }}>
                        <AppIcon app={a} size={52} />
                      </span>
                    </button>
                    <button type="button" onClick={() => close(w.id)} aria-label={`Close ${a.name}`} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-[#e95420] text-[13px] opacity-0 shadow transition-opacity group-hover:opacity-100">
                      ×
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          <div className="mx-auto mt-8 w-full max-w-5xl space-y-6">
            {(query ? [{ title: `Results for “${query}”`, apps: results }] : [...NAV_SECTIONS, 'System'].filter((s, i, arr) => arr.indexOf(s) === i).map((s) => ({ title: s, apps: APPS.filter((a) => a.section === s) }))).map(
              (g) =>
                g.apps.length > 0 && (
                  <section key={g.title}>
                    <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[.16em] text-white/55">{g.title}</p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8">
                      {g.apps.map((a, i) => (
                        <button key={a.id} type="button" onClick={() => open(a.id)} className={cn('flex flex-col items-center gap-2 rounded-2xl p-3 transition-colors hover:bg-white/10', query && i === 0 && 'bg-white/15 ring-1 ring-white/30')}>
                          <AppIcon app={a} size={mobile ? 50 : 58} />
                          <span className="line-clamp-2 text-center text-[12px] leading-tight">{a.name}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                ),
            )}
            {query && !results.length && <p className="text-center text-[13px] text-white/60">No apps match “{query}”.</p>}
          </div>
        </div>
      )}

      {/* menus */}
      {menu && (
        <div
          role="menu"
          onPointerDown={(e) => e.stopPropagation()}
          className="menu-pop absolute z-[9800] min-w-56 rounded-2xl border border-white/15 bg-[#1d1f26]/95 p-1.5 text-[13px] shadow-[0_24px_60px_-20px_rgba(0,0,0,.8)] backdrop-blur-2xl"
          style={
            menu.kind === 'power'
              ? { right: 8, top: PANEL_H + 6 }
              : menu.kind === 'clock'
                ? { left: '50%', top: PANEL_H + 6, transform: 'translateX(-50%)' }
                : { left: Math.min(menu.x, vp.w - 240), top: Math.min(menu.y, vp.h - 260) }
          }
        >
          {menu.kind === 'clock' && (
            <div className="p-2">
              <p className="font-display text-[26px] leading-none">{format(now, 'HH:mm')}</p>
              <p className="mb-3 mt-1 text-[12.5px] text-white/60">{format(now, 'EEEE, d MMMM yyyy')}</p>
              <MiniCalendar now={now} />
              <button type="button" onClick={() => open('calendar')} className="mt-2 w-full rounded-xl bg-white/10 py-2 text-[12.5px] hover:bg-white/20">
                Open Calendar
              </button>
            </div>
          )}
          {menu.kind === 'power' && (
            <>
              <div className="flex items-center gap-3 px-2.5 py-2">
                <Avatar name={user?.name} src={user?.avatarUrl} size={34} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{user?.name}</p>
                  <p className="truncate text-[11.5px] text-white/55">{user?.email}</p>
                </div>
              </div>
              <div className="my-1 grid grid-cols-2 gap-1.5 px-1">
                <button type="button" onClick={() => setPreference(mode === 'dark' ? 'light' : 'dark')} className={cn('flex items-center gap-2 rounded-xl px-3 py-2.5 text-left', mode === 'dark' ? 'bg-[#e95420] text-white' : 'bg-white/10')}>
                  {mode === 'dark' ? <Moon size={15} /> : <Sun size={15} />} {mode === 'dark' ? 'Dark' : 'Light'}
                </button>
                <button type="button" onClick={nextWall} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-left hover:bg-white/15">
                  <ImageIcon size={15} /> Wallpaper
                </button>
              </div>
              <div className="my-1 h-px bg-white/10" />
              {[
                [Settings, 'Settings', () => open('settings')],
                [SquareTerminal, 'Terminal', () => open('terminal')],
                [Lock, 'Lock screen', () => setLocked(true)],
                [Power, 'Exit desktop mode', () => navigate('/')],
                [LogOut, 'Log out', () => logout?.()],
              ].map(([I, label, fn]) => (
                <button key={label} type="button" role="menuitem" onClick={() => { setMenu(null); fn() }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-white/10">
                  <I size={15} className="text-white/70" /> {label}
                </button>
              ))}
            </>
          )}
          {menu.kind === 'desktop' &&
            [
              ['Open Terminal', () => open('terminal'), 'Ctrl+Alt+T'],
              ['Show apps', () => setOverview(true), 'Super'],
              ['Change wallpaper', nextWall],
              [mode === 'dark' ? 'Light theme' : 'Dark theme', () => setPreference(mode === 'dark' ? 'light' : 'dark')],
              ['Display settings', () => open('settings')],
              ['About this OS', () => open('about')],
              ['Exit desktop mode', () => navigate('/')],
            ].map(([label, fn, kbd]) => (
              <button key={label} type="button" role="menuitem" onClick={() => { setMenu(null); fn() }} className="flex w-full items-center justify-between gap-6 rounded-xl px-3 py-2 text-left hover:bg-white/10">
                {label}
                {kbd && <span className="text-[11px] text-white/45">{kbd}</span>}
              </button>
            ))}
          {menu.kind === 'dock' &&
            (() => {
              const a = appById(menu.appId)
              const n = windows.filter((w) => w.appId === a.id).length
              return (
                <>
                  <p className="px-3 py-1.5 text-[11.5px] font-semibold text-white/55">{a.name}</p>
                  {[
                    ['New window', () => open(a.id)],
                    [dock.includes(a.id) ? 'Unpin from dock' : 'Pin to dock', () => setDock((d) => (d.includes(a.id) ? d.filter((x) => x !== a.id) : [...d, a.id]))],
                    ...(n ? [[`Quit${n > 1 ? ` ${n} windows` : ''}`, () => setWindows((list) => list.filter((w) => w.appId !== a.id))]] : []),
                  ].map(([label, fn]) => (
                    <button key={label} type="button" role="menuitem" onClick={() => { setMenu(null); fn() }} className="flex w-full items-center rounded-xl px-3 py-2 text-left hover:bg-white/10">
                      {label}
                    </button>
                  ))}
                </>
              )
            })()}
        </div>
      )}

      {/* notification toast */}
      {toast && (
        <div key={toast.id} className="toast-in absolute left-1/2 z-[9700] w-[min(92vw,380px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#1d1f26]/90 p-3.5 shadow-2xl backdrop-blur-2xl" style={{ top: PANEL_H + 10 }}>
          <p className="text-[13px] font-semibold">{toast.title}</p>
          <p className="mt-0.5 text-[12.5px] text-white/70">{toast.body}</p>
        </div>
      )}

      {/* lock screen */}
      {locked && (
        <button type="button" onClick={() => setLocked(false)} className="absolute inset-0 z-[9999] flex flex-col items-center justify-center text-white">
          <img src={wallUrl} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl" />
          <span className="absolute inset-0 bg-black/40" />
          <span className="relative font-display text-[min(22vw,120px)] font-light leading-none tabular-nums">{format(now, 'HH:mm')}</span>
          <span className="relative mt-2 text-[16px] text-white/80">{format(now, 'EEEE, d MMMM')}</span>
          <span className="relative mt-12 flex flex-col items-center gap-2">
            <Avatar name={user?.name} src={user?.avatarUrl} size={64} />
            <span className="text-[14px] font-medium">{user?.name}</span>
            <span className="rounded-full bg-white/15 px-4 py-1.5 text-[12px] backdrop-blur">Click anywhere to unlock</span>
          </span>
        </button>
      )}
    </div>
  )
}
