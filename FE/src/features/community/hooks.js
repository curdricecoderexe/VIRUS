import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { del, get, getList, patch, post } from '../../services/api'

/**
 * One owner-scoped collection with a community feed (library, explore).
 * `base` is the API root, `key` the singular response key.
 */
export function useCollection(base, key, filters = {}) {
  const qc = useQueryClient()
  const bump = () => {
    qc.invalidateQueries({ queryKey: [base] })
    qc.invalidateQueries({ queryKey: ['life-brain'] })
    qc.invalidateQueries({ queryKey: ['life-brain-analytics'] })
  }
  const list = useQuery({
    queryKey: [base, 'list', filters],
    queryFn: () => getList(base, { limit: 100, ...filters }),
    placeholderData: (prev) => prev,
  })
  const stats = useQuery({ queryKey: [base, 'stats'], queryFn: () => get(`${base}/stats`) })
  const create = useMutation({ mutationFn: (d) => post(base, d), onSuccess: bump })
  const update = useMutation({ mutationFn: ({ id, data }) => patch(`${base}/${id}`, data), onSuccess: bump })
  const remove = useMutation({ mutationFn: (id) => del(`${base}/${id}`), onSuccess: bump })
  return {
    items: list.data?.[`${key}s`] ?? [],
    isLoading: list.isLoading,
    stats: stats.data,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    creating: create.isPending,
    saving: update.isPending,
    bump,
  }
}

export function useCommunity(base, params = {}, enabled = true) {
  const qc = useQueryClient()
  const feed = useQuery({
    queryKey: [base, 'community', params],
    queryFn: () => get(`${base}/community`, params),
    enabled,
    staleTime: 30_000,
  })
  const like = useMutation({
    mutationFn: (id) => post(`${base}/community/${id}/like`),
    onMutate: async (id) => {
      const k = [base, 'community', params]
      const prev = qc.getQueryData(k)
      qc.setQueryData(k, (old) =>
        old && {
          ...old,
          items: old.items.map((i) => (i.id === id ? { ...i, likedByMe: !i.likedByMe, likeCount: i.likeCount + (i.likedByMe ? -1 : 1) } : i)),
        },
      )
      return { prev, k }
    },
    onError: (_e, _id, ctx) => ctx && qc.setQueryData(ctx.k, ctx.prev),
  })
  const save = useMutation({
    mutationFn: (id) => post(`${base}/community/${id}/save`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [base] }),
  })
  return {
    items: feed.data?.items ?? [],
    isLoading: feed.isLoading,
    like: like.mutate,
    save: save.mutateAsync,
    savingId: save.isPending ? save.variables : null,
  }
}
