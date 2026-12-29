import { jsPDF } from 'jspdf'
import type { Project } from './model'
import { A4, COLS, ROWS, gridOrigin, paginate, type Page } from './pages'
import { loadFonts, loadImages, renderBack, renderFront, type Images } from './render'

const DPI = 300

/** Marcas de corte só nas margens, para não riscar as cartas. */
function cutMarks(pdf: jsPDF, page: Page, bleed: number) {
  const g = gridOrigin(page.size, bleed)
  const { w, h } = page.slots[0]
  const xs = new Set<number>()
  const ys = new Set<number>()
  for (let c = 0; c < COLS; c++) { const x = g.x + c * g.pitchX + g.b; xs.add(x).add(x + w) }
  for (let r = 0; r < ROWS; r++) { const y = g.y + r * g.pitchY + g.b; ys.add(y).add(y + h) }
  pdf.setDrawColor(0).setLineWidth(0.1)
  const right = g.x + COLS * g.pitchX
  const bottom = g.y + ROWS * g.pitchY
  for (const x of xs) { pdf.line(x, Math.max(0, g.y - 6), x, g.y); pdf.line(x, bottom, x, Math.min(A4.h, bottom + 6)) }
  for (const y of ys) { pdf.line(Math.max(0, g.x - 6), y, g.x, y); pdf.line(right, y, Math.min(A4.w, right + 6), y) }
}

export async function buildPdf(project: Project, images: Images, onProgress: (done: number, total: number) => void = () => {}) {
  await Promise.all([loadFonts(), loadImages(project.assets, images)])
  const pages = paginate(project.cards, project.templates, project.print)
  if (!pages.length) throw new Error('Não há cartas com quantidade maior que zero.')
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const canvas = document.createElement('canvas')
  const drawn = new Map<string, string>() // cartas repetidas são embutidas uma vez só

  for (const [i, page] of pages.entries()) {
    if (i) pdf.addPage()
    const bleed = gridOrigin(page.size, project.print.bleed).b
    for (const slot of page.slots) {
      const alias = page.side === 'front' ? `f-${slot.card.id}` : `b-${slot.template.id}`
      let data = drawn.get(alias)
      if (!data) {
        if (page.side === 'front') renderFront(canvas, slot.template, slot.card, project.assets, images, DPI / 25.4, bleed)
        else renderBack(canvas, slot.template, images, DPI / 25.4, bleed)
        data = canvas.toDataURL('image/jpeg', 0.94)
        drawn.set(alias, data)
      }
      pdf.addImage(data, 'JPEG', slot.x - bleed, slot.y - bleed, slot.w + 2 * bleed, slot.h + 2 * bleed, alias)
    }
    if (project.print.cutMarks && page.side === 'front') cutMarks(pdf, page, project.print.bleed)
    onProgress(i + 1, pages.length)
    await new Promise((r) => setTimeout(r))
  }
  return pdf
}
