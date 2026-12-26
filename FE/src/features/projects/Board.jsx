import { useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useDroppable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { cn } from '../../lib/cn'
import { STATUS_META, PRIORITY_META, TASK_STATUS } from './config'

function TaskCard({ task, onClick, dragging }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full rounded-xl border border-hairline bg-surface-strong/50 p-2.5 text-left',
        'hover:border-hairline-strong',
        dragging && 'opacity-50',
      )}
    >
      <div className="text-[13px] text-ink">{task.title}</div>
      <div className="mt-1.5 flex items-center gap-2 text-[11px]">
        <span style={{ color: PRIORITY_META[task.priority]?.color }}>
          {PRIORITY_META[task.priority]?.label}
        </span>
        {task.dueDate && (
          <span className={cn('text-muted-soft', new Date(task.dueDate) < new Date() && task.status !== 'DONE' && 'text-danger')}>
            {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        )}
        {task.tags?.slice(0, 2).map((t) => (
          <span key={t} className="rounded bg-surface-strong px-1 text-muted-soft">{t}</span>
        ))}
      </div>
    </button>
  )
}

function SortableTask({ task, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', task },
  })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      className="touch-none"
    >
      <TaskCard task={task} onClick={onClick} dragging={isDragging} />
    </div>
  )
}

function Column({ status, tasks, onAdd, onTaskClick }) {
  const { setNodeRef, isOver } = useDroppable({ id: status, data: { type: 'column', status } })
  const meta = STATUS_META[status]
  return (
    <div className="flex min-w-[240px] flex-1 flex-col">
      <div className="mb-2 flex items-center gap-2 px-1">
        <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
        <span className="text-[12px] font-semibold text-ink">{meta.label}</span>
        <span className="text-[11px] text-muted-soft">{tasks.length}</span>
        <button
          onClick={() => onAdd(status)}
          className="ml-auto rounded p-0.5 text-muted-soft hover:text-ink"
          aria-label={`Add task to ${meta.label}`}
        >
          <Plus size={13} />
        </button>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          'flex min-h-[120px] flex-1 flex-col gap-2 glass-panel rounded-[18px] border border-hairline bg-surface p-2 transition-colors',
          isOver && 'border-accent/50 bg-accent-subtle/30',
        )}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((t) => (
            <SortableTask key={t.id} task={t} onClick={() => onTaskClick(t)} />
          ))}
        </SortableContext>
      </div>
    </div>
  )
}

export function Board({ board, onMove, onAddTask, onTaskClick }) {
  const initial = useMemo(() => {
    const map = {}
    for (const col of board?.columns ?? []) map[col.status] = col.tasks
    for (const s of TASK_STATUS) map[s] = map[s] || []
    return map
  }, [board])

  const [columns, setColumns] = useState(initial)
  const [activeTask, setActiveTask] = useState(null)

  // Re-sync from the server when the task id-set changes (blessed
  // "adjust state during render" pattern — converges immediately).
  const serverSig = JSON.stringify(
    TASK_STATUS.map((s) => (initial[s] || []).map((t) => t.id)),
  )
  const [prevSig, setPrevSig] = useState(serverSig)
  if (serverSig !== prevSig && !activeTask) {
    setPrevSig(serverSig)
    setColumns(initial)
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const findColumn = (id) => {
    if (columns[id]) return id
    return TASK_STATUS.find((s) => columns[s].some((t) => t.id === id))
  }

  const onDragStart = ({ active }) => {
    const col = findColumn(active.id)
    setActiveTask(columns[col]?.find((t) => t.id === active.id) || null)
  }

  const onDragOver = ({ active, over }) => {
    if (!over) return
    const from = findColumn(active.id)
    const to = columns[over.id] ? over.id : findColumn(over.id)
    if (!from || !to || from === to) return
    setColumns((prev) => {
      const item = prev[from].find((t) => t.id === active.id)
      return {
        ...prev,
        [from]: prev[from].filter((t) => t.id !== active.id),
        [to]: [...prev[to], { ...item, status: to }],
      }
    })
  }

  const onDragEnd = ({ active, over }) => {
    setActiveTask(null)
    if (!over) return
    const from = findColumn(active.id)
    const to = columns[over.id] ? over.id : findColumn(over.id)
    if (!from || !to) return

    let newIndex
    if (columns[to].some((t) => t.id === over.id)) {
      const oldIndex = columns[to].findIndex((t) => t.id === active.id)
      const overIndex = columns[to].findIndex((t) => t.id === over.id)
      newIndex = overIndex
      if (from === to && oldIndex !== -1) {
        setColumns((prev) => ({ ...prev, [to]: arrayMove(prev[to], oldIndex, overIndex) }))
      }
    } else {
      newIndex = columns[to].length
    }
    onMove({ id: active.id, status: to, order: Math.max(0, newIndex) })
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className="flex gap-3 overflow-x-auto pb-2">
        {TASK_STATUS.map((s) => (
          <Column
            key={s}
            status={s}
            tasks={columns[s] || []}
            onAdd={onAddTask}
            onTaskClick={onTaskClick}
          />
        ))}
      </div>
      <DragOverlay>{activeTask && <TaskCard task={activeTask} />}</DragOverlay>
    </DndContext>
  )
}
