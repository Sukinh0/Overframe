import { slug, uid, type Card, type Template } from './model'

export interface ImportResult { cards: Card[]; warnings: string[] }

/** Campos preenchíveis de um modelo, na ordem das camadas. */
export const fieldsOf = (t: Template) =>
  [...new Set(t.layers.flatMap((l) => ((l.kind === 'text' || l.kind === 'art') && l.field ? [l.field] : [])))]

/** A primeira linha é o cabeçalho: `modelo`, `quantidade` e um nome de campo por coluna. */
export function rowsToCards(rows: unknown[][], templates: Template[], fallback: Template): ImportResult {
  const [head, ...body] = rows
  if (!head) return { cards: [], warnings: ['A planilha está vazia.'] }
  const header = head.map((h) => slug(String(h ?? '')))
  const warnings: string[] = []
  const unknown = new Set<string>()
  const cards: Card[] = []

  body.forEach((row, i) => {
    const cell = (c: number) => String(row[c] ?? '').trim()
    if (row.every((_, c) => !cell(c))) return
    const modelCol = header.indexOf('modelo')
    const wanted = modelCol >= 0 ? cell(modelCol) : ''
    let template = templates.find((t) => slug(t.name) === slug(wanted))
    if (!template) {
      template = fallback
      if (wanted) warnings.push(`Linha ${i + 2}: modelo "${wanted}" não existe, usei "${fallback.name}".`)
    }
    const fields = fieldsOf(template)
    const card: Card = { id: uid(), templateId: template.id, qty: 1, values: {} }
    header.forEach((h, c) => {
      if (!h || h === 'modelo') return
      if (h === 'quantidade') {
        const n = Number(cell(c) || 1)
        if (Number.isInteger(n) && n >= 0 && n <= 99) card.qty = n
        else warnings.push(`Linha ${i + 2}: quantidade "${cell(c)}" inválida, usei 1.`)
        return
      }
      const field = fields.find((f) => slug(f) === h)
      if (field) card.values[field] = cell(c).replace(/\\n/g, '\n')
      else if (cell(c)) unknown.add(String(head[c]))
    })
    cards.push(card)
  })
  if (unknown.size) warnings.push(`Colunas preenchidas sem campo no modelo da carta: ${[...unknown].join(', ')}.`)
  return { cards, warnings }
}
