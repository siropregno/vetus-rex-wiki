// El ícono de cada sección (en el menú, la portada y las fichas sin imagen).
import {
  faDragon,
  faGem,
  faHammer,
  faKeyboard,
  faMapLocationDot,
  faScroll,
  faUsers,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons'
import type { Section } from '@/lib/model'

export const SECTION_ICON: Record<Section | 'controls', IconDefinition> = {
  items: faGem,
  creatures: faDragon,
  zones: faMapLocationDot,
  quests: faScroll,
  recipes: faHammer,
  npcs: faUsers,
  controls: faKeyboard,
}
