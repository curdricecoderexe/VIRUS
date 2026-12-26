import { useMemo, useRef, useState } from 'react'
import {
  Upload,
  FolderOpen,
  Folder,
  File as FileIcon,
  FileText,
  Image as ImageIcon,
  Download,
  Trash2,
  Archive,
  Pencil,
  Eye,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { cn } from '../lib/cn'
import { useFiles, useFileFolders, fileUrl, isImage, isPreviewable, formatBytes } from '../features/files/hooks'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const editFields = [
  { name: 'name', label: 'Name', type: 'text', required: true, span: 2 },
  { name: 'folder', label: 'Folder', type: 'text' },
  { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated', span: 2 },
]

function typeIcon(mime) {
  if (isImage(mime)) return ImageIcon
  if (/^text\/|json|xml|javascript|pdf/i.test(mime || '')) return FileText
  return FileIcon
}

export function Files() {
  const [scope, setScope] = useState('all') // all | archived
  const [folder, setFolder] = useState(null)
  const [q, setQ] = useState('')
  const [preview, setPreview] = useState(null)
  const [editing, setEditing] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef(null)

  const filters = useMemo(() => {
    const f = { archived: scope === 'archived' ? 'true' : 'false' }
    if (folder != null) f.folder = folder
    if (q.trim()) f.q = q.trim()
    return f
  }, [scope, folder, q])

  const files = useFiles(filters)
  const { data: folderData } = useFileFolders()
  const folders = (folderData?.folders ?? []).filter((f) => f.count - f.archived > 0)
  const usage = folderData?.usage

  const doUpload = async (fileList) => {
    for (const file of Array.from(fileList)) {
      await files.upload({ file, folder: folder || '' })
    }
  }

  return (
    <div
      className="space-y-5"
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        if (e.dataTransfer.files?.length) doUpload(e.dataTransfer.files)
      }}
    >
      <PageHero
        page="files"
        eyebrow="Knowledge"
        title="Everything,"
        accent="in its place"
        subtitle={<>{usage ? `${usage.count} file${usage.count === 1 ? '' : 's'} · ${formatBytes(usage.bytes)}` : 'Your document store.'}</>}
        actions={
          <>
            <Button size="sm" onClick={() => inputRef.current?.click()} loading={files.uploading}>
            <Upload size={14} /> Upload
            </Button>
            <input
            ref={inputRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
            if (e.target.files?.length) doUpload(e.target.files)
            e.target.value = ''
            }}
            />
          </>
        }
      />

      <div className="flex flex-col gap-5 lg:flex-row">
        <aside className="shrink-0 space-y-1 lg:w-48">
          <Rail active={scope === 'all' && folder == null} onClick={() => { setScope('all'); setFolder(null) }} icon={FolderOpen}>
            All files
          </Rail>
          <Rail active={scope === 'archived'} onClick={() => { setScope('archived'); setFolder(null) }} icon={Archive}>
            Archived
          </Rail>
          {folders.length > 0 && (
            <div className="pt-2">
              <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-soft">Folders</div>
              {folders.map((f) => (
                <Rail
                  key={f.folder}
                  active={scope !== 'archived' && folder === f.folder}
                  onClick={() => { setScope('all'); setFolder(f.folder) }}
                  icon={Folder}
                >
                  <span className="flex-1 truncate">{f.folder || 'Unfiled'}</span>
                  <span className="text-muted-soft">{f.count - f.archived}</span>
                </Rail>
              ))}
            </div>
          )}
        </aside>

        <div className="min-w-0 flex-1 space-y-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search files…"
            className="h-9 w-full rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink placeholder:text-muted-soft outline-none focus-visible:border-accent"
          />

          <div
            className={cn(
              'rounded-lg border border-dashed p-3 text-center text-[12px] transition-colors',
              dragOver ? 'border-accent bg-accent-subtle text-ink' : 'border-hairline-strong text-muted-soft',
            )}
          >
            Drag & drop files here to upload{folder ? ` to “${folder}”` : ''}
          </div>

          {files.isLoading ? (
            <div className="grid place-items-center py-16"><Spinner /></div>
          ) : files.items.length === 0 ? (
            <EmptyCard seed="files-0">
              <FileIcon size={22} className="text-muted-soft" />
              <p className="text-[13px] text-muted">{q ? 'No files match.' : 'No files here yet.'}</p>
            </EmptyCard>
          ) : (
            <Card className="divide-y divide-hairline">
              {files.items.map((f) => {
                const Icon = typeIcon(f.mime)
                return (
                  <div key={f.id} className="flex items-center gap-3 px-3.5 py-2.5">
                    <Icon size={16} className="shrink-0 text-muted-soft" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] text-ink">{f.name}</div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-soft">
                        <span>{formatBytes(f.size)}</span>
                        {f.folder && <span>· {f.folder}</span>}
                        {f.tags?.slice(0, 3).map((t) => (
                          <span key={t} className="rounded bg-surface-strong px-1.5 py-0.5">{t}</span>
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      {isPreviewable(f.mime) && (
                        <IconBtn title="Preview" onClick={() => setPreview(f)}><Eye size={13} /></IconBtn>
                      )}
                      <a href={fileUrl(f.id, 'download')} className="rounded p-1.5 text-muted-soft hover:bg-surface-hover hover:text-ink" title="Download">
                        <Download size={13} />
                      </a>
                      <IconBtn title="Rename" onClick={() => setEditing(f)}><Pencil size={13} /></IconBtn>
                      <IconBtn
                        title={f.archived ? 'Unarchive' : 'Archive'}
                        onClick={() => files.archive({ id: f.id, archived: !f.archived })}
                      >
                        <Archive size={13} className={f.archived ? 'text-accent' : ''} />
                      </IconBtn>
                      <IconBtn
                        title="Delete"
                        danger
                        onClick={() => {
                          if (confirm(`Delete “${f.name}”?`)) files.remove(f.id)
                        }}
                      >
                        <Trash2 size={13} />
                      </IconBtn>
                    </div>
                  </div>
                )
              })}
            </Card>
          )}
        </div>
      </div>

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name} size="lg">
        {preview && (
          <div className="space-y-3">
            {isImage(preview.mime) ? (
              <img
                src={fileUrl(preview.id, 'preview')}
                alt={preview.name}
                className="mx-auto max-h-[60vh] rounded-md border border-hairline"
              />
            ) : (
              <iframe
                title={preview.name}
                src={fileUrl(preview.id, 'preview')}
                className="h-[60vh] w-full rounded-md border border-hairline bg-white"
              />
            )}
            <div className="flex justify-between text-[12px] text-muted">
              <span>{preview.mime} · {formatBytes(preview.size)}</span>
              <a href={fileUrl(preview.id, 'download')} className="text-accent hover:underline">Download</a>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit file" size="lg">
        {editing && (
          <DynamicForm
            fields={editFields}
            initial={{ name: editing.name, folder: editing.folder || '', tags: editing.tags || [] }}
            onSubmit={async (data) => {
              await files.update({ id: editing.id, data })
              setEditing(null)
            }}
            onCancel={() => setEditing(null)}
            busy={files.busy}
          />
        )}
      </Modal>
    </div>
  )
}

function Rail({ active, onClick, icon: Icon, children }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors',
        active ? 'bg-accent-subtle text-ink' : 'text-muted hover:bg-surface-hover hover:text-ink',
      )}
    >
      <Icon size={13} className="shrink-0" />
      {children}
    </button>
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
