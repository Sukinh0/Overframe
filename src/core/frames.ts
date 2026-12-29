/**
 * Frames originais desenhados em código, em milímetros. `b` é a sangria:
 * o fundo avança esse tanto para fora da carta.
 */
type Ctx = CanvasRenderingContext2D
export type FrameDraw = (ctx: Ctx, color: string, w: number, h: number, b: number) => void

const TAU = Math.PI * 2

function fillAll(ctx: Ctx, fill: string | CanvasGradient, w: number, h: number, b: number) {
  ctx.fillStyle = fill
  ctx.fillRect(-b, -b, w + 2 * b, h + 2 * b)
}

function line(ctx: Ctx, inset: number, color: string | CanvasGradient, width: number, w: number, h: number, r = 2, dash: number[] = []) {
  ctx.beginPath()
  ctx.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, r)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.setLineDash(dash)
  ctx.stroke()
  ctx.setLineDash([])
}

function disc(ctx: Ctx, x: number, y: number, r: number, color: string | CanvasGradient) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill()
}

/** Estrela de quatro pontas. */
function spark(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fillStyle = color; ctx.fill()
}

function diamond(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient, filled = true) {
  ctx.beginPath()
  ctx.moveTo(x, y - ry); ctx.lineTo(x + rx, y); ctx.lineTo(x, y + ry); ctx.lineTo(x - rx, y); ctx.closePath()
  if (filled) { ctx.fillStyle = color; ctx.fill() } else { ctx.strokeStyle = color; ctx.lineWidth = 0.25; ctx.stroke() }
}

function crescent(ctx: Ctx, x: number, y: number, r: number, color: string, bg: string) {
  disc(ctx, x, y, r, color)
  disc(ctx, x + r * 0.45, y - r * 0.2, r * 0.82, bg)
}

function sun(ctx: Ctx, x: number, y: number, r: number, color: string, bg: string) {
  ctx.strokeStyle = color; ctx.lineWidth = 0.25
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    const out = r * (i % 2 ? 1.7 : 2.3)
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * out, y + Math.sin(a) * out); ctx.stroke()
  }
  disc(ctx, x, y, r, color)
  disc(ctx, x, y, r * 0.55, bg)
}

/** Repete um desenho nos quatro cantos, espelhado, com a origem no canto. */
function corners(ctx: Ctx, w: number, h: number, draw: () => void) {
  for (const [x, y, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); draw(); ctx.restore()
  }
}

/** Repete no topo e na base, espelhado. */
function topAndBottom(ctx: Ctx, w: number, h: number, draw: () => void) {
  for (const [y, sy] of [[0, 1], [h, -1]]) {
    ctx.save(); ctx.translate(w / 2, y); ctx.scale(1, sy); draw(); ctx.restore()
  }
}

const NIGHT = '#141a2e'

function night(ctx: Ctx, color: string, w: number, h: number, b: number) {
  fillAll(ctx, NIGHT, w, h, b)
  line(ctx, 1.6, color, 0.35, w, h, 3)
  line(ctx, 2.5, color, 0.18, w, h, 2.3)
  line(ctx, 4.1, color, 0.3, w, h, 1.5, [0.01, 0.9])
}

const lunar: FrameDraw = (ctx, color, w, h, b) => {
  night(ctx, color, w, h, b)
  topAndBottom(ctx, w, h, () => {
    disc(ctx, 0, 2.6, 2.4, NIGHT)
    crescent(ctx, -0.2, 2.6, 1.5, color, NIGHT)
    for (const s of [-1, 1]) { spark(ctx, s * 4.2, 2.3, 1.1, color); disc(ctx, s * 6.4, 2.5, 0.35, color); disc(ctx, s * 8, 2.5, 0.22, color) }
  })
  for (const x of [2.5, w - 2.5]) { disc(ctx, x, h / 2, 0.8, color); disc(ctx, x, h / 2 - 3, 0.3, color); disc(ctx, x, h / 2 + 3, 0.3, color) }
}

const solar: FrameDraw = (ctx, color, w, h, b) => {
  night(ctx, color, w, h, b)
  topAndBottom(ctx, w, h, () => { disc(ctx, 0, 3.2, 3.4, NIGHT); sun(ctx, 0, 3.2, 1.35, color, NIGHT) })
  for (const [x, a] of [[2.5, -Math.PI / 2], [w - 2.5, Math.PI / 2]]) {
    ctx.strokeStyle = color; ctx.lineWidth = 0.22
    for (let i = 0; i <= 8; i++) {
      const t = a + (i / 8) * Math.PI
      const out = i % 2 ? 2.4 : 3.4
      ctx.beginPath(); ctx.moveTo(x + Math.cos(t), h / 2 + Math.sin(t)); ctx.lineTo(x + Math.cos(t) * out, h / 2 + Math.sin(t) * out); ctx.stroke()
    }
  }
  corners(ctx, w, h, () => disc(ctx, 4.6, 4.6, 0.55, color))
}

