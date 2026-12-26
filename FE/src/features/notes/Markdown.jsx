import { useMemo } from 'react'
import { highlightCode, langLabel } from './codeHighlight'

/**
 * Small dependency-free markdown renderer for the notes module.
 * Supports: headings, bold/italic, inline + fenced code, links, blockquotes,
 * unordered / ordered lists, horizontal rules, and `[[wiki links]]`.
 * Input is HTML-escaped before any markdown is applied.
 */

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const BT = String.fromCharCode(96) // backtick
const NUL = String.fromCharCode(0)

/**
 * navigator.clipboard.writeText() can hang indefinitely rather than reject
 * in some embedded/automated browser contexts (a permission prompt that
 * never resolves) — race it against a short timeout so the UI never gets
 * stuck, then fall back to the legacy execCommand path either way.
 */
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise((_, reject) => setTimeout(() => reject(new Error('clipboard timeout')), 400)),
      ])
      return true
    }
  } catch {
    // fall through to the legacy path below
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  let ok
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(ta)
  return ok
}

function inline(text, titleToId) {
  let s = esc(text)

  // inline code — pull out first so other rules can't touch it
  const codes = []
  s = s.replace(new RegExp(BT + '([^' + BT + ']+)' + BT, 'g'), (_, c) => {
    codes.push(c)
    return NUL + (codes.length - 1) + NUL
  })

  // [[wiki links]] and [[wiki link|alias]]
  s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, title, alias) => {
    const t = title.trim()
    const id = titleToId?.get(t.toLowerCase())
    const label = esc(alias ? alias.trim() : t)
    return id
      ? '<a class="wikilink" data-note-id="' + id + '">' + label + '</a>'
      : '<span class="wikilink-missing" data-note-title="' + esc(t) + '">' + label + '</span>'
  })

  // [text](https://url)
  s = s.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noreferrer">$1</a>',
  )
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')

  // restore code spans
  s = s.replace(new RegExp(NUL + '(\\d+)' + NUL, 'g'), (_, i) => '<code>' + esc(codes[+i]) + '</code>')
  return s
}

const SPECIAL = /^(#{1,4}\s|```|\s*>|\s*[-*]\s|\s*\d+\.\s|\s*(-{3,}|\*{3,})\s*$)/

function toHtml(md, titleToId) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n')
  const out = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]

    const fence = line.match(/^```\s*([\w+-]*)/)
    if (fence) {
      const lang = fence[1]
      const buf = []
      i += 1
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++])
      i += 1
      const code = buf.join('\n')
      const label = langLabel(lang)
      out.push(
        '<div class="code-block">' +
          '<div class="code-block-header">' +
          '<span class="code-block-lang">' + (label ? esc(label) : 'Plain text') + '</span>' +
          '<button type="button" class="code-block-copy" data-copy-code>Copy</button>' +
          '</div>' +
          '<pre><code>' +
          highlightCode(code, lang) +
          '</code></pre>' +
          '</div>',
      )
      continue
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push('<hr/>')
      i += 1
      continue
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      const lvl = h[1].length
      out.push('<h' + lvl + '>' + inline(h[2], titleToId) + '</h' + lvl + '>')
      i += 1
      continue
    }
    if (/^\s*>\s?/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''))
      out.push('<blockquote>' + inline(buf.join(' '), titleToId) + '</blockquote>')
      continue
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]))
        buf.push('<li>' + inline(lines[i++].replace(/^\s*[-*]\s+/, ''), titleToId) + '</li>')
      out.push('<ul>' + buf.join('') + '</ul>')
      continue
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i]))
        buf.push('<li>' + inline(lines[i++].replace(/^\s*\d+\.\s+/, ''), titleToId) + '</li>')
      out.push('<ol>' + buf.join('') + '</ol>')
      continue
    }
    if (line.trim() === '') {
      i += 1
      continue
    }
    const buf = [line]
    i += 1
    while (i < lines.length && lines[i].trim() !== '' && !SPECIAL.test(lines[i])) buf.push(lines[i++])
    out.push('<p>' + inline(buf.join(' '), titleToId) + '</p>')
  }
  return out.join('\n')
}

export function Markdown({ body, titleToId, onWikiLink }) {
  const html = useMemo(() => toHtml(body, titleToId), [body, titleToId])

  const onClick = async (e) => {
    const copyBtn = e.target.closest('[data-copy-code]')
    if (copyBtn) {
      const code = copyBtn.closest('.code-block')?.querySelector('code')?.textContent ?? ''
      const ok = await copyToClipboard(code)
      copyBtn.textContent = ok ? 'Copied' : 'Copy failed'
      setTimeout(() => {
        copyBtn.textContent = 'Copy'
      }, 1200)
      return
    }
    const el = e.target.closest('[data-note-id], [data-note-title]')
    if (!el) return
    e.preventDefault()
    if (el.dataset.noteId) onWikiLink?.({ id: el.dataset.noteId })
    else if (el.dataset.noteTitle) onWikiLink?.({ title: el.dataset.noteTitle })
  }

  return <div className="prose-note" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
}
