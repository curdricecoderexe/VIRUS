import { get, api } from '../../services/api'

export const dashboardApi = {
  get: (widgets) =>
    get('/dashboard', widgets?.length ? { widgets: widgets.join(',') } : undefined),
  saveLayout: async (layout) => {
    const res = await api.put('/dashboard/layout', { layout })
    return res.data?.data?.layout
  },
}
