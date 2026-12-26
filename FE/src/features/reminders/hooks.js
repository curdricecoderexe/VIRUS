import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, getList, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['reminders'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
  qc.invalidateQueries({ queryKey: ['notifications'] })
}

export function useReminders(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['reminders', filters],
    queryFn: () => getList('/reminders', { limit: 100, sort: 'dueAt', order: 'asc', ...filters }),
  })
  const invalidate = () => bump(qc)

  const create = useMutation({ mutationFn: (d) => post('/reminders', d), onSuccess: invalidate })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/reminders/${id}`, data),
    onSuccess: invalidate,
  })
  const remove = useMutation({ mutationFn: (id) => del(`/reminders/${id}`), onSuccess: invalidate })
  const complete = useMutation({ mutationFn: (id) => api.post(`/reminders/${id}/complete`), onSuccess: invalidate })
  const snooze = useMutation({
    mutationFn: ({ id, minutes, until }) => api.post(`/reminders/${id}/snooze`, until ? { until } : { minutes }),
    onSuccess: invalidate,
  })
  const cancel = useMutation({ mutationFn: (id) => api.post(`/reminders/${id}/cancel`), onSuccess: invalidate })

  return {
    items: query.data?.reminders ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    complete: complete.mutateAsync,
    snooze: snooze.mutateAsync,
    cancel: cancel.mutateAsync,
    busy:
      create.isPending ||
      update.isPending ||
      remove.isPending ||
      complete.isPending ||
      snooze.isPending ||
      cancel.isPending,
  }
}
