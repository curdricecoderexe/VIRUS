import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Copy,
  Hand,
  LayoutGrid,
  Maximize,
  MessageSquareText,
  Mic,
  MicOff,
  Minimize,
  MonitorUp,
  PhoneOff,
  Settings2,
  SmilePlus,
  Square,
  UserX,
  Users,
  Video,
  VideoOff,
  VolumeX,
  X,
} from 'lucide-react'
import { get } from '../services/api'
import { useSocket } from '../context/SocketContext'
import { useAuth } from '../context/AuthContext'
import { Avatar } from '../features/community/bits'
import { Spinner } from '../components/ui/Spinner'
import { photo } from '../lib/images'
import { cn } from '../lib/cn'

// Public STUN only helps peers find a route; media stays peer-to-peer.
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] }
const REACTIONS = ['👍', '❤️', '😂', '🎉', '👏', '😮', '🔥', '🙌']

function useElapsed(since) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!since) return undefined
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [since])
  if (!since) return '00:00'
  const s = Math.max(0, Math.floor((now - since) / 1000))
  const hh = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return hh ? `${hh}:${mm}:${ss}` : `${mm}:${ss}`
}

/** Speaking level 0..1 for a stream (cheap RMS on an analyser). */
function useLevel(stream, enabled = true) {
  const [level, setLevel] = useState(0)
  useEffect(() => {
    if (!stream || !enabled || !stream.getAudioTracks().length) return undefined
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return undefined
    const ctx = new AC()
    const src = ctx.createMediaStreamSource(stream)
    const an = ctx.createAnalyser()
    an.fftSize = 512
    src.connect(an)
    const buf = new Uint8Array(an.fftSize)
    let raf
    let last = 0
    const tick = (t) => {
      raf = requestAnimationFrame(tick)
      if (t - last < 120) return
      last = t
      an.getByteTimeDomainData(buf)
      let sum = 0
      for (const v of buf) sum += ((v - 128) / 128) ** 2
      setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4))
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      ctx.close().catch(() => {})
    }
  }, [stream, enabled])
  return level
}

function VideoTile({ stream, name, mic, cam, hand, screen, local, big, onLevel, avatarUrl }) {
  const ref = useRef(null)
  const level = useLevel(stream, mic)
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream || null
  }, [stream])
  useEffect(() => {
    onLevel?.(level)
  }, [level, onLevel])
  const speaking = mic && level > 0.12
  const showVideo = stream && (cam || screen) && stream.getVideoTracks().length > 0
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-[#101318] ring-2 transition-[box-shadow,ring-color] duration-200',
        speaking ? 'ring-[#00a888] shadow-[0_0_0_4px_rgba(0,168,136,.25)]' : 'ring-white/5',
        big ? 'h-full w-full' : 'aspect-video w-full',
      )}
    >
      <video ref={ref} autoPlay playsInline muted={local} className={cn('h-full w-full', screen ? 'object-contain' : 'object-cover', local && !screen && '-scale-x-100', !showVideo && 'invisible')} />
      {!showVideo && (
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#1c2230] to-[#0d1016]">
          <div className={cn('rounded-full p-1 transition-shadow', speaking && 'shadow-[0_0_0_6px_rgba(0,168,136,.35)]')}>
            <Avatar name={name} src={avatarUrl} size={big ? 96 : 64} />
          </div>
        </div>
      )}
      <div className="absolute inset-x-2 bottom-2 flex items-center gap-1.5">
        <span className="flex max-w-full items-center gap-1.5 truncate rounded-lg bg-black/55 px-2 py-1 text-[12px] text-white backdrop-blur">
          {mic ? <Mic size={12} className={speaking ? 'text-[#00e0b0]' : ''} /> : <MicOff size={12} className="text-[#ff6b6b]" />}
          <span className="truncate">
            {name}
            {local && ' (you)'}
            {screen && ' · presenting'}
          </span>
        </span>
      </div>
      {hand && <span className="absolute left-2 top-2 animate-bounce rounded-xl bg-[#f2a600] px-2 py-1 text-[16px] shadow-lg">✋</span>}
    </div>
  )
}

