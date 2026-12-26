// Validated categorical slots (dataviz reference palette; checked with
// validate_palette.js: dark passes all checks, light needs labels/table view,
// which every chart here provides). Each area keeps one slot everywhere.
export const SERIES = {
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
}
export const AREA_SLOT = { study: 0, work: 1, habits: 2, goals: 3, notes: 4, body: 5, money: 6, explore: 7, library: 7 }
export const areaColor = (id, mode = 'dark') => SERIES[mode === 'light' ? 'light' : 'dark'][AREA_SLOT[id] ?? 0]

// Sequential blue, low → high, per mode (low end still clears 2:1 on the surface).
export const SEQ = {
  dark: ['#0f4a96', '#1b64be', '#338ced', '#6aabf1', '#9dc8f7'],
  light: ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'],
}
