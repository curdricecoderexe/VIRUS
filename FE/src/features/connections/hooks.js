import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getList, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['connections'] })
}

export function useConnections(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['connections', filters],
    queryFn: () => getList('/connections', { limit: 100, ...filters }),
  })
  const invite = useMutation({
    mutationFn: (email) => post('/connections', { email }),
    onSuccess: () => bump(qc),
  })
  const respond = useMutation({
    mutationFn: ({ id, status }) => patch(`/connections/${id}`, { status }),
    onSuccess: () => bump(qc),
  })
  const remove = useMutation({
    mutationFn: (id) => del(`/connections/${id}`),
    onSuccess: () => bump(qc),
  })
  return {
    items: query.data?.connections ?? [],
    isLoading: query.isLoading,
    invite: invite.mutateAsync,
    respond: respond.mutateAsync,
    remove: remove.mutateAsync,
    busy: invite.isPending || respond.isPending || remove.isPending,
  }
}
