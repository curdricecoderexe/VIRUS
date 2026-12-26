import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, getList, patch, del } from '../../services/api'

const API_BASE = import.meta.env.VITE_API_URL || '/api'
export const fileUrl = (id, kind) => `${API_BASE}/files/${id}/${kind}`

const IMG = /^image\//i
export const isImage = (mime) => IMG.test(mime || '')
export const isPreviewable = (mime) =>
  /^(image\/(png|jpe?g|gif|webp|svg\+xml|avif)|application\/pdf|text\/plain)$/i.test(mime || '')

export function formatBytes(n = 0) {
  if (n < 1024) return `${n} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let v = n / 1024
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i += 1
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${units[i]}`
}

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['files'] })
  qc.invalidateQueries({ queryKey: ['file-folders'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

export function useFiles(filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['files', filters],
    queryFn: () => getList('/files', { limit: 100, ...filters }),
  })

  const upload = useMutation({
    mutationFn: async ({ file, folder, tags }) => {
      const fd = new FormData()
      fd.append('file', file)
      if (folder) fd.append('folder', folder)
      if (tags) fd.append('tags', tags)
      const res = await api.post('/files', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      return res.data?.data
    },
    onSuccess: () => bump(qc),
  })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/files/${id}`, data),
    onSuccess: () => bump(qc),
  })
  const archive = useMutation({
    mutationFn: ({ id, archived }) => api.post(`/files/${id}/archive`, { archived }),
    onSuccess: () => bump(qc),
  })
  const remove = useMutation({ mutationFn: (id) => del(`/files/${id}`), onSuccess: () => bump(qc) })

  return {
    items: query.data?.files ?? [],
    isLoading: query.isLoading,
    upload: upload.mutateAsync,
    uploading: upload.isPending,
    update: update.mutateAsync,
    archive: archive.mutateAsync,
    remove: remove.mutateAsync,
    busy: update.isPending || archive.isPending || remove.isPending,
  }
}

export function useFileFolders() {
  return useQuery({ queryKey: ['file-folders'], queryFn: () => get('/files/folders') })
}
