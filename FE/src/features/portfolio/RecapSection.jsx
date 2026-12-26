import { useState } from 'react'
import { BarChart3, Check, LayoutGrid, Rows3 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Switch } from '../../components/ui/Switch'
import { Button } from '../../components/ui/Button'
import { useRecap } from '../life/hooks'
import { cn } from '../../lib/cn'
import { useProfile } from './hooks'

const PERIODS = [
  ['day', 'Today'],
  ['week', 'This week'],
  ['month', 'This month'],
  ['year', 'This year'],
]
const STYLES = [
  ['cards', 'Cards', LayoutGrid],
  ['bars', 'Bars', BarChart3],
  ['minimal', 'Minimal', Rows3],
]
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone

const show = (key, v) => (key === 'studyMinutes' ? (v >= 60 ? `${Math.round(v / 60)}h` : `${v}m`) : Math.round(v).toLocaleString('en-IN'))

/** What the public site will render — same three styles as the 5174 component. */
export function RecapPreview({ settings, recap }) {
  const [period, setPeriod] = useState(settings.periods[0])
  const active = settings.periods.includes(period) ? period : settings.periods[0]
  const metrics = (recap?.metrics || []).filter((m) => settings.metrics.includes(m.key))
  const values = recap?.periods?.[active]?.value || {}
  // Each bar is scaled against the same metric's biggest chosen period, never across units.
  const maxOf = (k) => Math.max(1, ...settings.periods.map((p) => recap?.periods?.[p]?.value?.[k] || 0))
  if (!metrics.length || !settings.periods.length) return <p className="py-8 text-center text-[12.5px] text-muted">Pick at least one period and one metric.</p>
  return (
    <div className="rounded-2xl border border-hairline bg-[#0b0b0d] p-5 text-white">
      <p className="text-[10.5px] font-semibold uppercase tracking-[.22em] text-[#ff2a1f]">Activity</p>
      <p className="mt-1 text-[22px] font-bold uppercase leading-tight tracking-tight">{settings.title || "What I've been up to"}</p>
      {settings.subtitle && <p className="mt-1 text-[12.5px] text-white/60">{settings.subtitle}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {settings.periods.map((p) => (
          <button key={p} type="button" onClick={() => setPeriod(p)} className={cn('rounded-sm px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide', p === active ? 'bg-[#ff2a1f] text-white' : 'bg-white/10 text-white/70')}>
            {PERIODS.find(([k]) => k === p)?.[1]}
          </button>
        ))}
      </div>
      {settings.style === 'bars' ? (
        <div className="mt-4 space-y-2.5">
          {metrics.map((m) => (
            <div key={m.key}>
              <div className="flex justify-between text-[12px]">
                <span className="text-white/70">{m.label}</span>
                <span className="font-semibold tabular-nums">{show(m.key, values[m.key] || 0)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#ff2a1f]" style={{ width: `${((values[m.key] || 0) / maxOf(m.key)) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : settings.style === 'minimal' ? (
        <p className="mt-4 text-[15px] leading-relaxed text-white/80">
          {metrics.map((m, i) => (
            <span key={m.key}>
              <b className="text-white">{show(m.key, values[m.key] || 0)}</b> {m.label.toLowerCase()}
              {i < metrics.length - 1 ? ' · ' : ''}
            </span>
          ))}
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.key} className="rounded-md border border-white/10 bg-white/5 p-3">
              <p className="text-[24px] font-bold leading-none tabular-nums">{show(m.key, values[m.key] || 0)}</p>
              <p className="mt-1.5 text-[10.5px] uppercase tracking-wide text-white/55">{m.label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function RecapSection() {
  const { profile, isLoading, save, saving } = useProfile()
  if (isLoading || !profile) return null
  return <RecapForm key={profile.id} profile={profile} save={save} saving={saving} />
}

function RecapForm({ profile, save, saving }) {
  const recap = useRecap()
  const r = profile.recap || {}
  const [form, setForm] = useState(() => ({
    enabled: !!r.enabled,
    title: r.title || "What I've been up to",
    subtitle: r.subtitle || '',
    periods: r.periods?.length ? r.periods : ['week', 'month', 'year'],
    metrics: r.metrics?.length ? r.metrics : ['studyMinutes', 'tasksDone', 'booksFinished', 'placesVisited'],
    style: r.style || 'cards',
  }))
  const [saved, setSaved] = useState(false)
  const set = (k, v) => {
    setSaved(false)
    setForm((f) => ({ ...f, [k]: v }))
  }
  const toggleIn = (k, v) => set(k, form[k].includes(v) ? form[k].filter((x) => x !== v) : [...form[k], v])
  const publicMetrics = (recap.data?.metrics || []).filter((m) => !m.private)

  const submit = async () => {
    // Keep chosen periods/metrics in a stable, sensible order.
    const periods = PERIODS.map(([k]) => k).filter((k) => form.periods.includes(k))
    const metrics = publicMetrics.map((m) => m.key).filter((k) => form.metrics.includes(k))
    await save({ recap: { ...form, periods, metrics, tz: TZ } })
    setSaved(true)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
      <Card className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-[18px] text-ink">Activity recap on your portfolio</h3>
            <p className="mt-0.5 text-[12.5px] text-muted">Show live numbers from your PersonalOS on the public site. Money and private data never leave this app.</p>
          </div>
          <Switch checked={form.enabled} onChange={(v) => set('enabled', v)} label="" />
        </div>
        <Input label="Section title" value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={120} />
        <Input label="Subtitle (optional)" value={form.subtitle} onChange={(e) => set('subtitle', e.target.value)} maxLength={300} placeholder="Numbers update automatically from my daily tracking." />
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-soft">Periods</p>
          <div className="flex flex-wrap gap-1.5">
            {PERIODS.map(([k, label]) => (
              <button key={k} type="button" onClick={() => toggleIn('periods', k)} aria-pressed={form.periods.includes(k)} className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px]', form.periods.includes(k) ? 'border-accent bg-accent/15 text-ink' : 'border-hairline-strong text-muted hover:text-ink')}>
                {form.periods.includes(k) && <Check size={12} />} {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-soft">Metrics</p>
          <div className="flex flex-wrap gap-1.5">
            {publicMetrics.map((m) => (
              <button key={m.key} type="button" onClick={() => toggleIn('metrics', m.key)} aria-pressed={form.metrics.includes(m.key)} className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px]', form.metrics.includes(m.key) ? 'border-accent bg-accent/15 text-ink' : 'border-hairline-strong text-muted hover:text-ink')}>
                {form.metrics.includes(m.key) && <Check size={12} />} {m.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-soft">Style</p>
          <div className="grid grid-cols-3 gap-2">
            {STYLES.map(([k, label, I]) => (
              <button key={k} type="button" onClick={() => set('style', k)} aria-pressed={form.style === k} className={cn('flex flex-col items-center gap-1 rounded-xl border py-2.5 text-[12.5px]', form.style === k ? 'border-accent bg-accent/10 text-ink' : 'border-hairline-strong text-muted hover:text-ink')}>
                <I size={16} /> {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-end gap-3">
          {saved && <span className="text-[12.5px] text-success">Saved · live on your site{form.enabled ? '' : ' (hidden)'}</span>}
          <Button onClick={submit} loading={saving}>
            Save recap
          </Button>
        </div>
      </Card>
      <div className="space-y-2">
        <p className="eyebrow">Preview</p>
        {!form.enabled && <p className="text-[12px] text-muted">Turned off: visitors won&apos;t see this section.</p>}
        <div className={cn(!form.enabled && 'opacity-50')}>
          <RecapPreview settings={form} recap={recap.data} />
        </div>
      </div>
    </div>
  )
}
