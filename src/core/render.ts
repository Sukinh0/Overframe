import { NEW_FRAMES } from './frames'
import { ICONS } from './icons'
import { SIZES, slug, type Asset, type BoxStyle, type Card, type Layer, type Template } from './model'
import { layout, parse } from './text'

export type Images = Map<string, HTMLImageElement>

const PT = 25.4 / 72 // mm por ponto

export async function loadImages(assets: Asset[], cache: Images): Promise<Images> {
  await Promise.all(assets.filter((a) => !cache.has(a.id)).map((a) => new Promise<void>((done) => {
    const img = new Image()
    img.onload = () => { cache.set(a.id, img); done() }
    img.onerror = () => done()
    img.src = a.dataUrl
  })))
  return cache
}

export async function loadFonts() {
  const faces = ['Inter', 'Cinzel', 'Crimson Text'].flatMap((f) => [`400 12px "${f}"`, `700 12px "${f}"`])
  await Promise.all(faces.map((f) => document.fonts.load(f, 'AÇãé')))
}

/** Encontra um asset pelo id ou pelo nome do arquivo. */
export const findAsset = (assets: Asset[], ref: string, kind: Asset['kind']) =>
  assets.find((a) => a.kind === kind && (a.id === ref || slug(a.name) === slug(ref)))

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
}

function shapePath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, box: BoxStyle) {
  const cx = x + w / 2
  const cy = y + h / 2
  if (!box.shape || box.shape === 'rect') return rounded(ctx, x, y, w, h, box.radius)
  ctx.beginPath()
  if (box.shape === 'circle') ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2)
  else if (box.shape === 'diamond') { ctx.moveTo(cx, y); ctx.lineTo(x + w, cy); ctx.lineTo(cx, y + h); ctx.lineTo(x, cy) }
  else if (box.shape === 'shield') {
    ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h * 0.55)
    ctx.quadraticCurveTo(x + w * 0.9, y + h * 0.85, cx, y + h)
    ctx.quadraticCurveTo(x + w * 0.1, y + h * 0.85, x, y + h * 0.55)
  } else {
    const n = Math.min(h / 2, w / 6)
    ctx.moveTo(x + n, y); ctx.lineTo(x + w - n, y); ctx.lineTo(x + w, cy); ctx.lineTo(x + w - n, y + h); ctx.lineTo(x + n, y + h); ctx.lineTo(x, cy)
  }
  ctx.closePath()
}

function drawBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, box: BoxStyle) {
  shapePath(ctx, x, y, w, h, box)
  if (box.fill) { ctx.fillStyle = box.fill; ctx.fill() }
  if (box.stroke) { ctx.strokeStyle = box.stroke; ctx.lineWidth = 0.3; ctx.stroke() }
}

function drawImageFit(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, fit: 'cover' | 'contain') {
  const iw = img.naturalWidth || 1
  const ih = img.naturalHeight || 1
  const scale = (fit === 'cover' ? Math.max : Math.min)(w / iw, h / ih)
  ctx.save()
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
  ctx.drawImage(img, x + (w - iw * scale) / 2, y + (h - ih * scale) / 2, iw * scale, ih * scale)
  ctx.restore()
}

function drawIcon(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, size: number, assets: Asset[], images: Images, color?: string) {
  const own = findAsset(assets, name, 'icon')
  const img = own && images.get(own.id)
  if (img) return drawImageFit(ctx, img, x, y, size, size, 'contain')
  const icon = ICONS[slug(name)]
  if (!icon) return
  ctx.save()
  ctx.translate(x, y); ctx.scale(size / 24, size / 24)
  ctx.fillStyle = color || icon.color
  ctx.fill(new Path2D(icon.path), 'evenodd')
  ctx.restore()
}

/** Fundo e bordas. `b` é a sangria: o fundo avança esse tanto para fora da carta. */
function drawFrame(ctx: CanvasRenderingContext2D, style: Template['frame']['style'], color: string, w: number, h: number, b: number) {
  const fill = (c: string | CanvasGradient) => { ctx.fillStyle = c; ctx.fillRect(-b, -b, w + 2 * b, h + 2 * b) }
  const line = (inset: number, c: string, width: number, r = 2) => {
    rounded(ctx, inset, inset, w - 2 * inset, h - 2 * inset, r)
    ctx.strokeStyle = c; ctx.lineWidth = width; ctx.stroke()
  }
  if (style in NEW_FRAMES) return NEW_FRAMES[style as keyof typeof NEW_FRAMES](ctx, color, w, h, b)
  if (style === 'classico') {
    fill(color); line(1.6, '#f3e2b3', 0.7); line(2.8, '#4a3718', 0.35, 1.4)
  } else if (style === 'moderno') {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, color); g.addColorStop(1, '#0f172a')
    fill(g); line(2, 'rgba(255,255,255,.65)', 0.35, 3)
  } else if (style === 'pergaminho') {
    fill('#e9d8ae')
    const g = ctx.createRadialGradient(w / 2, h / 2, w / 4, w / 2, h / 2, h * 0.7)
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color)
    fill(g); line(2.2, '#6b4a22', 0.5, 1)
  } else if (style === 'sombrio') {
    fill('#15121c'); line(1.8, color, 1.2, 2.5); line(3.2, 'rgba(255,255,255,.25)', 0.25, 1.5)
    ctx.fillStyle = color
    for (const [x, y] of [[1.8, 1.8], [w - 1.8, 1.8], [1.8, h - 1.8], [w - 1.8, h - 1.8]]) {
      ctx.beginPath(); ctx.arc(x, y, 1.1, 0, Math.PI * 2); ctx.fill()
    }
  } else {
    fill('#ffffff'); line(2.2, color, 0.8)
  }
}

