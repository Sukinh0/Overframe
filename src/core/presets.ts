import { uid, type BoxStyle, type FrameStyle, type Layer, type Project, type SizeId, type Template, type TextStyle } from './model'

export const FRAMES: { id: FrameStyle; label: string; color: string }[] = [
  { id: 'classico', label: 'Clássico', color: '#8a6d3b' },
  { id: 'moderno', label: 'Moderno', color: '#2563eb' },
  { id: 'pergaminho', label: 'Pergaminho', color: '#a9743f' },
  { id: 'sombrio', label: 'Sombrio', color: '#6d28d9' },
  { id: 'limpo', label: 'Limpo', color: '#334155' },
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

export function newProject(): Project {
  const templates = [makeTemplate('criatura', 'japanese'), makeTemplate('magia', 'japanese'), makeTemplate('item', 'standard')]
  return {
    version: 1,
    templates,
    cards: [{ id: uid(), templateId: templates[0].id, qty: 1, values: { nome: 'Guardião de Brasa', tipo: 'Criatura · Fogo', texto: 'Ao entrar em jogo, causa **2** de dano {fogo} a uma criatura inimiga.', status: '{espada} 1800   {escudo} 1200' } }],
    assets: [],
    print: { bleed: 0, cutMarks: true, backs: false, backOffsetX: 0, backOffsetY: 0 },
  }
}
