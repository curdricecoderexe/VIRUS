import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, patch, post } from '../../services/api'

export function useSettings() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: ['settings'], queryFn: () => get('/settings') })

  const save = useMutation({
    mutationFn: ({ section, data }) => patch(`/settings/${section}`, data),
    onSuccess: (data) => {
      qc.setQueryData(['settings'], data)
      qc.invalidateQueries({ queryKey: ['auth', 'me'] })
    },
  })

  const testAi = useMutation({ mutationFn: () => post('/settings/ai/test') })

  return {
    settings: query.data,
    isLoading: query.isLoading,
    save: (section, data) => save.mutateAsync({ section, data }),
    saving: save.isPending,
    savedSection: save.isSuccess ? save.variables?.section : null,
    testAi: testAi.mutateAsync,
    testing: testAi.isPending,
    testResult: testAi.data,
  }
}

/** Trigger a browser download of the full-account JSON archive. */
export async function downloadExport(includeVault) {
  const res = await api.get('/data/export', {
    params: includeVault ? { includeVault: 'encrypted' } : undefined,
    responseType: 'blob',
  })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = `personalos-export-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function importArchive(archive) {
  return api.post('/data/import', { archive }).then((r) => r.data?.data)
}
