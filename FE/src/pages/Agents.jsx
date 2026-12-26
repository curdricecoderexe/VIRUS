import { useState } from 'react'
import { format } from 'date-fns'
import { Bot, Play, ChevronRight, ShieldAlert, Sparkles } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { Markdown } from '../features/notes/Markdown'
import { useAgents, useAgent, permLabel } from '../features/agents/hooks'
import { PageHero } from '../components/motion/PageHero'

const STATUS_META = {
  ready: { label: 'Ready', tone: 'text-success' },
  'needs-permissions': { label: 'Needs permissions', tone: 'text-warning' },
  disabled: { label: 'Disabled', tone: 'text-muted-soft' },
}

export function Agents() {
  const { data: agents = [], isLoading } = useAgents()
  const [open, setOpen] = useState(null)

  if (isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>

  return (
    <div className="space-y-5">
      <PageHero
        page="agents"
        eyebrow="System"
        title="Agents at"
        accent="your side"
        subtitle={<>Each agent only sees the data you grant it. The password vault is never reachable.</>}
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {agents.map((a) => {
          const sm = STATUS_META[a.status] || STATUS_META.disabled
          return (
            <button key={a.key} onClick={() => setOpen(a.key)} className="text-left">
              <Card className="h-full p-4 transition-colors hover:border-hairline-strong">
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent-subtle text-accent">
                    <Bot size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-ink">{a.displayName}</span>
                      <span className={cn('text-[11px]', sm.tone)}>{sm.label}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12px] text-muted">{a.description}</p>
                    {a.lastRunAt && (
                      <p className="mt-1 text-[11px] text-muted-soft">Last run {format(new Date(a.lastRunAt), 'd MMM, HH:mm')}</p>
                    )}
                  </div>
                  <ChevronRight size={14} className="mt-1 shrink-0 text-muted-soft" />
                </div>
              </Card>
            </button>
          )
        })}
      </div>

      {open && <AgentPanel key={open} agentKey={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function AgentPanel({ agentKey, onClose }) {
  const { agent, isLoading, configure, configuring, run, running, lastRun } = useAgent(agentKey)
  const [input, setInput] = useState('')
  const [extra, setExtra] = useState(null)

  if (isLoading || !agent) return null
  const extraVal = extra ?? agent.config?.extraInstructions ?? ''
  const output = lastRun?.output || agent.executions?.[0]?.output

  const togglePerm = (p) => {
    const has = agent.permissions.includes(p)
    configure({ permissions: has ? agent.permissions.filter((x) => x !== p) : [...agent.permissions, p] })
  }

  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">{agent.displayName}</h2>
          <p className="mt-0.5 text-[12px] text-muted">{agent.description}</p>
        </div>
        <button onClick={onClose} className="text-[12px] text-muted-soft hover:text-ink">Close</button>
      </div>

      {!agent.aiConfigured && (
        <div className="flex items-center gap-2 rounded-md border border-warning/40 px-3 py-2 text-[12px] text-warning">
          <ShieldAlert size={13} /> No AI key set — runs return a placeholder. Add <code>AI_API_KEY</code> to BE/.env.
        </div>
      )}

      <label className="flex items-center gap-2 text-[13px] text-ink-soft">
        <input
          type="checkbox"
          checked={agent.enabled}
          onChange={(e) => configure({ enabled: e.target.checked })}
          disabled={configuring}
        />
        Enable this agent
      </label>

      <div>
        <div className="mb-1.5 text-[12px] font-semibold text-ink">Data access</div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {agent.allPermissions.map((p) => (
            <label key={p} className="flex items-center gap-2 text-[12px] text-muted">
              <input
                type="checkbox"
                checked={agent.permissions.includes(p)}
                onChange={() => togglePerm(p)}
                disabled={configuring || (agent.requiredPermissions.includes(p) && agent.permissions.includes(p) && agent.enabled === false)}
              />
              <span className={agent.requiredPermissions.includes(p) ? 'text-ink-soft' : ''}>
                {permLabel(p)}
                {agent.requiredPermissions.includes(p) && <span className="text-muted-soft"> · required</span>}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1 text-[12px] font-semibold text-ink">Extra instructions</div>
        <textarea
          value={extraVal}
          onChange={(e) => setExtra(e.target.value)}
          onBlur={() => extra != null && extra !== agent.config?.extraInstructions && configure({ config: { extraInstructions: extra } })}
          placeholder="e.g. my goal is to ship v1 by December; be blunt"
          className="min-h-[60px] w-full resize-y rounded-xl border border-hairline-strong bg-surface-strong/60 p-2.5 text-[12px] text-ink outline-none focus-visible:border-accent"
        />
      </div>

      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Optional: ask something specific"
          className="h-9 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-[13px] text-ink outline-none focus-visible:border-accent"
        />
        <Button size="sm" onClick={() => run(input)} loading={running} disabled={agent.status !== 'ready'}>
          <Play size={13} /> Run
        </Button>
      </div>

      {output && (
        <Card className="p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-soft">
            <Sparkles size={11} /> Result
            {lastRun?.provider && <span className="font-normal lowercase">· {lastRun.provider}</span>}
          </div>
          <Markdown body={output} />
        </Card>
      )}

      {agent.executions?.length > 1 && (
        <div className="space-y-1 border-t border-hairline pt-3 text-[11px] text-muted-soft">
          <div className="font-semibold text-ink">Recent runs</div>
          {agent.executions.slice(0, 6).map((e) => (
            <div key={e.id} className="flex items-center gap-2">
              <span className={e.status === 'succeeded' ? 'text-success' : 'text-danger'}>{e.status}</span>
              <span>{format(new Date(e.startedAt), 'd MMM HH:mm')}</span>
              <span>· {e.provider || '—'}</span>
              <span>· {e.durationMs}ms</span>
              {e.error && <span className="truncate text-danger">· {e.error}</span>}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
