// Cảnh 3D của trang chủ, viết bằng Three.js. File này chỉ được tải khi Story.jsx cần tới (import động).
// Cảnh có 5 chặng: 0 lời chào, 1 tư vấn, 2 chốt lịch, 3 chụp ảnh, 4 nhận ảnh. Cuộn trang đưa cảnh qua từng chặng.
// Mô hình hero.glb dựng bằng tools/blender/gradstudio.py; ảnh trên các khung là ảnh mẫu từ API.
//
// Three.js cần ba thứ: scene (chứa vật và đèn), camera (nhìn từ đâu) và renderer (vẽ ra <canvas>).
// Mỗi khung hình: tính lại vị trí mọi vật theo thời gian trôi qua (dt, giây) rồi vẽ.
import {
  ACESFilmicToneMapping,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Float32BufferAttribute,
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
  PointLight,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Timer,
  Vector2,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import heroUrl from '../../assets/3d/hero.glb?url'

const HEAD = 1.575 // độ cao vành mũ khi đội trên đầu, khớp với person() trong gradstudio.py
const GRAVITY = 6.5
const CONFETTI = 110
const DUST = 160
const CONFETTI_COLORS = ['#c9a46a', '#e0c48f', '#e58a7b', '#fffdf9', '#7f9fa8']

// Góc máy của từng chặng: yaw (góc xoay quanh nhân vật, radian), dist (khoảng cách), y (độ cao nhìn vào).
const SHOTS = [
  { yaw: 0, dist: 6.4, y: 1.08 },
  { yaw: 0.3, dist: 5.7, y: 1.2 },
  { yaw: -0.22, dist: 5.6, y: 1.15 },
  { yaw: 0.42, dist: 5.6, y: 1.05 },
  { yaw: 0, dist: 6.4, y: 1.2 },
]

const lerp = (from, to, k) => from + (to - from) * k
/** Tiến dần tới đích, mượt như nhau dù máy vẽ 30 hay 120 khung hình mỗi giây. */
const ease = (from, to, speed, dt) => lerp(from, to, 1 - Math.exp(-speed * dt))
const spread = (n) => (Math.random() - 0.5) * n

/** 1 khi đang ở đúng chặng i, giảm mượt về 0 khi rời đi. */
function weight(stage, i) {
  const k = Math.min(Math.max(1.35 - Math.abs(stage - i) * 1.9, 0), 1)
  return k * k * (3 - 2 * k)
}
/** Giá trị của một thông số góc máy ở chặng lẻ (vd. 1.4 nằm giữa chặng 1 và 2). */
function shotAt(stage, key) {
  const i = Math.min(Math.floor(stage), SHOTS.length - 2)
  return lerp(SHOTS[i][key], SHOTS[i + 1][key], stage - i)
}

function roundedRect(w, h, r) {
  const s = new Shape()
  const [x, y] = [w / 2, h / 2]
  s.moveTo(-x + r, -y)
    .lineTo(x - r, -y)
    .quadraticCurveTo(x, -y, x, -y + r)
  s.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r)
  s.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y)
  return s
}

/** Một khung ảnh: viền giấy trắng và ảnh mẫu dán phía trước. */
function photoFrame(url, paper) {
  const frame = new Group()
  frame.add(new Mesh(new ShapeGeometry(roundedRect(1.02, 0.74, 0.05)), paper))
  new TextureLoader().load(url, (texture) => {
    texture.colorSpace = SRGBColorSpace
    const photo = new Mesh(new PlaneGeometry(0.93, 0.62), new MeshBasicMaterial({ map: texture, toneMapped: false }))
    photo.position.z = 0.006
    frame.add(photo)
  })
  return frame
}

