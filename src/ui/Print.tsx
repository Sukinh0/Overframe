import { useState } from 'react'
import { SIZES, type PrintSettings, type SizeId } from '../core/model'
import { A4, gridOrigin, maxBleed, paginate } from '../core/pages'
import { CardCanvas, Field, type Ctx } from './common'

const MM = 1.6 // px por mm na prévia da folha

export function Print({ ctx }: { ctx: Ctx }) {
  const { project, update, images } = ctx
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const pages = paginate(project.cards, project.templates, project.print)
  const set = (patch: Partial<PrintSettings>) => update((p) => ({ ...p, print: { ...p.print, ...patch } }))
  const limit = Math.min(...(Object.keys(SIZES) as SizeId[]).map(maxBleed))
  const total = project.cards.reduce((n, c) => n + c.qty, 0)

  const generate = async () => {
    setBusy(true)
    try {
      const { buildPdf } = await import('../core/pdf')
      const pdf = await buildPdf(project, images, (d, t) => setStatus(`Gerando folha ${d} de ${t}…`))
      pdf.save('overframe.pdf')
      setStatus('PDF gerado.')
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Falha ao gerar o PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="print">
      <aside className="panel">
        <p><strong>{total}</strong> carta(s) em <strong>{pages.length}</strong> página(s) A4.</p>
        <Field label={`Sangria (mm, até ${limit})`}>
          <input type="number" min={0} max={limit} step={0.5} value={project.print.bleed} onChange={(e) => set({ bleed: Math.max(0, Math.min(limit, Number(e.target.value) || 0)) })} />
        </Field>
        <div className="checks">
          <label><input type="checkbox" checked={project.print.cutMarks} onChange={(e) => set({ cutMarks: e.target.checked })} /> Marcas de corte</label>
          <label><input type="checkbox" checked={project.print.backs} onChange={(e) => set({ backs: e.target.checked })} /> Imprimir verso</label>
        </div>
        {project.print.backs && <>
          <p className="hint">Imprima em frente e verso virando na <b>borda longa</b>. Se o verso sair deslocado, corrija abaixo.</p>
          <div className="row">
            <Field label="Verso → direita (mm)"><input type="number" step={0.5} value={project.print.backOffsetX} onChange={(e) => set({ backOffsetX: Number(e.target.value) || 0 })} /></Field>
            <Field label="Verso → baixo (mm)"><input type="number" step={0.5} value={project.print.backOffsetY} onChange={(e) => set({ backOffsetY: Number(e.target.value) || 0 })} /></Field>
          </div>
        </>}
        <button className="primary" onClick={generate} disabled={busy || !total}>Baixar PDF</button>
        <p role="status">{status}</p>
        <p className="hint">Na impressora, escolha <b>tamanho real (100%)</b>, sem "ajustar à página".</p>
      </aside>
      <section className="sheets">
        {pages.slice(0, 8).map((page, i) => (
          <figure key={i}>
            <div className="sheet" style={{ width: A4.w * MM, height: A4.h * MM }}>
              {page.slots.map((s, j) => (
                <div key={j} style={{ position: 'absolute', left: s.x * MM, top: s.y * MM, width: s.w * MM, height: s.h * MM, outline: `${gridOrigin(page.size, project.print.bleed).b * MM}px solid #0001` }}>
                  <CardCanvas ctx={ctx} template={s.template} card={s.card} scale={MM} back={page.side === 'back'} />
                </div>
              ))}
            </div>
            <figcaption>Página {i + 1} · {page.side === 'front' ? 'frente' : 'verso'} · {SIZES[page.size].w}×{SIZES[page.size].h} mm</figcaption>
          </figure>
        ))}
        {pages.length > 8 && <p className="hint">A prévia mostra as 8 primeiras páginas; o PDF sai com todas.</p>}
      </section>
    </div>
  )
}
