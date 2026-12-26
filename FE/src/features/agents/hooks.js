import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, patch } from '../../services/api'

const PERM_LABELS = {
  READ_PROJECTS: 'Projects & tasks',
  READ_HABITS: 'Habits',
  READ_CALENDAR: 'Calendar',
  READ_FINANCE: 'Finance (opt-in)',
  READ_NOTES: 'Notes',
  READ_PORTFOLIO: 'Portfolio',
  READ_GOALS: 'Goals',
  WRITE_TASKS: 'Create tasks',
  WRITE_NOTES: 'Create notes',
  WRITE_REMINDERS: 'Create reminders',
}
export const permLabel = (p) => PERM_LABELS[p] || p

export function useAgents() {
  return useQuery({
    queryKey: ['agents'],
    queryFn: () => get('/agents'),
    select: (d) => d?.agents ?? [],
  })
}

export function useAgent(key) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['agent', key],
    queryFn: () => get(`/agents/${key}`),
    select: (d) => d?.agent,
    enabled: !!key,
  })
  const bump = () => {
    qc.invalidateQueries({ queryKey: ['agent', key] })
    qc.invalidateQueries({ queryKey: ['agents'] })
  }
  const configure = useMutation({
    mutationFn: (data) => patch(`/agents/${key}`, data),
    onSuccess: bump,
  })
  const run = useMutation({
    mutationFn: (input) => api.post(`/agents/${key}/run`, { input }).then((r) => r.data?.data),
    onSuccess: () => {
      bump()
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
  return {
    agent: query.data,
    isLoading: query.isLoading,
    configure: configure.mutateAsync,
    configuring: configure.isPending,
    run: run.mutateAsync,
    running: run.isPending,
    lastRun: run.data,
  }
}
