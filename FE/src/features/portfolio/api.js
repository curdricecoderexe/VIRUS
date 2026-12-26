import { get, getList, post, patch, put, del } from '../../services/api'

const base = '/portfolio'

export const portfolioApi = {
  getProfile: () => get(`${base}/profile`),
  updateProfile: (data) => put(`${base}/profile`, data),

  // collections: skills | experience | education | achievements
  list: (col) => getList(`${base}/${col}`, { limit: 100 }),
  create: (col, data) => post(`${base}/${col}`, data),
  update: (col, id, data) => patch(`${base}/${col}/${id}`, data),
  remove: (col, id) => del(`${base}/${col}/${id}`),

  getPublic: (handle) => get(`${base}/public/${handle}`),
}
