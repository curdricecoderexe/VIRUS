import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getList, post, patch, del } from '../../services/api'

/**
 * Global task list across every project + standalone tasks.
 * Server-side filters: q, status, priority, project, tag, standalone, due.
 * Due-date bucketing for the UI is done client-side in the Tasks page.
 */
export function useTasks(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => getList('/tasks', { limit: 100, sort: 'dueDate', order: 'asc', ...filters }),
  })

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['tasks'] })
    qc.invalidateQueries({ queryKey: ['dashboard'] })
    qc.invalidateQueries({ queryKey: ['board'] })
    qc.invalidateQueries({ queryKey: ['project'] })
    qc.invalidateQueries({ queryKey: ['projects'] })
  }

  const create = useMutation({ mutationFn: (d) => post('/tasks', d), onSuccess: invalidate })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/tasks/${id}`, data),
    onSuccess: invalidate,
  })
  const remove = useMutation({ mutationFn: (id) => del(`/tasks/${id}`), onSuccess: invalidate })

  return {
    items: query.data?.tasks ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}
