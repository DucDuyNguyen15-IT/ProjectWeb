// Cảnh 3D đầu trang chủ, viết bằng Three.js. File này chỉ được tải khi Hero3D.jsx cần tới (import động).
// Mô hình hero.glb dựng bằng tools/blender/gradstudio.py; ảnh trên các khung là ảnh mẫu từ API.
//
// Three.js cần ba thứ: scene (chứa vật và đèn), camera (nhìn từ đâu) và renderer (vẽ ra <canvas>).
// Mỗi khung hình: tính lại vị trí mọi vật theo thời gian trôi qua (dt, giây) rồi vẽ.
import {
  ACESFilmicToneMapping,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TextureLoader,
  Timer,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import heroUrl from '../../assets/3d/hero.glb?url'

const HEAD = 1.575 // độ cao vành mũ khi đội trên đầu, khớp với person() trong gradstudio.py
const GRAVITY = 6.5
const CONFETTI = 90
const CONFETTI_COLORS = ['#c9a46a', '#e0c48f', '#e58a7b', '#fffdf9', '#7f9fa8']

const lerp = (from, to, k) => from + (to - from) * k
/** Tiến dần tới đích, mượt như nhau dù máy vẽ 30 hay 120 khung hình mỗi giây. */
const ease = (from, to, speed, dt) => lerp(from, to, 1 - Math.exp(-speed * dt))
const spread = (n) => (Math.random() - 0.5) * n

function roundedRect(w, h, r) {
  const s = new Shape()
  const [x, y] = [w / 2, h / 2]
  s.moveTo(-x + r, -y)
    .lineTo(x - r, -y)
    .quadraticCurveTo(x, -y, x, -y + r)
  s.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r)
  s.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y)
  return new ShapeGeometry(s)
}

/** Một khung ảnh: viền giấy trắng và ảnh mẫu dán phía trước. */
function photoFrame(url, paper) {
  const frame = new Group()
  frame.add(new Mesh(roundedRect(1.02, 0.74, 0.05), paper))
  new TextureLoader().load(url, (texture) => {
    texture.colorSpace = SRGBColorSpace
    const photo = new Mesh(new PlaneGeometry(0.93, 0.62), new MeshBasicMaterial({ map: texture, toneMapped: false }))
    photo.position.z = 0.006
    frame.add(photo)
  })
  return frame
}

/**
 * Dựng cảnh vào canvas. photos: danh sách URL ảnh mẫu.
 * Trả về { toss, dispose }: tung mũ, và dọn bộ nhớ card đồ họa khi rời trang.
 */
