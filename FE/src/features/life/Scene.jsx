import { isDarkPhase } from './constants'

/**
 * A hand-drawn landscape that follows the clock: dawn garden, bright day,
 * dusk, and a starry night with an aurora. December–February swaps in a snowy
 * village with string lights. Everything is SVG + CSS animation.
 */

const SKY = {
  dawn: ['#fbd3c4', '#fde7d6', '#fff4e0'],
  day: ['#7fbcf5', '#b9dcfb', '#e8f4ff'],
  dusk: ['#2e2352', '#8f4a7c', '#f29d6b'],
  night: ['#050817', '#121a42', '#263068'],
}
const HILLS = {
  dawn: ['#c9a8b8', '#a6b79a', '#7f9f78'],
  day: ['#9cc0d8', '#8cbf86', '#5f9e62'],
  dusk: ['#5a3d6e', '#4b3a5e', '#2f2a46'],
  night: ['#1b2350', '#151c3f', '#0d1230'],
}
const SNOW = {
  dawn: ['#e9dfef', '#f4eef6', '#ffffff'],
  day: ['#dbe8f6', '#eef4fb', '#ffffff'],
  dusk: ['#8f86ad', '#b3a9c9', '#d9d1e8'],
  night: ['#4d5687', '#6b74a6', '#9aa2cf'],
}

// Deterministic "random" so the scene doesn't reshuffle on every render.
function rng(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
const r1 = rng(7)
const STARS = Array.from({ length: 70 }, () => ({
  x: r1() * 1200,
  y: r1() * 190,
  r: r1() * 1.4 + 0.4,
  d: (r1() * 4 + 2).toFixed(2),
  o: (r1() * 3).toFixed(2),
}))
const r2 = rng(42)
const FLAKES = Array.from({ length: 60 }, () => ({
  x: r2() * 1200,
  r: r2() * 2 + 0.8,
  d: (r2() * 8 + 7).toFixed(2),
  o: (-r2() * 15).toFixed(2),
}))
const r3 = rng(99)
const FLOWERS = Array.from({ length: 16 }, (_, i) => ({
  x: 40 + i * 72 + r3() * 30,
  y: 318 + r3() * 26,
  h: 18 + r3() * 18,
  c: ['#f7a1c4', '#ffb26b', '#ffd36b', '#c4a1ff', '#ff8f8f', '#8fd3ff'][i % 6],
  d: (r3() * 2 + 3).toFixed(2),
}))
const BULBS = Array.from({ length: 22 }, (_, i) => ({
  x: 20 + i * 55,
  c: ['#ffd36b', '#ff8f8f', '#8fd3ff', '#b8f5a0', '#f7a1c4'][i % 5],
  d: ((i % 5) * 0.4).toFixed(2),
}))

function Pine({ x, y, s = 1, fill, snow }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-3" y="0" width="6" height="12" fill="#5b4636" />
      <path d="M0 -62 L22 -18 L12 -18 L28 4 L-28 4 L-12 -18 L-22 -18 Z" fill={fill} />
      {snow && <path d="M0 -62 L10 -42 L4 -44 L0 -38 L-4 -44 L-10 -42 Z" fill="#fff" opacity="0.9" />}
    </g>
  )
}

function House({ x, y, s = 1, roof = '#c8574d', wall = '#f4e6d4', lit }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-22" y="-26" width="44" height="30" fill={wall} rx="2" />
      <path d="M-28 -24 L0 -48 L28 -24 Z" fill={roof} />
      <rect x="6" y="-44" width="6" height="12" fill="#8a6f5c" />
      <rect x="-14" y="-18" width="10" height="10" rx="1.5" fill={lit ? '#ffd98a' : '#9fc3dd'} />
      <rect x="4" y="-18" width="10" height="10" rx="1.5" fill={lit ? '#ffd98a' : '#9fc3dd'} />
      {lit && <circle cx="0" cy="-12" r="26" fill="#ffd98a" opacity="0.12" />}
    </g>
  )
}

