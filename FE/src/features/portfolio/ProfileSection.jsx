import { useState } from 'react'
import { ExternalLink, Plus, Trash2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { ImageUpload } from '../../components/ui/ImageUpload'
import { Input } from '../../components/ui/Input'
import { Textarea } from '../../components/ui/Textarea'
import { Switch } from '../../components/ui/Switch'
import { Button } from '../../components/ui/Button'
import { useProfile } from './hooks'

const VIS_FIELDS = [
  ['bio', 'Bio'],
  ['location', 'Location'],
  ['email', 'Email'],
  ['website', 'Website'],
  ['socials', 'Social links'],
  ['resume', 'Résumé'],
  ['skills', 'Skills'],
  ['experience', 'Experience'],
  ['education', 'Education'],
  ['projects', 'Projects'],
  ['achievements', 'Achievements'],
]

export function ProfileSection() {
  const { profile, handle, isLoading, save, saving } = useProfile()
  if (isLoading || !profile) return null
  return <ProfileForm key={profile.id} profile={profile} handle={handle} save={save} saving={saving} />
}

function ProfileForm({ profile, handle, save, saving }) {
  const [form, setForm] = useState(() => ({
    displayName: profile.displayName || '',
    headline: profile.headline || '',
    bio: profile.bio || '',
    location: profile.location || '',
    publicEmail: profile.publicEmail || '',
    website: profile.website || '',
    avatarUrl: profile.avatarUrl || '',
    resumeUrl: profile.resumeUrl || '',
    socials: profile.socials?.length ? profile.socials : [],
    handle: handle || '',
    published: !!profile.published,
    visibility: { ...profile.visibility },
  }))
  const [status, setStatus] = useState('')

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const setVis = (k, v) => setForm((f) => ({ ...f, visibility: { ...f.visibility, [k]: v } }))
  const setSocial = (i, k, v) =>
    setForm((f) => ({
      ...f,
      socials: f.socials.map((s, idx) => (idx === i ? { ...s, [k]: v } : s)),
    }))

  const onSave = async (e) => {
    e.preventDefault()
    setStatus('')
    try {
      await save({
        ...form,
        socials: form.socials.filter((s) => s.label && s.url),
      })
      setStatus('Saved')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      const detail = err?.errors?.length ? err.errors.map((e) => e.message).join('; ') : null
      setStatus(detail || err?.message || 'Could not save')
    }
  }

  return (
    <form onSubmit={onSave} className="space-y-4">
      <Card className="space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input label="Display name" value={form.displayName} onChange={(e) => set('displayName', e.target.value)} />
          <Input label="Headline" value={form.headline} onChange={(e) => set('headline', e.target.value)} hint="e.g. Full-stack developer" />
          <div className="sm:col-span-2">
            <Textarea label="Bio" rows={4} value={form.bio} onChange={(e) => set('bio', e.target.value)} />
          </div>
          <Input label="Location" value={form.location} onChange={(e) => set('location', e.target.value)} />
          <Input label="Public email" value={form.publicEmail} onChange={(e) => set('publicEmail', e.target.value)} />
          <Input label="Website" value={form.website} onChange={(e) => set('website', e.target.value)} />
          <ImageUpload label="Avatar image" shape="circle" value={form.avatarUrl} onChange={(url) => set('avatarUrl', url)} />
          <Input label="Résumé URL" value={form.resumeUrl} onChange={(e) => set('resumeUrl', e.target.value)} hint="Uploaded files land in phase 11" />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[13px] font-medium text-ink-soft">Social links</span>
            <button
              type="button"
              onClick={() => set('socials', [...form.socials, { label: '', url: '' }])}
              className="flex items-center gap-1 text-[12px] text-accent hover:underline"
            >
              <Plus size={12} /> Add
            </button>
          </div>
          <div className="space-y-2">
            {form.socials.map((s, i) => (
              <div key={i} className="flex gap-2">
                <Input placeholder="Label" className="w-32" value={s.label} onChange={(e) => setSocial(i, 'label', e.target.value)} />
                <Input placeholder="https://…" className="flex-1" value={s.url} onChange={(e) => setSocial(i, 'url', e.target.value)} />
                <button
                  type="button"
                  onClick={() => set('socials', form.socials.filter((_, idx) => idx !== i))}
                  className="shrink-0 rounded-md px-2 text-muted-soft hover:text-danger"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[13px] font-semibold text-ink">Public portfolio</div>
            <div className="text-[12px] text-muted">
              {form.published && form.handle
                ? 'Live — anyone with the link can view marked-public items.'
                : 'Not published.'}
            </div>
          </div>
          {form.published && form.handle && (
            <a
              href={`/p/${form.handle}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-[12px] text-accent hover:underline"
            >
              /p/{form.handle} <ExternalLink size={12} />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            label="Handle"
            value={form.handle}
            onChange={(e) => set('handle', e.target.value)}
            hint="3–30 chars, a–z 0–9 -  ·  used in /p/<handle>"
          />
          {/* Invisible label-height spacer lines the switch up with the input box
              (not the input + hint) on wide screens. */}
          <div className="flex flex-col gap-1.5">
            <span aria-hidden="true" className="hidden text-[13px] font-medium sm:block">&nbsp;</span>
            <div className="flex h-10 items-center">
              <Switch checked={form.published} onChange={(v) => set('published', v)} label="Published" />
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2 text-[13px] font-medium text-ink-soft">Sections to show</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {VIS_FIELDS.map(([k, label]) => (
              <Switch key={k} checked={!!form.visibility[k]} onChange={(v) => setVis(k, v)} label={label} />
            ))}
          </div>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving}>Save profile</Button>
        {status && <span className="text-[13px] text-muted">{status}</span>}
      </div>
    </form>
  )
}
