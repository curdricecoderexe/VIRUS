import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import {
  ArrowLeft,
  Star,
  Copy,
  Check,
  Sparkles,
  History,
  Save,
  Trash2,
  RotateCcw,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { usePrompt, usePromptVersions, renderPrompt } from '../features/prompts/hooks'

export function PromptDetail() {
  const { id } = useParams()
  const { prompt, isLoading, isError } = usePrompt(id)
  if (isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>
  if (isError || !prompt) return <p className="py-16 text-center text-sm text-muted">Prompt not found.</p>
  return <Editor key={prompt.id} prompt={prompt} />
}

function Editor({ prompt }) {
  const nav = useNavigate()
  const p = usePrompt(prompt.id)
  const { data: versions = [] } = usePromptVersions(prompt.id)

  const [draft, setDraft] = useState(() => ({ title: prompt.title, body: prompt.body }))
  const [dirty, setDirty] = useState(false)
  const [values, setValues] = useState({})
  const [copied, setCopied] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [improve, setImprove] = useState(null)

  const rendered = useMemo(
    () => renderPrompt(draft.body, prompt.variables, values),
    [draft.body, prompt.variables, values],
  )

  const save = async () => {
    await p.update({ title: draft.title.trim() || 'Untitled', body: draft.body })
    setDirty(false)
  }
  const copy = () => {
    navigator.clipboard?.writeText(rendered)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const doSaveVersion = async () => {
    if (dirty) await save()
    const changelog = prompt.currentVersion === 0 ? '' : window.prompt('Version note (optional):') || ''
    await p.saveVersion(changelog)
  }
  const runImprove = async () => {
    const r = await p.improve({ body: draft.body })
    setImprove(r)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link to="/prompts" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink">
          <ArrowLeft size={13} /> Prompts
        </Link>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-muted-soft">v{prompt.currentVersion}{dirty ? ' · unsaved' : ''}</span>
          <Rating value={prompt.rating} onChange={(r) => p.update({ rating: r })} />
          <IconBtn title={prompt.favorite ? 'Unfavorite' : 'Favorite'} onClick={() => p.update({ favorite: !prompt.favorite })}>
            <Star size={14} className={prompt.favorite ? 'text-warning' : ''} fill={prompt.favorite ? 'currentColor' : 'none'} />
          </IconBtn>
          <IconBtn title="Version history" onClick={() => setShowHistory((v) => !v)}>
            <History size={14} className={showHistory ? 'text-accent' : ''} />
          </IconBtn>
          <IconBtn
            title="Duplicate"
            onClick={async () => {
              const d = await p.duplicate()
              nav(`/prompts/${d.prompt.id}`)
            }}
          >
            <Copy size={14} />
          </IconBtn>
          <IconBtn
            title="Delete"
            danger
            onClick={async () => {
              if (confirm('Delete this prompt and its history?')) {
                await p.remove()
                nav('/prompts')
              }
            }}
          >
            <Trash2 size={14} />
          </IconBtn>
        </div>
      </div>

      <input
        value={draft.title}
        onChange={(e) => { setDraft((d) => ({ ...d, title: e.target.value })); setDirty(true) }}
        className="w-full bg-transparent text-2xl font-semibold text-ink outline-none placeholder:text-muted-soft"
        placeholder="Prompt title"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Editor */}
        <div className="space-y-3">
          <textarea
            value={draft.body}
            onChange={(e) => { setDraft((d) => ({ ...d, body: e.target.value })); setDirty(true) }}
            placeholder="Write your prompt. Use {{variables}} for the reusable parts."
            className="min-h-[38vh] w-full resize-y rounded-[18px] border border-hairline-strong bg-bg-elevated p-3.5 font-mono text-[13px] leading-relaxed text-ink outline-none focus-visible:border-accent"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={save} disabled={!dirty} loading={p.saving}>
              <Save size={13} /> Save
            </Button>
            <Button size="sm" variant="secondary" onClick={doSaveVersion}>
              Save as version
            </Button>
            <Button size="sm" variant="secondary" onClick={runImprove} loading={p.improving}>
              <Sparkles size={13} /> Improve
            </Button>
          </div>

          {improve && (
            <Card className="space-y-2 p-3.5">
              <div className="text-[12px] font-semibold text-ink">Suggestions</div>
              <ul className="list-disc space-y-1 pl-4 text-[12px] text-muted">
                {improve.suggestions.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
              {improve.revised && improve.revised !== draft.body && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => { setDraft((d) => ({ ...d, body: improve.revised })); setDirty(true); setImprove(null) }}
                >
                  Apply revised version
                </Button>
              )}
              <p className="text-[10px] text-muted-soft">{improve.note}</p>
            </Card>
          )}
        </div>

        {/* Fill & preview */}
        <div className="space-y-3">
          {prompt.variables?.length > 0 && (
            <Card className="space-y-2.5 p-3.5">
              <div className="text-[12px] font-semibold text-ink">Variables</div>
              {prompt.variables.map((v) => (
                <div key={v.name}>
                  <label className="mb-0.5 block text-[11px] font-medium text-ink-soft">
                    {`{{${v.name}}}`}{v.description ? ` — ${v.description}` : ''}
                  </label>
                  <input
                    value={values[v.name] ?? ''}
                    onChange={(e) => setValues((s) => ({ ...s, [v.name]: e.target.value }))}
                    placeholder={v.default || v.name}
                    className="h-8 w-full rounded border border-hairline-strong bg-bg-elevated px-2 text-[13px] text-ink outline-none focus-visible:border-accent"
                  />
                </div>
              ))}
            </Card>
          )}

          <Card className="p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-semibold text-ink">Preview</span>
              <button onClick={copy} className="flex items-center gap-1 text-[11px] text-muted hover:text-ink">
                {copied ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy</>}
              </button>
            </div>
            <pre className="max-h-[40vh] overflow-auto whitespace-pre-wrap break-words rounded-md bg-surface-strong p-3 font-mono text-[12px] leading-relaxed text-ink-soft">
              {rendered || '—'}
            </pre>
          </Card>
        </div>
      </div>

      {showHistory && (
        <Card className="p-4">
          <div className="mb-2 text-[12px] font-semibold text-ink">Version history</div>
          <div className="space-y-1.5">
            {versions.map((v) => (
              <div key={v.id} className="flex items-center gap-3 text-[12px]">
                <span className="w-8 shrink-0 font-mono text-muted-soft">v{v.version}</span>
                <span className="min-w-0 flex-1 truncate text-muted">{v.changelog || '—'}</span>
                <span className="shrink-0 text-[11px] text-muted-soft">{format(new Date(v.createdAt), 'd MMM HH:mm')}</span>
                {v.version !== prompt.currentVersion && (
                  <button
                    onClick={async () => {
                      if (confirm(`Restore v${v.version}? (creates a new version)`)) await p.restore(v.version)
                    }}
                    className="flex shrink-0 items-center gap-1 text-accent hover:underline"
                  >
                    <RotateCcw size={11} /> restore
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

function Rating({ value, onChange }) {
  return (
    <span className="flex items-center">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n === value ? 0 : n)}
          className="p-0.5 text-muted-soft hover:text-warning"
          aria-label={`Rate ${n}`}
        >
          <Star size={12} className={n <= value ? 'text-warning' : ''} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </span>
  )
}

function IconBtn({ title, onClick, danger, children }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        'rounded p-1.5 text-muted-soft hover:bg-surface-hover',
        danger ? 'hover:text-danger' : 'hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}