function drawText(ctx: CanvasRenderingContext2D, layer: Extract<Layer, { kind: 'text' }>, source: string,
  x: number, y: number, w: number, h: number, scale: number, assets: Asset[], images: Images) {
  const s = layer.style
  const pad = layer.box ? 1.1 : 0
  const font = (size: number, bold: boolean) =>
    `${s.italic ? 'italic ' : ''}${bold || s.bold ? 700 : 400} ${size * PT}px "${s.font}"`
  const measure = (text: string, size: number, bold: boolean) => { ctx.font = font(size, bold); return ctx.measureText(text).width }
  const paragraphs = parse(source, (n) => !!ICONS[slug(n)] || !!findAsset(assets, n, 'icon'))
  const innerW = Math.max(0, w - 2 * pad)
  const innerH = Math.max(0, h - pad)
  const result = layout(paragraphs, innerW, innerH, s, s.indent, PT, measure, scale)
  const free = Math.max(0, innerH - result.height)
  const top = y + pad / 2 + (s.valign === 'middle' ? free / 2 : s.valign === 'bottom' ? free : 0)
  const em = result.size * PT

  ctx.save()
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
  ctx.textBaseline = 'middle'
  for (const line of result.lines) {
    const middle = top + line.y + result.lineH / 2
    for (const item of line.items) {
      const px = x + pad + item.x
      if (item.token.type === 'icon') drawIcon(ctx, item.token.name, px, middle - em / 2, em, assets, images)
      else { ctx.font = font(result.size, item.token.bold); ctx.fillStyle = s.color; ctx.fillText(item.token.text, px, middle) }
    }
  }
  ctx.restore()
}

function prepare(canvas: HTMLCanvasElement, w: number, h: number, bleed: number, pxPerMm: number) {
  canvas.width = Math.round((w + 2 * bleed) * pxPerMm)
  canvas.height = Math.round((h + 2 * bleed) * pxPerMm)
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(pxPerMm, 0, 0, pxPerMm, bleed * pxPerMm, bleed * pxPerMm)
  return ctx
}

/** Desenha a frente. A unidade de desenho é o milímetro. */
export function renderFront(canvas: HTMLCanvasElement, template: Template, card: Card | null,
  assets: Asset[], images: Images, pxPerMm: number, bleed = 0) {
  const { w, h } = SIZES[template.size]
  const ctx = prepare(canvas, w, h, bleed, pxPerMm)
  const frameAsset = template.frame.assetId ? images.get(template.frame.assetId) : undefined
  drawFrame(ctx, template.frame.style, template.frame.color, w, h, bleed)
  const drawAsset = () => frameAsset && drawImageFit(ctx, frameAsset, -bleed, -bleed, w + 2 * bleed, h + 2 * bleed, 'cover')
  // Moldura transparente: artes primeiro, depois a moldura, depois textos e selos.
  const over = !!frameAsset && !!template.frame.over
  if (!over) drawAsset()
  const layers = over ? [...template.layers].sort((a, b) => Number(b.kind === 'art') - Number(a.kind === 'art')) : template.layers
  const arts = over ? template.layers.filter((l) => l.kind === 'art').length : -1

  for (const [index, layer] of layers.entries()) {
    if (index === arts) drawAsset()
    const [x, y, lw, lh] = [layer.x * w / 100, layer.y * h / 100, layer.w * w / 100, layer.h * h / 100]
    if (layer.kind === 'box') drawBox(ctx, x, y, lw, lh, layer.box)
    else if (layer.kind === 'icon') {
      const size = Math.min(lw, lh)
      drawIcon(ctx, layer.icon, x + (lw - size) / 2, y + (lh - size) / 2, size, assets, images, layer.color)
    } else if (layer.kind === 'art') {
      const ref = card?.values[layer.field]
      const asset = ref ? findAsset(assets, ref, 'art') : undefined
      const img = asset && images.get(asset.id)
      if (layer.box) drawBox(ctx, x, y, lw, lh, layer.box)
      if (img) drawImageFit(ctx, img, x, y, lw, lh, layer.fit)
    } else {
      const text = card?.values[layer.field] ?? layer.value
      if (layer.box && text) drawBox(ctx, x, y, lw, lh, layer.box)
      drawText(ctx, layer, text, x, y, lw, lh, w / 63, assets, images)
    }
  }
  if (arts === layers.length) drawAsset()
}

export function renderBack(canvas: HTMLCanvasElement, template: Template, images: Images, pxPerMm: number, bleed = 0) {
  const { w, h } = SIZES[template.size]
  const ctx = prepare(canvas, w, h, bleed, pxPerMm)
  const img = template.back.assetId ? images.get(template.back.assetId) : undefined
  if (img) return drawImageFit(ctx, img, -bleed, -bleed, w + 2 * bleed, h + 2 * bleed, 'cover')
  drawFrame(ctx, 'moderno', template.back.color, w, h, bleed)
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.6
  for (const r of [12, 16]) { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath(); ctx.stroke() }
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = '700 5px "Cinzel"'
  ctx.fillText(template.back.title, 0, 24, w - 10)
  ctx.restore()
}
