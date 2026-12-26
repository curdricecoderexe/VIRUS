import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { portfolioApi } from './api'

/** Collection → the key the API returns its array under (crudController pluralises). */
const RESULT_KEY = {
  skills: 'skills',
  experience: 'experiences',
  education: 'educations',
  achievements: 'achievements',
}

export function useProfile() {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['portfolio', 'profile'],
    queryFn: portfolioApi.getProfile,
  })
  const save = useMutation({
    mutationFn: portfolioApi.updateProfile,
    onSuccess: (data) => qc.setQueryData(['portfolio', 'profile'], data),
  })
  return {
    profile: query.data?.profile,
    handle: query.data?.handle ?? null,
    isLoading: query.isLoading,
    save: save.mutateAsync,
    saving: save.isPending,
    error: save.error,
  }
}

export function useCollection(col) {
  const qc = useQueryClient()
  const key = ['portfolio', col]

  const query = useQuery({
    queryKey: key,
    queryFn: () => portfolioApi.list(col),
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: key })
  const create = useMutation({ mutationFn: (d) => portfolioApi.create(col, d), onSuccess: invalidate })
  const update = useMutation({
    mutationFn: ({ id, data }) => portfolioApi.update(col, id, data),
    onSuccess: invalidate,
  })
  const remove = useMutation({ mutationFn: (id) => portfolioApi.remove(col, id), onSuccess: invalidate })

  return {
    items: query.data?.[RESULT_KEY[col]] ?? [],
    isLoading: query.isLoading,
    create: create.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    busy: create.isPending || update.isPending || remove.isPending,
  }
}
