// Layout raíz del sitio en inglés (/en/...). Ver app/(es)/layout.tsx.
import type { ReactNode } from 'react'
import { rootMetadata, rootViewport, RootLayout } from '@/components/root'

export const metadata = rootMetadata('en')
export const viewport = rootViewport

export default function Layout({ children }: { children: ReactNode }) {
  return <RootLayout lang="en">{children}</RootLayout>
}
