import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, getList, post, patch, del } from '../../services/api'

const invalidateKeys = (qc) => {
  qc.invalidateQueries({ queryKey: ['habits'] })
  qc.invalidateQueries({ queryKey: ['habit-stats'] })
  qc.invalidateQueries({ queryKey: ['habit-heatmap'] })
  qc.invalidateQueries({ queryKey: ['habit-analytics'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

export function useHabits() {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['habits'],
    queryFn: () => getList('/habits', { active: 'true', limit: 100 }),
  })
  const done = () => invalidateKeys(qc)

  const create = useMutation({ mutationFn: (d) => post('/habits', d), onSuccess: done })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/habits/${id}`, data),
    onSuccess: done,
  })
  const remove = useMutation({ mutationFn: (id) => del(`/habits/${id}`), onSuccess: done })
  const check = useMutation({
    mutationFn: ({ id, date }) => post(`/habits/${id}/check`, date ? { date } : {}),
    onSuccess: done,
  })
  const uncheck = useMutation({
    mutationFn: ({ id, date }) => api.delete(`/habits/${id}/check`, { params: date ? { date } : {} }),
    onSuccess: done,
  })

  return {
    items: query.data?.habits ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    check: check.mutateAsync,
    uncheck: uncheck.mutateAsync,
    busy:
      create.isPending ||
      update.isPending ||
      remove.isPending ||
      check.isPending ||
      uncheck.isPending,
  }
}

export function useHabitStats() {
  return useQuery({ queryKey: ['habit-stats'], queryFn: () => get('/habits/stats') })
}

export function useHabitAnalytics() {
  return useQuery({ queryKey: ['habit-analytics'], queryFn: () => get('/habits/analytics') })
}

export function useHeatmap(habitId, params = {}) {
  return useQuery({
    queryKey: ['habit-heatmap', habitId, params],
    queryFn: () => get(`/habits/${habitId}/heatmap`, params),
    enabled: !!habitId,
  })
}
