import type { Project } from './model'

const open = () => new Promise<IDBDatabase>((ok, fail) => {
  const req = indexedDB.open('overframe', 1)
  req.onupgradeneeded = () => req.result.createObjectStore('projects')
  req.onsuccess = () => ok(req.result)
  req.onerror = () => fail(req.error)
})

export async function saveProject(project: Project) {
  const db = await open()
  await new Promise<void>((ok, fail) => {
    const tx = db.transaction('projects', 'readwrite')
    tx.objectStore('projects').put(project, 'current')
    tx.oncomplete = () => ok()
    tx.onerror = () => fail(tx.error)
  })
  db.close()
}

export async function loadProject(): Promise<Project | null> {
  const db = await open()
  const value = await new Promise<unknown>((ok, fail) => {
    const req = db.transaction('projects').objectStore('projects').get('current')
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
  db.close()
  return isProject(value) ? value : null
}

export function isProject(v: unknown): v is Project {
  const p = v as Partial<Project> | null
  return !!p && p.version === 1 && Array.isArray(p.templates) && p.templates.length > 0 &&
    p.templates.every((t) => Array.isArray(t?.layers) && !!t.frame && !!t.back) &&
    Array.isArray(p.cards) && Array.isArray(p.assets) && !!p.print
}
