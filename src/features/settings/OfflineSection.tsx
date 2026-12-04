import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  browserStorage, downloadPack, offlinePacks, requestPersistentStorage, savedPaths, type OfflinePack,
} from '../../content/bible/offline'

type Row = { saved: number; busy: boolean; done: number; error?: string }

const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`

export function OfflineSection() {
  const storage = useMemo(() => browserStorage(), [])
  const [rows, setRows] = useState<Record<string, Row>>({})
  const controllers = useRef(new Map<string, AbortController>())

  const patch = useCallback((id: string, next: Partial<Row>) => {
    setRows((current) => ({ ...current, [id]: { saved: 0, busy: false, done: 0, ...current[id], ...next } }))
  }, [])

  const refresh = useCallback(async (pack: OfflinePack) => {
    if (!storage) return
    patch(pack.id, { saved: (await savedPaths(pack, storage)).length })
  }, [patch, storage])

  useEffect(() => {
    const active = controllers.current
    for (const pack of offlinePacks) void refresh(pack)
    return () => { for (const c of active.values()) c.abort() }
  }, [refresh])

  const start = async (pack: OfflinePack) => {
    if (!storage) return
    const controller = new AbortController()
    controllers.current.set(pack.id, controller)
    patch(pack.id, { busy: true, error: undefined })
    void requestPersistentStorage()
    try {
      await downloadPack(pack, { storage, signal: controller.signal, onProgress: (done) => patch(pack.id, { done }) })
    } catch (error) {
      if (!controller.signal.aborted) patch(pack.id, { error: error instanceof Error ? error.message : 'Download failed.' })
    } finally {
      controllers.current.delete(pack.id)
      patch(pack.id, { busy: false })
      await refresh(pack)
    }
  }

  const startAll = async () => {
    for (const pack of offlinePacks) if ((rows[pack.id]?.saved ?? 0) < pack.paths.length) await start(pack)
  }

  if (!storage) {
    return (
      <section className="stack stack--tight">
        <h2>Offline reading</h2>
        <p className="muted small">This browser has no offline storage API, so books cannot be saved for offline use.</p>
      </section>
    )
  }

  const remaining = offlinePacks.filter((p) => (rows[p.id]?.saved ?? 0) < p.paths.length)
  const anyBusy = offlinePacks.some((p) => rows[p.id]?.busy)

  return (
    <section className="stack stack--tight" aria-labelledby="offline-heading">
      <h2 id="offline-heading">Offline reading</h2>
      <p className="muted small">
        A book opens offline once it has been saved on this device. Each file is saved whole, so a translation is available offline only when all of its books show as saved.
      </p>
      <ul className="list" role="list">
        {offlinePacks.map((pack) => {
          const row = rows[pack.id]
          const saved = row?.saved ?? 0
          const complete = saved === pack.paths.length
          const label = !row ? 'Checking what is saved' : row.busy ? `Saving ${row.done} of ${pack.paths.length}` : complete ? `All ${pack.paths.length} ${pack.noun} saved` : `${saved} of ${pack.paths.length} ${pack.noun} saved`
          return (
            <li key={pack.id} className="list__row">
              <span>
                <strong>{pack.name}</strong>
                <span className="small muted block">{label}{pack.note ? `. ${pack.note}` : ''}</span>
                {row?.error && <span className="small error block" role="alert">Could not finish: {row.error}. Try again when you are online.</span>}
              </span>
              {row?.busy ? (
                <button type="button" className="btn btn--quiet" onClick={() => controllers.current.get(pack.id)?.abort()}>Cancel</button>
              ) : (
                row && !complete && (
                  <button type="button" className="btn" aria-label={`Save ${pack.name} for offline use`} onClick={() => void start(pack)}>
                    Save ({megabytes(pack.bytes)})
                  </button>
                )
              )}
            </li>
          )
        })}
      </ul>
      {remaining.length > 1 && (
        <div className="btn-row">
          <button type="button" className="btn" disabled={anyBusy} onClick={() => void startAll()}>
            Save everything ({megabytes(remaining.reduce((sum, p) => sum + p.bytes, 0))})
          </button>
        </div>
      )}
    </section>
  )
}
