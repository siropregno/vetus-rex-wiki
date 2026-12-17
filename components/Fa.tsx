// Íconos de Font Awesome (los mismos paquetes que usa la web, vetus-rex-web), dibujados en el
// servidor como <svg>: sin el runtime de Font Awesome ni JavaScript en el navegador.
import type { IconDefinition } from '@fortawesome/free-solid-svg-icons'

export function Fa({ icon, className, label }: { icon: IconDefinition; className?: string; label?: string }) {
  const [width, height, , , path] = icon.icon
  const paths = Array.isArray(path) ? path : [path]
  return (
    <svg
      className={`fa ${className ?? ''}`}
      viewBox={`0 0 ${width} ${height}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {paths.map((d, i) => (
        <path key={i} fill="currentColor" d={d} />
      ))}
    </svg>
  )
}
