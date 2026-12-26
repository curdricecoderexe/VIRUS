import { useEffect, useRef, useState } from 'react'
import { get } from '../../services/api'
import { APPS, searchApps } from './apps'

const HOST = 'personalos'
const BANNER = [
  { t: 'PersonalOS terminal · type `help` to see what I can do', c: 'text-[#7ee0b8]' },
  { t: '' },
]

const HELP = [
  ['help', 'this list'],
  ['ls | apps', 'list every app'],
  ['open <app>', 'open an app in a window (e.g. open notes)'],
  ['brain', 'your overall progress by life area'],
  ['today', "today's day score and recap"],
  ['tasks', 'open tasks, due soonest first'],
  ['neofetch', 'system info, the Linux way'],
  ['theme dark|light', 'switch the theme'],
  ['wallpaper', 'next wallpaper'],
  ['whoami · date · uptime · pwd · echo · history · clear', ''],
  ['exit', 'close this window'],
]

const bar = (pct, w = 20) => {
  const n = Math.round(((pct ?? 0) / 100) * w)
  return `${'█'.repeat(n)}${'░'.repeat(w - n)}`
}

export function Terminal({ user, onOpen, onClose, onTheme, onWallpaper, startedAt }) {
  const [lines, setLines] = useState(BANNER)
  const [input, setInput] = useState('')
  const [hist, setHist] = useState([])
  const [hi, setHi] = useState(-1)
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  const inputRef = useRef(null)
  const name = (user?.name || 'user').split(' ')[0].toLowerCase()
  const prompt = `${name}@${HOST}:~$`

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [lines])
  useEffect(() => {
    if (!busy) inputRef.current?.focus()
  }, [busy])

  const print = (...ls) => setLines((cur) => [...cur, ...ls.map((l) => (typeof l === 'string' ? { t: l } : l))])

  const run = async (raw) => {
    const cmd = raw.trim()
    print({ t: `${prompt} ${cmd}`, c: 'text-[#9fb4ff]' })
    if (!cmd) return
    setHist((h) => [...h, cmd])
    const [head, ...rest] = cmd.split(/\s+/)
    const arg = rest.join(' ')
    switch (head.toLowerCase()) {
      case 'help':
        HELP.forEach(([c, d]) => print({ t: `  ${c.padEnd(26)} ${d}`, c: 'text-white/80' }))
        break
      case 'ls':
      case 'apps':
        print({ t: APPS.map((a) => a.id).join('  '), c: 'text-[#7ee0b8]' })
        break
      case 'open':
      case 'cd':
      case 'xdg-open': {
        if (!arg || arg === '~') return print('usage: open <app>   (try `ls`)')
        const hit = searchApps(arg)[0]
        if (!hit) return print({ t: `open: ${arg}: no such app`, c: 'text-[#ff8f8f]' })
        print(`launching ${hit.name}…`)
        onOpen(hit.id)
        break
      }
      case 'whoami':
        print(`${user?.name || 'user'} <${user?.email || ''}>`)
        break
      case 'pwd':
        print(`/home/${name}`)
        break
      case 'date':
        print(new Date().toString())
        break
      case 'uptime': {
        const m = Math.floor((Date.now() - startedAt) / 60000)
        print(`up ${m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`}, 1 user`)
        break
      }
      case 'echo':
        print(arg)
        break
      case 'history':
        hist.forEach((h, i) => print(`  ${String(i + 1).padStart(3)}  ${h}`))
        break
      case 'clear':
        setLines([])
        break
      case 'theme':
        if (!['dark', 'light'].includes(arg)) return print('usage: theme dark|light')
        onTheme(arg)
        print(`theme → ${arg}`)
        break
      case 'wallpaper':
        onWallpaper()
        print('wallpaper changed')
        break
      case 'exit':
      case 'logout':
        onClose()
        break
      case 'sudo':
        print({ t: `${name} is not in the sudoers file. This incident will be reported. 🙂`, c: 'text-[#ffcf6b]' })
        break
      case 'rm':
        print({ t: 'rm: nice try. Nothing here gets deleted from a terminal.', c: 'text-[#ffcf6b]' })
        break
      case 'neofetch': {
        const art = ['   ___  ', '  / _ \\ ', ' | (_) |', '  \\___/ ', '        ']
        const info = [
          `${name}@${HOST}`,
          '-----------------',
          `OS: PersonalOS ${navigator.platform || ''}`.trim(),
          `Shell: pos-sh 1.0`,
          `DE: Aurora (liquid glass)`,
          `Apps: ${APPS.length}`,
          `Resolution: ${window.innerWidth}x${window.innerHeight}`,
        ]
        info.forEach((l, i) => print({ t: `${(art[i] || '        ').padEnd(10)}${l}`, c: i ? 'text-white/85' : 'text-[#7ee0b8]' }))
        break
      }
      case 'brain':
      case 'today':
      case 'tasks': {
        setBusy(true)
        try {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
          if (head === 'brain') {
            const b = await get(`/life/brain?tz=${encodeURIComponent(tz)}`)
            print({ t: `overall  ${bar(b.overall)}  ${b.overall}%`, c: 'text-[#7ee0b8]' })
            b.areas.forEach((a) => print(`${a.name.padEnd(18).slice(0, 18)} ${bar(a.progress)}  ${a.progress ?? '–'}%${a.today ? `  (+${a.today} today)` : ''}`))
          } else if (head === 'today') {
            const b = await get(`/life/brain?tz=${encodeURIComponent(tz)}`)
            const r = b.recap?.today || {}
            print({ t: `day score ${r.score ?? 0}/100  ${bar(r.score)}`, c: 'text-[#7ee0b8]' })
            print(`study ${r.studyMinutes ?? 0} min · tasks ${r.tasksDone ?? 0} · habits ${r.habitsDone ?? 0}/${r.habitsTotal ?? 0} · water ${r.water ?? 0}`)
          } else {
            const t = await get('/tasks', { status: 'TODO', limit: 10, sort: 'dueDate' })
            const list = t.tasks || []
            if (!list.length) print('no open tasks 🎉')
            list.forEach((x) => print(`  [ ] ${x.title}${x.dueDate ? `  · due ${new Date(x.dueDate).toLocaleDateString()}` : ''}`))
          }
        } catch {
          print({ t: `${head}: could not reach the API`, c: 'text-[#ff8f8f]' })
        } finally {
          setBusy(false)
        }
        break
      }
      default: {
        const hit = APPS.find((a) => a.id === head.toLowerCase())
        if (hit) {
          print(`launching ${hit.name}…`)
          onOpen(hit.id)
        } else print({ t: `${head}: command not found. Try \`help\`.`, c: 'text-[#ff8f8f]' })
      }
    }
  }

  const onKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const v = input
      setInput('')
      setHi(-1)
      run(v)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const i = hi < 0 ? hist.length - 1 : Math.max(0, hi - 1)
      if (hist[i] !== undefined) {
        setHi(i)
        setInput(hist[i])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const i = hi < 0 ? -1 : hi + 1
      if (i >= hist.length || i < 0) {
        setHi(-1)
        setInput('')
      } else {
        setHi(i)
        setInput(hist[i])
      }
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const [h, ...r] = input.split(' ')
      if (r.length) {
        const m = APPS.find((a) => a.id.startsWith(r.join(' ').toLowerCase()))
        if (m) setInput(`${h} ${m.id}`)
      } else {
        const m = ['help', 'apps', 'open', 'brain', 'today', 'tasks', 'neofetch', 'theme', 'wallpaper', 'whoami', 'clear', 'exit'].find((c) => c.startsWith(h))
        if (m) setInput(`${m} `)
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      setLines([])
    }
  }

  return (
    <div
      className="h-full overflow-y-auto bg-[#0d0f14]/95 p-3 font-mono text-[12.5px] leading-[1.55] text-white/90 selection:bg-[#7ee0b8]/30"
      onClick={() => inputRef.current?.focus()}
    >
      {lines.map((l, i) => (
        <pre key={i} className={`whitespace-pre-wrap break-words font-mono ${l.c || ''}`}>
          {l.t || ' '}
        </pre>
      ))}
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-[#9fb4ff]">{prompt}</span>
        <input
          ref={inputRef}
          autoFocus
          value={input}
          disabled={busy}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          spellCheck={false}
          autoCapitalize="off"
          aria-label="Terminal input"
          className="min-w-0 flex-1 bg-transparent font-mono text-white caret-[#7ee0b8] outline-none"
        />
      </div>
      <div ref={end} />
    </div>
  )
}
