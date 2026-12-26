import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, post, patch, del } from '../../services/api'

export function useIntegrations() {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['integrations'],
    queryFn: () => get('/integrations'),
    select: (d) => d?.integrations ?? [],
  })
  const bump = () => qc.invalidateQueries({ queryKey: ['integrations'] })

  const connect = useMutation({
    mutationFn: ({ provider, token }) =>
      api.post(`/integrations/${provider}/connect`, token ? { token } : {}).then((r) => r.data?.data),
    onSuccess: bump,
  })
  const sync = useMutation({
    mutationFn: (provider) => api.post(`/integrations/${provider}/sync`).then((r) => r.data?.data),
    onSuccess: () => {
      bump()
      qc.invalidateQueries({ queryKey: ['analytics'] })
      qc.invalidateQueries({ queryKey: ['calendar'] })
      qc.invalidateQueries({ queryKey: ['email'] })
    },
  })
  const disconnect = useMutation({
    mutationFn: (provider) => del(`/integrations/${provider}`),
    onSuccess: bump,
  })

  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    connect: connect.mutateAsync,
    sync: sync.mutateAsync,
    disconnect: disconnect.mutateAsync,
    connecting: connect.isPending ? connect.variables?.provider : null,
    syncing: sync.isPending ? sync.variables : null,
  }
}

// ── LinkedIn tracker ────────────────────────────────────
export function useLinkedinProfile() {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['linkedin', 'profile'],
    queryFn: () => get('/linkedin/profile'),
    select: (d) => d?.profile,
  })
  const save = useMutation({
    mutationFn: (data) => api.put('/linkedin/profile', data).then((r) => r.data?.data),
    onSuccess: (d) => qc.setQueryData(['linkedin', 'profile'], d),
  })
  return { profile: query.data, isLoading: query.isLoading, save: save.mutateAsync, saving: save.isPending }
}

export function useLinkedinItems(kind) {
  const qc = useQueryClient()
  const path = kind === 'idea' ? 'content-ideas' : 'post-drafts'
  const query = useQuery({
    queryKey: ['linkedin', path],
    queryFn: () => get(`/linkedin/${path}`),
    select: (d) => d?.items ?? [],
  })
  const bump = () => qc.invalidateQueries({ queryKey: ['linkedin', path] })
  const create = useMutation({ mutationFn: (data) => post(`/linkedin/${path}`, data), onSuccess: bump })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/linkedin/${path}/${id}`, data),
    onSuccess: bump,
  })
  const remove = useMutation({ mutationFn: (id) => del(`/linkedin/${path}/${id}`), onSuccess: bump })
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}
