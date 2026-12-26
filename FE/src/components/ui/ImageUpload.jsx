import { useId, useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react'
import { api } from '../../services/api'
import { cn } from '../../lib/cn'

const API_BASE = import.meta.env.VITE_API_URL || '/api'
const ACCEPT = 'image/png,image/jpeg,image/gif,image/webp,image/avif'
const MAX_MB = 5

/** Upload one image as a *public* file and return its URL (served without auth). */
async function uploadPublicImage(file, folder = 'Portfolio') {
  if (!ACCEPT.split(',').includes(file.type)) {
    throw new Error('Use a PNG, JPEG, GIF, WebP or AVIF image')
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    throw new Error(`Image must be under ${MAX_MB} MB`)
  }
  const fd = new FormData()
  fd.append('file', file)
  fd.append('folder', folder)
  fd.append('public', 'true')
  const res = await api.post('/files', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  const id = res.data?.data?.file?.id
  if (!id) throw new Error('Upload failed')
  return `${API_BASE}/files/public/${id}`
}

function useUploader(onUploaded) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (files) => {
    const list = Array.from(files || [])
    if (!list.length) return
    setError('')
    setBusy(true)
    try {
      const urls = []
      for (const f of list) urls.push(await uploadPublicImage(f))
      onUploaded(urls)
    } catch (err) {
      setError(err?.message || 'Upload failed')
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

/** Drop zone + hidden file input shared by both variants. */
function DropZone({ multiple, busy, onFiles, className, children }) {
  const inputRef = useRef(null)
  const id = useId()
  const [over, setOver] = useState(false)
  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        if (!busy) onFiles(multiple ? e.dataTransfer.files : [e.dataTransfer.files[0]])
      }}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-center transition-colors',
        over ? 'border-accent bg-accent/10' : 'border-hairline-strong bg-bg-elevated hover:border-accent/60',
        busy && 'pointer-events-none opacity-60',
        className,
      )}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = '' // allow re-picking the same file
        }}
      />
      {children}
    </label>
  )
}

const hintText = `PNG, JPEG, GIF, WebP or AVIF · up to ${MAX_MB} MB`

/** Single image (e.g. avatar). `value` is a URL string; `onChange(url | '')`. */
export function ImageUpload({ label, value, onChange, shape = 'square' }) {
  const { busy, error, run } = useUploader((urls) => onChange(urls[0]))
  const round = shape === 'circle' ? 'rounded-full' : 'rounded-md'
  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="text-[13px] font-medium text-ink-soft">{label}</span>}
      <div className="flex items-center gap-3">
        {value ? (
          <img
            src={value}
            alt=""
            className={cn('h-16 w-16 shrink-0 border border-hairline-strong object-cover', round)}
          />
        ) : (
          <div
            className={cn(
              'grid h-16 w-16 shrink-0 place-items-center border border-dashed border-hairline-strong text-muted-soft',
              round,
            )}
          >
            <ImagePlus size={20} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <DropZone busy={busy} onFiles={run} className="h-9 flex-row gap-2 px-3 text-[13px] text-ink">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {busy ? 'Uploading…' : value ? 'Replace' : 'Upload image'}
          </DropZone>
          {value && !busy && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="flex h-9 items-center gap-1.5 rounded-md px-2 text-[13px] text-muted hover:text-danger"
            >
              <Trash2 size={14} /> Remove
            </button>
          )}
        </div>
      </div>
      {error ? <span className="text-xs text-danger">{error}</span> : <span className="text-xs text-muted">{hintText}</span>}
    </div>
  )
}

/** Several images (e.g. project screenshots). `value` is string[]; first one is the cover. */
export function MultiImageUpload({ label, value = [], onChange, max = 20 }) {
  const { busy, error, run } = useUploader((urls) => onChange([...value, ...urls].slice(0, max)))
  const removeAt = (i) => onChange(value.filter((_, idx) => idx !== i))
  const makeCover = (i) => onChange([value[i], ...value.filter((_, idx) => idx !== i)])
  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="text-[13px] font-medium text-ink-soft">{label}</span>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((url, i) => (
          <div key={url + i} className="group relative aspect-[4/3] overflow-hidden rounded-md border border-hairline-strong">
            <img src={url} alt="" className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                Cover
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/70 to-transparent p-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              {i !== 0 && (
                <button
                  type="button"
                  onClick={() => makeCover(i)}
                  className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white hover:bg-black/80"
                >
                  Make cover
                </button>
              )}
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => removeAt(i)}
                className="grid h-5 w-5 place-items-center rounded bg-black/60 text-white hover:bg-danger"
              >
                <Trash2 size={11} />
              </button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <DropZone multiple busy={busy} onFiles={run} className="aspect-[4/3] text-[12px] text-muted">
            {busy ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            <span>{busy ? 'Uploading…' : 'Add images'}</span>
          </DropZone>
        )}
      </div>
      {error ? <span className="text-xs text-danger">{error}</span> : <span className="text-xs text-muted">{hintText} · drag & drop works</span>}
    </div>
  )
}
