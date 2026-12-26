import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, getList, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['bookmarks'] })
  qc.invalidateQueries({ queryKey: ['bookmark-folders'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

export function useBookmarks(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['bookmarks', filters],
    queryFn: () => getList('/bookmarks', { limit: 100, ...filters }),
  })
  const invalidate = () => bump(qc)
  const create = useMutation({ mutationFn: (d) => post('/bookmarks', d), onSuccess: invalidate })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/bookmarks/${id}`, data),
    onSuccess: invalidate,
  })
  const remove = useMutation({ mutationFn: (id) => del(`/bookmarks/${id}`), onSuccess: invalidate })
  const summarize = useMutation({
    mutationFn: (id) => api.post(`/bookmarks/${id}/summarize`).then((r) => r.data?.data),
    onSuccess: invalidate,
  })
  return {
    items: query.data?.bookmarks ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    summarize: summarize.mutateAsync,
    creating: create.isPending,
    summarizingId: summarize.isPending ? summarize.variables : null,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}

export function useBookmarkFolders() {
  return useQuery({ queryKey: ['bookmark-folders'], queryFn: () => get('/bookmarks/folders') })
}
