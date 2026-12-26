import { useQuery } from '@tanstack/react-query'
import { get } from '../../services/api'

export function useOverview(grain = 'week') {
  return useQuery({
    queryKey: ['analytics', 'overview', grain],
    queryFn: () => get('/analytics/overview', { grain }),
  })
}

export function useMetric(metric, { grain = 'week' } = {}) {
  return useQuery({
    queryKey: ['analytics', metric, grain],
    queryFn: () => get(`/analytics/${metric}`, { grain }),
    enabled: !!metric,
  })
}

export function useHeatmap(kind = 'activity') {
  return useQuery({
    queryKey: ['analytics', 'heatmap', kind],
    queryFn: () => get(`/analytics/heatmap/${kind}`),
  })
}

export const METRIC_META = {
  'tasks.completed': { label: 'Tasks done', color: '#4f8cff', kind: 'count' },
  'habits.completions': { label: 'Habit check-ins', color: '#37c26b', kind: 'count' },
  'notes.created': { label: 'Notes written', color: '#a978ff', kind: 'count' },
  'finance.expense': { label: 'Spending', color: '#ef6b6b', kind: 'money' },
  'finance.income': { label: 'Income', color: '#37c26b', kind: 'money' },
  'activity.total': { label: 'Total activity', color: '#8b909a', kind: 'count' },
}

export function fmtMetric(value, kind) {
  if (kind === 'money') {
    try {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0)
    } catch {
      return `${Math.round(value || 0)}`
    }
  }
  return `${value || 0}`
}
