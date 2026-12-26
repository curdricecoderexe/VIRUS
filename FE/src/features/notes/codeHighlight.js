/**
 * Tiny dependency-free syntax highlighter for fenced code blocks in notes —
 * Notion-style: pick a language on the fence (```java, ```py, ...) and get
 * colored keywords/strings/comments/numbers. Kept in the same "no external
 * library" spirit as Markdown.jsx's own renderer. Covers JavaScript,
 * TypeScript, Python, Java, C, C++ and SQL — anything else still renders as
 * a plain (escaped, unhighlighted) code block rather than guessing wrong.
 * The language dropdown in NoteDetail.jsx only offers exactly these, so the
 * UI never promises coloring it can't deliver.
 */

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const LANGS = {
  java: {
    label: 'Java',
    comment: '//[^\\n]*|/\\*[\\s\\S]*?\\*/',
    keywords: [
      'abstract', 'assert', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default',
      'do', 'else', 'enum', 'extends', 'final', 'finally', 'for', 'goto', 'if', 'implements',
      'import', 'instanceof', 'interface', 'new', 'package', 'private', 'protected', 'public',
      'return', 'static', 'strictfp', 'super', 'switch', 'synchronized', 'this', 'throw',
      'throws', 'transient', 'try', 'var', 'void', 'volatile', 'while', 'record', 'yield',
      'sealed', 'permits', 'true', 'false', 'null',
    ],
    types: [
      'boolean', 'byte', 'char', 'double', 'float', 'int', 'long', 'short', 'String', 'Integer',
      'Long', 'Double', 'Float', 'Boolean', 'Character', 'Object', 'List', 'Map', 'Set',
      'ArrayList', 'HashMap', 'Optional',
    ],
  },
  c: {
    label: 'C',
    comment: '//[^\\n]*|/\\*[\\s\\S]*?\\*/',
    keywords: [
      'auto', 'break', 'case', 'const', 'continue', 'default', 'do', 'else', 'enum', 'extern',
      'for', 'goto', 'if', 'register', 'return', 'sizeof', 'static', 'struct', 'switch',
      'typedef', 'union', 'volatile', 'while', 'include', 'define', 'ifdef', 'ifndef', 'endif',
      'pragma', 'NULL',
    ],
    types: [
      'int', 'char', 'float', 'double', 'void', 'long', 'short', 'unsigned', 'signed', 'size_t',
      'bool', 'FILE',
    ],
  },
  cpp: {
    label: 'C++',
    comment: '//[^\\n]*|/\\*[\\s\\S]*?\\*/',
    keywords: [
      'auto', 'break', 'case', 'catch', 'class', 'const', 'constexpr', 'continue', 'default',
      'delete', 'do', 'else', 'enum', 'explicit', 'export', 'extern', 'for', 'friend', 'goto',
      'if', 'inline', 'mutable', 'namespace', 'new', 'noexcept', 'operator', 'override',
      'private', 'protected', 'public', 'register', 'return', 'sizeof', 'static', 'struct',
      'switch', 'template', 'this', 'throw', 'try', 'typedef', 'typename', 'union', 'using',
      'virtual', 'volatile', 'while', 'include', 'define', 'ifdef', 'ifndef', 'endif', 'pragma',
      'nullptr', 'true', 'false',
    ],
    types: [
      'int', 'char', 'float', 'double', 'void', 'long', 'short', 'unsigned', 'signed', 'bool',
      'size_t', 'string', 'vector', 'map', 'set', 'pair', 'auto',
    ],
  },
  javascript: {
    label: 'JavaScript',
    comment: '//[^\\n]*|/\\*[\\s\\S]*?\\*/',
    stringExtra: '`(?:[^`\\\\]|\\\\.)*`',
    keywords: [
      'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger',
      'default', 'delete', 'do', 'else', 'export', 'extends', 'finally', 'for', 'from',
      'function', 'if', 'import', 'in', 'instanceof', 'let', 'new', 'of', 'return', 'static',
      'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while', 'yield',
      'true', 'false', 'null', 'undefined',
    ],
    types: ['Array', 'Object', 'String', 'Number', 'Boolean', 'Promise', 'Map', 'Set', 'Symbol'],
  },
  typescript: {
    label: 'TypeScript',
    comment: '//[^\\n]*|/\\*[\\s\\S]*?\\*/',
    stringExtra: '`(?:[^`\\\\]|\\\\.)*`',
    keywords: [
      'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger',
      'declare', 'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'finally',
      'for', 'from', 'function', 'if', 'implements', 'import', 'in', 'instanceof', 'interface',
      'let', 'namespace', 'new', 'of', 'private', 'protected', 'public', 'readonly', 'return',
      'static', 'super', 'switch', 'this', 'throw', 'try', 'type', 'typeof', 'var', 'void',
      'while', 'yield', 'true', 'false', 'null', 'undefined',
    ],
    types: [
      'Array', 'Object', 'String', 'Number', 'Boolean', 'Promise', 'Map', 'Set', 'Symbol', 'any',
      'unknown', 'never', 'string', 'number', 'boolean',
    ],
  },
  python: {
    label: 'Python',
    comment: '#[^\\n]*',
    keywords: [
      'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class',
      'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
      'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
      'try', 'while', 'with', 'yield', 'self',
    ],
    types: ['int', 'str', 'float', 'bool', 'list', 'dict', 'set', 'tuple', 'bytes'],
  },
  sql: {
    label: 'SQL',
    comment: '--[^\\n]*|/\\*[\\s\\S]*?\\*/',
    caseInsensitive: true,
    keywords: [
      'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'JOIN',
      'INNER', 'LEFT', 'RIGHT', 'OUTER', 'ON', 'GROUP', 'BY', 'ORDER', 'HAVING', 'LIMIT',
      'OFFSET', 'AS', 'AND', 'OR', 'NOT', 'NULL', 'IS', 'IN', 'LIKE', 'BETWEEN', 'CREATE',
      'TABLE', 'ALTER', 'DROP', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'DEFAULT', 'UNIQUE',
      'INDEX', 'VIEW', 'DISTINCT', 'UNION', 'ALL', 'EXISTS', 'CASE', 'WHEN', 'THEN', 'END',
      'ASC', 'DESC',
    ],
    types: [
      'INT', 'VARCHAR', 'CHAR', 'TEXT', 'DATE', 'DATETIME', 'TIMESTAMP', 'BOOLEAN', 'FLOAT',
      'DOUBLE', 'DECIMAL', 'BIGINT',
    ],
  },
}

