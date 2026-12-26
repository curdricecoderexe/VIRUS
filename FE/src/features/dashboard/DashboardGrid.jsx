import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { cn } from '../../lib/cn'
import { WidgetShell, WidgetSkeleton } from './WidgetShell'
import { WIDGET_REGISTRY } from './widgetRegistry'

function SortableWidget({ entry, data, customizing, onToggleVisible, onToggleSpan }) {
  const def = WIDGET_REGISTRY[entry.key]
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: entry.key, disabled: !customizing })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        entry.span === 2 ? 'sm:col-span-2' : 'col-span-1',
        isDragging && 'opacity-70',
      )}
    >
      <WidgetShell
        title={def?.title ?? entry.key}
        phase={data && !data.pending ? undefined : def?.phase}
        span={entry.span}
        customizing={customizing}
        visible={entry.visible}
        dragHandleProps={{ ...attributes, ...listeners }}
        onToggleVisible={() => onToggleVisible(entry.key)}
        onToggleSpan={() => onToggleSpan(entry.key, entry.span === 2 ? 1 : 2)}
      >
        {data ? def?.render?.(data) ?? null : <WidgetSkeleton />}
      </WidgetShell>
    </div>
  )
}

export function DashboardGrid({
  layout,
  widgets,
  customizing,
  onReorder,
  onToggleVisible,
  onToggleSpan,
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const visibleEntries = customizing ? layout : layout.filter((w) => w.visible)
  const ids = visibleEntries.map((w) => w.key)

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const oldIndex = ids.indexOf(active.id)
    const newIndex = ids.indexOf(over.id)
    const next = [...ids]
    next.splice(newIndex, 0, next.splice(oldIndex, 1)[0])
    // Merge back any hidden keys (kept in their relative place) for a full order.
    const hidden = layout.filter((w) => !ids.includes(w.key)).map((w) => w.key)
    onReorder([...next, ...hidden])
  }

  if (!layout.length) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="min-h-[176px] glass-panel rounded-[22px] border border-hairline bg-surface">
            <div className="border-b border-hairline px-3.5 py-2.5">
              <div className="h-3 w-24 animate-pulse rounded bg-surface-strong" />
            </div>
            <div className="p-3.5">
              <WidgetSkeleton />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleEntries.map((entry) => (
            <SortableWidget
              key={entry.key}
              entry={entry}
              data={widgets[entry.key]}
              customizing={customizing}
              onToggleVisible={onToggleVisible}
              onToggleSpan={onToggleSpan}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
