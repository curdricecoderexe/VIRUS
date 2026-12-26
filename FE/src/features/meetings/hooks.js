import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, getList, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['meetings'] })
  qc.invalidateQueries({ queryKey: ['meeting'] })
  qc.invalidateQueries({ queryKey: ['calendar'] })
}

export function useMeetings(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['meetings', filters],
    queryFn: () => getList('/meetings', { limit: 100, ...filters }),
  })
  const create = useMutation({ mutationFn: (d) => post('/meetings', d), onSuccess: () => bump(qc) })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/meetings/${id}`, data),
    onSuccess: () => bump(qc),
  })
  const remove = useMutation({ mutationFn: (id) => del(`/meetings/${id}`), onSuccess: () => bump(qc) })
  return {
    items: query.data?.meetings ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}

export function useMeeting(id) {
  return useQuery({ queryKey: ['meeting', id], queryFn: () => get(`/meetings/${id}`), enabled: !!id })
}
