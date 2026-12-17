// El visor 3D (three.js): un objeto, una criatura o un personaje vestido, con sus animaciones.
// Solo navegador: lo carga components/Visor3D.tsx recién cuando alguien aprieta "Ver en 3D",
// así three.js no pesa en las páginas que nadie mira en 3D.
//
// El personaje se arma como en el juego: el cuerpo con esqueleto y, colgados de sus enganches
// (…_container), la cara, el pelo, el casco y el arma. La piel es una textura de sombras teñida
// con el tono elegido (body_layers.gdshader en el juego) y la ropa va pintada encima.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import type { CharacterData, Look, View3D } from './modelos'

export type Mode = 'alone' | 'worn'
export type Shown = { anims: string[]; anim: string | null }
export type Viewer = {
  /** Muestra el objeto solo o puesto (los demás casos tienen una sola forma). */
  show(mode: Mode): Promise<Shown>
  play(anim: string): void
  dispose(): void
}

// Las animaciones del personaje que ofrece cada caso, y el clip de cada una según el arma.
const CHAR_ANIMS_WEAPON = ['idle', 'combat', 'attack']
const CHAR_ANIMS_WORN = ['idle', 'run', 'combat']
const MOB_ORDER = ['idle', 'walk', 'attack', 'get_hit', 'dies']

function clipFor(anim: string, w: Look['weapon']): string {
  const bow = w?.type === 'bow'
  const two = w?.twoHanded || w?.type === 'staff'
  switch (anim) {
    case 'combat':
      return bow ? 'idle_combat_bow' : two ? 'idle_combat_twohands' : 'idle_combat'
    case 'attack':
      return bow ? 'attack_bow' : w?.spear ? 'attack_stab' : two ? 'attack_twohands' : 'attack'
    case 'run':
      return 'runfront'
    default:
      return 'idle'
  }
}

// Lo que se baja queda en memoria para toda la página: reabrir el visor no vuelve a bajar nada.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const gltfs = new Map<string, Promise<GLTF>>()
const bitmaps = new Map<string, Promise<ImageBitmap>>()
const textures = new Map<string, Promise<THREE.CanvasTexture>>()

function gltf(url: string): Promise<GLTF> {
  if (!gltfs.has(url)) {
    const p = loader.loadAsync(url)
    p.catch(() => gltfs.delete(url))
    gltfs.set(url, p)
  }
  return gltfs.get(url)!
}

