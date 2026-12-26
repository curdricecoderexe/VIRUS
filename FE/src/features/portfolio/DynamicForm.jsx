import { useState } from 'react'
import { Input } from '../../components/ui/Input'
import { Textarea } from '../../components/ui/Textarea'
import { Switch } from '../../components/ui/Switch'
import { Button } from '../../components/ui/Button'
import { ImageUpload, MultiImageUpload } from '../../components/ui/ImageUpload'

/**
 * Minimal schema-driven form. `fields`: array of
 *   { name, label, type: 'text'|'textarea'|'number'|'date'|'tags'|'switch'|'select'|'weekdays'|'color'|'images',
 *     options?, hint?: string | (values) => string, required?, span?, showIf?: (values) => boolean }
 * `showIf` hides the field (and skips it from the payload) while it returns false.
 */
function toLocalDatetime(v) {
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function toFormValue(field, value, isNew) {
  const v = value === undefined && isNew && 'default' in field ? field.default : value
  if (field.type === 'tags') return Array.isArray(v) ? v.join(', ') : ''
  if (field.type === 'weekdays' || field.type === 'images') return Array.isArray(v) ? v : []
  if (field.type === 'date' && v) return String(v).slice(0, 10)
  if (field.type === 'datetime' && v) return toLocalDatetime(v)
  if (field.type === 'switch') return !!v
  return v ?? ''
}

function fromFormValue(field, raw) {
  if (field.type === 'tags') {
    return String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }
  if (field.type === 'weekdays' || field.type === 'images') return Array.isArray(raw) ? raw : []
  if (field.type === 'number') return raw === '' ? undefined : Number(raw)
  if (field.type === 'switch') return !!raw
  if (field.type === 'date') return raw || null
  if (field.type === 'datetime') return raw ? new Date(raw).toISOString() : null
  // A blank option in a relation select ("— None —", "Standalone") means "no id" —
  // send null, not "", so it never reaches Mongoose as a bad ObjectId cast.
  if (field.type === 'select' && raw === '') return null
  return raw
}

export function DynamicForm({ fields, initial = {}, onSubmit, onCancel, busy, submitLabel = 'Save' }) {
  const isNew = !initial || Object.keys(initial).length === 0
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.name, toFormValue(f, initial[f.name], isNew)])),
  )
  const [error, setError] = useState('')

  const set = (name, v) => setValues((prev) => ({ ...prev, [name]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const payload = {}
    for (const f of fields) {
      if (f.showIf && !f.showIf(values)) continue
      const v = fromFormValue(f, values[f.name])
      if (f.required && (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length))) {
        setError(`${f.label} is required`)
        return
      }
      payload[f.name] = v
    }
    try {
      await onSubmit(payload)
    } catch (err) {
      const detail = err?.errors?.length
        ? err.errors.map((e) => e.message).join('; ')
        : null
      setError(detail || err?.message || 'Something went wrong')
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {fields.map((f) => {
          if (f.showIf && !f.showIf(values)) return null
          const cls = f.span === 2 || f.type === 'textarea' ? 'sm:col-span-2' : ''
          const hint = typeof f.hint === 'function' ? f.hint(values) : f.hint
          if (f.type === 'weekdays') {
            return (
              <div key={f.name} className={cls}>
                <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                  {f.label}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(f.options || []).map((d) => {
                    const active = (values[f.name] || []).includes(d.value)
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() =>
                          set(
                            f.name,
                            active
                              ? values[f.name].filter((v) => v !== d.value)
                              : [...(values[f.name] || []), d.value],
                          )
                        }
                        className={
                          'h-8 min-w-9 rounded-md border px-2 text-[12px] font-medium transition-colors ' +
                          (active
                            ? 'border-accent bg-accent text-accent-contrast'
                            : 'border-hairline-strong bg-bg-elevated text-ink-soft hover:bg-surface-hover')
                        }
                      >
                        {d.label}
                      </button>
                    )
                  })}
                </div>
                {hint && <p className="mt-1 text-[11px] text-muted-soft">{hint}</p>}
              </div>
            )
          }
          if (f.type === 'color') {
            const selected = (f.options || []).find((o) => o.value === values[f.name])
            return (
              <div key={f.name} className={cls}>
                <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                  {f.label}
                  {selected && <span className="ml-1.5 font-normal text-muted-soft">· {selected.name}</span>}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(f.options || []).map((o) => {
                    const active = o.value === values[f.name]
                    return (
                      <button
                        key={o.value}
                        type="button"
                        title={o.name}
                        aria-label={o.name}
                        onClick={() => set(f.name, o.value)}
                        className={
                          'h-8 w-8 shrink-0 rounded-full transition-transform ' +
                          (active ? 'scale-110 ring-2 ring-offset-2 ring-accent ring-offset-bg-elevated' : '')
                        }
                        style={{ background: o.value }}
                      />
                    )
                  })}
                </div>
                {hint && <p className="mt-1 text-[11px] text-muted-soft">{hint}</p>}
              </div>
            )
          }
          if (f.type === 'image') {
            return (
              <div key={f.name} className={cls}>
                <ImageUpload label={f.label} value={values[f.name]} onChange={(v) => set(f.name, v || '')} />
                {hint && <p className="mt-1 text-[11px] text-muted-soft">{hint}</p>}
              </div>
            )
          }
          if (f.type === 'images') {
            return (
              <div key={f.name} className={cls}>
                <MultiImageUpload label={f.label} value={values[f.name]} onChange={(v) => set(f.name, v)} />
              </div>
            )
          }
          if (f.type === 'switch') {
            return (
              <div key={f.name} className={cls}>
                <Switch
                  checked={values[f.name]}
                  onChange={(v) => set(f.name, v)}
                  label={f.label}
                  description={hint}
                />
              </div>
            )
          }
          if (f.type === 'textarea') {
            return (
              <div key={f.name} className={cls}>
                <Textarea
                  label={f.label}
                  hint={hint}
                  rows={f.rows || 3}
                  value={values[f.name]}
                  onChange={(e) => set(f.name, e.target.value)}
                />
              </div>
            )
          }
          if (f.type === 'select') {
            return (
              <div key={f.name} className={cls}>
                <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                  {f.label}
                </label>
                <select
                  value={values[f.name]}
                  onChange={(e) => set(f.name, e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink outline-none focus-visible:border-accent"
                >
                  {(f.options || []).map((o) => (
                    <option key={o.value ?? o} value={o.value ?? o}>
                      {o.label ?? o}
                    </option>
                  ))}
                </select>
              </div>
            )
          }
          return (
            <div key={f.name} className={cls}>
              <Input
                label={f.label}
                hint={hint}
                type={
                  f.type === 'number'
                    ? 'number'
                    : f.type === 'date'
                      ? 'date'
                      : f.type === 'datetime'
                        ? 'datetime-local'
                        : 'text'
                }
                value={values[f.name]}
                onChange={(e) => set(f.name, e.target.value)}
              />
            </div>
          )
        })}
      </div>

      {error && <p className="text-[13px] text-danger">{error}</p>}

      <div className="flex justify-end gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" loading={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