function CtrlButton({ on = true, danger, onClick, label, children, active, kbd }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={kbd ? `${label} (${kbd})` : label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'group relative grid h-11 w-11 place-items-center rounded-2xl transition-all duration-200 sm:h-12 sm:w-12',
        danger
          ? 'bg-[#e5484d] text-white hover:bg-[#f2555a]'
          : !on
            ? 'bg-[#e5484d]/90 text-white hover:bg-[#e5484d]'
            : active
              ? 'bg-accent text-accent-contrast'
              : 'bg-white/10 text-white hover:bg-white/20',
      )}
    >
      {children}
      <span className="pointer-events-none absolute -top-8 hidden whitespace-nowrap rounded-md bg-black/80 px-2 py-0.5 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100 sm:block">{label}</span>
    </button>
  )
}

export function MeetingRoom() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const socket = useSocket()
  const { user } = useAuth()
  const room = useQuery({ queryKey: ['meet-room', slug], queryFn: () => get(`/meetings/room/${slug}`), retry: false })

  const [phase, setPhase] = useState('lobby') // lobby | joining | live | left
  const [leftReason, setLeftReason] = useState('')
  const [local, setLocal] = useState(null)
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [screen, setScreen] = useState(false)
  const [hand, setHand] = useState(false)
  const [peers, setPeers] = useState({}) // socketId -> { name, userId, mic, cam, screen, hand, stream }
  const [panel, setPanel] = useState(null) // chat | people | settings | null
  const [layout, setLayout] = useState('grid')
  const [chat, setChat] = useState([])
  const [unread, setUnread] = useState(0)
  const [draft, setDraft] = useState('')
  const [floaters, setFloaters] = useState([])
  const [reactOpen, setReactOpen] = useState(false)
  const [isHost, setIsHost] = useState(false)
  const [joinedAt, setJoinedAt] = useState(null)
  const [fs, setFs] = useState(false)
  const [devices, setDevices] = useState({ audio: [], video: [] })
  const [mediaError, setMediaError] = useState('')
  const [copied, setCopied] = useState(false)
  const [speaker, setSpeaker] = useState(null)

  const pcs = useRef(new Map())
  const localRef = useRef(null)
  const camTrackRef = useRef(null)
  const screenRef = useRef(null)
  const panelRef = useRef(panel)
  const levels = useRef(new Map())
  const stageRef = useRef(null)
  const chatEnd = useRef(null)
  const phaseRef = useRef(phase)
  useEffect(() => {
    panelRef.current = panel
    phaseRef.current = phase
  }, [panel, phase])
  const elapsed = useElapsed(joinedAt)
  const link = `${window.location.origin}/meet/${slug}`

  /* ── media ────────────────────────────────────────────── */
  const getMedia = useCallback(async ({ audioId, videoId } = {}) => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: audioId ? { deviceId: { exact: audioId }, echoCancellation: true, noiseSuppression: true } : { echoCancellation: true, noiseSuppression: true },
        video: videoId ? { deviceId: { exact: videoId }, width: { ideal: 1280 }, height: { ideal: 720 } } : { width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      setMediaError('')
      return s
    } catch {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true })
        setMediaError('Camera unavailable: joining with audio only.')
        setCam(false)
        return s
      } catch {
        setMediaError('No camera or microphone access: you can still watch, listen and chat.')
        setMic(false)
        setCam(false)
        return new MediaStream()
      }
    }
  }, [])

  const loadDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices()
      setDevices({
        audio: list.filter((d) => d.kind === 'audioinput'),
        video: list.filter((d) => d.kind === 'videoinput'),
        audioId: localRef.current?.getAudioTracks()[0]?.getSettings?.().deviceId,
        videoId: camTrackRef.current?.getSettings?.().deviceId,
      })
    } catch {
      /* not available */
    }
  }, [])

  // Lobby preview.
  useEffect(() => {
    let stream
    let cancelled = false
    const start = navigator.mediaDevices?.getUserMedia
      ? Promise.resolve().then(() => getMedia())
      : Promise.resolve(new MediaStream()).then((s) => {
          setMediaError('This browser cannot access a camera here (needs https or localhost).')
          return s
        })
    start.then((s) => {
      if (cancelled) return s.getTracks().forEach((t) => t.stop())
      stream = s
      localRef.current = s
      camTrackRef.current = s.getVideoTracks()[0] || null
      setLocal(s)
      loadDevices()
    })
    return () => {
      cancelled = true
      // Only stop on unmount if we never joined (live cleanup handles the rest).
      if (stream && localRef.current === stream && phaseRef.current === 'lobby') stream.getTracks().forEach((t) => t.stop())
    }
  }, [getMedia, loadDevices])
  // Keep track.enabled in step with toggles.
  useEffect(() => {
    localRef.current?.getAudioTracks().forEach((t) => (t.enabled = mic))
  }, [mic, local])
  useEffect(() => {
    if (camTrackRef.current) camTrackRef.current.enabled = cam
  }, [cam, local])

  /* ── peer connections ─────────────────────────────────── */
  const patchPeer = useCallback((id, patch) => setPeers((p) => (p[id] || patch.name ? { ...p, [id]: { ...p[id], ...patch } } : p)), [])

  const makePc = useCallback(
    (peerId) => {
      if (pcs.current.has(peerId)) return pcs.current.get(peerId)
      const pc = new RTCPeerConnection(ICE)
      const stream = localRef.current
      stream?.getTracks().forEach((t) => pc.addTrack(t, stream))
      // Video slot even with no camera so screen share can be swapped in later.
      if (!stream?.getVideoTracks().length) pc.addTransceiver('video', { direction: 'sendrecv' })
      if (!stream?.getAudioTracks().length) pc.addTransceiver('audio', { direction: 'sendrecv' })
      if (screenRef.current) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video') || pc.getTransceivers().find((t) => t.receiver.track.kind === 'video')?.sender
        sender?.replaceTrack(screenRef.current.getVideoTracks()[0]).catch(() => {})
      }
      pc.onicecandidate = (e) => e.candidate && socket?.emit('rtc:signal', { to: peerId, data: { candidate: e.candidate } })
      pc.ontrack = (e) => {
        const remote = e.streams[0] || new MediaStream([e.track])
        patchPeer(peerId, { stream: remote })
      }
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') pc.restartIce?.()
      }
      pcs.current.set(peerId, pc)
      return pc
    },
    [socket, patchPeer],
  )

  const closePeer = useCallback((id) => {
    pcs.current.get(id)?.close()
    pcs.current.delete(id)
    levels.current.delete(id)
    setPeers((p) => {
      const n = { ...p }
      delete n[id]
      return n
    })
  }, [])

  const leave = useCallback(
    (reason = '') => {
      socket?.emit('room:leave')
      for (const id of [...pcs.current.keys()]) closePeer(id)
      localRef.current?.getTracks().forEach((t) => t.stop())
      screenRef.current?.getTracks().forEach((t) => t.stop())
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      setLeftReason(reason)
      setPhase('left')
    },
    [socket, closePeer],
  )

  // Socket listeners while live.
  useEffect(() => {
    if (!socket || phase !== 'live') return undefined
    const onJoined = (p) => {
      patchPeer(p.socketId, { name: p.name, userId: p.userId, mic: p.mic, cam: p.cam, screen: p.screen, hand: p.hand })
      makePc(p.socketId) // the newcomer sends the offer; we just get ready
    }
    const onLeft = ({ socketId }) => closePeer(socketId)
    const onSignal = async ({ from, data }) => {
      const pc = makePc(from)
      try {
        if (data.sdp) {
          await pc.setRemoteDescription(data.sdp)
          if (data.sdp.type === 'offer') {
            await pc.setLocalDescription(await pc.createAnswer())
            socket.emit('rtc:signal', { to: from, data: { sdp: pc.localDescription } })
          }
        } else if (data.candidate) {
          await pc.addIceCandidate(data.candidate).catch(() => {})
        }
      } catch {
        /* glare / stale offer — the next negotiation recovers */
      }
    }
    const onState = (s) => s.socketId !== socket.id && patchPeer(s.socketId, s)
    const onChat = (m) => {
      setChat((c) => [...c.slice(-199), m])
      if (panelRef.current !== 'chat' && m.socketId !== socket.id) setUnread((u) => u + 1)
    }
    const onReaction = ({ socketId, emoji }) => {
      const id = `${socketId}-${Date.now()}-${Math.random()}`
      setFloaters((f) => [...f, { id, emoji, x: 10 + Math.random() * 80 }])
      setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 3200)
    }
    const onForce = ({ action }) => {
      if (action === 'mute') setMic(false)
      if (action === 'remove') leave('The host removed you from the meeting.')
      if (action === 'end') leave('The host ended the meeting for everyone.')
    }
    socket.on('room:peer-joined', onJoined)
    socket.on('room:peer-left', onLeft)
    socket.on('rtc:signal', onSignal)
    socket.on('room:state', onState)
    socket.on('room:chat', onChat)
    socket.on('room:reaction', onReaction)
    socket.on('room:force', onForce)
    return () => {
      socket.off('room:peer-joined', onJoined)
      socket.off('room:peer-left', onLeft)
      socket.off('rtc:signal', onSignal)
      socket.off('room:state', onState)
      socket.off('room:chat', onChat)
      socket.off('room:reaction', onReaction)
      socket.off('room:force', onForce)
    }
  }, [socket, phase, makePc, closePeer, patchPeer, leave])

  // Broadcast my state.
  useEffect(() => {
    if (phase === 'live') socket?.emit('room:state', { mic, cam, screen, hand })
  }, [socket, phase, mic, cam, screen, hand])

  // Leave cleanly on unmount / tab close.
  useEffect(() => {
    const bye = () => socket?.emit('room:leave')
    window.addEventListener('beforeunload', bye)
    const map = pcs.current
    return () => {
      window.removeEventListener('beforeunload', bye)
      if (phaseRef.current === 'live') {
        socket?.emit('room:leave')
        for (const pc of map.values()) pc.close()
        localRef.current?.getTracks().forEach((t) => t.stop())
        screenRef.current?.getTracks().forEach((t) => t.stop())
      }
    }
  }, [socket])

  const join = async () => {
    if (!socket) return
    setPhase('joining')
    const res = await new Promise((r) => socket.emit('room:join', { slug, mic, cam }, r))
    if (res?.error) {
      setPhase('lobby')
      setMediaError(res.error)
      return
    }
    setIsHost(!!res.isHost)
    setJoinedAt(Date.now())
    const initial = {}
    for (const p of res.peers) initial[p.socketId] = { name: p.name, userId: p.userId, mic: p.mic, cam: p.cam, screen: p.screen, hand: p.hand }
    setPeers(initial)
    setPhase('live')
    // Newcomer offers to everyone already here.
    for (const p of res.peers) {
      const pc = makePc(p.socketId)
      try {
        await pc.setLocalDescription(await pc.createOffer())
        socket.emit('rtc:signal', { to: p.socketId, data: { sdp: pc.localDescription } })
      } catch {
        /* peer will retry */
      }
    }
  }

  /* ── controls ─────────────────────────────────────────── */
  const swapVideo = (track) => {
    for (const pc of pcs.current.values()) {
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video') || pc.getTransceivers().find((t) => t.receiver.track.kind === 'video')?.sender
      sender?.replaceTrack(track).catch(() => {})
    }
  }
  const stopShare = useCallback(() => {
    screenRef.current?.getTracks().forEach((t) => t.stop())
    screenRef.current = null
    setScreen(false)
    for (const pc of pcs.current.values()) {
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video') || pc.getTransceivers().find((t) => t.receiver.track.kind === 'video')?.sender
      sender?.replaceTrack(camTrackRef.current || null).catch(() => {})
    }
    setLocal(localRef.current ? new MediaStream(localRef.current.getTracks()) : null)
  }, [])
  const toggleShare = async () => {
    if (screen) return stopShare()
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false })
      screenRef.current = s
      const track = s.getVideoTracks()[0]
      track.onended = stopShare
      swapVideo(track)
      setScreen(true)
      setLocal(new MediaStream([track, ...(localRef.current?.getAudioTracks() || [])]))
    } catch {
      /* user cancelled */
    }
  }
  const switchDevice = async (kind, deviceId) => {
    const s = await navigator.mediaDevices.getUserMedia(kind === 'audio' ? { audio: { deviceId: { exact: deviceId } } } : { video: { deviceId: { exact: deviceId } } })
    const track = s.getTracks()[0]
    const stream = localRef.current || new MediaStream()
    const old = kind === 'audio' ? stream.getAudioTracks()[0] : stream.getVideoTracks()[0]
    if (old) {
      stream.removeTrack(old)
      old.stop()
    }
    stream.addTrack(track)
    if (kind === 'video') {
      camTrackRef.current = track
      track.enabled = cam
      if (!screen) swapVideo(track)
    } else {
      track.enabled = mic
      for (const pc of pcs.current.values()) {
        const sender = pc.getSenders().find((x) => x.track?.kind === 'audio') || pc.getTransceivers().find((t) => t.receiver.track.kind === 'audio')?.sender
        sender?.replaceTrack(track).catch(() => {})
      }
    }
    localRef.current = stream
    if (!screen) setLocal(new MediaStream(stream.getTracks()))
  }
  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else stageRef.current?.requestFullscreen?.().catch(() => {})
  }
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  const react = (emoji) => {
    socket?.emit('room:reaction', emoji)
    setReactOpen(false)
  }
  const sendChat = (e) => {
    e.preventDefault()
    if (draft.trim()) socket?.emit('room:chat', draft.trim())
    setDraft('')
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* no clipboard */
    }
  }
  const openPanel = (p) => {
    setPanel((cur) => (cur === p ? null : p))
    if (p === 'chat') setUnread(0)
    if (p === 'settings') loadDevices()
  }

  // Keyboard shortcuts.
  useEffect(() => {
    if (phase !== 'live') return undefined
    const on = (e) => {
      if (e.target.closest('input, textarea, select')) return
      const k = e.key.toLowerCase()
      if (k === 'm') setMic((v) => !v)
      else if (k === 'v') setCam((v) => !v)
      else if (k === 'h') setHand((v) => !v)
      else if (k === 'c') openPanel('chat')
      else if (k === 'p') openPanel('people')
      else if (k === 'f') toggleFs()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: 'end' })
  }, [chat.length, panel])

  // Active speaker: loudest remote above threshold, sticky for a moment.
  const onLevel = useCallback((id, lvl) => {
    levels.current.set(id, lvl)
  }, [])
  useEffect(() => {
    if (phase !== 'live') return undefined
    const t = setInterval(() => {
      let best = null
      let bestLvl = 0.15
      for (const [id, l] of levels.current) if (l > bestLvl) [best, bestLvl] = [id, l]
      if (best) setSpeaker(best)
    }, 700)
    return () => clearInterval(t)
  }, [phase])

  const peerList = useMemo(() => Object.entries(peers).filter(([, p]) => p.name), [peers])
  const presenter = peerList.find(([, p]) => p.screen)?.[0] || (screen ? 'me' : null)
  const focus = layout === 'speaker' || presenter ? presenter || (speaker && peers[speaker] ? speaker : peerList[0]?.[0]) || 'me' : null
  const tiles = [
    { id: 'me', stream: local, name: user?.name || 'You', mic, cam, hand, screen, local: true, avatarUrl: user?.avatarUrl },
    ...peerList.map(([id, p]) => ({ id, stream: p.stream, name: p.name, mic: p.mic, cam: p.cam, hand: p.hand, screen: p.screen })),
  ]
  const count = tiles.length
  const cols = count <= 1 ? 'grid-cols-1' : count <= 2 ? 'grid-cols-1 sm:grid-cols-2' : count <= 4 ? 'grid-cols-2' : count <= 9 ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-3 md:grid-cols-4'
  const hands = tiles.filter((t) => t.hand).length

  /* ── screens ──────────────────────────────────────────── */
  const bg = photo('meet', 1920, 1200)
  if (room.isLoading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#0b0d12]">
        <Spinner />
      </div>
    )
  }
  if (room.isError) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#0b0d12] p-6 text-center text-white">
        <div>
          <p className="font-display text-[26px]">This meeting link doesn&apos;t exist</p>
          <p className="mt-1 text-[13px] text-white/60">Check the link, or start a new meeting.</p>
          <Link to="/connect?tab=meetings" className="mt-4 inline-block rounded-xl bg-white/10 px-4 py-2 text-[13px] hover:bg-white/20">
            Back to meetings
          </Link>
        </div>
      </div>
    )
  }
  const info = room.data?.room

  if (phase === 'left') {
    return (
      <div className="relative grid min-h-dvh place-items-center overflow-hidden p-6 text-white">
        <img src={bg} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
        <div className="relative max-w-md rounded-[28px] border border-white/15 bg-white/10 p-8 text-center backdrop-blur-2xl">
          <p className="font-display text-[28px]">You left the meeting</p>
          <p className="mt-1 text-[13px] text-white/70">{leftReason || `${info?.title} · ${elapsed}`}</p>
          <div className="mt-5 flex justify-center gap-2">
            <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-white/15 px-4 py-2 text-[13px] hover:bg-white/25">
              Rejoin
            </button>
            <button type="button" onClick={() => navigate('/connect?tab=meetings')} className="rounded-xl bg-accent px-4 py-2 text-[13px] text-accent-contrast">
              Back to PersonalOS
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (phase !== 'live') {
    return (
      <div className="relative min-h-dvh overflow-hidden text-white">
        <img src={bg} alt="" className="absolute inset-0 h-full w-full scale-105 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/75 via-black/55 to-black/70 backdrop-blur-[2px]" />
        <div className="relative mx-auto grid min-h-dvh max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-[28px] border border-white/15 shadow-2xl">
              <VideoTile stream={local} name={user?.name || 'You'} mic={mic} cam={cam} local avatarUrl={user?.avatarUrl} />
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
                <CtrlButton on={mic} onClick={() => setMic((v) => !v)} label={mic ? 'Mute' : 'Unmute'}>
                  {mic ? <Mic size={18} /> : <MicOff size={18} />}
                </CtrlButton>
                <CtrlButton on={cam} onClick={() => setCam((v) => !v)} label={cam ? 'Turn camera off' : 'Turn camera on'}>
                  {cam ? <Video size={18} /> : <VideoOff size={18} />}
                </CtrlButton>
              </div>
            </div>
            {mediaError && <p className="rounded-xl bg-[#f2a600]/20 px-3 py-2 text-[12.5px] text-[#ffd27a]">{mediaError}</p>}
          </div>
          <div className="rounded-[28px] border border-white/15 bg-white/10 p-6 backdrop-blur-2xl sm:p-8">
            <p className="text-[11px] font-medium uppercase tracking-[.18em] text-white/60">Ready to join?</p>
            <h1 className="mt-1 font-display text-[32px] leading-tight">{info?.title}</h1>
            <p className="mt-1 text-[13px] text-white/70">Hosted by {info?.host?.name || 'someone'}</p>
            <button
              type="button"
              onClick={join}
              disabled={!socket || phase === 'joining'}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-accent-hover to-accent text-[15px] font-semibold text-accent-contrast shadow-[0_12px_30px_-12px_var(--accent)] transition hover:brightness-110 disabled:opacity-60"
            >
              {phase === 'joining' || !socket ? <Spinner size={16} /> : <Video size={18} />} Join now
            </button>
            <button type="button" onClick={copy} className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-white/10 text-[13px] hover:bg-white/20">
              <Copy size={14} /> {copied ? 'Link copied' : 'Copy invite link'}
            </button>
            <Link to="/connect?tab=meetings" className="mt-4 block text-center text-[12px] text-white/60 hover:text-white">
              Not now, go back
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const tileProps = (t, big) => <VideoTile key={t.id} {...t} big={big} onLevel={t.local ? undefined : (l) => onLevel(t.id, l)} />

  return (
    <div ref={stageRef} className="fixed inset-0 flex flex-col overflow-hidden bg-[#0b0d12] text-white">
      <img src={bg} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 blur-2xl" />

      {/* top bar */}
      <header className="relative z-10 flex items-center gap-3 px-3 py-2.5 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[17px] sm:text-[19px]">{info?.title}</p>
          <p className="flex items-center gap-2 text-[11.5px] text-white/60">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e5484d]" /> {elapsed}
            </span>
            · {count} in call{hands ? ` · ✋ ${hands}` : ''}
          </p>
        </div>
        <button type="button" onClick={copy} className="hidden items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-[12px] hover:bg-white/20 sm:flex">
          <Copy size={13} /> {copied ? 'Copied' : 'Invite'}
        </button>
        <button type="button" onClick={() => setLayout((l) => (l === 'grid' ? 'speaker' : 'grid'))} title="Change layout" className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 hover:bg-white/20">
          {layout === 'grid' ? <Square size={14} /> : <LayoutGrid size={14} />}
        </button>
        <button type="button" onClick={toggleFs} title="Full screen (F)" className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 hover:bg-white/20">
          {fs ? <Minimize size={14} /> : <Maximize size={14} />}
        </button>
      </header>

      {/* stage + side panel */}
      <div className="relative z-0 flex min-h-0 flex-1 gap-3 px-2 pb-2 sm:px-4">
        <main className="relative min-h-0 min-w-0 flex-1">
          {focus ? (
            <div className="flex h-full flex-col gap-2 lg:flex-row">
              <div className="min-h-0 flex-1">{tileProps(tiles.find((t) => t.id === focus) || tiles[0], true)}</div>
              <div className="no-scrollbar flex shrink-0 gap-2 overflow-auto lg:w-56 lg:flex-col">
                {tiles
                  .filter((t) => t.id !== focus)
                  .map((t) => (
                    <div key={t.id} className="w-40 shrink-0 lg:w-full">
                      {tileProps(t)}
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className={cn('grid h-full content-center gap-2 overflow-auto sm:gap-3', cols)}>{tiles.map((t) => tileProps(t))}</div>
          )}
          {/* floating reactions */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {floaters.map((f) => (
              <span key={f.id} className="meet-float absolute bottom-4 text-[34px]" style={{ left: `${f.x}%` }}>
                {f.emoji}
              </span>
            ))}
          </div>
        </main>

        {panel && (
          <aside className="absolute inset-0 z-20 flex flex-col rounded-2xl border border-white/10 bg-[#141821]/95 backdrop-blur-xl md:static md:w-80 md:bg-white/[0.06]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <p className="text-[14px] font-semibold">{panel === 'chat' ? 'In-call messages' : panel === 'people' ? `People (${count})` : 'Settings'}</p>
              <button type="button" onClick={() => setPanel(null)} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-white/10" aria-label="Close panel">
                <X size={15} />
              </button>
            </div>
            {panel === 'chat' && (
              <>
                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
                  {chat.length === 0 && <p className="text-[12.5px] text-white/50">Messages are visible to everyone in the call and disappear when it ends.</p>}
                  {chat.map((m) => (
                    <div key={m.id}>
                      <p className="text-[11px] text-white/50">
                        <b className="font-medium text-white/80">{m.socketId === socket?.id ? 'You' : m.name}</b> · {new Date(m.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                      </p>
                      <p className="break-words text-[13px] text-white/90">{m.text}</p>
                    </div>
                  ))}
                  <div ref={chatEnd} />
                </div>
                <form onSubmit={sendChat} className="flex gap-2 border-t border-white/10 p-3">
                  <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Send a message" className="h-10 min-w-0 flex-1 rounded-xl bg-white/10 px-3 text-[13px] outline-none placeholder:text-white/40 focus:bg-white/15" />
                  <button type="submit" className="rounded-xl bg-accent px-3 text-[13px] text-accent-contrast disabled:opacity-50" disabled={!draft.trim()}>
                    Send
                  </button>
                </form>
              </>
            )}
            {panel === 'people' && (
              <div className="min-h-0 flex-1 overflow-y-auto p-2">
                {isHost && peerList.length > 0 && (
                  <div className="mb-2 flex gap-2 px-2 pt-1">
                    <button type="button" onClick={() => socket.emit('room:host', { action: 'mute-all' })} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-[12px] hover:bg-white/20">
                      <VolumeX size={13} /> Mute all
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('End the meeting for everyone?')) {
                          socket.emit('room:host', { action: 'end' })
                          leave('You ended the meeting for everyone.')
                        }
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e5484d]/80 py-2 text-[12px] hover:bg-[#e5484d]"
                    >
                      <PhoneOff size={13} /> End for all
                    </button>
                  </div>
                )}
                {tiles.map((t) => (
                  <div key={t.id} className="flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-white/5">
                    <Avatar name={t.name} src={t.avatarUrl} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px]">
                        {t.name}
                        {t.local && ' (you)'}
                      </p>
                      <p className="text-[11px] text-white/50">
                        {t.local && isHost ? 'Host' : peers[t.id]?.userId === info?.host?.id ? 'Host' : 'Guest'}
                        {t.screen && ' · presenting'}
                      </p>
                    </div>
                    {t.hand && <span>✋</span>}
                    {t.mic ? <Mic size={14} className="text-white/60" /> : <MicOff size={14} className="text-[#ff6b6b]" />}
                    {isHost && !t.local && (
                      <>
                        <button type="button" onClick={() => socket.emit('room:host', { action: 'mute', to: t.id })} title="Mute" className="grid h-7 w-7 place-items-center rounded-lg hover:bg-white/10">
                          <VolumeX size={13} />
                        </button>
                        <button type="button" onClick={() => window.confirm(`Remove ${t.name}?`) && socket.emit('room:host', { action: 'remove', to: t.id })} title="Remove" className="grid h-7 w-7 place-items-center rounded-lg hover:bg-[#e5484d]/40">
                          <UserX size={13} />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
            {panel === 'settings' && (
              <div className="space-y-4 p-4 text-[13px]">
                {[
                  ['audio', 'Microphone', devices.audio, devices.audioId],
                  ['video', 'Camera', devices.video, devices.videoId],
                ].map(([kind, label, list, current]) => (
                  <label key={kind} className="block">
                    <span className="mb-1.5 block text-[12px] text-white/60">{label}</span>
                    <select
                      defaultValue={current}
                      onChange={(e) => switchDevice(kind, e.target.value).catch(() => setMediaError(`Could not switch ${label.toLowerCase()}`))}
                      className="h-10 w-full rounded-xl bg-white/10 px-3 text-white outline-none"
                    >
                      {list.length === 0 && <option>No {label.toLowerCase()} found</option>}
                      {list.map((d, i) => (
                        <option key={d.deviceId || i} value={d.deviceId} className="bg-[#141821]">
                          {d.label || `${label} ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                {mediaError && <p className="text-[12px] text-[#ffd27a]">{mediaError}</p>}
                <div className="rounded-xl bg-white/5 p-3 text-[12px] text-white/60">
                  <p className="mb-1 font-medium text-white/80">Shortcuts</p>
                  M mic · V camera · H hand · C chat · P people · F full screen
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* control dock */}
      <footer className="relative z-10 flex items-center justify-center px-2 pb-3 pt-1 sm:pb-4">
        {reactOpen && (
          <div className="absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 gap-1 rounded-2xl border border-white/10 bg-[#141821]/95 p-1.5 shadow-xl backdrop-blur-xl">
            {REACTIONS.map((r) => (
              <button key={r} type="button" onClick={() => react(r)} className="grid h-9 w-9 place-items-center rounded-xl text-[20px] transition-transform hover:scale-125 hover:bg-white/10">
                {r}
              </button>
            ))}
          </div>
        )}
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-[22px] border border-white/10 bg-white/[0.08] p-1.5 shadow-2xl backdrop-blur-2xl sm:gap-2 sm:p-2">
          <CtrlButton on={mic} onClick={() => setMic((v) => !v)} label={mic ? 'Mute' : 'Unmute'} kbd="M">
            {mic ? <Mic size={19} /> : <MicOff size={19} />}
          </CtrlButton>
          <CtrlButton on={cam} onClick={() => setCam((v) => !v)} label={cam ? 'Camera off' : 'Camera on'} kbd="V">
            {cam ? <Video size={19} /> : <VideoOff size={19} />}
          </CtrlButton>
          {navigator.mediaDevices?.getDisplayMedia && (
            <CtrlButton active={screen} onClick={toggleShare} label={screen ? 'Stop presenting' : 'Present screen'}>
              <MonitorUp size={19} />
            </CtrlButton>
          )}
          <CtrlButton active={hand} onClick={() => setHand((v) => !v)} label={hand ? 'Lower hand' : 'Raise hand'} kbd="H">
            <Hand size={19} />
          </CtrlButton>
          <div className="relative">
            <CtrlButton active={reactOpen} onClick={() => setReactOpen((v) => !v)} label="React">
              <SmilePlus size={19} />
            </CtrlButton>
          </div>
          <span className="mx-0.5 h-8 w-px bg-white/15" />
          <div className="relative">
            <CtrlButton active={panel === 'chat'} onClick={() => openPanel('chat')} label="Chat" kbd="C">
              <MessageSquareText size={19} />
            </CtrlButton>
            {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10.5px] font-semibold text-accent-contrast">{unread}</span>}
          </div>
          <CtrlButton active={panel === 'people'} onClick={() => openPanel('people')} label="People" kbd="P">
            <Users size={19} />
          </CtrlButton>
          <CtrlButton active={panel === 'settings'} onClick={() => openPanel('settings')} label="Settings">
            <Settings2 size={19} />
          </CtrlButton>
          <span className="mx-0.5 h-8 w-px bg-white/15" />
          <button type="button" onClick={() => leave()} className="flex h-11 items-center gap-2 rounded-2xl bg-[#e5484d] px-4 text-[13px] font-semibold hover:bg-[#f2555a] sm:h-12 sm:px-5" aria-label="Leave call">
            <PhoneOff size={18} /> <span className="hidden sm:inline">Leave</span>
          </button>
        </div>
      </footer>
    </div>
  )
}
