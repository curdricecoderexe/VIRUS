import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, post } from '../../services/api'

export const STRENGTH_LABELS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong']
export const STRENGTH_TONES = [
  'text-danger',
  'text-danger',
  'text-warning',
  'text-success',
  'text-success',
]

export function useVault() {
  const qc = useQueryClient()
  const bump = () => {
    qc.invalidateQueries({ queryKey: ['vault-status'] })
    qc.invalidateQueries({ queryKey: ['vault-items'] })
  }

  const status = useQuery({
    queryKey: ['vault-status'],
    queryFn: () => get('/vault/status'),
    refetchInterval: 60_000,
  })

  const items = useQuery({
    queryKey: ['vault-items'],
    queryFn: () => get('/vault?limit=100'),
    enabled: !!status.data?.initialized,
    select: (d) => d?.items ?? [],
  })

  const setup = useMutation({ mutationFn: (passphrase) => post('/vault/setup', { passphrase }), onSuccess: bump })
  const unlock = useMutation({ mutationFn: (passphrase) => post('/vault/unlock', { passphrase }), onSuccess: bump })
  const lock = useMutation({ mutationFn: () => post('/vault/lock'), onSuccess: bump })
  const changePassphrase = useMutation({
    mutationFn: (body) => post('/vault/passphrase', body),
    onSuccess: bump,
  })

  const create = useMutation({ mutationFn: (d) => post('/vault', d), onSuccess: bump })
  const update = useMutation({
    mutationFn: ({ id, data }) => api.patch(`/vault/${id}`, data).then((r) => r.data?.data),
    onSuccess: bump,
  })
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/vault/${id}`).then((r) => r.data?.data),
    onSuccess: bump,
  })

  return {
    status: status.data,
    statusLoading: status.isLoading,
    items: items.data ?? [],
    itemsLoading: items.isLoading,
    setup: setup.mutateAsync,
    unlock: unlock.mutateAsync,
    lock: lock.mutateAsync,
    changePassphrase: changePassphrase.mutateAsync,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy:
      setup.isPending ||
      unlock.isPending ||
      create.isPending ||
      update.isPending ||
      remove.isPending,
    unlockError: unlock.error,
    setupError: setup.error,
    passphraseError: changePassphrase.error,
  }
}

/** Fetch the decrypted secret for one item on demand (never cached). */
export function revealItem(id) {
  return get(`/vault/${id}/reveal`)
}

export function generatePassword(opts) {
  return post('/vault/generate', opts)
}
