import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, getList, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['contacts'] })
  qc.invalidateQueries({ queryKey: ['contact'] })
  qc.invalidateQueries({ queryKey: ['interactions'] })
  qc.invalidateQueries({ queryKey: ['timeline'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

export function useContacts(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['contacts', filters],
    queryFn: () => getList('/contacts', { limit: 100, ...filters }),
  })
  const create = useMutation({ mutationFn: (d) => post('/contacts', d), onSuccess: () => bump(qc) })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/contacts/${id}`, data),
    onSuccess: () => bump(qc),
  })
  const remove = useMutation({ mutationFn: (id) => del(`/contacts/${id}`), onSuccess: () => bump(qc) })
  return {
    items: query.data?.contacts ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}

export function useContact(id) {
  return useQuery({
    queryKey: ['contact', id],
    queryFn: () => get(`/contacts/${id}`),
    enabled: !!id,
  })
}

export function useTimeline() {
  return useQuery({ queryKey: ['timeline'], queryFn: () => get('/interactions/timeline') })
}

export function useInteractionMutations() {
  const qc = useQueryClient()
  const create = useMutation({ mutationFn: (d) => post('/interactions', d), onSuccess: () => bump(qc) })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/interactions/${id}`, data),
    onSuccess: () => bump(qc),
  })
  const remove = useMutation({ mutationFn: (id) => del(`/interactions/${id}`), onSuccess: () => bump(qc) })
  return {
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}
