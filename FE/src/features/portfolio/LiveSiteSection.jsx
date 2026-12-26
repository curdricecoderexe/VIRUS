import { useState } from 'react'
import { ExternalLink, Laptop, Monitor, RotateCw, Smartphone, Tablet } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Switch } from '../../components/ui/Switch'
import { cn } from '../../lib/cn'
import { useProfile } from './hooks'

// The standalone portfolio site (BUNNYHUB/project) — reads the same public API.
const SITE = import.meta.env.VITE_PORTFOLIO_SITE_URL || 'http://localhost:5174'
const DEVICES = [
  ['desktop', Monitor, '100%', 'Desktop'],
  ['laptop', Laptop, '1280px', 'Laptop'],
  ['tablet', Tablet, '820px', 'Tablet'],
  ['mobile', Smartphone, '390px', 'Phone'],
]
const SECTIONS = [
  ['bio', 'About / bio'],
  ['skills', 'Skills'],
  ['achievements', 'Certificates'],
  ['experience', 'Experience'],
  ['education', 'Education'],
  ['projects', 'Projects'],
  ['socials', 'Social links'],
  ['email', 'Contact email'],
  ['resume', 'Résumé'],
]

export function LiveSiteSection() {
  const { profile, isLoading, save } = useProfile()
  const [device, setDevice] = useState('desktop')
  const [rev, setRev] = useState(0)
  if (isLoading || !profile) return null
  const width = DEVICES.find((d) => d[0] === device)[2]
  const vis = profile.visibility || {}

  const toggle = async (key, value) => {
    await save({ visibility: { ...vis, [key]: value } })
    setRev((r) => r + 1)
  }
  const togglePublished = async (v) => {
    await save({ published: v })
    setRev((r) => r + 1)
  }
  const toggleRecap = async (v) => {
    await save({ recap: { enabled: v } })
    setRev((r) => r + 1)
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[260px_1fr]">
      <Card className="h-fit space-y-3 p-4">
        <div>
          <h3 className="font-display text-[17px] text-ink">On your site</h3>
          <p className="text-[12px] text-muted">Changes go live instantly; the preview reloads.</p>
        </div>
        <Switch checked={!!profile.published} onChange={togglePublished} label="Published" description="Off = the site shows nothing" />
        <div className="h-px bg-hairline" />
        <Switch checked={!!profile.recap?.enabled} onChange={toggleRecap} label="Activity recap" description="Set it up in the Activity recap tab" />
        {SECTIONS.map(([k, label]) => (
          <Switch key={k} checked={!!vis[k]} onChange={(v) => toggle(k, v)} label={label} />
        ))}
      </Card>
      <div className="space-y-3">
        <div className="glass-panel flex flex-wrap items-center gap-2 rounded-2xl border border-hairline bg-surface p-2">
          <div className="flex rounded-xl border border-hairline-strong bg-surface-strong/60 p-0.5">
            {DEVICES.map(([k, I, , label]) => (
              <button key={k} type="button" onClick={() => setDevice(k)} title={label} aria-pressed={device === k} className={cn('flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px]', device === k ? 'bg-accent text-accent-contrast' : 'text-muted hover:text-ink')}>
                <I size={14} /> <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          <span className="min-w-0 flex-1 truncate rounded-xl bg-surface-strong/60 px-3 py-1.5 font-mono text-[12px] text-muted">{SITE}</span>
          <button type="button" onClick={() => setRev((r) => r + 1)} title="Reload" className="grid h-8 w-8 place-items-center rounded-xl border border-hairline-strong text-muted hover:text-ink">
            <RotateCw size={14} />
          </button>
          <a href={SITE} target="_blank" rel="noreferrer" title="Open in new tab" className="grid h-8 w-8 place-items-center rounded-xl border border-hairline-strong text-muted hover:text-ink">
            <ExternalLink size={14} />
          </a>
        </div>
        <div className="overflow-x-auto rounded-[22px] border border-hairline bg-[#0b0b0d] p-2">
          <div className={cn('mx-auto overflow-hidden bg-black transition-[width] duration-300', device === 'mobile' ? 'rounded-[28px] border-[6px] border-[#222]' : 'rounded-xl')} style={{ width, maxWidth: '100%' }}>
            <iframe key={rev} title="Portfolio site preview" src={SITE} className="block h-[72vh] w-full border-0" />
          </div>
        </div>
        <p className="text-[12px] text-muted">
          Not loading? Start the portfolio site (<code className="font-mono">project/</code>, port 5174).
        </p>
      </div>
    </div>
  )
}
