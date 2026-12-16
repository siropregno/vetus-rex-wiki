// Todas las páginas en español: /, /controles, /objetos/, /objetos/<id>, ... (ver lib/routes.ts).
import { pageMetadata, renderPage, staticParams, type RouteProps } from '@/components/render'

export const dynamicParams = false
export const generateStaticParams = () => staticParams('es')
export const generateMetadata = (props: RouteProps) => pageMetadata('es', props)

export default function Page(props: RouteProps) {
  return renderPage('es', props)
}
