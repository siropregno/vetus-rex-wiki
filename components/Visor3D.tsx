'use client'
// "Ver en 3D" en la ficha de un objeto, una criatura o un personaje (como el visor de Wowhead).
// Hasta que alguien aprieta el botón, la ficha muestra su imagen de siempre y la página no baja
// nada de 3D: three.js (lib/visor3d.ts) y el modelo se piden recién con el clic. Si la ficha no
// tiene imagen (start), el modelo es la imagen: arranca abierto y no hay "Ver la imagen".
import { faCube, faImage } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { View3D } from '@/lib/modelos'
import type { Mode, Viewer } from '@/lib/visor3d'
import { Fa } from './Fa'

export type Labels3D = {
  open: string
  back: string
  loading: string
  error: string
  hint: string
  alone: string
  worn: string
  anims: Record<string, string>
}

export default function Visor3D({ view, labels, start = false, children }: { view: View3D; labels: Labels3D; start?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(start)
  if (!open) {
    return (
      <>
        {children}
        <button type="button" className="button-b button-sm visor3d-open" onClick={() => setOpen(true)}>
          <Fa icon={faCube} /> {labels.open}
        </button>
      </>
    )
  }
  return <Stage view={view} labels={labels} onClose={start ? undefined : () => setOpen(false)} />
}

function Stage({ view, labels, onClose }: { view: View3D; labels: Labels3D; onClose?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const viewer = useRef<Promise<Viewer> | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [mode, setMode] = useState<Mode>(view.kind === 'object' || view.kind === 'prop' ? 'alone' : 'worn')
  const [anims, setAnims] = useState<string[]>([])
  const [anim, setAnim] = useState<string | null>(null)

  // Un lienzo nuevo por visor: al cerrarlo se suelta su contexto de WebGL.
  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.className = 'visor3d-canvas'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', labels.hint)
    box.current?.prepend(canvas)
    const p = import('@/lib/visor3d').then(({ createViewer }) => createViewer(canvas, view))
    viewer.current = p
    return () => {
      p.then((v) => v.dispose(), () => {}).finally(() => canvas.remove())
    }
  }, [view, labels.hint])

  useEffect(() => {
    let alive = true
    setState('loading')
    viewer.current
      ?.then((v) => v.show(mode))
      .then(
        (s) => {
          if (!alive) return
          setAnims(s.anims)
          setAnim(s.anim)
          setState('ready')
        },
        (e) => {
          console.error(e)
          if (alive) setState('error')
        },
      )
    return () => {
      alive = false
    }
  }, [mode, view])

  function pick(a: string) {
    setAnim(a)
    viewer.current?.then((v) => v.play(a))
  }

  return (
    // las criaturas son más anchas que altas: el visor también
    <div className={`visor3d${view.kind === 'creature' ? ' visor3d-wide' : ''}`}>
      <div className="visor3d-stage" ref={box}>
        {state !== 'ready' && (
          <div className="visor3d-status" role="status">
            {state === 'loading' ? labels.loading : labels.error}
          </div>
        )}
      </div>
      {view.kind === 'object' && (
        <div className="visor3d-bar">
          {(['alone', 'worn'] as const).map((m) => (
            <button key={m} type="button" className="visor3d-chip" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {labels[m]}
            </button>
          ))}
        </div>
      )}
      {anims.length > 1 && (
        <div className="visor3d-bar">
          {anims.map((a) => (
            <button key={a} type="button" className="visor3d-chip" aria-pressed={anim === a} onClick={() => pick(a)}>
              {labels.anims[a] ?? a}
            </button>
          ))}
        </div>
      )}
      <div className="visor3d-foot">
        <span className="visor3d-hint">{labels.hint}</span>
        {onClose && (
          <button type="button" className="visor3d-back" onClick={onClose}>
            <Fa icon={faImage} /> {labels.back}
          </button>
        )}
      </div>
    </div>
  )
}
