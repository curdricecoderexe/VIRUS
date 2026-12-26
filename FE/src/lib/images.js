/**
 * Free-to-use photography (Unsplash License — free for commercial and
 * personal use, no attribution required), served through picsum.photos by
 * Unsplash photo id. Each page gets one photo that matches its subject.
 */
export const PHOTO = {
  dashboard: 1015, // fjord from above
  portfolio: 1005, // looking out to sea
  projects: 1048, // towers from below
  project: 1050, // coastline
  tasks: 20, // desk flat lay
  consistency: 566, // green hills
  study: 24, // open book
  notes: 486, // typewriter
  files: 36, // neatly arranged objects
  calendar: 357, // pocket watch
  reminders: 175, // clock face
  finance: 1067, // city at golden hour
  calls: 815, // hands making a heart
  bookmarks: 442, // map in hand
  prompts: 903, // milky way
  agents: 1033, // futuristic station
  analytics: 1031, // glass skyscraper
  integrations: 554, // bridge cables
  linkedin: 1029, // city park
  vault: 1041, // deep blue wave
  activity: 683, // star trails
  settings: 830, // layered blue mountains
  login: 1022, // aurora over the pines
  notfound: 1049, // lone rock on still water
  brain: 54, // clouds over a green hill
  explore: 1036, // snowy peaks
  library: 1073, // books on a shelf
  connect: 1059, // people around a table
  meet: 1039, // waterfall
}

export function photo(key, w = 1600, h = 600) {
  const id = typeof key === 'number' ? key : PHOTO[key] ?? PHOTO.dashboard
  return `https://picsum.photos/id/${id}/${w}/${h}`
}

// Curated, visually checked picsum ids (Unsplash License: free, no attribution needed).
export const SCENIC = [10, 11, 13, 15, 16, 17, 18, 28, 29, 37, 46, 49, 54, 74, 76, 82, 106, 110, 116, 122, 124, 128, 136, 142, 152, 164, 167, 174, 184, 188, 190, 191, 193, 206]
export const WORKSPACE = [20, 42, 48, 60, 119, 160, 180, 201, 1048, 1050]

/** Pictures offered on the vision board, with a starting caption. */
export const VISION_GALLERY = [
  { id: 16, caption: 'Calm water' },
  { id: 29, caption: 'Climb higher' },
  { id: 49, caption: 'Travel somewhere white and blue' },
  { id: 17, caption: 'Walk my own path' },
  { id: 193, caption: 'Keep learning' },
  { id: 110, caption: 'Golden evenings' },
  { id: 164, caption: 'Slow mornings abroad' },
  { id: 42, caption: 'A home with a warm kitchen' },
  { id: 54, caption: 'Big sky days' },
  { id: 206, caption: 'Room to breathe' },
  { id: 48, caption: 'Build something of my own' },
  { id: 106, caption: 'Grow and bloom' },
]

function hashOf(seed) {
  let h = 2166136261
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

/** The same seed always gets the same photo from the pool. */
export function pickPhoto(seed, pool = SCENIC, w = 800, h = 400) {
  return photo(pool[hashOf(seed) % pool.length], w, h)
}

/** A different photo each day. */
export function dailyPhoto(pool = SCENIC, w = 800, h = 400, date = new Date()) {
  return pickPhoto(`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`, pool, w, h)
}

// Full-page backdrops for the liquid-glass pages (visually checked picsum ids).
const SCENES = [
  ['/today', 206], // sunrise over a field
  ['/life', 15], // waterfall in a green gorge
  ['/brain', 1022], // aurora over the pines
  ['/explore', 1036], // snowy peaks
  ['/library', 1073], // books
  ['/connect', 1059], // together
  ['/consistency', 28], // green forest stream
  ['/portfolio', 46], // desert hills
  ['/projects', 188], // rooftops
  ['/tasks', 167], // autumn leaves
  ['/study', 193], // old university lawn
  ['/calendar', 164], // canal houses
  ['/reminders', 174], // palms and a balloon
  ['/calls', 49], // white and blue village
  ['/notes', 152], // purple petunias
  ['/files', 124], // red boat on teal water
  ['/bookmarks', 110], // golden sunset over a field
  ['/prompts', 82], // cherry blossom
  ['/analytics', 29], // snowy peaks
  ['/galaxy', 122], // city lights at night
  ['/finance', 184], // golden dunes
  ['/agents', 683], // star trails
  ['/integrations', 16], // calm sea
  ['/vault', 1041], // vault
  ['/activity', 830], // layered blue mountains
  ['/settings', 136], // cliffs
  ['/', 191], // mountain road (dashboard; exact match only)
]

/** Backdrop photo for a route (every app page has one). */
export function sceneFor(pathname) {
  const hit = SCENES.find(([p]) => pathname === p || (p !== '/' && pathname.startsWith(`${p}/`)))
  return hit ? photo(hit[1], 1920, 1200) : null
}
