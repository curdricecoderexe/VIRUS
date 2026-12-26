import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, getList, post, patch, del } from '../../services/api'

// ── Projects list + CRUD ─────────────────────────────────
export function useProjects(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['projects', filters],
    queryFn: () => getList('/projects', { limit: 100, ...filters }),
  })
  const invalidate = () => qc.invalidateQueries({ queryKey: ['projects'] })
  const create = useMutation({ mutationFn: (d) => post('/projects', d), onSuccess: invalidate })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/projects/${id}`, data),
    onSuccess: invalidate,
  })
  const remove = useMutation({ mutationFn: (id) => del(`/projects/${id}`), onSuccess: invalidate })
  return {
    items: query.data?.projects ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}

// ── Single project ───────────────────────────────────────
export function useProject(id) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['project', id],
    queryFn: () => get(`/projects/${id}`),
    enabled: !!id,
  })
  const update = useMutation({
    mutationFn: (data) => patch(`/projects/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', id] })
      qc.invalidateQueries({ queryKey: ['projects'] })
    },
  })
  const remove = useMutation({ mutationFn: () => del(`/projects/${id}`) })
  return {
    project: query.data?.project,
    counts: query.data?.counts,
    isLoading: query.isLoading,
    isError: query.isError,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    saving: update.isPending,
  }
}

// ── Board + tasks ────────────────────────────────────────
export function useBoard(projectId) {
  const qc = useQueryClient()
  const key = ['board', projectId]
  const query = useQuery({ queryKey: key, queryFn: () => get(`/projects/${projectId}/board`), enabled: !!projectId })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: key })
    qc.invalidateQueries({ queryKey: ['project', projectId] })
    qc.invalidateQueries({ queryKey: ['project-analytics', projectId] })
    qc.invalidateQueries({ queryKey: ['project-activity', projectId] })
  }

  const createTask = useMutation({ mutationFn: (d) => post('/tasks', d), onSuccess: refresh })
  const updateTask = useMutation({
    mutationFn: ({ id, data }) => patch(`/tasks/${id}`, data),
    onSuccess: refresh,
  })
  const removeTask = useMutation({ mutationFn: (id) => del(`/tasks/${id}`), onSuccess: refresh })
  const moveTask = useMutation({
    mutationFn: ({ id, status, order }) => api.patch(`/tasks/${id}/move`, { status, order }),
    // optimistic: caller updates local board; just refresh on settle
    onSettled: refresh,
  })

  return {
    board: query.data,
    isLoading: query.isLoading,
    createTask: createTask.mutateAsync,
    updateTask: updateTask.mutateAsync,
    removeTask: removeTask.mutateAsync,
    moveTask: moveTask.mutate,
    busy: createTask.isPending || updateTask.isPending || removeTask.isPending,
  }
}

export function useProjectAnalytics(projectId) {
  return useQuery({
    queryKey: ['project-analytics', projectId],
    queryFn: () => get(`/projects/${projectId}/analytics`),
    enabled: !!projectId,
  })
}

export function useProjectActivity(projectId) {
  return useQuery({
    queryKey: ['project-activity', projectId],
    queryFn: () => get(`/projects/${projectId}/activity`),
    enabled: !!projectId,
  })
}

// ── Milestones (shape matches CollectionSection) ──────────
export function useMilestones(projectId) {
  const qc = useQueryClient()
  const key = ['milestones', projectId]
  const query = useQuery({ queryKey: key, queryFn: () => get(`/projects/${projectId}/milestones`), enabled: !!projectId })
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: key })
    qc.invalidateQueries({ queryKey: ['project-analytics', projectId] })
  }
  const create = useMutation({ mutationFn: (d) => post(`/projects/${projectId}/milestones`, d), onSuccess: invalidate })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/projects/${projectId}/milestones/${id}`, data),
    onSuccess: invalidate,
  })
  const remove = useMutation({
    mutationFn: (id) => del(`/projects/${projectId}/milestones/${id}`),
    onSuccess: invalidate,
  })
  return {
    items: query.data?.milestones ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}
