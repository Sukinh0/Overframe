import type { TextStyle } from './model'

export type Token =
  | { type: 'word'; text: string; bold: boolean; space: boolean }
  | { type: 'icon'; name: string; space: boolean }

export interface Paragraph { bullet: boolean; tokens: Token[] }
export interface Placed { token: Token; x: number; w: number }
export interface Line { items: Placed[]; y: number }
export interface Layout { lines: Line[]; size: number; lineH: number; height: number; fits: boolean }

/** Mede a largura de um trecho no tamanho dado; devolve na mesma unidade da caixa. */
export type Measure = (text: string, size: number, bold: boolean) => number

/** Marcação: `{fogo}` insere ícone, `**texto**` negrito, linha começando com "- " vira tópico. */
export function parse(source: string, isIcon: (name: string) => boolean): Paragraph[] {
  return source.replace(/\r/g, '').split('\n').map((raw) => {
    const bullet = /^\s*[-•]\s+/.test(raw)
    const body = bullet ? raw.replace(/^\s*[-•]\s+/, '') : raw
    const tokens: Token[] = []
    let bold = false
    let space = false
    for (const part of body.split(/(\*\*|\{[^{}\n]+\}|\s+)/)) {
      if (!part) continue
      if (part === '**') { bold = !bold; continue }
      if (/^\s+$/.test(part)) { space = true; continue }
      const icon = /^\{(.+)\}$/.exec(part)
      if (icon && isIcon(icon[1])) tokens.push({ type: 'icon', name: icon[1], space })
      else tokens.push({ type: 'word', text: part, bold, space })
      space = false
    }
    return { bullet, tokens }
  })
}

/** Quebra as linhas para um tamanho fixo. `unit` = quantas unidades da caixa valem 1 pt. */
export function layoutAt(
  paragraphs: Paragraph[], size: number, width: number, height: number,
  style: Pick<TextStyle, 'align' | 'lineHeight'>, indent: number, unit: number, measure: Measure,
): Layout {
  const em = size * unit
  const lineH = em * style.lineHeight
  const space = measure(' ', size, false)
  const lines: Line[] = []
  let y = 0
  let fits = true

  for (const p of paragraphs) {
    const hang = p.bullet ? em * 0.9 : 0
    const startX = (first: boolean) => (p.bullet ? hang : first && style.align !== 'center' ? indent : 0)
    let items: Placed[] = []
    let x = startX(true)
    let first = true

    const flush = (last: boolean) => {
      const used = items.length ? items[items.length - 1].x + items[items.length - 1].w : x
      const free = width - used
      const gaps = items.filter((it, i) => i > 0 && it.token.space).length
      if (style.align === 'center') items.forEach((it) => (it.x += free / 2))
      if (style.align === 'right') items.forEach((it) => (it.x += free))
      if (style.align === 'justify' && !last && gaps > 0) {
        let shift = 0
        items.forEach((it, i) => { if (i > 0 && it.token.space) shift += free / gaps; it.x += shift })
      }
      if (first && p.bullet) items.unshift({ token: { type: 'word', text: '•', bold: true, space: false }, x: 0, w: hang })
      lines.push({ items, y })
      y += lineH
      items = []
      first = false
      x = startX(false)
    }

    // Trechos colados (sem espaço entre si) nunca se separam na quebra.
    const chunks: Token[][] = []
    for (const t of p.tokens) {
      if (!t.space && chunks.length) chunks[chunks.length - 1].push(t)
      else chunks.push([t])
    }
    for (const chunk of chunks) {
      const widths = chunk.map((t) => (t.type === 'icon' ? em : measure(t.text, size, t.bold)))
      const total = widths.reduce((a, b) => a + b, 0)
      const gap = items.length ? space : 0
      if (items.length && x + gap + total > width + 1e-6) flush(false)
      if (items.length) x += space
      if (x + total > width + 1e-6) fits = false
      chunk.forEach((token, i) => { items.push({ token, x, w: widths[i] }); x += widths[i] })
    }
    flush(true)
  }
  return { lines, size, lineH, height: y, fits: fits && y <= height + 1e-6 }
}

/** Com ajuste automático, reduz a fonte em passos de 0,25 pt até caber (respeitando o mínimo). */
export function layout(
  paragraphs: Paragraph[], width: number, height: number, style: TextStyle,
  indent: number, unit: number, measure: Measure, scale = 1,
): Layout {
  const max = style.size * scale
  const min = Math.min(style.minSize * scale, max)
  let result = layoutAt(paragraphs, max, width, height, style, indent, unit, measure)
  if (!style.autoFit) return result
  for (let s = max - 0.25; !result.fits && s >= min - 1e-6; s -= 0.25) {
    result = layoutAt(paragraphs, s, width, height, style, indent, unit, measure)
  }
  return result
}
