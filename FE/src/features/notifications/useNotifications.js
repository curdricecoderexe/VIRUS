import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, getList } from '../../services/api'

const KEY = ['notifications']

export function useNotifications() {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: KEY,
    queryFn: () => getList('/notifications', { limit: 20 }),
    refetchInterval: 60_000,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: KEY })

  const markRead = useMutation({
    mutationFn: (id) => api.post(`/notifications/${id}/read`),
    onSuccess: invalidate,
  })
  const markAllRead = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: invalidate,
  })

  return {
    items: query.data?.notifications ?? [],
    unread: query.data?.unread ?? 0,
    isLoading: query.isLoading,
    markRead: markRead.mutate,
    markAllRead: markAllRead.mutate,
  }
}
