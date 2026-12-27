'use client'
// Tooltips de objetos y criaturas al pasar el mouse por un enlace con data-tip (Wowhead), con
// la cara del tooltip del juego (lib/game-tooltip.ts). Uno solo para toda la página: escucha en
// document. En pantallas táctiles no aparece (el toque va directo a la página).
import { useEffect, useRef, useState } from 'react'
import type { CreatureTip, ItemTip, Tip } from '@/lib/client-data'
import type { Lang } from '@/lib/model'
import { getClientData } from './client-data'

type State = { tip: Tip; x: number; y: number } | null

export default function Tooltips({ lang, useHint }: { lang: Lang; useHint: string }) {
  const [state, setState] = useState<State>(null)
  const box = useRef<HTMLDivElement>(null)
  const current = useRef<string | null>(null)

  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return
    // la fuente del juego se baja antes del primer tooltip, así no aparece con otra
    document.fonts?.load('14px "Fira Sans"').catch(() => {})
    function over(e: PointerEvent) {
      const el = (e.target as Element | null)?.closest?.('[data-tip]')
      if (!el) return
      const key = el.getAttribute('data-tip')!
      current.current = key
      getClientData(lang).then(
        (d) => {
          const tip = d.tips[key]
          if (tip && current.current === key) setState({ tip, x: e.clientX, y: e.clientY })
        },
        () => {},
      )
    }
    function move(e: PointerEvent) {
      if (current.current) setState((s) => (s ? { ...s, x: e.clientX, y: e.clientY } : s))
    }
    function out(e: PointerEvent) {
      const from = (e.target as Element | null)?.closest?.('[data-tip]')
      const to = (e.relatedTarget as Element | null)?.closest?.('[data-tip]')
      if (from && from !== to) {
        current.current = null
        setState(null)
      }
    }
    document.addEventListener('pointerover', over)
    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerout', out)
    return () => {
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerout', out)
    }
  }, [lang])

  // Que no se salga de la pantalla: a la derecha y abajo del mouse, o del otro lado si no entra.
  useEffect(() => {
    const el = box.current
    if (!el || !state) return
    const pad = 16
    const r = el.getBoundingClientRect()
    let x = state.x + pad
    let y = state.y + pad
    if (x + r.width > window.innerWidth - 8) x = Math.max(8, state.x - r.width - pad)
    if (y + r.height > window.innerHeight - 8) y = Math.max(8, state.y - r.height - pad)
    el.style.transform = `translate(${x}px, ${y}px)`
  }, [state])

  if (!state) return null
  const { tip } = state
  return (
    <div ref={box} className="tooltip" role="tooltip" style={{ transform: `translate(${state.x + 16}px, ${state.y + 16}px)` }}>
      {tip.kind === 'item' ? <ItemTooltip tip={tip} useHint={useHint} /> : <CreatureTooltip tip={tip} />}
    </div>
  )
}

const Lines = ({ lines, className }: { lines: string[]; className?: string }) =>
  lines.length > 0 ? (
    <div className={className}>
      {lines.map((l, i) => (
        <div key={i}>{l}</div>
      ))}
    </div>
  ) : null

/** El tooltip de un objeto, como el del juego (ItemTooltip.tscn): dos recuadros, arriba el
 *  ícono con el marco de su rareza y el nombre, abajo los datos y la rareza en cursiva. */
function ItemTooltip({ tip, useHint }: { tip: ItemTip; useHint: string }) {
  const g = tip.game
  return (
    <div className="gtip">
      <div className="gtip-panel gtip-head">
        {tip.icon && (
          <span className={`gtip-icon gf-${tip.rarity}`}>
            <img src={tip.icon} alt="" width={42} height={42} />
          </span>
        )}
        <div className="gtip-names">
          <div className={`gtip-name g-${tip.rarity}`}>{tip.name}</div>
          <div className="gtip-sub">{g.subtitle}</div>
        </div>
      </div>
      <div className="gtip-panel gtip-body">
        {!g.equipable && g.description && <p className="gtip-gray gtip-block">{g.description}</p>}
        <Lines lines={g.base} className="gtip-base" />
        {g.equipable && g.description && <p className="gtip-gray gtip-desc">{g.description}</p>}
        {(g.attributes.length > 0 || g.effects.length > 0 || g.info.length > 0) && (
          <div className="gtip-special">
            {/* la pasiva antes de los atributos, como en el juego */}
            {g.effects.length > 0 && (
              <div className={g.equipable ? undefined : 'gtip-block'}>
                {g.effects.map((l, i) => (
                  <div key={i}>{l}</div>
                ))}
                {g.hint && <div className="gtip-gray">{useHint}</div>}
              </div>
            )}
            <Lines lines={g.attributes} className="gtip-attr" />
            <Lines lines={g.info} />
          </div>
        )}
        <div className={`gtip-rarity g-${tip.rarity}`}>{tip.rarityName}</div>
      </div>
    </div>
  )
}

/** Las criaturas, en el mismo recuadro del juego. */
function CreatureTooltip({ tip }: { tip: CreatureTip }) {
  return (
    <div className="gtip">
      <div className="gtip-panel gtip-body">
        {tip.image && <img className="tooltip-image" src={tip.image} alt="" />}
        <div className="gtip-name">{tip.name}</div>
        <div className="gtip-sub">{tip.sub}</div>
        <dl className="tooltip-rows">
          {tip.rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