function bitmap(url: string): Promise<ImageBitmap> {
  if (!bitmaps.has(url)) {
    const p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${url}`)
      return r.blob().then((b) => createImageBitmap(b))
    })
    p.catch(() => bitmaps.delete(url))
    bitmaps.set(url, p)
  }
  return bitmaps.get(url)!
}

/** Piel (sombras × tono) abajo y ropa o dibujo encima, en una sola textura. */
function layered(shade: string, tone: string, top: string | null): Promise<THREE.CanvasTexture> {
  const key = `${shade}|${tone}|${top}`
  if (!textures.has(key)) {
    textures.set(
      key,
      Promise.all([bitmap(shade), top ? bitmap(top) : null]).then(([a, b]) => {
        const w = (b ?? a).width
        const h = (b ?? a).height
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const x = c.getContext('2d')!
        x.drawImage(a, 0, 0, w, h)
        x.globalCompositeOperation = 'multiply'
        x.fillStyle = tone
        x.fillRect(0, 0, w, h)
        x.globalCompositeOperation = 'destination-in'
        x.drawImage(a, 0, 0, w, h)
        x.globalCompositeOperation = 'source-over'
        if (b) x.drawImage(b, 0, 0, w, h)
        const t = new THREE.CanvasTexture(c)
        t.flipY = false
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 4
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        return t
      }),
    )
  }
  return textures.get(key)!
}

const skinMat = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, alphaTest: 0.7, side: THREE.DoubleSide, roughness: 1, metalness: 0 })

function eachMesh(o: THREE.Object3D, f: (m: THREE.Mesh) => void) {
  o.traverse((x) => {
    if ((x as THREE.Mesh).isMesh) f(x as THREE.Mesh)
  })
}

/** Copia propia de los materiales, y sin transparencias: con recorte se ve igual y sin errores de orden. */
function own(o: THREE.Object3D): THREE.Object3D {
  eachMesh(o, (m) => {
    const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((mat) => {
      const c = mat.clone()
      if (c.transparent) {
        c.transparent = false
        c.alphaTest = 0.5
        c.depthWrite = true
      }
      return c
    })
    m.material = Array.isArray(m.material) ? mats : mats[0]
  })
  return o
}

async function model(url: string): Promise<THREE.Object3D> {
  return own((await gltf(url)).scene.clone(true))
}

type Built = { root: THREE.Object3D; mixer: THREE.AnimationMixer; clips: THREE.AnimationClip[]; weapon?: THREE.Object3D; parts: Record<string, THREE.Object3D> }

async function character(ch: CharacterData, look: Look): Promise<Built> {
  const g = await gltf(ch.model)
  const root = SkeletonUtils.clone(g.scene)
  const parts: Record<string, THREE.Object3D> = {}
  const body: THREE.Mesh[] = []
  root.traverse((o) => {
    if (o.name.endsWith('_container')) parts[o.name] = o
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) body.push(o as THREE.Mesh)
  })
  const tone = ch.skinTones[look.skin] ?? ch.skinTones[0]
  // las tres capas del cuerpo, en el orden del modelo: pecho, guantes, piernas
  const maps = await Promise.all(body.map((_, i) => layered(ch.skinShade, tone, look.outfit[i] ?? ch.outfitBase)))
  body.forEach((m, i) => (m.material = skinMat(maps[i])))

  const face = ch.faces[look.face] ?? ch.faces[0]
  const [head, faceMap] = await Promise.all([model(face.model), layered(face.shade, tone, face.drawing)])
  eachMesh(head, (m) => (m.material = skinMat(faceMap)))
  parts.head_face_container?.add(head)

  if (look.head) parts.head_container?.add(await model(look.head))
  else if (look.hair && ch.hairStyles[look.hair]) {
    // el casco tapa el pelo, como en el juego
    const hair = await model(ch.hairStyles[look.hair])
    eachMesh(hair, (m) => (m.material as THREE.MeshStandardMaterial).color?.set(ch.hairColors[look.hairColor] ?? ch.hairColors[0]))
    parts.head_hair_container?.add(hair)
  }
  let weapon: THREE.Object3D | undefined
  if (look.weapon) {
    weapon = await model(look.weapon.model)
    if (look.weapon.glow) {
      const l = new THREE.PointLight(look.weapon.glow, 0.25, 0.7)
      l.position.y = 0.5
      weapon.add(l)
    }
  }
  for (const p of look.props ?? []) {
    const o = await model(p.model)
    const t = p.transform
    // Transform3D de Godot: base por columnas (x, y, z) y después el origen
    const m = new THREE.Matrix4().set(t[0], t[3], t[6], t[9], t[1], t[4], t[7], t[10], t[2], t[5], t[8], t[11], 0, 0, 0, 1)
    m.decompose(o.position, o.quaternion, o.scale)
    ;(parts[p.container] ?? root).add(o)
  }
  return { root, mixer: new THREE.AnimationMixer(root), clips: g.animations, weapon, parts }
}

async function creature(url: string): Promise<Built> {
  const g = await gltf(url)
  const root = own(SkeletonUtils.clone(g.scene))
  return { root, mixer: new THREE.AnimationMixer(root), clips: g.animations, parts: {} }
}

export async function createViewer(canvas: HTMLCanvasElement, view: View3D): Promise<Viewer> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 200)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.enablePan = false
  controls.autoRotateSpeed = 1.6
  controls.addEventListener('start', () => (controls.autoRotate = false))
  scene.add(new THREE.HemisphereLight(0xfff1d6, 0x3a2a1a, 2.1))
  const key = new THREE.DirectionalLight(0xffe2b0, 2.6)
  key.position.set(2, 4, 3)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x9fc4ff, 0.9)
  rim.position.set(-3, 2, -3)
  scene.add(rim)

  // sombra de contacto: un círculo difuso en el piso
  const sc = document.createElement('canvas')
  sc.width = sc.height = 128
  const sx = sc.getContext('2d')!
  const grad = sx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(0,0,0,.55)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  sx.fillStyle = grad
  sx.fillRect(0, 0, 128, 128)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }))
  shadow.rotation.x = -Math.PI / 2
  scene.add(shadow)

  let content: THREE.Object3D = new THREE.Group()
  scene.add(content)
  let built: Built | null = null
  let action: THREE.AnimationAction | null = null
  const timer = new THREE.Timer()

  // el lienzo sigue a su tamaño en pantalla, revisado en cada cuadro
  function resize() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const pr = renderer.getPixelRatio()
    if (!w || !h || (canvas.width === Math.floor(w * pr) && canvas.height === Math.floor(h * pr))) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  function loop(time: number) {
    resize()
    timer.update(time)
    // tope de 0,1 s: al volver a la pantalla (o de otra pestaña) no salta media animación
    const dt = Math.min(timer.getDelta(), 0.1)
    built?.mixer.update(dt)
    controls.update()
    renderer.render(scene, camera)
  }
  // fuera de la pantalla no dibuja
  const io = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? loop : null))
  io.observe(canvas)

  function frame(obj: THREE.Object3D, side: boolean, pad: number) {
    resize()
    obj.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(obj, true)
    const size = box.getSize(new THREE.Vector3())
    const c = box.getCenter(new THREE.Vector3())
    // en un lienzo angosto, lo ancho necesita más distancia
    const r = Math.max(size.y, (Math.max(size.x, size.z) * 0.9) / Math.min(camera.aspect || 1, 1)) * pad
    const d = r / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))
    controls.target.set(c.x, c.y - size.y * 0.04, c.z)
    camera.position.set(c.x + (side ? d * 0.75 : d * 0.32), c.y + size.y * 0.12, c.z + (side ? d * 0.65 : d * 0.95))
    camera.near = d / 100
    camera.far = d * 20
    camera.updateProjectionMatrix()
    controls.minDistance = d * 0.3
    controls.maxDistance = d * 3
    shadow.position.set(c.x, box.min.y + 0.002, c.z)
    shadow.scale.setScalar(Math.max(size.x, size.z) * 1.6 + 0.05)
  }

  function setContent(o: THREE.Object3D) {
    scene.remove(content)
    content = o
    scene.add(o)
  }

  function play(anim: string) {
    if (!built) return
    const look = 'look' in view ? view.look : undefined
    const name = view.kind === 'creature' ? anim : clipFor(anim, look?.weapon)
    const clip = THREE.AnimationClip.findByName(built.clips, name) ?? THREE.AnimationClip.findByName(built.clips, 'idle')
    if (built.weapon && look?.weapon) {
      // envainada en reposo, en la mano para lo demás
      const hand = look.weapon.offHand ? 'hand_l' : 'hand_r'
      const to = built.parts[anim === 'idle' ? `${hand}_hold_container` : `${hand}_container`]
      to?.add(built.weapon)
    }
    if (!clip) return
    const next = built.mixer.clipAction(clip)
    next.reset()
    if (anim === 'dies') {
      next.setLoop(THREE.LoopOnce, 1)
      next.clampWhenFinished = true
    } else next.setLoop(THREE.LoopRepeat, Infinity)
    next.play()
    if (action && action !== next) next.crossFadeFrom(action, 0.25, false)
    action = next
  }

  async function show(mode: Mode): Promise<Shown> {
    let shown: Shown
    let side = false
    if (view.kind === 'prop' || (view.kind === 'object' && mode === 'alone')) {
      const o = await model(view.model)
      if (view.kind === 'object' && view.glow) {
        const l = new THREE.PointLight(view.glow, 0.25, 0.7)
        l.position.y = 0.5
        o.add(l)
      }
      built = null
      action = null
      setContent(o)
      controls.autoRotate = true
      frame(o, true, 1.3)
      return { anims: [], anim: null }
    }
    if (view.kind === 'creature') {
      built = await creature(view.model)
      const anims = MOB_ORDER.filter((a) => view.animations.includes(a))
      shown = { anims, anim: anims[0] ?? null }
      side = true
    } else {
      built = await character(view.character, view.look)
      const anims = view.kind === 'npc' ? [] : view.look.weapon ? CHAR_ANIMS_WEAPON : CHAR_ANIMS_WORN
      shown = { anims, anim: view.look.weapon ? 'combat' : 'idle' }
    }
    action = null
    setContent(built.root)
    controls.autoRotate = false
    play(shown.anim ?? 'idle')
    built.mixer.update(0.01)
    frame(built.root, side, side ? 1.15 : 1.3)
    return shown
  }

  return {
    show,
    play,
    dispose() {
      io.disconnect()
      renderer.setAnimationLoop(null)
      controls.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
