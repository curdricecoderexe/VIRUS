import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, getList, post, patch, del } from '../../services/api'

export const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

export function invalidateStudy(qc) {
  qc.invalidateQueries({ queryKey: ['study-tasks'] })
  qc.invalidateQueries({ queryKey: ['study-sessions'] })
  qc.invalidateQueries({ queryKey: ['study-analytics'] })
  qc.invalidateQueries({ queryKey: ['study-subjects'] })
  qc.invalidateQueries({ queryKey: ['activity'] })
  qc.invalidateQueries({ queryKey: ['study-topics'] }) // roll-ups depend on tasks + sessions
}

export function useStudyTasks() {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['study-tasks'],
    queryFn: () => getList('/study/tasks', { limit: 100 }),
  })
  const done = () => invalidateStudy(qc)
  const create = useMutation({ mutationFn: (d) => post('/study/tasks', d), onSuccess: done })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/study/tasks/${id}`, data),
    onSuccess: done,
  })
  const remove = useMutation({ mutationFn: (id) => del(`/study/tasks/${id}`), onSuccess: done })
  return {
    items: query.data?.tasks ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    creating: create.isPending,
  }
}

export function useStudySessions(params = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['study-sessions', params],
    queryFn: () => getList('/study/sessions', { limit: 50, ...params }),
  })
  const create = useMutation({
    mutationFn: (d) => post('/study/sessions', d),
    onSuccess: () => invalidateStudy(qc),
  })
  const remove = useMutation({
    mutationFn: (id) => del(`/study/sessions/${id}`),
    onSuccess: () => invalidateStudy(qc),
  })
  return {
    items: query.data?.sessions ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    create: create.mutateAsync,
    saving: create.isPending,
    remove: remove.mutateAsync,
  }
}

export function useStudyAnalytics(days = 30) {
  return useQuery({
    queryKey: ['study-analytics', days, TZ],
    queryFn: () => get('/study/analytics', { days, tz: TZ }),
  })
}

export function useStudySubjects() {
  const q = useQuery({ queryKey: ['study-subjects'], queryFn: () => get('/study/subjects') })
  return q.data?.subjects ?? []
}

// ── Topic tree ───────────────────────────────────────────

export function useTopicTree() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: ['study-topics'], queryFn: () => get('/study/topics/tree') })
  const done = () => invalidateStudy(qc)
  const create = useMutation({ mutationFn: (d) => post('/study/topics', d), onSuccess: done })
  const update = useMutation({ mutationFn: ({ id, data }) => patch(`/study/topics/${id}`, data), onSuccess: done })
  const remove = useMutation({ mutationFn: (id) => del(`/study/topics/${id}`), onSuccess: done })
  const importNodes = useMutation({ mutationFn: (d) => post('/study/topics/import', d), onSuccess: done })
  return {
    tree: query.data?.tree ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    importNodes: importNodes.mutateAsync,
    importing: importNodes.isPending,
  }
}

/** Depth-first list with paths, for pickers and lookups. */
export function flattenTree(tree) {
  const out = []
  const walk = (nodes, depth, trail, root) => {
    for (const n of nodes) {
      const path = [...trail, n.name]
      const r = root || n
      out.push({ id: n.id, name: n.name, depth, path, rootName: r.name, node: n })
      walk(n.children || [], depth + 1, path, r)
    }
  }
  walk(tree, 0, [], null)
  return out
}

/** Timer meta for studying a node: subject = root, topic = path below the root. */
export function topicMeta(entry) {
  return {
    subject: entry.rootName,
    topic: entry.path.slice(1).join(' › '),
    topicRef: entry.id,
  }
}
