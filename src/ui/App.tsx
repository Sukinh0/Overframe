import { useCallback, useEffect, useRef, useState } from 'react'
import type { Project } from '../core/model'
import { newProject } from '../core/presets'
import { loadFonts, loadImages, type Images } from '../core/render'
import { isProject, loadProject, saveProject } from '../core/storage'
import { Cards } from './Cards'
import { Editor } from './Editor'
import { Print } from './Print'
import { FileButton, download, type Ctx } from './common'

const TABS = { modelos: 'Modelos', cartas: 'Cartas', imprimir: 'Imprimir' } as const

export function App() {
  const [project, setProject] = useState<Project | null>(null)
  const [tab, setTab] = useState<keyof typeof TABS>('modelos')
  const [templateId, setTemplateId] = useState('')
  const [tick, setTick] = useState(0)
  const [notice, setNotice] = useState('')
  const images = useRef<Images>(new Map()).current

  useEffect(() => {
    loadProject()
      .catch(() => null)
      .then((saved) => setProject(saved ?? newProject()))
    loadFonts().then(() => setTick((t) => t + 1))
  }, [])

  useEffect(() => {
    if (project) loadImages(project.assets, images).then(() => setTick((t) => t + 1))
  }, [project?.assets, images])

  useEffect(() => {
    if (!project) return
    const timer = setTimeout(() => saveProject(project).catch(() => setNotice('Não consegui salvar no navegador. Exporte o projeto para não perder.')), 400)
    return () => clearTimeout(timer)
  }, [project])

  const update = useCallback((change: (p: Project) => Project) => setProject((p) => (p ? change(p) : p)), [])
  if (!project) return <p className="hint">Carregando…</p>
  const ctx: Ctx = { project, update, images, tick }

  const importProject = async ([file]: File[]) => {
    try {
      const data: unknown = JSON.parse(await file.text())
      if (!isProject(data)) throw new Error()
      if (confirm('Substituir o projeto atual pelo arquivo importado?')) { setProject(data); setTemplateId(''); setNotice('Projeto importado.') }
    } catch {
      setNotice('Esse arquivo não é um projeto do Overframe.')
    }
  }

  return (
    <>
      <header>
        <h1>Overframe</h1>
        <nav>
          {Object.entries(TABS).map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id as keyof typeof TABS)}>{label}</button>
          ))}
        </nav>
        <div className="row">
          <button onClick={() => download('projeto-overframe.json', new Blob([JSON.stringify(project)], { type: 'application/json' }))}>Exportar projeto</button>
          <FileButton label="Abrir projeto" accept=".json" onFiles={importProject} />
        </div>
      </header>
      {notice && <p className="notice" role="status">{notice}</p>}
      <main>
        {tab === 'modelos' && <Editor ctx={ctx} templateId={templateId} setTemplateId={setTemplateId} />}
        {tab === 'cartas' && <Cards ctx={ctx} templateId={templateId} />}
        {tab === 'imprimir' && <Print ctx={ctx} />}
      </main>
    </>
  )
}
