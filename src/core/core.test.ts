import { describe, expect, it } from 'vitest'
import { newProject } from './presets'
import { A4, maxBleed, paginate } from './pages'
import { rowsToCards } from './sheet'
import { layout, layoutAt, parse, type Measure } from './text'
import { textStyle } from './presets'

const measure: Measure = (t, size) => t.length * size * 0.5
const icons = (n: string) => n === 'fogo'

describe('texto', () => {
  it('reconhece ícone, negrito e tópico', () => {
    const [p] = parse('- causa **2** {fogo} {nada}', icons)
    expect(p.bullet).toBe(true)
    expect(p.tokens.map((t) => (t.type === 'icon' ? `#${t.name}` : t.text))).toEqual(['causa', '2', '#fogo', '{nada}'])
    expect(p.tokens[1]).toMatchObject({ bold: true })
  })
  it('recua só a primeira linha e justifica as demais menos a última', () => {
    const r = layoutAt(parse('aa bb cc dd', icons), 2, 6, 100, { align: 'justify', lineHeight: 1 }, 1, 1, measure)
    expect(r.lines.map((l) => l.items[0].x)).toEqual([1, 0])
    const first = r.lines[0].items
    expect(first[first.length - 1].x + first[first.length - 1].w).toBeCloseTo(6)
  })
  it('reduz a fonte até caber, sem passar do mínimo', () => {
    const p = parse('palavra '.repeat(20), icons)
    const fit = layout(p, 100, 50, textStyle({ size: 20, minSize: 2 }), 0, 1, measure)
    expect(fit.fits).toBe(true)
    expect(fit.size).toBeLessThan(20)
    expect(layout(p, 10, 5, textStyle({ size: 20, minSize: 8 }), 0, 1, measure)).toMatchObject({ fits: false, size: 8 })
  })
})

describe('folhas', () => {
  const project = newProject()
  const card = { ...project.cards[0], qty: 10 }
  it('coloca 9 por folha e espelha o verso', () => {
    const pages = paginate([card], project.templates, { ...project.print, backs: true })
    expect(pages.map((p) => [p.side, p.slots.length])).toEqual([['front', 9], ['back', 9], ['front', 1], ['back', 1]])
    const [front, back] = pages
    front.slots.forEach((s, i) => expect(back.slots[i].x).toBeCloseTo(A4.w - s.x - s.w))
  })
  it('mantém a grade dentro do A4 com a sangria máxima', () => {
    expect(maxBleed('standard')).toBeGreaterThan(1)
    const [page] = paginate([card], project.templates, { ...project.print, bleed: 99 })
    expect(Math.min(...page.slots.map((s) => s.x))).toBeGreaterThanOrEqual(5)
  })
})

describe('planilha', () => {
  const { templates } = newProject()
  it('converte linhas em cartas e avisa o que não entendeu', () => {
    const r = rowsToCards([['Modelo', 'Quantidade', 'Nome', 'Texto', 'extra'], ['magia', 3, 'Raio', 'a\\nb', 'x'], ['???', 'muitas', 'Y', '', '']], templates, templates[0])
    expect(r.cards[0]).toMatchObject({ templateId: templates[1].id, qty: 3, values: { nome: 'Raio', texto: 'a\nb' } })
    expect(r.cards[1]).toMatchObject({ templateId: templates[0].id, qty: 1 })
    expect(r.warnings).toHaveLength(3)
  })
})
