import Papa from 'papaparse'
import { useState } from 'react'
import readXlsxFile from 'read-excel-file/browser'
import { slug, uid, type Card } from '../core/model'
import { findAsset } from '../core/render'
import { fieldsOf, rowsToCards } from '../core/sheet'
import { CardCanvas, Field, FileButton, download, toAssets, type Ctx } from './common'

export function Cards({ ctx, templateId }: { ctx: Ctx; templateId: string }) {
  const { project, update } = ctx
  const [selected, setSelected] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [messages, setMessages] = useState<string[]>([])
  const fallback = project.templates.find((t) => t.id === templateId) ?? project.templates[0]
  const card = project.cards.find((c) => c.id === selected) ?? null
  const cardTemplate = project.templates.find((t) => t.id === card?.templateId)
  const art = project.assets.filter((a) => a.kind === 'art')
  const visible = project.cards.filter((c) => slug(Object.values(c.values).join(' ')).includes(slug(search)))

  const setCard = (patch: Partial<Card>) =>
    update((p) => ({ ...p, cards: p.cards.map((c) => (c.id === selected ? { ...c, ...patch } : c)) }))
  const setValue = (field: string, value: string) => card && setCard({ values: { ...card.values, [field]: value } })
  const add = (c: Card) => { update((p) => ({ ...p, cards: [...p.cards, c] })); setSelected(c.id) }

  const importSheet = async ([file]: File[]) => {
    try {
      const rows: unknown[][] = /\.xlsx$/i.test(file.name)
        ? (await readXlsxFile(file))[0]?.data ?? []
        : Papa.parse<string[]>(await file.text(), { skipEmptyLines: true }).data
      const { cards, warnings } = rowsToCards(rows, project.templates, fallback)
      update((p) => ({ ...p, cards: [...p.cards, ...cards] }))
      setMessages([`${cards.length} carta(s) importada(s).`, ...warnings])
    } catch {
      setMessages(['Não consegui ler o arquivo. Use CSV ou XLSX com cabeçalho na primeira linha.'])
    }
  }
  const sample = () => {
    const header = ['modelo', 'quantidade', ...fieldsOf(fallback)]
    const example = [fallback.name, '1', ...fieldsOf(fallback).map((f) => (f === 'texto' ? 'Causa 2 de dano {fogo}.' : ''))]
    download(`${slug(fallback.name)}.csv`, new Blob(['\ufeff' + Papa.unparse([header, example], { delimiter: ';' })], { type: 'text/csv' }))
  }
  const addArt = async (files: File[]) => {
    const assets = await toAssets(files, 'art')
    update((p) => ({ ...p, assets: [...p.assets, ...assets] }))
    setMessages([`${assets.length} imagem(ns) enviada(s). Na planilha, escreva o nome do arquivo na coluna "arte".`])
    return assets
  }

  return (
    <div className="cards">
      <section>
        <div className="row toolbar">
          <button className="primary" onClick={() => add({ id: uid(), templateId: fallback.id, qty: 1, values: {} })}>+ Nova carta</button>
          <FileButton label="Importar planilha" accept=".csv,.xlsx" onFiles={importSheet} />
          <button onClick={sample}>Baixar planilha modelo</button>
          <FileButton label="Enviar artes" accept="image/*" multiple onFiles={addArt} />
          <input type="search" placeholder="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {messages.length > 0 && <ul className="messages">{messages.map((m, i) => <li key={i}>{m}</li>)}</ul>}
        {project.cards.length === 0 && <p className="hint">Nenhuma carta ainda. Crie uma ou importe uma planilha.</p>}
        <div className="gallery">
          {visible.map((c) => {
            const t = project.templates.find((t) => t.id === c.templateId)
            return t && (
              <button key={c.id} className={`thumb ${c.id === selected ? 'on' : ''}`} onClick={() => setSelected(c.id)}>
                <CardCanvas ctx={ctx} template={t} card={c} scale={2.4} />
                <span>{c.qty}× {c.values.nome || t.name}</span>
              </button>
            )
          })}
        </div>
      </section>

      {card && cardTemplate && (
        <aside className="panel">
          <CardCanvas ctx={ctx} template={cardTemplate} card={card} scale={3.6} />
          <Field label="Modelo">
            <select value={card.templateId} onChange={(e) => setCard({ templateId: e.target.value })}>
              {project.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </Field>
          <Field label="Quantidade"><input type="number" min={0} max={99} value={card.qty} onChange={(e) => setCard({ qty: Math.max(0, Math.min(99, Math.floor(Number(e.target.value) || 0))) })} /></Field>
          {cardTemplate.layers.map((l) => {
            if (l.kind === 'text') return (
              <Field key={l.id} label={l.name}>
                <textarea rows={l.h > 12 ? 4 : 1} value={card.values[l.field] ?? l.value} onChange={(e) => setValue(l.field, e.target.value)} />
              </Field>
            )
            if (l.kind === 'art') {
              const current = card.values[l.field] ? findAsset(project.assets, card.values[l.field], 'art') : undefined
              return (
                <div key={l.id} className="field">
                  <span>{l.name}</span>
                  <select value={current?.id ?? ''} onChange={(e) => setValue(l.field, e.target.value)}>
                    <option value="">Sem imagem</option>
                    {art.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  <FileButton label="Enviar imagem" accept="image/*" onFiles={async (f) => { const [a] = await addArt(f); setValue(l.field, a.id) }} />
                </div>
              )
            }
            return null
          })}
          <div className="row">
            <button onClick={() => add({ ...structuredClone(card), id: uid() })}>Duplicar</button>
            <button onClick={() => { update((p) => ({ ...p, cards: p.cards.filter((c) => c.id !== card.id) })); setSelected(null) }}>Excluir</button>
          </div>
        </aside>
      )}
    </div>
  )
}