/** Bong bóng chat 3D có ba chấm "đang gõ". */
function chatBubble(color, dotColor) {
  const bubble = new Group()
  const solid = { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }
  const skin = new MeshStandardMaterial({ color, roughness: 0.45 })
  const body = new Mesh(new ExtrudeGeometry(roundedRect(0.86, 0.46, 0.2), solid), skin)
  const tail = new Shape()
  tail.moveTo(-0.3, -0.1).lineTo(-0.36, -0.36).lineTo(-0.06, -0.2)
  bubble.add(body, new Mesh(new ExtrudeGeometry(tail, solid), skin))
  const ink = new MeshStandardMaterial({ color: dotColor, roughness: 0.4 })
  const dots = [-0.2, 0, 0.2].map((x) => {
    const dot = new Mesh(new SphereGeometry(0.055, 20, 16), ink)
    dot.position.set(x, 0, 0.12)
    return dot
  })
  bubble.add(...dots)
  bubble.userData.dots = dots
  return bubble
}

/** Tờ lịch 3D: 5 x 4 ô ngày, một ô vàng là ngày đã giữ. */
function wallCalendar() {
  const calendar = new Group()
  const paper = new MeshStandardMaterial({ color: '#fffdf9', roughness: 0.7 })
  const gold = new MeshStandardMaterial({ color: '#c9a46a', roughness: 0.3, metalness: 0.5 })
  const cell = new MeshStandardMaterial({ color: '#eadfce', roughness: 0.8 })
  const part = (w, h, d, material, x, y, z) => {
    const m = new Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.4), material)
    m.position.set(x, y, z)
    calendar.add(m)
    return m
  }
  part(1.3, 1.2, 0.09, paper, 0, 0, 0)
  part(1.3, 0.24, 0.12, new MeshStandardMaterial({ color: '#8a5e25', roughness: 0.5 }), 0, 0.5, 0.01)
  for (const x of [-0.38, 0.38]) part(0.06, 0.24, 0.06, gold, x, 0.64, 0.05)
  for (let i = 0; i < 20; i++) {
    if (i !== 13) part(0.17, 0.13, 0.03, cell, -0.46 + (i % 5) * 0.23, 0.24 - Math.floor(i / 5) * 0.2, 0.05)
  }
  calendar.userData.day = part(0.21, 0.17, 0.08, gold, 0.23, -0.16, 0.09)
  return calendar
}

/**
 * Dựng cảnh vào canvas. photos: danh sách URL ảnh mẫu.
 * root: khối trang chứa cảnh; mỗi phần tử [data-chapter] bên trong là một chặng cuộn. Bấm vào nhân vật thì tung mũ.
 * Trả về hàm dọn bộ nhớ card đồ họa và các bộ nghe sự kiện khi rời trang.
 */
