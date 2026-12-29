import type { NewFrameStyle } from './frames'

export type SizeId = 'standard' | 'japanese'

export const SIZES: Record<SizeId, { label: string; w: number; h: number }> = {
  japanese: { label: 'Japonês 59 × 86 mm (Yu-Gi-Oh!)', w: 59, h: 86 },
  standard: { label: 'Standard 63 × 88 mm (Pokémon)', w: 63, h: 88 },
}

export type Align = 'left' | 'center' | 'right' | 'justify'
export type FontId = 'Inter' | 'Cinzel' | 'Crimson Text'
export const FONTS: FontId[] = ['Inter', 'Cinzel', 'Crimson Text']

/** x, y, w e h são porcentagens da carta, para o modelo servir em qualquer tamanho. */
interface Box { id: string; name: string; x: number; y: number; w: number; h: number }

export interface TextStyle {
  font: FontId
  size: number // pt
  minSize: number // pt
  autoFit: boolean
  bold: boolean
  italic: boolean
  color: string
  align: Align
  valign: 'top' | 'middle' | 'bottom'
  lineHeight: number
  indent: number // mm, primeira linha de cada parágrafo
}

export type Shape = 'rect' | 'circle' | 'diamond' | 'shield' | 'banner'
export const SHAPES: Record<Shape, string> = { rect: 'Retângulo', circle: 'Círculo', diamond: 'Losango', shield: 'Escudo', banner: 'Faixa' }
export interface BoxStyle { fill: string; stroke: string; radius: number; shape?: Shape }

export type Layer =
  | (Box & { kind: 'text'; field: string; value: string; style: TextStyle; box: BoxStyle | null })
  | (Box & { kind: 'art'; field: string; fit: 'cover' | 'contain'; box: BoxStyle | null })
  | (Box & { kind: 'icon'; icon: string; color: string })
  | (Box & { kind: 'box'; box: BoxStyle })

export type FrameStyle = 'classico' | 'moderno' | 'pergaminho' | 'sombrio' | 'limpo' | NewFrameStyle

export interface Template {
  id: string
  name: string
  size: SizeId
  /** `over`: a imagem enviada tem miolo transparente e vai por cima da arte. */
  frame: { style: FrameStyle; color: string; assetId: string | null; over?: boolean }
  layers: Layer[]
  back: { color: string; title: string; assetId: string | null }
}

export interface Card { id: string; templateId: string; qty: number; values: Record<string, string> }

export interface Asset { id: string; name: string; kind: 'art' | 'icon' | 'frame' | 'back'; dataUrl: string }

export interface PrintSettings {
  bleed: number // mm
  cutMarks: boolean
  backs: boolean
  backOffsetX: number // mm
  backOffsetY: number // mm
}

export interface Project {
  version: 1
  templates: Template[]
  cards: Card[]
  assets: Asset[]
  print: PrintSettings
}

export const uid = () => Math.random().toString(36).slice(2, 10)

/** Nome comparável: sem acento, caixa, espaços ou extensão. */
export const slug = (s: string) =>
  s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\.(png|jpe?g|webp|gif|svg)$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
