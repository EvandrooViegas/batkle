#!/usr/bin/env node
// PostToolUse hook (Edit | Write | MultiEdit): checks what an edit just put into a UI file against Batkle's design
// rules (.claude/skills/batkle-design/SKILL.md) and hands Claude review notes with line numbers. Only the new text is
// checked, so older code in the file doesn't repeat on every edit. It never blocks and never fails the edit.
//
// Try it by hand:
//   echo '{"tool_name":"Edit","tool_input":{"file_path":"components/app/X.jsx","new_string":"<div className=\"bg-gray-100\">"}}' | node .claude/hooks/design-check.cjs

const fs = require('fs')
const os = require('os')
const path = require('path')

const SKILL = '.claude/skills/batkle-design/SKILL.md'

// UI code: components (but not the stock shadcn kit in components/ui) and app/ (but not API routes).
const IN_SCOPE = /^(?:components\/(?!ui\/)|app\/(?!api\/))[^]*\.(?:jsx|tsx|js|ts|css)$/
const SKIP = /\.(?:test|spec)\.[jt]sx?$/

// Hex colours aren't checked: the app has its own status colours (error, warning, success) and platform mocks
// (Instagram, Facebook) that legitimately use them. Stock Tailwind colours and shadcn tokens are the real drift.
const STOCK = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'

