import { useState, type DragEvent, type PointerEvent } from 'react'
import { ICONS } from '../core/icons'
import { FONTS, SHAPES, SIZES, uid, type BoxStyle, type Layer, type Shape, type SizeId, type Template, type TextStyle } from '../core/model'
import { FRAMES, READY, artLayer, panel, textLayer } from '../core/presets'
import { CardCanvas, Field, FileButton, toAssets, type Ctx } from './common'

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const round = (v: number) => Math.round(v * 2) / 2

export function Editor({ ctx, templateId, setTemplateId }: { ctx: Ctx; templateId: string; setTemplateId: (id: string) => void }) {
  const { project, update } = ctx
  const template = project.templates.find((t) => t.id === templateId) ?? project.templates[0]
  const [selected, setSelected] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; resize: boolean; px: number; py: number; start: Layer; width: number; height: number } | null>(null)
  const layer = template.layers.find((l) => l.id === selected) ?? null
  const size = SIZES[template.size]
  const scale = 420 / size.h // px por mm na tela
  const sample = project.cards.find((c) => c.templateId === template.id) ?? null

  const setTemplate = (change: (t: Template) => Template) =>
    update((p) => ({ ...p, templates: p.templates.map((t) => (t.id === template.id ? change(t) : t)) }))
  const setLayer = (id: string, patch: Partial<Layer>) =>
    setTemplate((t) => ({ ...t, layers: t.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)) }))
  const addLayer = (l: Layer) => { setTemplate((t) => ({ ...t, layers: [...t.layers, l] })); setSelected(l.id) }
  const addIcon = (icon: string, x = 42, y = 45) => {
    const w = 14
    addLayer({ id: uid(), kind: 'icon', name: `Ícone ${icon}`, icon, color: '', x, y, w, h: round(w * size.w / size.h) })
  }

  const down = (e: PointerEvent, l: Layer, resize: boolean) => {
    e.stopPropagation(); e.preventDefault()
    const rect = e.currentTarget.closest('.stage')!.getBoundingClientRect()
    e.currentTarget.setPointerCapture(e.pointerId)
    setSelected(l.id)
    setDrag({ id: l.id, resize, px: e.clientX, py: e.clientY, start: l, width: rect.width, height: rect.height })
  }
  const move = (e: PointerEvent) => {
    if (!drag) return
    const dx = (e.clientX - drag.px) / drag.width * 100
    const dy = (e.clientY - drag.py) / drag.height * 100
    const s = drag.start
    setLayer(drag.id, drag.resize
      ? { w: clamp(round(s.w + dx), 3, 100 - s.x), h: clamp(round(s.h + dy), 2, 100 - s.y) }
      : { x: clamp(round(s.x + dx), 0, 100 - s.w), y: clamp(round(s.y + dy), 0, 100 - s.h) })
  }
  const drop = (e: DragEvent) => {
    e.preventDefault()
    const [type, value] = e.dataTransfer.getData('text/plain').split(':')
    const rect = e.currentTarget.getBoundingClientRect()
    const x = clamp(round((e.clientX - rect.left) / rect.width * 100 - 7), 0, 86)
    const y = clamp(round((e.clientY - rect.top) / rect.height * 100 - 5), 0, 90)
    if (type === 'icon') addIcon(value, x, y)
    if (type === 'frame') applyFrame(value)
  }
  const applyFrame = (id: string) => {
    const f = FRAMES.find((f) => f.id === id)
    if (f) setTemplate((t) => ({ ...t, frame: { style: f.id, color: f.color, assetId: null } }))
  }
  const reorder = (id: string, dir: 1 | -1) => setTemplate((t) => {
    const layers = [...t.layers]
    const i = layers.findIndex((l) => l.id === id)
    const j = i + dir
    if (j < 0 || j >= layers.length) return t
    ;[layers[i], layers[j]] = [layers[j], layers[i]]
    return { ...t, layers }
  })
  const duplicate = () => {
    const copy: Template = { ...structuredClone(template), id: uid(), name: `${template.name} (cópia)` }
    update((p) => ({ ...p, templates: [...p.templates, copy] }))
    setTemplateId(copy.id)
  }
  const removeTemplate = () => {
    const used = project.cards.filter((c) => c.templateId === template.id).length
    if (!confirm(`Excluir o modelo "${template.name}"${used ? ` e as ${used} carta(s) dele` : ''}?`)) return
    const rest = project.templates.filter((t) => t.id !== template.id)
    update((p) => ({ ...p, templates: rest, cards: p.cards.filter((c) => c.templateId !== template.id) }))
    setTemplateId(rest[0].id)
  }
  const upload = async (files: File[], kind: 'icon' | 'frame' | 'back') => {
    const assets = await toAssets(files, kind)
    update((p) => ({ ...p, assets: [...p.assets, ...assets] }))
    if (kind === 'frame') setTemplate((t) => ({ ...t, frame: { ...t.frame, assetId: assets[0].id } }))
    if (kind === 'back') setTemplate((t) => ({ ...t, back: { ...t.back, assetId: assets[0].id } }))
  }

  return (
    <div className="editor">
      <aside className="panel">
        <Field label="Modelo">
          <select value={template.id} onChange={(e) => { setTemplateId(e.target.value); setSelected(null) }}>
            {project.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        <Field label="Adicionar modelo pronto">
          <select value="" onChange={(e) => {
            const made = READY[Number(e.target.value)].make(template.size)
            update((p) => ({ ...p, templates: [...p.templates, made] }))
            setTemplateId(made.id); setSelected(null)
          }}>
            <option value="" disabled>Escolher…</option>
            {READY.map((r, i) => <option key={r.label} value={i}>{r.label}</option>)}
          </select>
        </Field>
        <div className="row">
          <button onClick={duplicate}>Duplicar</button>
          <button onClick={removeTemplate} disabled={project.templates.length === 1}>Excluir</button>
        </div>
        <Field label="Nome do modelo"><input value={template.name} onChange={(e) => setTemplate((t) => ({ ...t, name: e.target.value }))} /></Field>
        <Field label="Tamanho">
          <select value={template.size} onChange={(e) => setTemplate((t) => ({ ...t, size: e.target.value as SizeId }))}>
            {Object.entries(SIZES).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
          </select>
        </Field>

        <h3>Frames</h3>
        <div className="chips">
          {FRAMES.map((f) => (
            <button key={f.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', `frame:${f.id}`)}
              className={!template.frame.assetId && template.frame.style === f.id ? 'on' : ''} onClick={() => applyFrame(f.id)}>
              <i style={{ background: f.color }} />{f.label}
            </button>
          ))}
          {project.assets.filter((a) => a.kind === 'frame').map((a) => (
            <button key={a.id} className={template.frame.assetId === a.id ? 'on' : ''}
              onClick={() => setTemplate((t) => ({ ...t, frame: { ...t.frame, assetId: a.id } }))}>{a.name}</button>
          ))}
        </div>
        <div className="row">
          <Field label="Cor"><input type="color" value={template.frame.color} onChange={(e) => setTemplate((t) => ({ ...t, frame: { ...t.frame, color: e.target.value } }))} /></Field>
          <FileButton label="Enviar frame" accept="image/*" onFiles={(f) => upload(f, 'frame')} />
        </div>
        {template.frame.assetId && (
          <div className="checks">
            <label><input type="checkbox" checked={!!template.frame.over} onChange={(e) => setTemplate((t) => ({ ...t, frame: { ...t.frame, over: e.target.checked } }))} /> Moldura por cima da arte (PNG com miolo transparente)</label>
          </div>
        )}

        <h3>Ícones</h3>
        <div className="icons">
          {Object.entries(ICONS).map(([name, i]) => (
            <button key={name} title={`{${name}}`} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', `icon:${name}`)} onClick={() => addIcon(name)}>
              <svg viewBox="0 0 24 24"><path d={i.path} fill={i.color} fillRule="evenodd" /></svg>
            </button>
          ))}
          {project.assets.filter((a) => a.kind === 'icon').map((a) => (
            <button key={a.id} title={a.name} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', `icon:${a.id}`)} onClick={() => addIcon(a.id)}>
              <img src={a.dataUrl} alt={a.name} />
            </button>
          ))}
        </div>
        <FileButton label="Enviar ícones" accept="image/*" multiple onFiles={(f) => upload(f, 'icon')} />
        <p className="hint">No texto, use o nome entre chaves: {'{fogo}'}. **negrito**. Linha com "- " vira tópico.</p>
      </aside>

      <section className="work">
        <div className="stage" style={{ width: size.w * scale, height: size.h * scale }}
          onDragOver={(e) => e.preventDefault()} onDrop={drop} onPointerDown={() => setSelected(null)}>
          <CardCanvas ctx={ctx} template={template} card={sample} scale={scale} />
          {template.layers.map((l) => (
            <div key={l.id} className={`handle ${selected === l.id ? 'on' : ''}`} title={l.name}
              style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`, height: `${l.h}%` }}
              onPointerDown={(e) => down(e, l, false)} onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
              {selected === l.id && <b onPointerDown={(e) => down(e, l, true)} onPointerMove={move} onPointerUp={() => setDrag(null)} />}
            </div>
          ))}
        </div>
        <div className="row">
          <button onClick={() => addLayer(textLayer('Texto', `campo${template.layers.length + 1}`, 10, 45, 80, 12, 'Novo texto'))}>+ Texto</button>
          <button onClick={() => addLayer(artLayer(20, 20, 60, 40, `arte${template.layers.length + 1}`))}>+ Imagem</button>
          <button onClick={() => addLayer({ id: uid(), kind: 'box', name: 'Caixa', x: 10, y: 45, w: 80, h: 15, box: panel() })}>+ Caixa</button>
        </div>
      </section>

      <aside className="panel">
        <h3>Camadas</h3>
        <ul className="layers">
          {[...template.layers].reverse().map((l) => (
            <li key={l.id} className={selected === l.id ? 'on' : ''}>
              <button className="name" onClick={() => setSelected(l.id)}>{l.name}</button>
              <button title="Trazer para a frente" onClick={() => reorder(l.id, 1)}>↑</button>
              <button title="Enviar para trás" onClick={() => reorder(l.id, -1)}>↓</button>
              <button title="Excluir camada" onClick={() => setTemplate((t) => ({ ...t, layers: t.layers.filter((x) => x.id !== l.id) }))}>✕</button>
            </li>
          ))}
        </ul>
        {layer && <LayerProps layer={layer} set={(patch) => setLayer(layer.id, patch)} />}

        <h3>Verso</h3>
        <CardCanvas ctx={ctx} template={template} card={null} scale={110 / size.h} back />
        <Field label="Texto do verso"><input value={template.back.title} onChange={(e) => setTemplate((t) => ({ ...t, back: { ...t.back, title: e.target.value } }))} /></Field>
        <div className="row">
          <Field label="Cor"><input type="color" value={template.back.color} onChange={(e) => setTemplate((t) => ({ ...t, back: { ...t.back, color: e.target.value } }))} /></Field>
          <FileButton label="Enviar imagem" accept="image/*" onFiles={(f) => upload(f, 'back')} />
          {template.back.assetId && <button onClick={() => setTemplate((t) => ({ ...t, back: { ...t.back, assetId: null } }))}>Remover</button>}
        </div>
      </aside>
    </div>
  )
}

function LayerProps({ layer, set }: { layer: Layer; set: (patch: Partial<Layer>) => void }) {
  const num = (label: string, value: number, on: (v: number) => void, step = 0.5) => (
    <Field label={label}><input type="number" step={step} value={value} onChange={(e) => on(Number(e.target.value) || 0)} /></Field>
  )
  const style = (patch: Partial<TextStyle>) => layer.kind === 'text' && set({ style: { ...layer.style, ...patch } })
  const box = layer.kind !== 'icon' ? layer.box : null
  const setBox = (patch: Partial<BoxStyle>) => box && set({ box: { ...box, ...patch } })

  return (
    <div className="props">
      <Field label="Nome da camada"><input value={layer.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <div className="grid4">
        {num('X %', layer.x, (x) => set({ x }))}{num('Y %', layer.y, (y) => set({ y }))}
        {num('Larg. %', layer.w, (w) => set({ w }))}{num('Alt. %', layer.h, (h) => set({ h }))}
      </div>
      {(layer.kind === 'text' || layer.kind === 'art') && (
        <Field label="Campo (coluna da planilha)"><input value={layer.field} onChange={(e) => set({ field: e.target.value })} /></Field>
      )}
      {layer.kind === 'art' && (
        <Field label="Encaixe">
          <select value={layer.fit} onChange={(e) => set({ fit: e.target.value as 'cover' | 'contain' })}>
            <option value="cover">Preencher</option><option value="contain">Mostrar inteira</option>
          </select>
        </Field>
      )}
      {layer.kind === 'icon' && (
        <Field label="Cor"><input type="color" value={layer.color || ICONS[layer.icon]?.color || '#000000'} onChange={(e) => set({ color: e.target.value })} /></Field>
      )}
      {layer.kind === 'text' && <>
        <Field label="Texto padrão"><textarea rows={3} value={layer.value} onChange={(e) => set({ value: e.target.value })} /></Field>
        <Field label="Fonte">
          <select value={layer.style.font} onChange={(e) => style({ font: e.target.value as TextStyle['font'] })}>
            {FONTS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </Field>
        <div className="grid4">
          {num('Tam. pt', layer.style.size, (size) => style({ size }), 0.25)}
          {num('Mín. pt', layer.style.minSize, (minSize) => style({ minSize }), 0.25)}
          {num('Entrelinha', layer.style.lineHeight, (lineHeight) => style({ lineHeight }), 0.02)}
          {num('Recuo mm', layer.style.indent, (indent) => style({ indent }))}
        </div>
        <div className="row">
          <Field label="Alinhar">
            <select value={layer.style.align} onChange={(e) => style({ align: e.target.value as TextStyle['align'] })}>
              <option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option><option value="justify">Justificado</option>
            </select>
          </Field>
          <Field label="Vertical">
            <select value={layer.style.valign} onChange={(e) => style({ valign: e.target.value as TextStyle['valign'] })}>
              <option value="top">Topo</option><option value="middle">Meio</option><option value="bottom">Base</option>
            </select>
          </Field>
          <Field label="Cor"><input type="color" value={layer.style.color} onChange={(e) => style({ color: e.target.value })} /></Field>
        </div>
        <div className="row checks">
          <label><input type="checkbox" checked={layer.style.bold} onChange={(e) => style({ bold: e.target.checked })} /> Negrito</label>
          <label><input type="checkbox" checked={layer.style.italic} onChange={(e) => style({ italic: e.target.checked })} /> Itálico</label>
          <label><input type="checkbox" checked={layer.style.autoFit} onChange={(e) => style({ autoFit: e.target.checked })} /> Ajustar à caixa</label>
        </div>
      </>}
      {box && (
        <Field label="Formato">
          <select value={box.shape ?? 'rect'} onChange={(e) => setBox({ shape: e.target.value as Shape })}>
            {Object.entries(SHAPES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </Field>
      )}
      {layer.kind !== 'icon' && (
        <div className="row checks">
          {layer.kind !== 'box' && <label><input type="checkbox" checked={!!box} onChange={(e) => set({ box: e.target.checked ? panel() : null })} /> Fundo</label>}
          {box && <label>Cor <input type="color" value={box.fill || '#ffffff'} onChange={(e) => setBox({ fill: e.target.value })} /></label>}
          {box && <label>Borda <input type="color" value={box.stroke || '#000000'} onChange={(e) => setBox({ stroke: e.target.value })} /></label>}
        </div>
      )}
    </div>
  )
}
