import { uid, type BoxStyle, type FrameStyle, type Layer, type Project, type SizeId, type Template, type TextStyle } from './model'

export const FRAMES: { id: FrameStyle; label: string; color: string }[] = [
  { id: 'classico', label: 'Clássico', color: '#8a6d3b' },
  { id: 'moderno', label: 'Moderno', color: '#2563eb' },
  { id: 'pergaminho', label: 'Pergaminho', color: '#a9743f' },
  { id: 'sombrio', label: 'Sombrio', color: '#6d28d9' },
  { id: 'limpo', label: 'Limpo', color: '#334155' },
  { id: 'lunar', label: 'Lunar', color: '#e6cf98' },
  { id: 'solar', label: 'Solar', color: '#e6cf98' },
  { id: 'estelar', label: 'Estelar', color: '#e6cf98' },
  { id: 'losango', label: 'Losangos', color: '#e6cf98' },
  { id: 'arcano', label: 'Arcano', color: '#b79a5e' },
  { id: 'ouro', label: 'Ouro', color: '#c9a44c' },
  { id: 'prata', label: 'Prata', color: '#a9b4c2' },
  { id: 'cobre', label: 'Cobre', color: '#b56a3c' },
]

export const textStyle = (over: Partial<TextStyle> = {}): TextStyle => ({
  font: 'Inter', size: 9, minSize: 5, autoFit: true, bold: false, italic: false,
  color: '#151515', align: 'left', valign: 'top', lineHeight: 1.18, indent: 0, ...over,
})

export const panel = (over: Partial<BoxStyle> = {}): BoxStyle => ({ fill: '#fffdf6', stroke: '#3a2f1c', radius: 1.2, ...over })

export const textLayer = (name: string, field: string, x: number, y: number, w: number, h: number,
  value = '', style: Partial<TextStyle> = {}, box: BoxStyle | null = panel()): Layer =>
  ({ id: uid(), kind: 'text', name, field, value, x, y, w, h, style: textStyle(style), box })

export const artLayer = (x: number, y: number, w: number, h: number, field = 'arte'): Layer =>
  ({ id: uid(), kind: 'art', name: 'Arte', field, fit: 'cover', x, y, w, h, box: panel({ fill: '#d8d3c8' }) })

type Kind = 'criatura' | 'magia' | 'item'

export function makeTemplate(kind: Kind, size: SizeId): Template {
  const title = textLayer('Nome', 'nome', 7, 5.5, 86, 7.5, 'Nome da carta', { font: 'Cinzel', size: 11, bold: true, valign: 'middle' })
  const common = { id: uid(), size, back: { color: '#27324a', title: 'OVERFRAME', assetId: null } }
  if (kind === 'criatura') return {
    ...common, name: 'Criatura', frame: { style: 'classico', color: '#8a6d3b', assetId: null },
    layers: [
      title, artLayer(9, 15, 82, 46),
      textLayer('Tipo', 'tipo', 7, 63, 86, 5.5, 'Criatura', { size: 7.5, bold: true, valign: 'middle' }),
      textLayer('Efeito', 'texto', 7, 70, 86, 17, 'Descreva o efeito. Use {fogo} para ícones.', { font: 'Crimson Text', size: 9 }),
      textLayer('Ataque e defesa', 'status', 45, 88.5, 48, 5.5, '{espada} 0   {escudo} 0', { size: 8, bold: true, align: 'right', valign: 'middle' }),
    ],
  }
  if (kind === 'magia') return {
    ...common, name: 'Magia', frame: { style: 'sombrio', color: '#6d28d9', assetId: null },
    layers: [
      title, artLayer(9, 15, 82, 50),
      textLayer('Efeito', 'texto', 7, 68, 86, 25, 'Descreva o efeito da magia.', { font: 'Crimson Text', size: 9.5, align: 'justify', indent: 3 }),
    ],
  }
  return {
    ...common, name: 'Item', frame: { style: 'moderno', color: '#2563eb', assetId: null },
    layers: [
      title, artLayer(9, 15, 82, 43),
      textLayer('Custo', 'custo', 7, 60, 30, 6, '{moeda} 1', { size: 8, bold: true, align: 'center', valign: 'middle' }),
      textLayer('Efeito', 'texto', 7, 68, 86, 25, '- Primeiro efeito\n- Segundo efeito', { size: 8.5 }),
    ],
  }
}

