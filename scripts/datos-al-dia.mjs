// ¿La wiki tiene los datos de la versión que juega la gente? Compara datos-juego.json (de qué build
// salió generado/) con el manifiesto que lee el launcher.
//
//   npm run eval:datos                             0 al día, 1 atrasada, 2 no se pudo saber
//   npm run eval:datos -- --anotar <commit>        después de exportar: guarda la build en datos-juego.json
//   npm run eval:datos -- --perdidas <es.json>     falla si la exportación nueva perdió páginas
//
// En GitHub Actions deja además atrasada= y commit= en GITHUB_OUTPUT (.github/workflows/datos.yml).
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const MANIFEST = process.env.JUEGO_MANIFEST ?? 'https://github.com/siropregno/vetus-rex-builds/releases/download/staging-latest/manifest.json'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const NOTE = path.join(ROOT, 'datos-juego.json')
const SECTIONS = ['items', 'creatures', 'zones', 'quests', 'recipes', 'npcs']

/** El mismo commit, aunque uno venga abreviado. */
export function sameCommit(a, b) {
  if (!/^[0-9a-f]{7,40}$/.test(a ?? '') || !/^[0-9a-f]{7,40}$/.test(b ?? '')) return false
  return a.startsWith(b) || b.startsWith(a)
}

/** Lo que se guarda en datos-juego.json. Solo si se exportó el commit que está publicado. */
export function note(published, exported) {
  if (!sameCommit(published.commit, exported)) {
    throw new Error(`se exportó ${exported} y los jugadores tienen ${published.commit} (build ${published.build}): exportá ese commit`)
  }
  return { version: published.version, build: published.build, commit: published.commit }
}

/** Las páginas que estaban y ya no están, como "creatures/pombero". Si un import falla, el exportador saca menos sin avisar. */
export function lost(before, after) {
  return SECTIONS.flatMap((s) => Object.keys(before[s] ?? {}).filter((id) => !after[s]?.[id]).map((id) => `${s}/${id}`))
}

const json = (file) => JSON.parse(readFileSync(file, 'utf-8'))

async function published() {
  const r = await fetch(MANIFEST, { signal: AbortSignal.timeout(30_000) })
  if (!r.ok) throw new Error(`el manifiesto del launcher respondió ${r.status}`)
  const m = await r.json()
  if (!/^[0-9a-f]{7,40}$/.test(m.commit ?? '')) throw new Error('el manifiesto del launcher no dice de qué commit es')
  return m
}

async function main([option, value]) {
  if (option === '--perdidas') {
    const gone = lost(json(value), json(path.join(ROOT, 'generado', 'datos', 'es.json')))
    if (gone.length) console.error(`Faltan páginas que estaban: ${gone.join(', ')}`)
    return gone.length ? 1 : 0
  }
  const game = await published()
  if (option === '--anotar') {
    writeFileSync(NOTE, JSON.stringify(note(game, value), null, 2) + '\n')
    console.log(`datos-juego.json: build ${game.build} (${game.commit})`)
    return 0
  }
  const mine = json(NOTE)
  const stale = !sameCommit(mine.commit, game.commit)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `atrasada=${stale}\ncommit=${game.commit}\n`)
  console.log(stale
    ? `Atrasada: la wiki es de la build ${mine.build} (${mine.commit}) y los jugadores tienen la ${game.build} (${game.commit}).`
    : `Al día: build ${game.build} (${game.commit}).`)
  return stale ? 1 : 0
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2)).catch((e) => {
    console.error(`datos-al-dia: ${e.message}`)
    return 2
  })
}
