// /datos/wiki-es.json: búsqueda, tooltips y página al azar (lib/client-data.ts).
import { clientData } from '@/lib/client-data'

export const dynamic = 'force-static'
export const GET = () => Response.json(clientData('es'))
