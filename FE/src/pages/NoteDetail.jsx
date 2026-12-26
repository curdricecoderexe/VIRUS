import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Star, Archive, Trash2, Eye, PencilLine, Link2 } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { useNote, useNotes, useBacklinks } from '../features/notes/hooks'
import { Markdown } from '../features/notes/Markdown'
import { LANGUAGE_OPTIONS } from '../features/notes/codeHighlight'

export function NoteDetail() {
  const { id } = useParams()
  const { note, isLoading, isError } = useNote(id)

  if (isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>
  if (isError || !note) return <p className="py-16 text-center text-sm text-muted">Note not found.</p>

  // Remount the editor when the note identity changes so its draft state
  // re-initialises from props — no in-effect setState needed.
  return <Editor key={note.id} note={note} />
}

function Editor({ note }) {
  const nav = useNavigate()
  const { update, remove, saving } = useNote(note.id)
  const { data: backlinkData } = useBacklinks(note.id)
  const allNotes = useNotes({})

  const [draft, setDraft] = useState(() => ({ title: note.title, body: note.body || '' }))
  const [mode, setMode] = useState('edit')
  const [dirty, setDirty] = useState(false)
  const timer = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    if (!dirty) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      update({ title: draft.title.trim() || 'Untitled note', body: draft.body }).then(() =>
        setDirty(false),
      )
    }, 900)
    return () => clearTimeout(timer.current)
  }, [draft, dirty]) // eslint-disable-line react-hooks/exhaustive-deps

  const titleToId = useMemo(() => {
    const m = new Map()
    for (const n of allNotes.items) m.set(n.title.toLowerCase(), n.id)
    return m
  }, [allNotes.items])

  const edit = (patch) => {
    setDraft((d) => ({ ...d, ...patch }))
    setDirty(true)
  }

  /** Inserts a ```lang fence at the cursor — wraps the selection if there is one. */
  const insertCodeBlock = (lang) => {
    const ta = textareaRef.current
    if (!ta) return
    const { selectionStart, selectionEnd, value } = ta
    const before = value.slice(0, selectionStart)
    const selected = value.slice(selectionStart, selectionEnd)
    const after = value.slice(selectionEnd)
    const leadingNl = before && !before.endsWith('\n') ? '\n' : ''
    const opening = leadingNl + '```' + lang + '\n'
    const snippet = opening + selected + (selected ? '\n' : '\n') + '```\n'

    edit({ body: before + snippet + after })

    const cursorPos = before.length + opening.length + selected.length
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(cursorPos, cursorPos)
    })
  }

  const backlinks = backlinkData?.backlinks ?? []
  const status = saving ? 'Saving…' : dirty ? 'Unsaved' : 'Saved'

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link to="/notes" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink">
          <ArrowLeft size={13} /> Notes
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-muted-soft">{status}</span>
          {mode === 'edit' && (
            <select
              value=""
              onChange={(e) => e.target.value && insertCodeBlock(e.target.value)}
              className="h-7 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2 text-[12px] text-ink outline-none focus-visible:border-accent"
              title="Insert a code block"
            >
              <option value="" disabled>
                Code block…
              </option>
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          )}
          <div className="flex rounded-md border border-hairline-strong p-0.5">
            <button
              onClick={() => setMode('edit')}
              className={cn('rounded px-2 py-1 text-[12px]', mode === 'edit' ? 'bg-surface-strong text-ink' : 'text-muted')}
            >
              <PencilLine size={12} className="mr-1 inline" /> Edit
            </button>
            <button
              onClick={() => setMode('preview')}
              className={cn('rounded px-2 py-1 text-[12px]', mode === 'preview' ? 'bg-surface-strong text-ink' : 'text-muted')}
            >
              <Eye size={12} className="mr-1 inline" /> Preview
            </button>
          </div>
        </div>
      </div>

      <input
        value={draft.title}
        onChange={(e) => edit({ title: e.target.value })}
        placeholder="Note title"
        className="w-full bg-transparent text-2xl font-semibold text-ink outline-none placeholder:text-muted-soft"
      />

      <div className="flex flex-wrap items-center gap-2 text-[12px]">
        <input
          defaultValue={note.folder || ''}
          onBlur={(e) => e.target.value !== (note.folder || '') && update({ folder: e.target.value.trim() })}
          placeholder="Folder"
          className="h-7 w-32 rounded border border-hairline-strong bg-bg-elevated px-2 text-ink outline-none focus-visible:border-accent"
        />
        <input
          defaultValue={(note.tags || []).join(', ')}
          onBlur={(e) =>
            update({ tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
          }
          placeholder="tags, comma separated"
          className="h-7 min-w-[160px] flex-1 rounded border border-hairline-strong bg-bg-elevated px-2 text-ink outline-none focus-visible:border-accent"
        />
        <button
          onClick={() => update({ favorite: !note.favorite })}
          className={cn('rounded p-1.5 hover:bg-surface-hover', note.favorite ? 'text-warning' : 'text-muted-soft')}
          title="Favorite"
        >
          <Star size={14} fill={note.favorite ? 'currentColor' : 'none'} />
        </button>
        <button
          onClick={() => update({ archived: !note.archived })}
          className={cn('rounded p-1.5 hover:bg-surface-hover', note.archived ? 'text-accent' : 'text-muted-soft')}
          title={note.archived ? 'Unarchive' : 'Archive'}
        >
          <Archive size={14} />
        </button>
        <button
          onClick={async () => {
            if (confirm('Delete this note?')) {
              await remove()
              nav('/notes')
            }
          }}
          className="rounded p-1.5 text-muted-soft hover:bg-surface-hover hover:text-danger"
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {mode === 'edit' ? (
        <textarea
          ref={textareaRef}
          value={draft.body}
          onChange={(e) => edit({ body: e.target.value })}
          placeholder={'Write in markdown…\n\nLink notes with [[Note title]].'}
          className="min-h-[50vh] w-full resize-y rounded-[18px] border border-hairline-strong bg-bg-elevated p-4 font-mono text-[13px] leading-relaxed text-ink outline-none focus-visible:border-accent"
        />
      ) : (
        <Card className="min-h-[40vh] p-5">
          {draft.body.trim() ? (
            <Markdown
              body={draft.body}
              titleToId={titleToId}
              onWikiLink={({ id: nid, title }) => {
                if (nid) nav(`/notes/${nid}`)
                else if (title) allNotes.create({ title }).then((r) => nav(`/notes/${r.note.id}`))
              }}
            />
          ) : (
            <p className="text-[13px] text-muted-soft">Nothing to preview yet.</p>
          )}
        </Card>
      )}

      {backlinks.length > 0 && (
        <div className="space-y-2 border-t border-hairline pt-4">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
            <Link2 size={13} /> Linked from ({backlinks.length})
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {backlinks.map((b) => (
              <button key={b.id} onClick={() => nav(`/notes/${b.id}`)} className="text-left">
                <Card className="p-3 transition-colors hover:border-hairline-strong">
                  <div className="truncate text-[13px] text-ink">{b.title}</div>
                  {b.excerpt && <div className="mt-0.5 truncate text-[11px] text-muted-soft">{b.excerpt}</div>}
                </Card>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
