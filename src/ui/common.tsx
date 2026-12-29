import { useEffect, useRef, type ReactNode } from 'react'
import { uid, type Asset, type Card, type Project, type Template } from '../core/model'
import { renderBack, renderFront, type Images } from '../core/render'

export interface Ctx {
  project: Project
  update: (change: (p: Project) => Project) => void
  images: Images
  /** muda quando fontes ou imagens terminam de carregar, para redesenhar */
  tick: number
}

export function CardCanvas({ ctx, template, card, scale, back }: { ctx: Ctx; template: Template; card: Card | null; scale: number; back?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!ref.current) return
    const px = scale * Math.min(window.devicePixelRatio || 1, 2)
    if (back) renderBack(ref.current, template, ctx.images, px)
    else renderFront(ref.current, template, card, ctx.project.assets, ctx.images, px)
  }, [ctx.project.assets, ctx.images, ctx.tick, template, card, scale, back])
  return <canvas ref={ref} className="card-canvas" />
}

export const readFile = (file: File) => new Promise<string>((ok, fail) => {
  const r = new FileReader()
  r.onload = () => ok(String(r.result))
  r.onerror = () => fail(r.error)
  r.readAsDataURL(file)
})

export async function toAssets(files: FileList | File[], kind: Asset['kind']): Promise<Asset[]> {
  return Promise.all([...files].map(async (f) => ({ id: uid(), name: f.name, kind, dataUrl: await readFile(f) })))
}

export function FileButton({ label, accept, multiple, onFiles }: { label: string; accept: string; multiple?: boolean; onFiles: (f: File[]) => void }) {
  return (
    <label className="button">
      {label}
      <input type="file" accept={accept} multiple={multiple} hidden
        onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; if (files.length) onFiles(files) }} />
    </label>
  )
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="field"><span>{label}</span>{children}</label>
)

export function download(name: string, data: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