export function Scene({ phase, season, className }) {
  const sky = SKY[phase]
  const winter = season === 'winter'
  const hills = winter ? SNOW[phase] : HILLS[phase]
  const dark = isDarkPhase(phase)
  const sunPos = { dawn: [250, 175], day: [880, 80], dusk: [600, 215], night: [920, 80] }[phase]

  return (
    <svg
      viewBox="0 0 1200 360"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label={`${winter ? 'Snowy' : 'Garden'} landscape at ${phase}`}
    >
      <defs>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="0.6" stopColor={sky[1]} />
          <stop offset="1" stopColor={sky[2]} />
        </linearGradient>
        <radialGradient id="sc-glow">
          <stop offset="0" stopColor={phase === 'night' ? '#fff6d8' : '#fff3c4'} stopOpacity="0.9" />
          <stop offset="1" stopColor={phase === 'night' ? '#fff6d8' : '#ffd27a'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sc-aurora" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5eead4" stopOpacity="0" />
          <stop offset="0.3" stopColor="#5eead4" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#a78bfa" stopOpacity="0.45" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sc-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dark ? '#2c3570' : '#a9d3f0'} />
          <stop offset="1" stopColor={dark ? '#141a3d' : '#d8ecfa'} />
        </linearGradient>
      </defs>

      <rect width="1200" height="360" fill="url(#sc-sky)" />

      {phase === 'night' && (
        <>
          <path
            d="M-50 120 C 200 40, 420 140, 640 70 S 1000 30, 1260 110 L1260 150 C 1000 80, 820 170, 600 120 S 200 90, -50 170 Z"
            fill="url(#sc-aurora)"
            style={{ animation: 'twinkle 9s ease-in-out infinite' }}
          />
          {STARS.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#fff"
              style={{ animation: `twinkle ${s.d}s ease-in-out ${s.o}s infinite` }}
            />
          ))}
        </>
      )}
      {phase === 'dusk' &&
        STARS.slice(0, 18).map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y * 0.6} r={s.r * 0.8} fill="#fff" opacity="0.6" style={{ animation: `twinkle ${s.d}s ease-in-out ${s.o}s infinite` }} />
        ))}

      <g data-depth="0.12">
      {/* sun / moon */}
      <circle cx={sunPos[0]} cy={sunPos[1]} r="120" fill="url(#sc-glow)" />
      {phase === 'night' ? (
        <g>
          <circle cx={sunPos[0]} cy={sunPos[1]} r="26" fill="#fff4d6" />
          <circle cx={sunPos[0] + 11} cy={sunPos[1] - 7} r="23" fill={sky[0]} />
        </g>
      ) : (
        <circle cx={sunPos[0]} cy={sunPos[1]} r={phase === 'dusk' ? 34 : 30} fill={phase === 'dusk' ? '#ffb27a' : '#ffe08a'} />
      )}

      {/* clouds */}
      {!dark &&
        [0, 1, 2].map((i) => (
          <g
            key={i}
            opacity={0.85}
            style={{ animation: `cloud ${70 + i * 25}s linear ${-i * 30}s infinite` }}
          >
            <g transform={`translate(${i * 300} ${40 + i * 28})`}>
              <ellipse cx="0" cy="0" rx="46" ry="14" fill="#fff" />
              <ellipse cx="-22" cy="-6" rx="22" ry="14" fill="#fff" />
              <ellipse cx="16" cy="-10" rx="26" ry="18" fill="#fff" />
            </g>
          </g>
        ))}

      </g>

      {/* string lights across the sky in winter */}
      {winter && (
        <g>
          <path d="M0 22 Q 300 70 600 26 T 1200 30" stroke={dark ? '#c9c3e6' : '#8a7f72'} strokeWidth="1.2" fill="none" opacity="0.7" />
          {BULBS.map((b, i) => {
            const t = b.x / 1200
            const y = 22 + Math.sin(t * Math.PI * 2) * 22 + 18
            return (
              <g key={i}>
                <circle cx={b.x} cy={y} r="9" fill={b.c} opacity="0.25" style={{ animation: `twinkle 2.4s ease-in-out ${b.d}s infinite` }} />
                <circle cx={b.x} cy={y} r="3.6" fill={b.c} />
              </g>
            )
          })}
        </g>
      )}

      <g data-depth="0.3">
      {/* mountains */}
      <path d="M0 230 L140 150 L260 210 L420 120 L560 215 L700 140 L860 220 L1000 130 L1200 225 L1200 360 L0 360 Z" fill={hills[0]} />
      {winter && (
        <path d="M420 120 L455 145 L440 142 L420 152 L400 141 L388 146 Z M1000 130 L1035 155 L1018 152 L1000 162 L982 150 L968 156 Z M700 140 L728 160 L712 158 L700 166 L686 158 L674 160 Z" fill="#fff" opacity="0.9" />
      )}
      <path d="M0 260 C 180 220, 330 250, 480 236 S 820 214, 980 240 S 1140 250, 1200 236 L1200 360 L0 360 Z" fill={hills[1]} />

      </g>

      <g data-depth="0.5">
      {/* lake */}
      {!winter && (
        <g>
          <rect x="300" y="250" width="600" height="34" rx="17" fill="url(#sc-lake)" />
          <g style={{ animation: 'ripple 6s linear infinite' }}>
            {Array.from({ length: 16 }, (_, i) => (
              <rect key={i} x={310 + i * 75} y={262 + (i % 3) * 6} width="28" height="2" rx="1" fill="#fff" opacity="0.5" />
            ))}
          </g>
          {phase !== 'night' && (
            <g transform="translate(560 262)" style={{ animation: 'bob 3s ease-in-out infinite' }}>
              <path d="M-16 0 L16 0 L10 7 L-10 7 Z" fill="#9b6b4b" />
              <path d="M0 -22 L0 0 L13 -3 Z" fill="#fff4e6" />
              <path d="M-2 -18 L-2 -2 L-11 -4 Z" fill="#f7a1c4" />
            </g>
          )}
        </g>
      )}

      </g>

      <g data-depth="0.85">
      {/* foreground */}
      <path d="M0 296 C 200 270, 420 300, 640 286 S 1000 270, 1200 292 L1200 360 L0 360 Z" fill={hills[2]} />

      <Pine x={70} y={292} s={1.1} fill={dark ? '#1f3a3a' : '#3f7a55'} snow={winter} />
      <Pine x={120} y={300} s={0.8} fill={dark ? '#1a3232' : '#4d8a60'} snow={winter} />
      <Pine x={1110} y={292} s={1.15} fill={dark ? '#1f3a3a' : '#3f7a55'} snow={winter} />
      <Pine x={1060} y={302} s={0.75} fill={dark ? '#1a3232' : '#4d8a60'} snow={winter} />

      {winter ? (
        <g>
          <House x={300} y={300} s={1} roof="#b8564d" lit={dark} />
          <House x={380} y={296} s={0.85} roof="#5a7fa8" lit={dark} />
          <House x={760} y={300} s={0.95} roof="#7a5aa8" lit={dark} />
          <House x={840} y={302} s={0.8} roof="#b8564d" lit={dark} />
          {/* the village tree */}
          <g transform="translate(590 306)">
            <Pine x={0} y={0} s={1.7} fill="#2f6b4f" snow />
            {[[-14, -40, '#ff8f8f'], [10, -58, '#ffd36b'], [-6, -78, '#8fd3ff'], [16, -26, '#f7a1c4'], [-20, -18, '#b8f5a0'], [4, -96, '#ffd36b']].map(([x, y, c], i) => (
              <circle key={i} cx={x} cy={y} r="3.2" fill={c} style={{ animation: `twinkle 1.8s ease-in-out ${i * 0.3}s infinite` }} />
            ))}
            <path d="M0 -118 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z" fill="#ffd36b" />
          </g>
          {FLAKES.map((f, i) => (
            <circle
              key={i}
              cx={f.x}
              cy={0}
              r={f.r}
              fill="#fff"
              opacity="0.85"
              style={{ animation: `snowfall ${f.d}s linear ${f.o}s infinite`, transformBox: 'view-box' }}
            />
          ))}
        </g>
      ) : (
        <g>
          <House x={960} y={262} s={0.9} lit={dark} />
          {phase === 'night' && (
            <g transform="translate(250 318)">
              <circle r="40" fill="#ffb25b" opacity="0.18" />
              <path d="M-26 0 L0 -32 L26 0 Z" fill="#c07a3f" />
              <path d="M-8 0 L0 -12 L8 0 Z" fill="#ffd98a" />
            </g>
          )}
          {phase !== 'night' &&
            FLOWERS.map((f, i) => (
              <g
                key={i}
                transform={`translate(${f.x} ${f.y})`}
                style={{ transformBox: 'fill-box', transformOrigin: 'bottom', animation: `sway ${f.d}s ease-in-out infinite` }}
              >
                <path d={`M0 0 Q 3 ${-f.h / 2} 0 ${-f.h}`} stroke="#4f8a55" strokeWidth="2" fill="none" />
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx="0" cy={-f.h - 5} rx="3.4" ry="5.5" fill={f.c} transform={`rotate(${a} 0 ${-f.h})`} />
                ))}
                <circle cx="0" cy={-f.h} r="2.6" fill="#ffe8a3" />
              </g>
            ))}
        </g>
      )}
      </g>
    </svg>
  )
}