export function makeHero(size: SizeId): Template {
  const gold = { fill: '#e9dbb8', stroke: '#6b5220', radius: 0.8 }
  const dark = { fill: '#2b2620', stroke: '#c9a44c', radius: 1 }
  return {
    id: uid(), name: 'Herói', size, frame: { style: 'ouro', color: '#c9a44c', assetId: null },
    back: { color: '#2b2620', title: 'OVERFRAME', assetId: null },
    layers: [
      artLayer(6, 5, 88, 59),
      textLayer('Custo', 'custo', 5, 4, 19, 13, '3', { font: 'Cinzel', size: 14, bold: true, color: '#fff4d6', align: 'center', valign: 'middle' }, { ...dark, shape: 'circle' }),
      textLayer('Nome', 'nome', 6, 60, 88, 8, 'Nome do herói', { font: 'Cinzel', size: 10, bold: true, color: '#fff4d6', align: 'center', valign: 'middle' }, { ...dark, shape: 'banner' }),
      textLayer('Efeito', 'texto', 8, 69.5, 84, 18, '**Habilidade:** descreva aqui.', { font: 'Crimson Text', size: 8.5 }, gold),
      textLayer('Defesa', 'defesa', 6, 86.5, 24, 10, '{escudo} 4', { size: 9, bold: true, color: '#fff4d6', align: 'center', valign: 'middle' }, { ...dark, shape: 'shield' }),
      textLayer('Ataque', 'ataque', 70, 86.5, 24, 10, '{espada} 5', { size: 9, bold: true, color: '#fff4d6', align: 'center', valign: 'middle' }, { ...dark, shape: 'shield' }),
    ],
  }
}

export function makeTarot(size: SizeId): Template {
  const gold = '#e6cf98'
  return {
    id: uid(), name: 'Arcano', size, frame: { style: 'lunar', color: gold, assetId: null },
    back: { color: '#141a2e', title: 'OVERFRAME', assetId: null },
    layers: [
      artLayer(10, 10, 80, 60),
      textLayer('Nome', 'nome', 10, 72, 80, 7, 'O VIAJANTE', { font: 'Cinzel', size: 11, color: gold, align: 'center', valign: 'middle' }, null),
      textLayer('Efeito', 'texto', 11, 80, 78, 12, 'Descreva o significado ou efeito.', { font: 'Crimson Text', size: 8.5, italic: true, color: '#f4ecd8', align: 'center' }, null),
    ],
  }
}

export const READY: { label: string; make: (size: SizeId) => Template }[] = [
  { label: 'Criatura', make: (s) => makeTemplate('criatura', s) },
  { label: 'Magia', make: (s) => makeTemplate('magia', s) },
  { label: 'Item', make: (s) => makeTemplate('item', s) },
  { label: 'Herói (metálico)', make: makeHero },
  { label: 'Arcano (celestial)', make: makeTarot },
]

export function newProject(): Project {
  const templates = [makeTemplate('criatura', 'japanese'), makeTemplate('magia', 'japanese'), makeTemplate('item', 'standard'), makeHero('standard'), makeTarot('japanese')]
  return {
    version: 1,
    templates,
    cards: [{ id: uid(), templateId: templates[0].id, qty: 1, values: { nome: 'Guardião de Brasa', tipo: 'Criatura · Fogo', texto: 'Ao entrar em jogo, causa **2** de dano {fogo} a uma criatura inimiga.', status: '{espada} 1800   {escudo} 1200' } }],
    assets: [],
    print: { bleed: 0, cutMarks: true, backs: false, backOffsetX: 0, backOffsetY: 0 },
  }
}
