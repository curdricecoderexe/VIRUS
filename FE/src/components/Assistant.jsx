import { useEffect, useRef, useState } from 'react'
import {
  Sparkles,
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '../lib/cn'
import { Markdown } from '../features/notes/Markdown'
import { useSpeech } from '../hooks/useSpeech'
import { useHotkey } from '../hooks/useHotkey'
import {
  useAssistantUI,
  useAssistantChat,
  useSuggestions,
  useBriefing,
} from '../features/assistant/hooks'

export function Assistant() {
  const { open, seed, openAssistant, closeAssistant, toggleAssistant } = useAssistantUI()
  useHotkey('mod+shift+k', toggleAssistant)

  return (
    <>
      {!open && (
        <button
          onClick={() => openAssistant()}
          aria-label="Open assistant"
          className="fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-contrast shadow-[var(--shadow)] transition-transform hover:scale-105"
        >
          <Sparkles size={20} />
        </button>
      )}
      {open && <Panel key={seed || 'panel'} seed={seed} onClose={closeAssistant} />}
    </>
  )
}

function Panel({ seed, onClose }) {
  const { messages, send, sending, reset } = useAssistantChat()
  const [input, setInput] = useState(seed || '')
  const [voiceOut, setVoiceOut] = useState(false)
  const scrollRef = useRef(null)
  const lastSpokenRef = useRef(0)

  const suggestions = useSuggestions(messages.length === 0)
  const { data: briefing } = useBriefing()
  const aiOff = briefing && !briefing.aiConfigured

  const speech = useSpeech({
    onResult: (text) => {
      setInput('')
      send(text)
    },
  })

  const submit = (text) => {
    const value = (text ?? input).trim()
    if (!value || sending) return
    setInput('')
    send(value)
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  // Speak new assistant replies when voice output is on.
  useEffect(() => {
    if (!voiceOut) return
    const assistantMsgs = messages.filter((m) => m.role === 'assistant' && !m.error)
    if (assistantMsgs.length > lastSpokenRef.current) {
      lastSpokenRef.current = assistantMsgs.length
      speech.speak(assistantMsgs.at(-1).content)
    }
  }, [messages, voiceOut, speech])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end p-0 sm:p-5">
      <div
        className="absolute inset-0 bg-black/20 sm:bg-transparent"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative flex h-full w-full flex-col rounded-none border-hairline-strong bg-bg-elevated shadow-[var(--shadow)] sm:h-[560px] sm:max-h-[85vh] sm:w-[400px] sm:rounded-xl sm:border">
        {/* header */}
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-accent" />
            <span className="text-sm font-semibold text-ink">Assistant</span>
          </div>
          <div className="flex items-center gap-1">
            {speech.canSpeak && (
              <button
                onClick={() => {
                  setVoiceOut((v) => !v)
                  if (voiceOut) speech.stopSpeaking()
                }}
                className={cn(
                  'rounded-md p-1.5 hover:bg-surface-hover',
                  voiceOut ? 'text-accent' : 'text-muted',
                )}
                title={voiceOut ? 'Voice replies on' : 'Voice replies off'}
              >
                {voiceOut ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>
            )}
            {messages.length > 0 && (
              <button
                onClick={() => {
                  reset()
                  lastSpokenRef.current = 0
                }}
                className="rounded-md p-1.5 text-muted hover:bg-surface-hover"
                title="New conversation"
              >
                <RotateCcw size={15} />
              </button>
            )}
            <button onClick={onClose} className="rounded-md p-1.5 text-muted hover:bg-surface-hover">
              <X size={16} />
            </button>
          </div>
        </div>

        {aiOff && (
          <div className="border-b border-warning/30 bg-warning/5 px-4 py-2 text-[12px] text-warning">
            No AI key set — replies are placeholders and no actions run.{' '}
            <Link to="/settings" onClick={onClose} className="underline">
              Add one in Settings → AI
            </Link>
          </div>
        )}

        {/* messages */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 && (
            <div className="space-y-3">
              <p className="text-[13px] text-muted">
                Ask me to find, create, update or delete anything — tasks, notes,
                reminders, events, expenses, projects, habits, bookmarks and calls.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(suggestions.data?.prompts || ['Add a task', "What's due today?"]).map((p) => (
                  <button
                    key={p}
                    onClick={() => submit(p)}
                    className="rounded-full border border-hairline-strong px-2.5 py-1 text-[12px] text-ink-soft hover:border-accent hover:text-accent"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <Message key={i} m={m} />
          ))}

          {sending && (
            <div className="flex items-center gap-1.5 text-[12px] text-muted-soft">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
              Thinking…
            </div>
          )}
        </div>

        {/* input */}
        <div className="border-t border-hairline p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
            className="flex items-end gap-2"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              placeholder={speech.listening ? 'Listening…' : 'Message the assistant'}
              className="max-h-28 min-h-[38px] flex-1 resize-none rounded-md border border-hairline-strong bg-bg px-3 py-2 text-[13px] text-ink outline-none focus-visible:border-accent"
            />
            {speech.supported && (
              <button
                type="button"
                onClick={() => (speech.listening ? speech.stopListening() : speech.startListening())}
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-md border',
                  speech.listening
                    ? 'border-danger bg-danger/10 text-danger'
                    : 'border-hairline-strong text-muted hover:text-ink',
                )}
                title={speech.listening ? 'Stop' : 'Speak'}
              >
                {speech.listening ? <MicOff size={15} /> : <Mic size={15} />}
              </button>
            )}
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent text-accent-contrast disabled:opacity-40"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function Message({ m }) {
  if (m.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-lg rounded-br-sm bg-accent px-3 py-2 text-[13px] text-accent-contrast">
          {m.content}
        </div>
      </div>
    )
  }
  return (
    <div className="space-y-1.5">
      <div
        className={cn(
          'max-w-[92%] rounded-lg rounded-bl-sm border px-3 py-2 text-[13px]',
          m.error
            ? 'border-danger/40 bg-danger/5 text-danger'
            : 'border-hairline bg-surface text-ink',
        )}
      >
        <Markdown body={m.content} />
      </div>
      {m.actions?.length > 0 && (
        <div className="flex flex-wrap gap-1 pl-1">
          {m.actions.map((a, i) => (
            <span
              key={i}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]',
                a.ok ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger',
              )}
            >
              <Wrench size={10} /> {a.tool}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
