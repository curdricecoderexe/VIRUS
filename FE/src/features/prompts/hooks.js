import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, getList, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['prompts'] })
  qc.invalidateQueries({ queryKey: ['prompt'] })
  qc.invalidateQueries({ queryKey: ['prompt-versions'] })
}

export function usePrompts(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['prompts', filters],
    queryFn: () => getList('/prompts', { limit: 100, ...filters }),
  })
  const create = useMutation({ mutationFn: (d) => post('/prompts', d), onSuccess: () => bump(qc) })
  const remove = useMutation({ mutationFn: (id) => del(`/prompts/${id}`), onSuccess: () => bump(qc) })
  return {
    items: query.data?.prompts ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || remove.isPending,
  }
}

export function usePrompt(id) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['prompt', id],
    queryFn: () => get(`/prompts/${id}`),
    enabled: !!id,
  })
  const done = () => bump(qc)
  const update = useMutation({ mutationFn: (data) => patch(`/prompts/${id}`, data), onSuccess: done })
  const remove = useMutation({ mutationFn: () => del(`/prompts/${id}`), onSuccess: done })
  const saveVersion = useMutation({
    mutationFn: (changelog) => post(`/prompts/${id}/versions`, { changelog }),
    onSuccess: done,
  })
  const restore = useMutation({
    mutationFn: (v) => api.post(`/prompts/${id}/restore/${v}`).then((r) => r.data?.data),
    onSuccess: done,
  })
  const duplicate = useMutation({
    mutationFn: () => api.post(`/prompts/${id}/duplicate`).then((r) => r.data?.data),
    onSuccess: done,
  })
  const improve = useMutation({
    mutationFn: (payload) => post('/prompts/improve', payload),
  })
  return {
    prompt: query.data?.prompt,
    isLoading: query.isLoading,
    isError: query.isError,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    saveVersion: saveVersion.mutateAsync,
    restore: restore.mutateAsync,
    duplicate: duplicate.mutateAsync,
    improve: improve.mutateAsync,
    improveResult: improve.data,
    improving: improve.isPending,
    saving: update.isPending || saveVersion.isPending || restore.isPending,
  }
}

export function usePromptVersions(id) {
  return useQuery({
    queryKey: ['prompt-versions', id],
    queryFn: () => get(`/prompts/${id}/versions`),
    enabled: !!id,
    select: (d) => d?.versions ?? [],
  })
}

/** Fill `{{name}}` refs with values, falling back to variable defaults. */
export function renderPrompt(body = '', variables = [], values = {}) {
  const defs = Object.fromEntries((variables || []).map((v) => [v.name, v.default ?? '']))
  return body.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, name) =>
    values[name] != null && values[name] !== '' ? values[name] : defs[name] || `{{${name}}}`,
  )
}
