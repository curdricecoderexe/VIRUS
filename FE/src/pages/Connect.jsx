import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { format, isToday, isYesterday } from 'date-fns'
import { ArrowLeft, Check, Lock, MessageCircle, MessagesSquare, Search, Send, Smile, UserPlus, UsersRound, Video, X } from 'lucide-react'
import { PageHero } from '../components/motion/PageHero'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { Avatar, Segmented } from '../features/community/bits'
import { MeetingsView } from '../features/meetings/MeetingsView'
import { useConnections } from '../features/connections/hooks'
import { useConversations, useMessages, useStartConversation } from '../features/chat/hooks'
import { useOnline, useTyping } from '../features/chat/presence'
import { useMeetings } from '../features/meetings/hooks'
import { useAuth } from '../context/AuthContext'
import { cn } from '../lib/cn'

const QUICK = ['👍', '❤️', '😂', '🔥', '🎉', '🙏', '👀', '✅']

function when(d) {
  const t = new Date(d)
  if (isToday(t)) return format(t, 'h:mm a')
  if (isYesterday(t)) return 'Yesterday'
  return format(t, 'd MMM')
}

function OnlineDot({ on, className }) {
  return <span className={cn('block h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg)]', on ? 'bg-[#0aac23]' : 'bg-muted-soft', className)} />
}

