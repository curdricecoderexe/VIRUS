import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, getList, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['notes'] })
  qc.invalidateQueries({ queryKey: ['note'] })
  qc.invalidateQueries({ queryKey: ['note-folders'] })
  qc.invalidateQueries({ queryKey: ['note-graph'] })
  qc.invalidateQueries({ queryKey: ['note-backlinks'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

export function useNotes(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['notes', filters],
    queryFn: () => getList('/notes', { limit: 100, ...filters }),
  })
  const create = useMutation({ mutationFn: (d) => post('/notes', d), onSuccess: () => bump(qc) })
  const remove = useMutation({ mutationFn: (id) => del(`/notes/${id}`), onSuccess: () => bump(qc) })
  return {
    items: query.data?.notes ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || remove.isPending,
  }
}

export function useNote(id) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['note', id],
    queryFn: () => get(`/notes/${id}`),
    enabled: !!id,
  })
  const update = useMutation({
    mutationFn: (data) => patch(`/notes/${id}`, data),
    onSuccess: (data) => {
      qc.setQueryData(['note', id], data)
      bump(qc)
    },
  })
  const remove = useMutation({ mutationFn: () => del(`/notes/${id}`), onSuccess: () => bump(qc) })
  return {
    note: query.data?.note,
    isLoading: query.isLoading,
    isError: query.isError,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    saving: update.isPending,
  }
}

export function useBacklinks(id) {
  return useQuery({
    queryKey: ['note-backlinks', id],
    queryFn: () => get(`/notes/${id}/backlinks`),
    enabled: !!id,
  })
}

export function useNoteFolders() {
  return useQuery({ queryKey: ['note-folders'], queryFn: () => get('/notes/folders') })
}

export function useNoteGraph(enabled = true) {
  return useQuery({ queryKey: ['note-graph'], queryFn: () => get('/notes/graph'), enabled })
}

export function useAskKnowledge() {
  return useMutation({ mutationFn: (q) => post('/notes/ask', { q }) })
}
