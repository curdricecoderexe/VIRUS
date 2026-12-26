import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, getList, post, patch, del } from '../../services/api'

const bump = (qc) => {
  qc.invalidateQueries({ queryKey: ['finance'] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

export function useSummary(range = {}) {
  return useQuery({
    queryKey: ['finance', 'summary', range],
    queryFn: () => get('/finance/summary', range),
  })
}

export function useTrends(months = 6) {
  return useQuery({
    queryKey: ['finance', 'trends', months],
    queryFn: () => get('/finance/trends', { months }),
    select: (d) => d?.trends ?? [],
  })
}

export function useFinanceCategories() {
  return useQuery({
    queryKey: ['finance', 'categories'],
    queryFn: () => get('/finance/categories'),
    select: (d) => d?.categories ?? [],
  })
}

export function useTransactions(kind, filters = {}) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['finance', 'tx', kind, filters],
    queryFn: () => getList(`/finance/${kind}`, { limit: 100, ...filters }),
  })
  const invalidate = () => bump(qc)
  const create = useMutation({ mutationFn: (d) => post(`/finance/${kind}`, d), onSuccess: invalidate })
  const update = useMutation({
    mutationFn: ({ id, data }) => patch(`/finance/transactions/${id}`, data),
    onSuccess: invalidate,
  })
  const remove = useMutation({ mutationFn: (id) => del(`/finance/transactions/${id}`), onSuccess: invalidate })
  return {
    items: query.data?.transactions ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}

export function useBudgets() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: ['finance', 'budgets'], queryFn: () => get('/finance/budgets'), select: (d) => d?.budgets ?? [] })
  const save = useMutation({ mutationFn: (d) => post('/finance/budgets', d), onSuccess: () => bump(qc) })
  const remove = useMutation({ mutationFn: (id) => del(`/finance/budgets/${id}`), onSuccess: () => bump(qc) })
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    save: save.mutateAsync,
    remove: remove.mutateAsync,
    busy: save.isPending || remove.isPending,
  }
}

export function useRecurring() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: ['finance', 'recurring'], queryFn: () => get('/finance/recurring'), select: (d) => d?.recurring ?? [] })
  const invalidate = () => bump(qc)
  const create = useMutation({ mutationFn: (d) => post('/finance/recurring', d), onSuccess: invalidate })
  const remove = useMutation({ mutationFn: (id) => del(`/finance/recurring/${id}`), onSuccess: invalidate })
  const run = useMutation({ mutationFn: (id) => api.post(`/finance/recurring/${id}/run`), onSuccess: invalidate })
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    remove: remove.mutateAsync,
    run: run.mutateAsync,
    busy: create.isPending || remove.isPending || run.isPending,
  }
}