const ALIASES = {
  java: 'java',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  hpp: 'cpp',
  'c++': 'cpp',
  js: 'javascript',
  javascript: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  tsx: 'typescript',
  py: 'python',
  python: 'python',
  python3: 'python',
  sql: 'sql',
  mysql: 'sql',
  postgres: 'sql',
  postgresql: 'sql',
}

/** Curated list for the "insert code block" dropdown — every entry here has a real highlighter above. */
export const LANGUAGE_OPTIONS = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'sql', label: 'SQL' },
]

/** Canonical language key (one of LANGS' keys), or null if unrecognized/blank. */
export function normalizeLang(lang) {
  return ALIASES[String(lang || '').trim().toLowerCase()] || null
}

export function langLabel(lang) {
  const key = normalizeLang(lang)
  return key ? LANGS[key].label : ''
}

function buildRegex(cfg) {
  const stringPattern =
    `"(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'` + (cfg.stringExtra ? `|${cfg.stringExtra}` : '')
  const parts = [
    `(?<comment>${cfg.comment})`,
    `(?<string>${stringPattern})`,
    `(?<number>\\b\\d+(?:\\.\\d+)?\\b)`,
  ]
  if (cfg.types?.length) parts.push(`(?<type>\\b(?:${cfg.types.join('|')})\\b)`)
  if (cfg.keywords?.length) parts.push(`(?<keyword>\\b(?:${cfg.keywords.join('|')})\\b)`)
  parts.push(`(?<func>[A-Za-z_]\\w*(?=\\s*\\())`)
  parts.push(`(?<ident>[A-Za-z_]\\w*)`)
  return new RegExp(parts.join('|'), cfg.caseInsensitive ? 'gi' : 'g')
}

/** HTML for a highlighted code block — always pre-escaped, safe for dangerouslySetInnerHTML. */
export function highlightCode(code, lang) {
  const key = normalizeLang(lang)
  if (!key) return esc(code)

  const cfg = LANGS[key]
  const re = buildRegex(cfg)
  let out = ''
  let last = 0
  let m
  while ((m = re.exec(code))) {
    if (m.index > last) out += esc(code.slice(last, m.index))
    const [type] = Object.entries(m.groups).find(([, v]) => v !== undefined)
    out += `<span class="tok-${type}">${esc(m[0])}</span>`
    last = re.lastIndex
  }
  out += esc(code.slice(last))
  return out
}