export async function createHeroScene(canvas, photos, root) {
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
  // Vùng bấm vô hình ôm quanh nhân vật: dễ trúng hơn và rẻ hơn dò từng tam giác của mô hình.
  const touch = new Mesh(new CylinderGeometry(0.42, 0.62, 1.95, 12), new MeshBasicMaterial())
  touch.position.y = 0.95
  touch.visible = false
  girl.add(graduate, diploma, cap, touch)

  const stone = new MeshStandardMaterial({ color: '#6b4a20', roughness: 0.8 })
  const top = new MeshStandardMaterial({ color: '#f1e8dc', roughness: 0.9 })
  const base = new Mesh(new CylinderGeometry(1.0, 1.06, 0.16, 64), stone)
  const step = new Mesh(new CylinderGeometry(0.82, 0.82, 0.1, 64), top)
  base.position.y = -0.18
  step.position.y = -0.05
  base.receiveShadow = step.receiveShadow = true

  world.add(girl, base, step, studioCamera)

  const bubbles = [chatBubble('#fffdf9', '#8a5e25'), chatBubble('#c9a46a', '#2b2118')]
  bubbles[1].children.slice(0, 2).forEach((m) => (m.rotation.y = Math.PI)) // đuôi bong bóng quay về phía bên kia
  const calendar = wallCalendar()
  world.add(...bubbles, calendar)
  // Đèn flash của máy ảnh ở chặng chụp ảnh.
  const flash = new PointLight('#fff6e6', 0, 6, 1.6)
  world.add(flash)

  // Các khung ảnh bay vòng quanh nhân vật.
  const paper = new MeshStandardMaterial({ color: '#fffdf9', roughness: 0.8, side: 2 })
  const ring = new Group()
  ring.position.y = 1.25
  ring.rotation.z = -0.1
  const frames = photos.map((url) => photoFrame(url, paper))
  if (frames.length) ring.add(...frames)
  world.add(ring)

  // Bụi vàng lơ lửng làm nền, có chiều sâu khi góc máy đổi.
  const dust = new Points(
    new BufferGeometry().setAttribute(
      'position',
      new Float32BufferAttribute(
        Array.from({ length: DUST }, () => [spread(11), 0.2 + Math.random() * 4, spread(6) - 1]).flat(),
        3,
      ),
    ),
    new PointsMaterial({ color: '#e0c48f', size: 0.022, transparent: true, opacity: 0.6, depthWrite: false }),
  )
  scene.add(dust)

  // Hoa giấy chỉ bung ra khi tung mũ. Một InstancedMesh vẽ mọi mảnh trong một lần gọi card đồ họa.
  const confetti = new InstancedMesh(
    new PlaneGeometry(0.06, 0.035),
    new MeshStandardMaterial({ side: 2, roughness: 0.4 }),
    CONFETTI,
  )
  const bits = Array.from({ length: CONFETTI }, (_, i) => {
    confetti.setColorAt(i, new Color(CONFETTI_COLORS[i % CONFETTI_COLORS.length]))
    return { x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, spin: 1 + Math.random() * 2 }
  })
  confetti.frustumCulled = false
  scene.add(confetti)
  const helper = new Object3D()

  const chapters = [...root.querySelectorAll('[data-chapter]')]
  const pointer = { x: 0, y: 0 }
  const flight = { on: false, speed: 0 }
  const view = { w: 1, h: 1, wide: true }
  let stage = 0 // chặng đang hiện, đuổi theo goal cho mượt
  let goal = 0
  let hover = 0
  let hovered = false
  let celebrated = false

  function toss() {
    if (flight.on) return
    flight.on = true
    flight.speed = 3.7
    for (const b of bits) {
      Object.assign(b, {
        x: girl.position.x + spread(0.6),
        y: 1.9,
        z: spread(0.6),
        vx: spread(5),
        vy: 2 + Math.random() * 3.5,
        vz: spread(4),
      })
    }
  }

  /** Đặt một vật theo độ hiện w: thu nhỏ và chìm xuống khi w về 0. */
  function place(object, w, x, y, z, scale = 1) {
    object.visible = w > 0.01
    object.position.set(x, y - (1 - w) * 0.7, z)
    object.scale.setScalar(Math.max(w, 0.001) * scale)
  }

  function update(dt, t) {
    stage = ease(stage, goal, 5, dt)
    const [hello, chat, book, shoot, pick] = SHOTS.map((_, i) => weight(stage, i))

    // Góc máy: xoay quanh nhân vật theo chặng, cộng thêm một chút theo chuột.
    world.rotation.y = ease(world.rotation.y, pointer.x * 0.22 - shotAt(stage, 'yaw'), 4, dt)
    world.rotation.x = ease(world.rotation.x, pointer.y * 0.06, 4, dt)
    // Khung hẹp thì lùi xa hơn để hai bên không bị cắt.
    const dist = shotAt(stage, 'dist') * Math.max(1, 1 / camera.aspect)
    const y = shotAt(stage, 'y')
    camera.position.set(0, y + 0.42, dist)
    camera.lookAt(0, y, 0)
    // Dời cảnh nhường chỗ cho chữ: sang phải ở máy tính; xuống dưới rồi lên trên ở điện thoại.
    const down = view.wide ? 0 : lerp(0.25, -0.17, Math.min(stage, 1))
    camera.setViewOffset(view.w, view.h, view.wide ? -view.w * 0.22 : 0, -view.h * down, view.w, view.h)

    girl.position.x = -0.5 * book - 0.55 * shoot
    girl.rotation.y = Math.sin(t * 0.7) * 0.08 + 0.3 * book + 0.45 * shoot
    girl.rotation.z = Math.sin(t * 1.4) * 0.018
    base.position.x = step.position.x = girl.position.x

    // Chặng 1: hai bong bóng chat, các chấm nhấp nhô như đang gõ.
    place(bubbles[0], chat, -0.95, 1.55 + Math.sin(t * 1.2) * 0.05, 0.35)
    place(bubbles[1], chat, 1.02, 1.12 + Math.sin(t * 1.2 + 2) * 0.05, 0.45)
    bubbles[0].rotation.y = 0.3
    bubbles[1].rotation.y = -0.15
    bubbles.forEach((b, i) =>
      b.userData.dots.forEach((d, n) => (d.position.y = Math.max(0, Math.sin(t * 4 - n * 0.7 - i * 2)) * 0.06)),
    )

    // Chặng 2: tờ lịch, ô ngày đã giữ nổi lên.
    place(calendar, book, 0.75, 1.15 + Math.sin(t) * 0.04, 0.4)
    calendar.rotation.set(0, -0.3 + (1 - book) * 1.6, 0)
    calendar.userData.day.position.z = 0.11 + Math.sin(t * 2) * 0.025

    // Máy ảnh: bay bên cạnh ở lời chào, tới trước mặt nhân vật ở chặng chụp và nháy đèn.
    if (shoot > hello) {
      place(studioCamera, shoot, 0.85, 1.15 + Math.sin(t * 1.1) * 0.03, 0.45, 1.25)
      studioCamera.rotation.set(0.08, -0.35 + Math.sin(t * 0.6) * 0.08, -0.06)
    } else {
      place(studioCamera, hello, -1.2, 0.62 + Math.sin(t * 1.1) * 0.07, 0.55, 0.72)
      studioCamera.rotation.set(0.1, 0.5 + Math.sin(t * 0.6) * 0.2, 0.12)
    }
    flash.position.set(0.5, 1.4, 1.3)
    flash.intensity = shoot * 22 * Math.exp(-(t % 2.8) * 7)

    // Khung ảnh: bay vòng quanh ở lời chào, xếp thành hai cột ngay ngắn ở chặng nhận ảnh.
    const shown = Math.max(hello, pick)
    ring.visible = shown > 0.01
    ring.rotation.z = -0.1 * (1 - pick)
    frames.forEach((f, i) => {
      const a = (i / frames.length) * Math.PI * 2 + t * 0.16
      const front = Math.max(0, Math.cos(a)) // bay ra trước mặt thì thu nhỏ và hạ thấp, không che mặt
      const side = i % 2 ? 1 : -1
      const row = Math.floor(i / 2)
      f.position.set(
        lerp(Math.sin(a) * 1.7, side * 1.12, pick),
        lerp(
          Math.sin(t * 0.8 + i * 1.7) * 0.12 + (i % 2 ? 0.34 : -0.16) - front * 1.15,
          0.55 - row * 0.82 + Math.sin(t + i) * 0.02,
          pick,
        ),
        lerp(Math.cos(a) * 1.45 - 0.35, 0.1, pick),
      )
      f.rotation.set(0, lerp(Math.sin(a) * 0.45, -side * 0.28, pick), lerp(Math.sin(t * 0.5 + i) * 0.05, 0, pick))
      // Hai cột chỉ đủ chỗ cho bốn ảnh; ảnh thứ năm trở đi ẩn ở chặng này.
      f.scale.setScalar(Math.max(shown * lerp(1 - front * 0.45, i < 4 ? 1 : 0, pick), 0.001))
    })

    // Tới chặng cuối thì tự tung mũ một lần, cuộn về đầu thì lần sau lại tung.
    if (stage > 3.8 && !celebrated) {
      celebrated = true
      toss()
    } else if (stage < 3) celebrated = false

    // Rê chuột vào nhân vật: mũ nhấc nhẹ, báo là bấm được.
    hover = ease(hover, hovered ? 1 : 0, 10, dt)
    if (flight.on) {
      flight.speed -= GRAVITY * dt
      cap.position.y += flight.speed * dt
      cap.rotation.y += dt * 7
      cap.rotation.x = 0.1 + Math.sin((cap.position.y - HEAD) * 2.2) * 0.5
      if (cap.position.y <= HEAD) {
        flight.on = false
        cap.rotation.set(0.1, 0, 0)
      }
    }
    if (!flight.on) {
      cap.position.y = HEAD + hover * 0.07
      cap.rotation.z = hover * -0.08
    }

    dust.rotation.y = t * 0.02 - stage * 0.25
    dust.position.y = Math.sin(t * 0.3) * 0.1

    bits.forEach((b, i) => {
      if (b.y > -4) {
        b.vx *= 1 - 1.6 * dt
        b.vz *= 1 - 1.6 * dt
        b.vy = Math.max(b.vy - GRAVITY * dt, -0.7)
        b.x += (b.vx + Math.sin(t + i) * 0.08) * dt
        b.y += b.vy * dt
        b.z += b.vz * dt
      }
      helper.position.set(b.x, b.y, b.z)
      helper.rotation.set(t * b.spin + i, t * b.spin * 0.7, i)
      helper.updateMatrix()
      confetti.setMatrixAt(i, helper.matrix)
    })
    confetti.instanceMatrix.needsUpdate = true
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    Object.assign(view, { w, h, wide: window.matchMedia('(width >= 80rem)').matches })
    onScroll()
  }

  // Chuột hoặc ngón tay có trúng nhân vật không. Bấm trúng chữ, nút hay link nằm đè lên thì không tính.
  const ray = new Raycaster()
  function hits(e) {
    if (e.target.closest('a, button, h1, h2, h3, p, li > div')) return false
    const box = canvas.getBoundingClientRect()
    const at = new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2)
    ray.setFromCamera(at, camera)
    return ray.intersectObject(touch).length > 0
  }
  const onClick = (e) => hits(e) && toss()
  const onPointer = (e) => {
    if (e.pointerType === 'touch') return
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    hovered = hits(e)
    root.classList.toggle('cursor-pointer', hovered)
  }
  /** Chặng hiện tại, tính từ khoảng cách giữa tâm các [data-chapter] và tâm màn hình. */
  function onScroll() {
    const middle = window.innerHeight / 2
    const at = chapters.map((c) => {
      const { top, height } = c.getBoundingClientRect()
      return top + height / 2 - middle
    })
    const next = at.findIndex((d) => d > 0)
    if (next === 0) goal = 0
    else if (next < 0) goal = at.length - 1
    else goal = next - at[next] / (at[next] - at[next - 1])
  }
  const sizeWatch = new ResizeObserver(resize)
  sizeWatch.observe(canvas.parentElement)
  // Cuộn qua khỏi hero thì ngừng vẽ, để không tốn pin.
  const viewWatch = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? frame : null))
  root.addEventListener('pointermove', onPointer, { passive: true })
  root.addEventListener('click', onClick)
  window.addEventListener('scroll', onScroll, { passive: true })

  const timer = new Timer()
  timer.connect(document)
  function frame(now) {
    timer.update(now)
    update(Math.min(timer.getDelta(), 0.05), timer.getElapsed())
    renderer.render(scene, camera)
  }

  resize()
  stage = goal
  update(0, 0)
  renderer.render(scene, camera)
  viewWatch.observe(canvas)

  return function dispose() {
    renderer.setAnimationLoop(null)
    sizeWatch.disconnect()
    viewWatch.disconnect()
    timer.dispose()
    root.removeEventListener('pointermove', onPointer)
    root.removeEventListener('click', onClick)
    root.classList.remove('cursor-pointer')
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
}
