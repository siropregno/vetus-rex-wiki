// Todas las páginas en inglés: /en/, /en/controls, /en/items/, /en/items/<id>, ... (ver lib/routes.ts).
import { pageMetadata, renderPage, staticParams, type RouteProps } from '@/components/render'

export const dynamicParams = false
export const generateStaticParams = () => staticParams('en')
export const generateMetadata = (props: RouteProps) => pageMetadata('en', props)

export default function Page(props: RouteProps) {
  return renderPage('en', props)
}