export async function createHeroScene(canvas, photos) {
  const { scene: model } = await new GLTFLoader().loadAsync(heroUrl)

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true

  const scene = new Scene()
  // Môi trường phản chiếu: nhờ nó mà phần vàng (tua mũ, viền máy ảnh) trông như kim loại.
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.04).texture
  scene.environmentIntensity = 0.45
  room.dispose()
  pmrem.dispose()

  const camera = new PerspectiveCamera(32, 1, 0.1, 40)

  scene.add(new HemisphereLight('#fff3df', '#5a4534', 1.1))
  const sun = new DirectionalLight('#ffe2b8', 2.6)
  sun.position.set(-3, 5, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -2.5
  sun.shadow.camera.right = sun.shadow.camera.top = 2.5
  sun.shadow.radius = 6
  sun.shadow.normalBias = 0.03
  const rim = new DirectionalLight('#e0c48f', 1.6)
  rim.position.set(3, 3, -4)
  scene.add(sun, rim)

  // Mọi vật nằm trong world để cùng xoay theo chuột và theo cuộn trang.
  const world = new Group()
  scene.add(world)
  model.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true
  })
  const [graduate, cap, diploma, studioCamera] = ['graduate', 'cap', 'diploma', 'camera'].map((n) =>
    model.getObjectByName(n),
  )

  const girl = new Group()
  diploma.position.set(-0.02, 0.9, 0.47)
  diploma.rotation.z = -0.25
  diploma.scale.setScalar(0.8)
  cap.position.set(0, HEAD, -0.03)
  cap.rotation.x = 0.1
  girl.add(graduate, diploma, cap)

  const stone = new MeshStandardMaterial({ color: '#6b4a20', roughness: 0.8 })
  const top = new MeshStandardMaterial({ color: '#f1e8dc', roughness: 0.9 })
  const base = new Mesh(new CylinderGeometry(1.0, 1.06, 0.16, 64), stone)
  const step = new Mesh(new CylinderGeometry(0.82, 0.82, 0.1, 64), top)
  base.position.y = -0.18
  step.position.y = -0.05
  base.receiveShadow = step.receiveShadow = true

  studioCamera.position.set(-1.2, 0.62, 0.55)
  studioCamera.scale.setScalar(0.72)
  world.add(girl, base, step, studioCamera)

  // Các khung ảnh bay vòng quanh nhân vật.
  const paper = new MeshStandardMaterial({ color: '#fffdf9', roughness: 0.8, side: 2 })
  const ring = new Group()
  ring.position.y = 1.25
  ring.rotation.z = -0.1
  const frames = photos.map((url) => photoFrame(url, paper))
  if (frames.length) ring.add(...frames)
  world.add(ring)

  // Hoa giấy: một InstancedMesh vẽ cả 90 mảnh trong một lần gọi card đồ họa.
  const confetti = new InstancedMesh(
    new PlaneGeometry(0.06, 0.035),
    new MeshStandardMaterial({ side: 2, roughness: 0.4 }),
    CONFETTI,
  )
  const bits = Array.from({ length: CONFETTI }, (_, i) => {
    confetti.setColorAt(i, new Color(CONFETTI_COLORS[i % CONFETTI_COLORS.length]))
    return { x: spread(5), y: Math.random() * 4, z: spread(3), vx: 0, vy: 0, vz: 0, spin: 1 + Math.random() * 2 }
  })
  confetti.frustumCulled = false
  scene.add(confetti)
  const helper = new Object3D()

  const pointer = { x: 0, y: 0 }
  const flight = { on: false, speed: 0 }
  let scroll = 0

  function toss() {
    if (flight.on) return
    flight.on = true
    flight.speed = 3.5
    for (const b of bits.slice(0, 60)) {
      Object.assign(b, {
        x: spread(0.6),
        y: 1.9,
        z: spread(0.6),
        vx: spread(4),
        vy: 2 + Math.random() * 3,
        vz: spread(3),
      })
    }
  }

  function update(dt, t) {
    world.rotation.y = ease(world.rotation.y, pointer.x * 0.35 + scroll * 0.9, 4, dt)
    world.rotation.x = ease(world.rotation.x, pointer.y * 0.08, 4, dt)

    girl.rotation.y = Math.sin(t * 0.7) * 0.08
    girl.rotation.z = Math.sin(t * 1.4) * 0.018
    studioCamera.position.y = 0.62 + Math.sin(t * 1.1) * 0.07
    studioCamera.rotation.set(0.1, 0.5 + Math.sin(t * 0.6) * 0.2, 0.12)

    frames.forEach((f, i) => {
      const a = (i / frames.length) * Math.PI * 2 + t * 0.16
      f.position.set(
        Math.sin(a) * 1.7,
        Math.sin(t * 0.8 + i * 1.7) * 0.12 + (i % 2 ? 0.34 : -0.16),
        Math.cos(a) * 1.45 - 0.35,
      )
      f.rotation.set(0, Math.sin(a) * 0.45, Math.sin(t * 0.5 + i) * 0.05)
      // Khung bay tới trước mặt nhân vật thì thu nhỏ rồi lướt qua ở phía dưới, không che mặt.
      const front = Math.max(0, Math.cos(a))
      f.position.y -= front * 1.15
      f.scale.setScalar(1 - front * 0.45)
    })

    if (flight.on) {
      flight.speed -= GRAVITY * dt
      cap.position.y += flight.speed * dt
      cap.rotation.y += dt * 7
      cap.rotation.x = 0.1 + Math.sin((cap.position.y - HEAD) * 2.2) * 0.5
      if (cap.position.y <= HEAD) {
        flight.on = false
        cap.position.y = HEAD
        cap.rotation.set(0.1, 0, 0)
      }
    }

    bits.forEach((b, i) => {
      b.vx *= 1 - 1.6 * dt
      b.vz *= 1 - 1.6 * dt
      b.vy = Math.max(b.vy - GRAVITY * dt, -0.32)
      b.x += (b.vx + Math.sin(t + i) * 0.08) * dt
      b.y += b.vy * dt
      b.z += b.vz * dt
      if (b.y < -0.6) Object.assign(b, { x: spread(5), y: 3.2, z: spread(3), vx: 0, vy: 0, vz: 0 })
      helper.position.set(b.x, b.y, b.z)
      helper.rotation.set(t * b.spin + i, t * b.spin * 0.7, i)
      helper.updateMatrix()
      confetti.setMatrixAt(i, helper.matrix)
    })
    confetti.instanceMatrix.needsUpdate = true
  }

  // Canvas đổi cỡ: giữ tỉ lệ hình, và lùi camera khi khung hẹp để không cắt mất khung ảnh.
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const distance = Math.max(6.2, 5.5 / camera.aspect)
    camera.position.set(0, 1.55, distance)
    camera.lookAt(0, 1.12, 0)
    camera.updateProjectionMatrix()
  }

  const onPointer = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  const onScroll = () => {
    // 0 khi cảnh ở giữa màn hình (hoặc bên dưới), 1 khi đã cuộn lên hết một màn.
    const { top, height } = canvas.getBoundingClientRect()
    scroll = Math.min(Math.max(0.5 - (top + height / 2) / window.innerHeight, 0), 1)
  }
  const sizeWatch = new ResizeObserver(resize)
  sizeWatch.observe(canvas.parentElement)
  // Cuộn qua khỏi hero thì ngừng vẽ, để không tốn pin.
  const viewWatch = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? frame : null))
  window.addEventListener('pointermove', onPointer, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })

  const timer = new Timer()
  timer.connect(document)
  function frame(now) {
    timer.update(now)
    update(Math.min(timer.getDelta(), 0.05), timer.getElapsed())
    renderer.render(scene, camera)
  }

  resize()
  onScroll()
  update(0, 0)
  renderer.render(scene, camera)
  viewWatch.observe(canvas)

  function dispose() {
    renderer.setAnimationLoop(null)
    sizeWatch.disconnect()
    viewWatch.disconnect()
    timer.dispose()
    window.removeEventListener('pointermove', onPointer)
    window.removeEventListener('scroll', onScroll)
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
    })
    scene.environment.dispose()
    confetti.dispose()
    renderer.dispose()
  }
  return { toss, dispose }
}
