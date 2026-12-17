import { Fragment, type ReactNode } from 'react'

/** Llena "{name} es una misión que da {npc}." con nodos (el nombre en negrita, enlaces). */
export function fill(template: string, values: Record<string, ReactNode>): ReactNode {
  const parts = template.split(/\{(\w+)\}/)
  return parts.map((p, i) => <Fragment key={i}>{i % 2 === 1 ? (values[p] ?? `{${p}}`) : p}</Fragment>)
}