const estelar: FrameDraw = (ctx, color, w, h, b) => {
  night(ctx, color, w, h, b)
  corners(ctx, w, h, () => {
    disc(ctx, 4.4, 4.4, 2.6, NIGHT)
    ctx.beginPath(); ctx.arc(4.4, 4.4, 2.5, 0, TAU); ctx.strokeStyle = color; ctx.lineWidth = 0.3; ctx.stroke()
    spark(ctx, 4.4, 4.4, 1.7, color)
  })
  for (const [x, y] of [[w / 2, 2.1], [w / 2, h - 2.1], [2.1, h / 2], [w - 2.1, h / 2]]) spark(ctx, x, y, 1.4, color)
}

const losango: FrameDraw = (ctx, color, w, h, b) => {
  night(ctx, color, w, h, b)
  for (const x of [2.5, w - 2.5]) {
    for (const [i, size] of [0.8, 1.1, 1.5, 1.1, 0.8].entries()) {
      const y = h / 2 + (i - 2) * 3.6
      diamond(ctx, x, y, size * 0.75, size * 1.3, NIGHT)
      diamond(ctx, x, y, size * 0.75, size * 1.3, color, false)
      diamond(ctx, x, y, size * 0.25, size * 0.45, color)
    }
  }
  topAndBottom(ctx, w, h, () => {
    diamond(ctx, 0, 2.5, 1.2, 2, color)
    for (const s of [-1, 1]) { diamond(ctx, s * 2.8, 2.5, 0.8, 1.3, color); diamond(ctx, s * 5, 2.5, 0.5, 0.8, color) }
  })
}

const arcano: FrameDraw = (ctx, color, w, h, b) => {
  fillAll(ctx, '#232227', w, h, b)
  line(ctx, 1.6, color, 0.35, w, h, 0.6)
  line(ctx, 2.6, color, 0.16, w, h, 0.3)
  corners(ctx, w, h, () => {
    ctx.beginPath(); ctx.arc(1.6, 1.6, 4, 0, Math.PI / 2); ctx.strokeStyle = color; ctx.lineWidth = 0.3; ctx.stroke()
    spark(ctx, 3, 3, 1.1, color)
  })
  ctx.strokeStyle = color; ctx.lineWidth = 0.22
  for (const [from, to] of [[5, w / 2], [w / 2, w - 5]]) {
    ctx.beginPath(); ctx.moveTo(from, 3); ctx.quadraticCurveTo((from + to) / 2, 8, to, 3); ctx.stroke()
  }
  for (const [x, len] of [[5.5, 9], [w - 5.5, 9], [w / 2, 3.5]]) {
    ctx.beginPath(); ctx.moveTo(x, 2.6); ctx.lineTo(x, len); ctx.stroke()
    spark(ctx, x, len + 1, 1.2, color)
  }
  for (let i = -2; i <= 2; i++) disc(ctx, w / 2 + i * 2.2, h - 3, 0.85 - Math.abs(i) * 0.2, color)
}

function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16)
  const mix = (v: number) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount)
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`
}

/** Moldura metálica em relevo, com cantoneiras e uma gema no topo. */
function metal(gem: string): FrameDraw {
  return (ctx, color, w, h, b) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    for (const [stop, amount] of [[0, 0.55], [0.22, -0.35], [0.45, 0.25], [0.7, -0.55], [1, 0.3]]) g.addColorStop(stop, shade(color, amount))
    fillAll(ctx, g, w, h, b)
    ctx.beginPath(); ctx.roundRect(2.6, 2.6, w - 5.2, h - 5.2, 1.5); ctx.fillStyle = '#2b2620'; ctx.fill()
    line(ctx, 0.9, shade(color, -0.65), 0.4, w, h, 2.6)
    line(ctx, 2.6, shade(color, 0.6), 0.3, w, h, 1.5)
    line(ctx, 3.4, shade(color, -0.15), 0.25, w, h, 1)
    corners(ctx, w, h, () => {
      ctx.beginPath()
      ctx.moveTo(0.8, 0.8); ctx.lineTo(13, 0.8)
      ctx.bezierCurveTo(9, 2, 8.5, 3.6, 5.5, 4)
      ctx.quadraticCurveTo(4, 4.2, 4, 5.5)
      ctx.bezierCurveTo(3.6, 8.5, 2, 9, 0.8, 13)
      ctx.closePath()
      ctx.fillStyle = g; ctx.fill()
      ctx.strokeStyle = shade(color, -0.65); ctx.lineWidth = 0.35; ctx.stroke()
      disc(ctx, 2.8, 2.8, 0.75, shade(color, 0.65))
    })
    for (const x of [1.4, w - 1.4]) { diamond(ctx, x, h / 2, 1.5, 4, g); diamond(ctx, x, h / 2, 1.5, 4, shade(color, -0.65), false) }
    diamond(ctx, w / 2, 2.6, 4.2, 3.4, g)
    diamond(ctx, w / 2, 2.6, 4.2, 3.4, shade(color, -0.65), false)
    diamond(ctx, w / 2, 2.6, 2, 2.3, gem)
    diamond(ctx, w / 2 - 0.5, 2, 0.6, 0.8, 'rgba(255,255,255,.7)')
  }
}

export const NEW_FRAMES = {
  lunar, solar, estelar, losango, arcano,
  ouro: metal('#7c4dff'), prata: metal('#1c7ed6'), cobre: metal('#0f766e'),
}
export type NewFrameStyle = keyof typeof NEW_FRAMES
