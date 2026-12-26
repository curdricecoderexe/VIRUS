import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plug, RefreshCw, Check, ExternalLink, GitBranch, Mail, CalendarDays, Briefcase } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { useIntegrations } from '../features/integrations/hooks'
import { PageHero } from '../components/motion/PageHero'

const ICON = { gmail: Mail, gcal: CalendarDays, github: GitBranch, linkedin: Briefcase }

export function Integrations() {
  const { items, isLoading, connect, sync, disconnect, connecting, syncing } = useIntegrations()
  const [params, setParams] = useSearchParams()
  const [localBanner, setLocalBanner] = useState(null)
  const [tokens, setTokens] = useState({})

  // Banner is derived from the OAuth-callback redirect params, or set locally.
  const urlBanner = useMemo(() => {
    const status = params.get('integration')
    if (status === 'connected') return { tone: 'ok', text: `${params.get('provider') || 'Account'} connected.` }
    if (status === 'error') return { tone: 'err', text: params.get('message') || 'Connection failed.' }
    return null
  }, [params])
  const banner = localBanner || urlBanner
  const setBanner = setLocalBanner
  const dismiss = () => {
    setLocalBanner(null)
    if (urlBanner) {
      const p = new URLSearchParams(params)
      ;['integration', 'provider', 'message'].forEach((k) => p.delete(k))
      setParams(p, { replace: true })
    }
  }

  if (isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>

  const startConnect = async (it) => {
    if (it.authKind === 'oauth') {
      const { authUrl } = await connect({ provider: it.key })
      if (authUrl) window.location.assign(authUrl)
    } else if (it.authKind === 'token') {
      const token = tokens[it.key]?.trim()
      if (!token) return setBanner({ tone: 'err', text: 'Paste a token first.' })
      try {
        await connect({ provider: it.key, token })
        setTokens((t) => ({ ...t, [it.key]: '' }))
        setBanner({ tone: 'ok', text: `${it.displayName} connected.` })
      } catch (err) {
        setBanner({ tone: 'err', text: err.message })
      }
    }
  }

  return (
    <div className="space-y-5">
      <PageHero
        page="integrations"
        eyebrow="System"
        title="Plug in your"
        accent="world"
        subtitle={<>Connect external accounts to pull their data into PersonalOS.</>}
      />

      {banner && (
        <div className={cn('flex items-center justify-between rounded-md border px-3 py-2 text-[13px]', banner.tone === 'ok' ? 'border-success/40 text-success' : 'border-danger/40 text-danger')}>
          <span>{banner.text}</span>
          <button onClick={dismiss} className="text-muted-soft hover:text-ink">✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {items.map((it) => {
          const Icon = ICON[it.key] || Plug
          return (
            <Card key={it.key} className="p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-strong text-ink-soft">
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-medium text-ink">{it.displayName}</span>
                    {it.connected && (
                      <span className="flex items-center gap-1 rounded bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-success">
                        <Check size={9} /> Connected
                      </span>
                    )}
                    {it.connected && it.status && it.status !== 'connected' && (
                      <span className="rounded bg-danger/15 px-1.5 py-0.5 text-[10px] font-semibold text-danger">{it.status}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-soft">{it.capabilities.slice(0, 3).join(' · ')}</p>
                  {it.connected && it.account && (
                    <p className="mt-1 text-[11px] text-muted">{it.account.email || it.account.username || it.account.name}</p>
                  )}
                  {it.connected && it.lastSyncAt && (
                    <p className="mt-0.5 text-[11px] text-muted-soft">
                      Last sync {new Date(it.lastSyncAt).toLocaleString()}
                      {it.lastSyncSummary?.imported != null && ` · ${it.lastSyncSummary.imported} imported`}
                      {it.lastSyncSummary?.activeDays != null && ` · ${it.lastSyncSummary.commits ?? 0} commits`}
                    </p>
                  )}
                </div>
              </div>

              {it.key === 'linkedin' ? (
                <div className="mt-3 flex items-center justify-between border-t border-hairline pt-3">
                  <span className="text-[12px] text-muted-soft">Manual tracker — no API needed.</span>
                  <Link to="/linkedin" className="flex items-center gap-1 text-[12px] text-accent hover:underline">
                    Open tracker <ExternalLink size={11} />
                  </Link>
                </div>
              ) : it.connected ? (
                <div className="mt-3 flex items-center gap-2 border-t border-hairline pt-3">
                  <Button size="sm" variant="secondary" onClick={() => sync(it.key)} loading={syncing === it.key}>
                    <RefreshCw size={12} /> Sync now
                  </Button>
                  <button
                    onClick={() => confirm(`Disconnect ${it.displayName}?`) && disconnect(it.key)}
                    className="text-[12px] text-danger hover:underline"
                  >
                    Disconnect
                  </button>
                </div>
              ) : (
                <div className="mt-3 space-y-2 border-t border-hairline pt-3">
                  {it.needsCredentials && (
                    <p className="text-[11px] text-warning">
                      Add GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI to BE/.env to enable this.
                    </p>
                  )}
                  {it.authKind === 'token' && (
                    <input
                      value={tokens[it.key] || ''}
                      onChange={(e) => setTokens((t) => ({ ...t, [it.key]: e.target.value }))}
                      placeholder={it.tokenHint || 'Paste an API token'}
                      className="h-8 w-full rounded border border-hairline-strong bg-bg-elevated px-2 text-[12px] text-ink outline-none focus-visible:border-accent"
                    />
                  )}
                  <Button size="sm" onClick={() => startConnect(it)} loading={connecting === it.key}>
                    Connect {it.displayName}
                  </Button>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
