import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['calendar'] })
  qc.invalidateQueries({ queryKey: ['agenda'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

const iso = (d) => (d instanceof Date ? d.toISOString() : d)

export function useEvents(from, to) {
  return useQuery({
    queryKey: ['calendar', iso(from), iso(to)],
    queryFn: () => get('/calendar/events', { from: iso(from), to: iso(to) }),
    enabled: !!from && !!to,
    select: (d) => d?.events ?? [],
  })
}

export function useAgenda(days = 21) {
  return useQuery({
    queryKey: ['agenda', days],
    queryFn: () => get('/calendar/agenda', { days }),
    select: (d) => d?.agenda ?? [],
  })
}

export function useEventMutations() {
  const qc = useQueryClient()
  const create = useMutation({ mutationFn: (data) => post('/calendar/events', data), onSuccess: () => bump(qc) })
  const update = useMutation({
    mutationFn: ({ id, data, scope }) =>
      patch(`/calendar/events/${id}${scope ? `?scope=${scope}` : ''}`, data),
    onSuccess: () => bump(qc),
  })
  const remove = useMutation({
    mutationFn: ({ id, scope, occurrenceStart }) => {
      const qs = new URLSearchParams()
      if (scope) qs.set('scope', scope)
      if (occurrenceStart) qs.set('occurrenceStart', iso(occurrenceStart))
      return del(`/calendar/events/${id}${qs.toString() ? `?${qs}` : ''}`)
    },
    onSuccess: () => bump(qc),
  })
  return {
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}
