// Layout raíz del sitio en español (en la raíz: /, /objetos/...). Hay dos layouts raíz, uno por
// idioma, para que <html lang> sea el correcto en cada página del sitio estático.
import type { ReactNode } from 'react'
import { rootMetadata, rootViewport, RootLayout } from '@/components/root'

export const metadata = rootMetadata('es')
export const viewport = rootViewport

export default function Layout({ children }: { children: ReactNode }) {
  return <RootLayout lang="es">{children}</RootLayout>
}
