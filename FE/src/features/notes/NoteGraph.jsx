import { useMemo } from 'react'

/**
 * Circular-layout knowledge graph. Not force-directed (no physics dep) — nodes
 * sit on a ring ordered by folder, sized by link degree. Click a node to open it.
 */
export function NoteGraph({ nodes = [], edges = [], onOpen }) {
  const { placed, lines, size } = useMemo(() => {
    const size = 640
    const cx = size / 2
    const cy = size / 2
    const r = size / 2 - 120
    const sorted = [...nodes].sort(
      (a, b) => (a.folder || '').localeCompare(b.folder || '') || a.title.localeCompare(b.title),
    )
    const pos = new Map()
    sorted.forEach((n, idx) => {
      const angle = (idx / Math.max(1, sorted.length)) * Math.PI * 2 - Math.PI / 2
      pos.set(n.id, {
        ...n,
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        rad: 5 + Math.min(10, n.degree * 2),
      })
    })
    const lines = edges
      .map((e) => ({ a: pos.get(e.source), b: pos.get(e.target) }))
      .filter((l) => l.a && l.b)
    return { placed: [...pos.values()], lines, size }
  }, [nodes, edges])

  if (!nodes.length) {
    return (
      <p className="py-16 text-center text-[13px] text-muted-soft">
        No notes to graph yet. Link notes with <code>[[double brackets]]</code>.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="mx-auto block h-auto w-full max-w-[640px]"
        style={{ minWidth: 420 }}
      >
        {lines.map((l, i) => (
          <line
            key={i}
            x1={l.a.x}
            y1={l.a.y}
            x2={l.b.x}
            y2={l.b.y}
            stroke="var(--hairline-strong)"
            strokeWidth="1"
          />
        ))}
        {placed.map((n) => (
          <g
            key={n.id}
            className="cursor-pointer"
            onClick={() => onOpen?.(n.id)}
            transform={`translate(${n.x} ${n.y})`}
          >
            <circle r={n.rad} fill="var(--accent)" fillOpacity={n.degree ? 0.9 : 0.35} />
            <text
              x={n.x > size / 2 ? n.rad + 4 : -(n.rad + 4)}
              y="3"
              textAnchor={n.x > size / 2 ? 'start' : 'end'}
              fontSize="11"
              fill="var(--ink-soft)"
            >
              {n.title.length > 22 ? `${n.title.slice(0, 21)}…` : n.title}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
