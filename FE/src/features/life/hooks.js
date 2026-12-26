import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { api, get, patch, post, put } from '../../services/api'

export const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
export const ymd = (d = new Date()) => format(d, 'yyyy-MM-dd')

function invalidateLife(qc) {
  qc.invalidateQueries({ queryKey: ['life-today'] })
  qc.invalidateQueries({ queryKey: ['life-days'] })
  qc.invalidateQueries({ queryKey: ['life-overview'] })
  qc.invalidateQueries({ queryKey: ['life-brain'] })
}

export function useToday(date) {
  return useQuery({
    queryKey: ['life-today', date],
    queryFn: () => get('/life/today', { date, tz: TZ }),
    placeholderData: (prev) => prev,
  })
}

/** Save part of a day. The cache is patched first so taps feel instant. */
export function useUpdateDay(date) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => put(`/life/days/${date}?tz=${encodeURIComponent(TZ)}`, body),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: ['life-today', date] })
      const prev = qc.getQueryData(['life-today', date])
      if (prev) {
        const { addBreathMinutes, ...rest } = body
        const log = { ...prev.log, ...rest }
        if (addBreathMinutes) log.breathMinutes = (prev.log.breathMinutes || 0) + addBreathMinutes
        qc.setQueryData(['life-today', date], { ...prev, log })
      }
      return { prev }
    },
    onError: (_e, _b, ctx) => ctx?.prev && qc.setQueryData(['life-today', date], ctx.prev),
    onSuccess: (res) => {
      const cur = qc.getQueryData(['life-today', date])
      if (cur) {
        qc.setQueryData(['life-today', date], {
          ...cur,
          score: res.score,
          breakdown: res.breakdown,
          week: cur.week.map((w) => (w.date === date ? { ...w, score: res.score } : w)),
        })
      }
    },
    onSettled: () => invalidateLife(qc),
  })
}

export function useHabitToggle(date) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, done }) =>
      done ? post(`/habits/${id}/check`, { date }) : api.delete(`/habits/${id}/check`, { params: { date } }),
    onMutate: async ({ id, done }) => {
      const prev = qc.getQueryData(['life-today', date])
      if (prev) {
        qc.setQueryData(['life-today', date], {
          ...prev,
          habits: prev.habits.map((h) => (h.id === id ? { ...h, doneToday: done } : h)),
        })
      }
      return { prev }
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(['life-today', date], ctx.prev),
    onSettled: () => {
      invalidateLife(qc)
      qc.invalidateQueries({ queryKey: ['habits'] })
      qc.invalidateQueries({ queryKey: ['life-brain'] })
      qc.invalidateQueries({ queryKey: ['habit-stats'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useLifeDays(from, to) {
  return useQuery({
    queryKey: ['life-days', from, to],
    queryFn: () => get('/life/days', { from, to, tz: TZ }),
    enabled: !!from && !!to,
    placeholderData: (prev) => prev,
  })
}

export function useOverview(year) {
  return useQuery({
    queryKey: ['life-overview', year],
    queryFn: () => get('/life/overview', { year, tz: TZ }),
  })
}

export function useLifeProfile() {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['life-profile'],
    queryFn: () => get('/life/profile'),
    select: (d) => d && {
      ...d,
      profile: d.profile && {
        ...d.profile,
        goals: (d.profile.goals || []).map((g) => ({ ...g, id: g.id || g._id })),
      },
    },
  })
  const done = (res) => {
    if (res?.profile) qc.setQueryData(['life-profile'], (old) => ({ ...(old || {}), profile: res.profile }))
    invalidateLife(qc)
  }
  const update = useMutation({ mutationFn: (body) => patch('/life/profile', body), onSuccess: done })
  const addWheel = useMutation({
    mutationFn: (body) => post(`/life/wheel?tz=${encodeURIComponent(TZ)}`, body),
    onSuccess: done,
  })
  return {
    profile: query.data?.profile,
    areas: query.data?.areas || [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    update: update.mutateAsync,
    addWheel: addWheel.mutateAsync,
    saving: update.isPending || addWheel.isPending,
  }
}

/** Everything at once: areas → branches → leaves, plus today's recap. */
export function useBrain() {
  return useQuery({
    queryKey: ['life-brain', TZ],
    queryFn: () => get(`/life/brain?tz=${encodeURIComponent(TZ)}`),
    staleTime: 20_000,
  })
}

export function useRecap() {
  return useQuery({
    queryKey: ['life-recap', TZ],
    queryFn: () => get(`/life/recap?tz=${encodeURIComponent(TZ)}`),
    staleTime: 60_000,
  })
}

export function useBrainAnalytics(days) {
  return useQuery({
    queryKey: ['life-brain-analytics', days, TZ],
    queryFn: () => get(`/life/brain/analytics?days=${days}&tz=${encodeURIComponent(TZ)}`),
    placeholderData: (prev) => prev,
    staleTime: 60_000,
  })
}

export function useGalaxy() {
  return useQuery({ queryKey: ['life-galaxy'], queryFn: () => get('/life/galaxy') })
}

export function useTodayAgenda(date) {
  return useQuery({
    enabled: date === ymd(),
    queryKey: ['life-agenda', date],
    queryFn: async () => {
      const start = new Date(`${date}T00:00:00`)
      const end = new Date(`${date}T23:59:59.999`)
      const [tasks, cal] = await Promise.all([
        get('/tasks', { limit: 50, due: 'today', sort: 'dueDate', order: 'asc' }).catch(() => null),
        get('/calendar/events', { from: start.toISOString(), to: end.toISOString() }).catch(() => null),
      ])
      return { tasks: tasks?.tasks || tasks?.items || [], events: cal?.events || cal?.items || [] }
    },
  })
}

export function useCompleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, done }) => patch(`/tasks/${id}`, { status: done ? 'DONE' : 'TODO' }),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['life-agenda'] })
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}
