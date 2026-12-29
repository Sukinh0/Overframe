import { SIZES, type Card, type PrintSettings, type SizeId, type Template } from './model'

export const A4 = { w: 210, h: 297 }
export const COLS = 3
export const ROWS = 3

export interface Slot { card: Card; template: Template; x: number; y: number; w: number; h: number }
export interface Page { side: 'front' | 'back'; size: SizeId; slots: Slot[] }

/** Maior sangria que ainda deixa 3×3 cartas dentro do A4 com 5 mm de margem. */
export const maxBleed = (size: SizeId) =>
  Math.floor(Math.min((A4.w - 10 - COLS * SIZES[size].w) / (2 * COLS), (A4.h - 10 - ROWS * SIZES[size].h) / (2 * ROWS)) * 10) / 10

export const bleedFor = (size: SizeId, bleed: number) => Math.max(0, Math.min(bleed, maxBleed(size)))

export function gridOrigin(size: SizeId, bleed: number) {
  const { w, h } = SIZES[size]
  const b = bleedFor(size, bleed)
  return { b, pitchX: w + 2 * b, pitchY: h + 2 * b, x: (A4.w - COLS * (w + 2 * b)) / 2, y: (A4.h - ROWS * (h + 2 * b)) / 2 }
}

/**
 * Monta as folhas. Cada tamanho tem suas próprias folhas. Com verso, a folha de trás
 * vem logo depois da frente, com as colunas espelhadas (virar na borda longa).
 */
export function paginate(cards: Card[], templates: Template[], print: PrintSettings): Page[] {
  const pages: Page[] = []
  for (const size of Object.keys(SIZES) as SizeId[]) {
    const all = cards.flatMap((card) => {
      const template = templates.find((t) => t.id === card.templateId)
      return template && template.size === size ? Array.from({ length: Math.max(0, Math.floor(card.qty)) }, () => ({ card, template })) : []
    })
    const g = gridOrigin(size, print.bleed)
    const { w, h } = SIZES[size]
    for (let start = 0; start < all.length; start += COLS * ROWS) {
      const chunk = all.slice(start, start + COLS * ROWS)
      const place = (mirror: boolean): Slot[] => chunk.map((c, i) => {
        const col = mirror ? COLS - 1 - (i % COLS) : i % COLS
        return {
          ...c, w, h,
          x: g.x + col * g.pitchX + g.b + (mirror ? print.backOffsetX : 0),
          y: g.y + Math.floor(i / COLS) * g.pitchY + g.b + (mirror ? print.backOffsetY : 0),
        }
      })
      pages.push({ side: 'front', size, slots: place(false) })
      if (print.backs) pages.push({ side: 'back', size, slots: place(true) })
    }
  }
  return pages
}
