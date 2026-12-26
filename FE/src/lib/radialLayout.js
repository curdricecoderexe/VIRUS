// Radial tree layout: groups near the centre, branches fanning outward, every
// end node on the outer ring with a strip showing its progress.
//
// Nodes are normalized: { id, name, done, value, target, progress (0–100 or
// null), color?, children, raw }.

export const R = { hub: 52, subject: 128, leaf: 300, barMax: 92, arc: 552 }
export const VIEW = { x: -680, y: -650, w: 1360, h: 1300 }

const TAU = Math.PI * 2
const GAP = 1.6 // empty leaf-slots between subjects

/** Angle measured clockwise from 12 o'clock. */
export const polar = (a, r) => [r * Math.sin(a), -r * Math.cos(a)]

const f = (n) => Math.round(n * 10) / 10

export function layoutTopics(tree) {
  let maxDepth = 0
  const count = (n, d) => {
    maxDepth = Math.max(maxDepth, d)
    n.children?.forEach((c) => count(c, d + 1))
  }
  tree.forEach((r) => count(r, 0))

  // Small groups get a minimum share of the ring so one big group can't
  // squeeze the rest into a sliver; their leaves spread out to fill it.
  const leavesOf = (n) => (n.children?.length ? n.children.reduce((s, c) => s + leavesOf(c), 0) : 1)
  const perRoot = tree.map(leavesOf)
  const slots = tree.length > 2 ? perRoot.map((c) => Math.max(2.5, c ** 0.6)) : perRoot
  const units = Math.max(1, slots.reduce((a, b) => a + b, 0) + GAP * tree.length)
  const unit = TAU / units
  let leafStep = 1
  const step = maxDepth ? (R.leaf - R.subject) / maxDepth : 0
  const nodes = []
  const byId = new Map()
  let cursor = GAP / 2

  const walk = (n, depth, parent, root) => {
    const item = { id: n.id, name: n.name, depth, node: n, raw: n.raw, parent, children: [] }
    item.root = root || item
    item.color = n.color || item.root.node.color || null
    item.path = parent ? [...parent.path, n.name] : [n.name]
    if (!n.children?.length) {
      item.leaf = true
      item.angle = (cursor + leafStep / 2) * unit
      cursor += leafStep
      item.r = R.leaf
      item.start = item.angle
      item.end = item.angle
    } else {
      item.leaf = false
      n.children.forEach((c) => item.children.push(walk(c, depth + 1, item, item.root)))
      item.start = item.children[0].start
      item.end = item.children.at(-1).end
      item.angle = (item.start + item.end) / 2
      item.r = R.subject + depth * step
    }
    ;[item.x, item.y] = polar(item.angle, item.r)
    nodes.push(item)
    byId.set(item.id, item)
    return item
  }

  const roots = tree.map((r, i) => {
    leafStep = slots[i] / perRoot[i]
    const it = walk(r, 0, null, null)
    cursor += GAP
    return it
  })

  const leaves = nodes.filter((n) => n.leaf)
  // Strips: with a target, the outline is the plan and the fill is progress;
  // without one, the fill compares the value with the rest of its group.
  const rootMax = new Map()
  for (const l of leaves) {
    if (l.node.target > 0) continue
    rootMax.set(l.root.id, Math.max(rootMax.get(l.root.id) || 0, l.node.value || 0))
  }
  const tightest = Math.min(1, ...slots.map((sl, i) => sl / perRoot[i]))
  const barW = Math.min(unit * tightest * 0.72, 13 / R.leaf)
  for (const l of leaves) {
    const n = l.node
    if (n.target > 0) {
      const p = n.done ? 100 : n.progress ?? Math.min(100, ((n.value || 0) / n.target) * 100)
      l.planLen = R.barMax
      l.spentLen = p > 0 ? Math.max(5, (p / 100) * R.barMax) : 0
    } else {
      const max = rootMax.get(l.root.id) || 0
      l.planLen = 0
      l.spentLen = n.value > 0 && max > 0 ? 10 + (R.barMax - 10) * Math.sqrt(n.value / max) : 0
    }
    l.outer = R.leaf + 12 + Math.max(l.spentLen, l.planLen, 6)
  }
  nodes.sort((a, b) => a.depth - b.depth)

  // Label size follows how much room each leaf gets on the ring.
  const leafFont = Math.max(3.5, Math.min(10.5, unit * tightest * 430 * 0.78))
  return { nodes, byId, roots, leaves, unit, barW, leafFont, maxDepth }
}

export function sectorPath(a, w, r0, r1) {
  const [x0, y0] = polar(a - w / 2, r0)
  const [x1, y1] = polar(a + w / 2, r0)
  const [x2, y2] = polar(a + w / 2, r1)
  const [x3, y3] = polar(a - w / 2, r1)
  return `M${f(x0)} ${f(y0)}A${r0} ${r0} 0 0 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${r1} ${r1} 0 0 0 ${f(x3)} ${f(y3)}Z`
}

export function linkPath(a0, r0, a1, r1) {
  const mid = (r0 + r1) / 2
  const [x0, y0] = polar(a0, r0)
  const [c1x, c1y] = polar(a0, mid)
  const [c2x, c2y] = polar(a1, mid)
  const [x1, y1] = polar(a1, r1)
  return `M${f(x0)} ${f(y0)}C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(x1)} ${f(y1)}`
}

export function arcPath(a0, a1, r) {
  const [x0, y0] = polar(a0, r)
  const [x1, y1] = polar(a1, r)
  return `M${f(x0)} ${f(y0)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${f(x1)} ${f(y1)}`
}

/** Decorative tick ring. */
export function tickRing(r, n = 180, len = 5) {
  let d = ''
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU
    const [x0, y0] = polar(a, r)
    const [x1, y1] = polar(a, r + (i % 5 === 0 ? len * 1.8 : len))
    d += `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`
  }
  return d
}

/** The node, everything under it, and its ancestors. */
export function relatives(item) {
  const ids = new Set()
  for (let p = item; p; p = p.parent) ids.add(p.id)
  const down = (n) => {
    ids.add(n.id)
    n.children.forEach(down)
  }
  down(item)
  return ids
}

/** Bounding box of a subtree (labels included), padded, at a given aspect. */
export function focusBox(item, aspect) {
  const pts = []
  const add = (n) => {
    pts.push([n.x, n.y])
    if (n.leaf) {
      pts.push(polar(n.angle, n.outer + 125))
      pts.push(polar(n.angle - 0.02, n.outer + 125), polar(n.angle + 0.02, n.outer + 125))
    }
    n.children.forEach(add)
  }
  add(item)
  if (item.depth === 0) pts.push(polar(item.angle, R.arc + 140))
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x)
    y1 = Math.max(y1, y)
  }
  const pad = 50
  let w = Math.max(460, x1 - x0 + pad * 2)
  let h = Math.max(420, y1 - y0 + pad * 2)
  if (w / h > aspect) h = w / aspect
  else w = h * aspect
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h }
}

export function fitView(aspect, mini) {
  let { w, h } = mini ? { w: (R.arc + 30) * 2, h: (R.arc + 30) * 2 } : VIEW
  if (mini) {
    if (w / h > aspect) h = w / aspect
    else w = h * aspect
    return { x: -w / 2, y: -h / 2, w, h }
  }
  if (w / h > aspect) h = w / aspect
  else w = h * aspect
  return { x: -w / 2, y: -h / 2 + (VIEW.y + VIEW.h / 2), w, h }
}
