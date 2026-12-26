import { useState } from 'react'
import { Plus, Pencil, Trash2, EyeOff } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'
import { DynamicForm } from './DynamicForm'

/**
 * Generic "list of records with add / edit / delete" section.
 * @param {object} p
 * @param {string} p.title
 * @param {string} p.noun          singular, for the "Add X" button
 * @param {object} p.collection    { items, isLoading, create, update, remove, busy }
 * @param {Array}  p.fields        DynamicForm field specs
 * @param {(item) => JSX} p.renderItem
 */
export function CollectionSection({ title, noun, collection, fields, renderItem }) {
  const { items, isLoading, create, update, remove, busy } = collection
  const [editing, setEditing] = useState(null) // item | 'new' | null

  const onSubmit = async (data) => {
    if (editing === 'new') await create(data)
    else await update({ id: editing.id, data })
    setEditing(null)
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        <Button size="sm" variant="secondary" onClick={() => setEditing('new')}>
          <Plus size={14} /> Add {noun}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-10">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <Card className="p-6 text-center text-[13px] text-muted-soft">
          No {noun.toLowerCase()} yet.
        </Card>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id}>
              <Card className="flex items-start gap-3 p-3.5">
                <div className="min-w-0 flex-1">{renderItem(item)}</div>
                <div className="flex shrink-0 items-center gap-1">
                  {item.public === false && (
                    <span
                      className="rounded p-1 text-muted-soft"
                      title="Hidden from public portfolio"
                    >
                      <EyeOff size={13} />
                    </span>
                  )}
                  <button
                    onClick={() => setEditing(item)}
                    className="rounded p-1.5 text-muted-soft hover:bg-surface-hover hover:text-ink"
                    aria-label="Edit"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete this ${noun.toLowerCase()}?`)) remove(item.id)
                    }}
                    className="rounded p-1.5 text-muted-soft hover:bg-surface-hover hover:text-danger"
                    aria-label="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? `Add ${noun}` : `Edit ${noun}`}
        size="lg"
      >
        {editing && (
          <DynamicForm
            fields={fields}
            initial={editing === 'new' ? {} : editing}
            onSubmit={onSubmit}
            onCancel={() => setEditing(null)}
            busy={busy}
          />
        )}
      </Modal>
    </section>
  )
}