/** Each rule looks at one class string (any quoted literal) or one line, and returns a short note or nothing. */
const CLASS_RULES = [
  {
    test: s => s.match(new RegExp(`\\b(?:bg|text|border|ring|from|via|to|fill|stroke|outline|divide|decoration|placeholder|accent|caret|shadow)-(?:${STOCK})-\\d{2,3}\\b`)),
    note: m => `stock Tailwind colour \`${m[0]}\`: use a bk-* token (skill §1).`,
  },
  {
    test: s => s.match(/(?<![\w-])(?:bg-background|text-foreground|bg-card|text-card-foreground|text-muted-foreground|bg-muted|bg-primary|text-primary(?:-foreground)?|bg-secondary|bg-accent|border-input|border-border|ring-ring|bg-popover)(?![\w-])/),
    note: m => `shadcn token \`${m[0]}\` outside components/ui: use the bk-* tokens (skill §1).`,
  },
  {
    // A scrim over a photo (black or ink fading to transparent) is the one allowed gradient.
    test: s => /\bbg-gradient-to-[trbl]{1,2}\b/.test(s) && !/\b(?:from|to|via)-(?:black|bk-ink)\b/.test(s) && s.match(/\bbg-gradient-to-[trbl]{1,2}\b/),
    note: () => 'decorative gradient: rejected as AI-made. Only a black-to-transparent scrim over a photo is allowed (skill §8).',
  },
  {
    test: s => /\bbackdrop-blur/.test(s) && /\b(?:bg|border)-white\/\d/.test(s) && !/\b(?:sticky|fixed)\b/.test(s) && s.match(/\bbackdrop-blur\S*/),
    note: () => 'glassy translucent card (white/alpha + backdrop blur): rejected as AI-made. Use a raised card or a hairline box (skill §2, §8).',
  },
  {
    test: s => /\brounded-full\b/.test(s) && s.match(/\bblur-(?:2xl|3xl|\[\d{2,}px\])/),
    note: m => `soft blurred circle (\`${m[0]}\`): glow blobs and "suns" behind content were rejected (skill §8).`,
  },
  {
    test: (s) => {
      for (const m of s.matchAll(/(?<![\w:-])shadow-\[([^\]]+)\]/g)) {
        const v = m[1].toLowerCase()
        if (v.startsWith('0_0_0_') || v.startsWith('inset')) continue // a ring or an inner edge, not a glow
        const black = /rgba?\(0[,_ ]+0[,_ ]+0|#000\b|#000000|rgb\(20[,_ ]+19[,_ ]+26|var\(--/.test(v)
        if (!black && /rgba?\(|#[0-9a-f]{3,8}/.test(v)) return m
      }
      return null
    },
    note: m => `coloured shadow \`${m[0].slice(0, 60)}\`: only shadow-bk-card / shadow-bk-pop; no glows (skill §1, §8).`,
  },
  {
    test: s => s.match(/(?<![\w-])font-(?:serif|\['[^']+'\])/),
    note: m => `\`${m[0]}\`: use font-bk-display or font-bk-body (skill §1).`,
  },
  {
    test: s => !/\bdark:/.test(s) && s.match(/(?<![\w:/-])(?:bg-white|text-black|bg-black)(?![\w/-])/),
    note: m => `\`${m[0]}\` doesn't follow dark mode: if it should, use bg-bk-surface / text-bk-fg (fine on a photo or a platform mock) (skill §1).`,
  },
]

// Raised cards are the app's default; hairline boxes are for comparisons (pricing, tables).
const APP_CARD_RULE = {
  // Floating layers (menus, popovers: shadow-bk-pop) and controls (fixed heights) keep their edge.
  test: s => /(?:^|\s)border(?:\s|$)/.test(s) && /\bborder-bk-line\b/.test(s) && /\brounded-(?:xl|2xl|3xl)\b/.test(s) && /\bbg-bk-surface\b/.test(s) && !/\b(?:h-(?:8|9|10|11|12)|px-3\.5|shadow-bk-pop)\b/.test(s) && s.match(/\bborder-bk-line\b/),
  note: () => 'hairline-bordered card in the app: app cards are raised (panelClass, no border). Keep the hairline only for a comparison or table (skill §2).',
}

const ICON_TILE_RULE = {
  // A filled square holding an icon (hover-only fills, like icon buttons, don't count).
  test: s => /\bsize-(?:9|10|11|12|14)\b/.test(s) && /\bitems-center\b/.test(s) && /\bjustify-center\b/.test(s) && /\brounded-(?:lg|xl|2xl)\b/.test(s) && /(?<![:\w-])bg-(?!transparent\b)/.test(s) && s.match(/\bsize-\d+\b/),
  note: () => 'icon tile inside a mapped list: if this is a feature grid (icon + blurb per item), show the real product instead (skill §5, §8).',
}

const LINE_RULES = [
  {
    test: l => l.match(/<(Crown|Sparkles?|Rocket|WandSparkles|Wand2)\b/) || (/from ['"]lucide-react['"]/.test(l) && l.match(/\b(Crown|Sparkles?|Rocket|WandSparkles)\b/)),
    note: m => `\`${m[1] || m[0]}\` icon: crowns, sparkles and rockets read as AI-made (skill §8).`,
  },
  {
    test: l => l.match(/[\u{1F680}\u{2728}\u{1F525}\u{1F389}\u{1F4A1}\u{1F451}\u{1F31F}\u{2B50}\u{1F4AF}]/u),
    note: m => `emoji ${m[0]} in UI: use plain words (skill §7, §8).`,
  },
  {
    // Not comments, and not the editor's lock/unlock: only the sales sense ("unlock your…", "Pro unlocks…").
    test: l => !/^\s*(?:\/\/|\*|\/\*|\{\/\*)/.test(l) && l.match(/\b(unlock(?:s|ing)?\s+(?:your|the|more|new|full|all|every|premium|powerful)\b|\w+ unlocks\b|supercharg\w*|elevat(?:e|es|ing) your|seamless(?:ly)?|effortless(?:ly)?|game[- ]?chang\w*|revolutioni[sz]\w*|unleash\w*|empower\w*|cutting[- ]edge|next[- ]level|look no further|whether you(?:'|’)re)\b/i),
    note: m => `"${m[1]}" is AI phrasing: say it plainly (skill §7).`,
  },
]

/** Git Bash spells D:\x as /d/x; Node on Windows needs the drive letter back. */
function winPath(p) {
  return process.platform === 'win32' ? p.replace(/^\/([a-zA-Z])(?=\/|$)/, '$1:') : p
}

function newText(tool, input) {
  if (tool === 'Write') return String(input.content || '')
  if (tool === 'Edit') return String(input.new_string || '')
  if (tool === 'MultiEdit') return (input.edits || []).map(e => String(e.new_string || '')).join('\n')
  return ''
}

/** Where the new text starts in the saved file, so notes can point at real line numbers. */
function startLine(abs, text, tool) {
  if (tool === 'Write') return 1
  try {
    const saved = fs.readFileSync(abs, 'utf8')
    const at = saved.indexOf(text.split('\n')[0])
    return at < 0 ? null : saved.slice(0, at).split('\n').length
  } catch {
    return null
  }
}

function check(text, rel) {
  const lines = text.split('\n')
  const isApp = rel.startsWith('components/app/') || rel.startsWith('app/app/')
  const classRules = [...CLASS_RULES, ...(isApp ? [APP_CARD_RULE] : [])]
  const notes = []
  const seen = new Set()
  const add = (line, note) => {
    if (seen.has(note)) return
    seen.add(note)
    notes.push({ line, note })
  }
  const lineOf = index => text.slice(0, index).split('\n').length

  if (!rel.endsWith('.css')) {
    // Every quoted literal is a candidate class string ('…', "…", `…`, the last spanning lines).
    for (const m of text.matchAll(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g)) {
      const s = m[0].slice(1, -1)
      if (!/[a-z]-[a-z0-9[]/.test(s)) continue
      for (const rule of classRules) {
        const hit = rule.test(s)
        if (hit) add(lineOf(m.index), rule.note(hit))
      }
      if (/\.map\(/.test(text) && /Icon\b/.test(text)) {
        const hit = ICON_TILE_RULE.test(s)
        if (hit) add(lineOf(m.index), ICON_TILE_RULE.note(hit))
      }
    }
    lines.forEach((l, i) => {
      for (const rule of LINE_RULES) {
        const hit = rule.test(l)
        if (hit) add(i + 1, rule.note(hit))
      }
    })
  }
  return notes.sort((a, b) => a.line - b.line)
}

function main(payload) {
  const tool = payload.tool_name
  const input = payload.tool_input || {}
  const root = winPath(process.env.CLAUDE_PROJECT_DIR || payload.cwd || process.cwd())
  const abs = path.resolve(root, winPath(String(input.file_path || '')))
  const rel = path.relative(root, abs).split(path.sep).join('/')
  if (!IN_SCOPE.test(rel) || SKIP.test(rel)) return

  const text = newText(tool, input)
  const notes = text ? check(text, rel) : []

  // The first UI edit of a session also points at the skill, once.
  let first = false
  const marker = path.join(os.tmpdir(), `batkle-design-${String(payload.session_id || 'none').replace(/[^\w-]/g, '')}`)
  if (!fs.existsSync(marker)) {
    first = true
    try { fs.writeFileSync(marker, new Date().toISOString()) } catch {}
  }
  if (!notes.length && !first) return

  const base = startLine(abs, text, tool)
  const out = []
  if (first) out.push(`Batkle UI work: follow ${SKILL} (tokens, raised vs hairline surfaces, real product visuals, rejected looks). Read it now if you haven't this session.`)
  if (notes.length) {
    out.push(`Design check on ${rel} (advisory; fix each, or keep it and say why):`)
    for (const n of notes) out.push(`- ${base ? `line ${base + n.line - 1}` : `new text line ${n.line}`}: ${n.note}`)
  }
  const result = { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: out.join('\n') } }
  if (notes.length) result.systemMessage = `Design check: ${notes.length} note${notes.length > 1 ? 's' : ''} on ${rel}`
  process.stdout.write(JSON.stringify(result))
}

let raw = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', c => { raw += c })
process.stdin.on('end', () => {
  try { main(JSON.parse(raw || '{}')) } catch {}
  process.exit(0)
})