function Thread({ conversation, online, onBack }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { items, isLoading, peer, send, sending, canSend } = useMessages(conversation)
  const { peerTyping, notify } = useTyping(conversation.id, user?.id)
  const meetings = useMeetings()
  const [text, setText] = useState('')
  const [emoji, setEmoji] = useState(false)
  const end = useRef(null)

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [items.length, peerTyping])

  const submit = async (e) => {
    e?.preventDefault()
    const body = text.trim()
    if (!body || !canSend) return
    setText('')
    notify(false)
    await send(body)
  }
  const call = async () => {
    const res = await meetings.create({ title: `Call with ${peer?.name || 'friend'}`, scheduledAt: new Date().toISOString(), durationMinutes: 60 })
    const slug = res.meeting.roomSlug
    if (canSend) await send(`📹 Join my video call: ${window.location.origin}/meet/${slug}`)
    navigate(`/meet/${slug}`)
  }

  const isOn = peer && online.has(peer.id)
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-hairline px-3 py-2.5 sm:px-4">
        <button type="button" onClick={onBack} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink md:hidden" aria-label="Back">
          <ArrowLeft size={16} />
        </button>
        <div className="relative">
          <Avatar name={peer?.name} src={peer?.avatarUrl} size={36} />
          <OnlineDot on={isOn} className="absolute -bottom-0.5 -right-0.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium text-ink">{peer?.name}</p>
          <p className="text-[11.5px] text-muted">{peerTyping ? <span className="text-accent">typing…</span> : isOn ? 'Online' : 'Offline'}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={call} loading={meetings.busy} title="Start a video call">
          <Video size={14} /> <span className="hidden sm:inline">Call</span>
        </Button>
      </header>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-4 sm:px-5">
        <p className="mx-auto mb-3 flex w-fit items-center gap-1.5 rounded-full bg-surface-strong/60 px-3 py-1 text-[11px] text-muted">
          <Lock size={11} /> Messages are end-to-end encrypted
        </p>
        {isLoading ? (
          <div className="grid place-items-center py-10">
            <Spinner />
          </div>
        ) : (
          items.map((m, i) => {
            const mine = m.sender === user?.id
            const prev = items[i - 1]
            const grouped = prev && prev.sender === m.sender && new Date(m.createdAt) - new Date(prev.createdAt) < 120000
            const link = m.text?.match(/https?:\/\/\S+\/meet\/[A-Za-z0-9_-]+/)?.[0]
            return (
              <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start', !grouped && 'pt-2')}>
                <div
                  className={cn(
                    'max-w-[82%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed shadow-sm sm:max-w-[70%]',
                    mine ? 'rounded-br-md bg-gradient-to-br from-accent to-[#6a5cff] text-white' : 'rounded-bl-md border border-hairline bg-surface-strong/70 text-ink backdrop-blur',
                  )}
                >
                  {m.text === null ? <span className="italic opacity-70">🔒 Can't decrypt on this device</span> : <span className="whitespace-pre-wrap break-words">{m.text}</span>}
                  {link && (
                    <button type="button" onClick={() => navigate(`/meet/${link.split('/meet/')[1]}`)} className={cn('mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[12.5px] font-medium', mine ? 'bg-white/20' : 'bg-accent text-accent-contrast')}>
                      <Video size={13} /> Join call
                    </button>
                  )}
                  <span className={cn('mt-0.5 block text-right text-[10px]', mine ? 'text-white/70' : 'text-muted')}>{format(new Date(m.createdAt), 'h:mm a')}</span>
                </div>
              </div>
            )
          })
        )}
        {peerTyping && (
          <div className="flex pt-1">
            <div className="flex gap-1 rounded-2xl rounded-bl-md border border-hairline bg-surface-strong/70 px-3.5 py-3">
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d * 120}ms` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={end} />
      </div>

      <form onSubmit={submit} className="relative border-t border-hairline p-2.5 sm:p-3">
        {emoji && (
          <div className="absolute bottom-full left-3 mb-2 flex gap-1 rounded-2xl border border-hairline-strong bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] p-1.5 shadow-xl backdrop-blur">
            {QUICK.map((q) => (
              <button key={q} type="button" onClick={() => { setText((t) => t + q); setEmoji(false) }} className="grid h-8 w-8 place-items-center rounded-lg text-[18px] hover:bg-surface-hover">
                {q}
              </button>
            ))}
          </div>
        )}
        {!canSend && <p className="mb-2 text-[12px] text-muted">Waiting for {peer?.name || 'them'} to open PersonalOS once so their encryption key exists.</p>}
        <div className="flex items-end gap-2">
          <button type="button" onClick={() => setEmoji((v) => !v)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-surface-hover hover:text-ink" aria-label="Emoji">
            <Smile size={18} />
          </button>
          <textarea
            value={text}
            rows={1}
            disabled={!canSend}
            onChange={(e) => {
              setText(e.target.value)
              notify(!!e.target.value)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) submit(e)
            }}
            placeholder="Message…"
            className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-hairline-strong bg-surface-strong/60 px-3.5 py-2.5 text-[13.5px] text-ink outline-none placeholder:text-muted-soft focus:border-accent"
          />
          <Button type="submit" className="h-10 w-10 shrink-0 p-0" disabled={!text.trim() || !canSend} loading={sending} aria-label="Send">
            <Send size={16} />
          </Button>
        </div>
      </form>
    </div>
  )
}

function Chats({ online }) {
  const { user } = useAuth()
  const { items, isLoading } = useConversations()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const activeId = params.get('c')
  const active = items.find((c) => c.id === activeId)
  const peerOf = (c) => c.participants.find((p) => p.id !== user?.id)
  const list = items.filter((c) => !q || peerOf(c)?.name?.toLowerCase().includes(q.toLowerCase()))
  const open = (id) => {
    const next = new URLSearchParams(params)
    if (id) next.set('c', id)
    else next.delete('c')
    setParams(next, { replace: true })
  }

  return (
    <div className="glass-panel grid h-[calc(100dvh-15rem)] min-h-[480px] overflow-hidden rounded-[24px] border border-hairline bg-surface md:grid-cols-[300px_1fr] lg:grid-cols-[340px_1fr]">
      <aside className={cn('flex min-h-0 flex-col border-hairline md:border-r', active && 'hidden md:flex')}>
        <div className="p-3">
          <label className="flex h-9 items-center gap-2 rounded-xl border border-hairline-strong bg-surface-strong/50 px-3">
            <Search size={14} className="text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted-soft" />
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {isLoading ? (
            <div className="grid place-items-center py-10">
              <Spinner />
            </div>
          ) : list.length === 0 ? (
            <p className="px-3 py-10 text-center text-[12.5px] text-muted">No chats yet. Connect with someone in People, then tap Message.</p>
          ) : (
            list.map((c) => {
              const p = peerOf(c)
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => open(c.id)}
                  className={cn('flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors', c.id === activeId ? 'bg-accent/15' : 'hover:bg-surface-hover')}
                >
                  <div className="relative">
                    <Avatar name={p?.name} src={p?.avatarUrl} size={40} />
                    <OnlineDot on={online.has(p?.id)} className="absolute -bottom-0.5 -right-0.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-ink">{p?.name}</p>
                    <p className="truncate text-[11.5px] text-muted">{online.has(p?.id) ? 'Online' : p?.email}</p>
                  </div>
                  {c.lastMessageAt && <span className="shrink-0 text-[10.5px] text-muted">{when(c.lastMessageAt)}</span>}
                </button>
              )
            })
          )}
        </div>
      </aside>
      <section className={cn('min-h-0', !active && 'hidden md:block')}>
        {active ? (
          <Thread key={active.id} conversation={active} online={online} onBack={() => open(null)} />
        ) : (
          <div className="grid h-full place-items-center p-8 text-center">
            <div>
              <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-3xl bg-accent/15 text-accent">
                <MessagesSquare size={28} />
              </div>
              <p className="font-display text-[20px] text-ink">Pick a conversation</p>
              <p className="mt-1 text-[12.5px] text-muted">Private, end-to-end encrypted, live.</p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

function PersonRow({ person: p, online, showOnline, children }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl px-2 py-2 hover:bg-surface-hover">
      <div className="relative">
        <Avatar name={p?.name} src={p?.avatarUrl} size={38} />
        {showOnline && <OnlineDot on={online.has(p?.id)} className="absolute -bottom-0.5 -right-0.5" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-medium text-ink">{p?.name}</p>
        <p className="truncate text-[11.5px] text-muted">{p?.email}</p>
      </div>
      <div className="flex shrink-0 gap-1.5">{children}</div>
    </li>
  )
}

function People({ online, onMessage }) {
  const { user } = useAuth()
  const c = useConnections()
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState(null)
  const other = (x) => (x.requester?.id === user?.id ? x.recipient : x.requester)
  const accepted = c.items.filter((x) => x.status === 'accepted')
  const incoming = c.items.filter((x) => x.status === 'pending' && x.recipient?.id === user?.id)
  const outgoing = c.items.filter((x) => x.status === 'pending' && x.requester?.id === user?.id)

  const invite = async (e) => {
    e.preventDefault()
    setMsg(null)
    try {
      await c.invite(email.trim())
      setMsg({ ok: true, text: `Invite sent to ${email.trim()}` })
      setEmail('')
    } catch (err) {
      setMsg({ ok: false, text: err?.response?.data?.message || 'Could not send invite' })
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-4">
        <section className="glass-panel rounded-[22px] border border-hairline bg-surface p-4">
          <p className="eyebrow">Invite</p>
          <h3 className="font-display text-[18px] text-ink">Add someone who uses PersonalOS</h3>
          <form onSubmit={invite} className="mt-3 flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="their@email.com"
              className="h-10 min-w-0 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-[13px] text-ink outline-none focus:border-accent"
            />
            <Button type="submit" loading={c.busy}>
              <UserPlus size={14} /> Invite
            </Button>
          </form>
          {msg && <p className={cn('mt-2 text-[12px]', msg.ok ? 'text-success' : 'text-danger')}>{msg.text}</p>}
        </section>
        {incoming.length > 0 && (
          <section className="glass-panel rounded-[22px] border border-hairline bg-surface p-3">
            <p className="eyebrow px-2 pt-1">Requests · {incoming.length}</p>
            <ul className="mt-1">
              {incoming.map((x) => (
                <PersonRow key={x.id} person={other(x)} online={online} showOnline={x.status === 'accepted'}>
                  <Button size="sm" onClick={() => c.respond({ id: x.id, status: 'accepted' })}>
                    <Check size={13} /> Accept
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => c.respond({ id: x.id, status: 'declined' })} aria-label="Decline">
                    <X size={13} />
                  </Button>
                </PersonRow>
              ))}
            </ul>
          </section>
        )}
        {outgoing.length > 0 && (
          <section className="glass-panel rounded-[22px] border border-hairline bg-surface p-3">
            <p className="eyebrow px-2 pt-1">Sent · waiting</p>
            <ul className="mt-1">
              {outgoing.map((x) => (
                <PersonRow key={x.id} person={other(x)} online={online} showOnline={x.status === 'accepted'}>
                  <Button size="sm" variant="ghost" onClick={() => c.remove(x.id)}>
                    Cancel
                  </Button>
                </PersonRow>
              ))}
            </ul>
          </section>
        )}
      </div>
      <section className="glass-panel rounded-[22px] border border-hairline bg-surface p-3">
        <p className="eyebrow px-2 pt-1">
          Connections · {accepted.length} · {accepted.filter((x) => online.has(other(x)?.id)).length} online
        </p>
        {c.isLoading ? (
          <div className="grid place-items-center py-10">
            <Spinner />
          </div>
        ) : accepted.length === 0 ? (
          <p className="px-2 py-10 text-center text-[12.5px] text-muted">No connections yet. Invite a friend by email. Once they accept you can chat, call, and see what they share in Library and Explore.</p>
        ) : (
          <ul className="mt-1">
            {accepted.map((x) => (
              <PersonRow key={x.id} person={other(x)} online={online} showOnline={x.status === 'accepted'}>
                <Button size="sm" onClick={() => onMessage(other(x).id)}>
                  <MessageCircle size={13} /> Message
                </Button>
              </PersonRow>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export function Connect() {
  const [params, setParams] = useSearchParams()
  const tab = ['chats', 'meetings', 'people'].includes(params.get('tab')) ? params.get('tab') : 'chats'
  const online = useOnline()
  const start = useStartConversation()
  const setTab = (t) => {
    const next = new URLSearchParams(params)
    next.set('tab', t)
    if (t !== 'chats') next.delete('c')
    setParams(next, { replace: true })
  }
  const message = async (peerId) => {
    const res = await start.mutateAsync(peerId)
    const id = res?.conversation?.id
    setParams(new URLSearchParams({ tab: 'chats', ...(id ? { c: id } : {}) }), { replace: true })
  }
  const onlineCount = useMemo(() => online.size, [online])

  return (
    <div className="space-y-5">
      <PageHero
        page="connect"
        compact
        eyebrow="People"
        title="Talk, meet,"
        accent="together"
        subtitle="Encrypted chats with your connections and live video meetings with every control: mute, camera, screen share, hands, reactions and in-call chat."
        actions={
          <span className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-3 py-1.5 text-[12.5px] text-white backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#0aac23]" /> {onlineCount} online
          </span>
        }
      />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'chats', label: 'Chats', icon: MessagesSquare },
          { value: 'meetings', label: 'Meetings', icon: Video },
          { value: 'people', label: 'People', icon: UsersRound },
        ]}
      />
      {tab === 'chats' && <Chats online={online} />}
      {tab === 'meetings' && <MeetingsView />}
      {tab === 'people' && <People online={online} onMessage={message} />}
    </div>
  )
}
