"""Dựng mọi hình 3D của GradStudio bằng Blender 5.3, không cần mở giao diện:

  blender -b --factory-startup -P tools/blender/gradstudio.py -- hero poster          # mô hình .glb và ảnh tĩnh trang chủ
  blender -b --factory-startup -P tools/blender/gradstudio.py -- art-cap art-camera art-diploma art-bouquet art-girl
  blender -b --factory-startup -P tools/blender/gradstudio.py -- smp-1 smp-2 ...       # ảnh mẫu trang chủ
  blender -b --factory-startup -P tools/blender/gradstudio.py -- ph-1 ... ph-40         # ảnh preview của dữ liệu mẫu
  blender -b --factory-startup -P tools/blender/gradstudio.py -- --out THƯ_MỤC --draft smp-1

Trục: người nhìn về -Y (phía camera), Z hướng lên, đơn vị mét.
"""
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
rnd = random.Random(7)  # cố định để lần nào dựng cũng ra cùng một hình


# ---------- Vật liệu ----------
def rgb(hex_):
    """Mã màu CSS (sRGB) sang giá trị tuyến tính mà Blender dùng."""
    c = [int(hex_[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]


def mat(hex_, rough=0.65, metal=0.0, soft=0.0):
    name = f'{hex_}-{rough}-{metal}-{soft}'
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = rgb(hex_)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Subsurface Weight'].default_value = soft
    p.inputs['Subsurface Radius'].default_value = (0.08, 0.03, 0.02)
    return m


INK, GOLD, CREAM, BROWN = '#2b2118', '#c9a46a', '#faf6f0', '#8a5e25'
GOWN, RED, WHITE, NAVY = '#26324a', '#c8402f', '#f7f3ec', '#33415c'
SKIN = ['#f0c3a0', '#e8b48e', '#dca27c']
HAIR = ['#2a1d17', '#3a261c', '#1f1613']


# ---------- Khối cơ bản ----------
def add(bm, name, m, smooth=True, bevel=0.0, sub=0):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = smooth
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width, b.segments, b.limit_method = bevel, 3, 'ANGLE'
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF')
        s.levels = s.render_levels = sub
    return o


def ball(at, r, m, scale=(1, 1, 1), name='ball', seg=32):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    o = add(bm, name, m)
    o.location, o.scale = at, scale
    return o


def box(at, size, m, rot=(0, 0, 0), bevel=0.01, name='box'):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = add(bm, name, m, smooth=False, bevel=bevel)
    o.location, o.rotation_euler = at, rot
    return o


def limb(a, b, r1, r2, m, ends=2):
    """Ống từ a tới b: tay, chân, thân cây. ends: số đầu được bo tròn (0: phẳng cả hai)."""
    a, b = Vector(a), Vector(b)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, segments=24, radius1=r1, radius2=r2, depth=(b - a).length, cap_ends=True)
    o = add(bm, 'limb', m)
    o.location, o.rotation_euler = (a + b) / 2, (b - a).to_track_quat('Z', 'Y').to_euler()
    return [o] + [ball(p, r, m, seg=24) for p, r in ((a, r1), (b, r2))[:ends]]


def lathe(profile, m, name='lathe', seg=40):
    """Xoay một đường viền [(bán kính, cao), …] quanh trục Z: áo, váy, bình."""
    bm = bmesh.new()
    rings = [
        [bm.verts.new((r * math.cos(t), r * math.sin(t), z)) for t in (i * math.tau / seg for i in range(seg))]
        for r, z in profile
    ]
    for lo, hi in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return add(bm, name, m, sub=1)


def tube(points, r, m, name='tube'):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', r, 3
    cu.use_fill_caps = True
    sp = cu.splines.new('NURBS')
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1)
    sp.use_endpoint_u, sp.order_u = True, 3
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    return o


def group(name, parts, at=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    for p in parts:
        p.parent = e
    e.location, e.rotation_euler, e.scale = at, rot, (scale,) * 3
    return e


# ---------- Đồ vật ----------
def cap(at=(0, 0, 0), rot=(0, 0, 0), scale=1.0, color=GOWN, tassel_side=1):
    """Mũ cử nhân: chỏm, mặt vuông, cúc, tua. Gốc ở vành dưới của chỏm."""
    cloth, gold = mat(color, 0.75), mat(GOLD, 0.35, 0.6)
    s = tassel_side
    parts = [
        lathe([(0.262, 0), (0.27, 0.02), (0.262, 0.13), (0.24, 0.16)], cloth, 'skull'),
        box((0, 0, 0.185), (0.74, 0.74, 0.035), cloth, rot=(0, 0, math.pi / 4), bevel=0.012, name='board'),
        ball((0, 0, 0.21), 0.032, gold, (1, 1, 0.6), 'button'),
        tube([(0, 0, 0.215), (s * 0.2, -0.12, 0.213), (s * 0.37, -0.17, 0.205), (s * 0.4, -0.18, 0.1), (s * 0.4, -0.18, 0.0)], 0.009, gold, 'cord'),
        ball((s * 0.4, -0.18, -0.01), 0.022, gold, name='knot'),
        lathe([(0.016, -0.02), (0.03, -0.06), (0.036, -0.17), (0.03, -0.175)], gold, 'fringe', 20),
    ]
    parts[-1].location = (s * 0.4, -0.18, 0)
    return group('cap', parts, at, rot, scale)


def diploma(at=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    paper, ribbon = mat('#f6ead2', 0.8), mat(RED, 0.5)
    parts = [
        *limb((-0.34, 0, 0), (0.34, 0, 0), 0.075, 0.075, paper, 0),
        *limb((-0.345, 0, 0), (0.345, 0, 0), 0.045, 0.045, mat('#e2cfa8', 0.9), 0),
        *limb((-0.045, 0, 0), (0.045, 0, 0), 0.084, 0.084, ribbon, 0),
        ball((0, -0.095, 0), 0.03, ribbon),
        ball((-0.07, -0.09, 0.03), 0.055, ribbon, (1, 0.35, 0.6)),
        ball((0.07, -0.09, 0.03), 0.055, ribbon, (1, 0.35, 0.6)),
        tube([(0, -0.09, 0), (-0.04, -0.1, -0.09), (-0.07, -0.09, -0.17)], 0.014, ribbon),
        tube([(0, -0.09, 0), (0.05, -0.1, -0.08), (0.06, -0.09, -0.18)], 0.014, ribbon),
    ]
    return group('diploma', parts, at, rot, scale)


def camera_prop(at=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    body, trim, glass = mat('#3a2f27', 0.55), mat(GOLD, 0.3, 0.7), mat('#101418', 0.08)

    def disc(y1, y2, r, m):
        return limb((0, y1, 0), (0, y2, 0), r, r, m, 0)

    parts = [
        box((0, 0, 0), (0.78, 0.26, 0.48), body, bevel=0.06, name='body'),
        box((0, 0, 0.255), (0.74, 0.24, 0.07), trim, bevel=0.03),
        box((0, -0.01, 0.31), (0.26, 0.2, 0.12), body, bevel=0.03),
        *disc(-0.1, -0.24, 0.19, trim),
        *disc(-0.1, -0.33, 0.165, body),
        *disc(-0.3, -0.345, 0.125, glass),
        ball((-0.04, -0.34, 0.04), 0.03, mat(WHITE, 0.2), (1, 0.3, 1)),
        *limb((0.26, 0, 0.28), (0.26, 0, 0.335), 0.05, 0.05, mat(RED, 0.4), 0),
        ball((-0.27, -0.13, 0.13), 0.035, trim, (1, 0.4, 1)),
    ]
    return group('camera', parts, at, rot, scale)


def bouquet(at, scale=1.0, colors=('#e58a7b', '#f3c6b2', '#fbeadb', '#e9b44c')):
    x, y, z = at
    parts = [lathe([(0.03, -0.26), (0.05, -0.16), (0.16, 0.02), (0.17, 0.03)], mat('#ead7bb', 0.8), 'wrap', 24)]
    for i in range(16):
        t, r = i * 2.4, 0.045 * math.sqrt(i)
        p = (r * math.cos(t), r * math.sin(t), 0.1 - r * 0.45)
        parts.append(ball(p, 0.055, mat(colors[i % len(colors)], 0.7), (1, 1, 0.8), seg=16))
    for i in range(7):
        t = i * math.tau / 7
        parts.append(ball((0.17 * math.cos(t), 0.17 * math.sin(t), 0.01), 0.06, mat('#7f9a68', 0.8), (1, 0.6, 0.4), seg=16))
    return group('bouquet', parts, (x, y, z), (0.35, 0, 0), scale)


# ---------- Người ----------
def person(at=(0, 0), turn=0.0, scale=1.0, outfit='gown', color=GOWN, skin=0, hair='short', arms='down', hat=False, hold=None, lean=0.0, glasses=False):
    """Nhân vật kiểu đất nặn. arms: down, up, wave, front. outfit: gown, aodai, uniform, suit."""
    sk, hr = mat(SKIN[skin], 0.6, soft=0.12), mat(HAIR[skin], 0.6)
    cloth = mat(color, 0.8)
    p = []
    if outfit in ('gown', 'aodai'):
        wide = 0.43 if outfit == 'gown' else 0.33
        p.append(lathe([(wide, 0.02), (wide * 0.98, 0.06), (0.31, 0.6), (0.25, 0.95), (0.215, 1.08), (0.1, 1.17)], cloth, 'body'))
    else:
        legs = mat(NAVY if outfit == 'uniform' else color, 0.8)
        for s in (-1, 1):
            p += limb((s * 0.11, 0, 0.12), (s * 0.11, 0, 0.6), 0.1, 0.12, legs)
            p.append(ball((s * 0.12, -0.05, 0.05), 0.1, mat(INK, 0.5), (0.95, 1.5, 0.6)))
        p.append(lathe([(0.25, 0.5), (0.265, 0.55), (0.25, 0.85), (0.225, 1.06), (0.1, 1.17)], cloth, 'body'))
    p += limb((0, 0, 1.1), (0, 0, 1.24), 0.085, 0.08, sk, 0)

    # Đầu, tóc, mặt
    h = 1.44
    p.append(ball((0, 0, h), 0.27, sk, (1, 0.96, 1.02), 'head', 48))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=0.292)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, -0.12, 0.105), plane_no=(0, -1, -0.75), clear_outer=True)
    o = add(bm, 'hair', hr)
    o.location = (0, 0.012, h + 0.012)
    o.modifiers.new('thick', 'SOLIDIFY').thickness = 0.03
    p.append(o)
    if hair == 'long':
        p.append(ball((0, 0.13, h - 0.2), 0.25, hr, (1.08, 0.62, 1.35)))
        for s in (-1, 1):
            p += limb((s * 0.255, 0.0, h + 0.03), (s * 0.235, -0.03, h - 0.33), 0.055, 0.045, hr)
    if hair == 'bun':
        p.append(ball((0, 0.24, h + 0.12), 0.12, hr))
    eye = mat('#241a15', 0.25)
    for s in (-1, 1):
        p.append(ball((s * 0.095, -0.247, h - 0.01), 0.024, eye, (0.9, 0.5, 1.25), seg=16))
        p.append(ball((s * 0.155, -0.212, h - 0.085), 0.042, mat('#e8957f', 0.8), (1, 0.3, 0.7), seg=16))
        p.append(tube([(s * 0.065, -0.262, h + 0.055), (s * 0.095, -0.262, h + 0.068), (s * 0.128, -0.25, h + 0.057)], 0.007, hr))
    p.append(tube([(-0.05, -0.256, h - 0.095), (0, -0.268, h - 0.125), (0.05, -0.256, h - 0.095)], 0.009, mat('#8f3f33', 0.5)))
    if glasses:
        for s in (-1, 1):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.062, minor_radius=0.008, location=(s * 0.095, -0.268, h - 0.01), rotation=(math.pi / 2, 0, 0))
            g = bpy.context.object
            g.data.materials.append(mat(INK, 0.3))
            p.append(g)
        p.append(tube([(-0.035, -0.272, h), (0, -0.28, h + 0.006), (0.035, -0.272, h)], 0.007, mat(INK, 0.3)))

    # Tay
    pose = {
        'down': [(0.33, -0.04, 0.78), (0.36, -0.1, 0.58)],
        'up': [(0.41, -0.04, 1.32), (0.44, -0.06, 1.72)],
        'front': [(0.33, -0.16, 0.86), (0.1, -0.36, 0.88)],
        'hug': [(0.4, 0.1, 0.98), (0.55, 0.16, 1.0)],
        'wave': [(0.42, -0.06, 1.0), (0.5, -0.12, 1.42)],
    }
    for s in (-1, 1):
        a = arms if isinstance(arms, str) else arms[0 if s < 0 else 1]
        elbow, hand = [(s * x, y, z) for x, y, z in pose[a]]
        wide = 0.1 if outfit == 'gown' else 0.072
        p += limb((s * 0.2, 0, 1.04), elbow, 0.085, 0.08, cloth)
        p += limb(elbow, hand, 0.08, wide, cloth, 1)
        d = (Vector(hand) - Vector(elbow)).normalized()
        p.append(ball(Vector(hand) + d * 0.05, 0.068, sk, seg=24))

    # Chi tiết áo
    if outfit == 'gown':
        for s in (-1, 1):
            a, b = Vector((s * 0.105, -0.185, 1.1)), Vector((s * 0.12, -0.325, 0.5))
            st = box((a + b) / 2, (0.085, 0.022, (b - a).length), mat(GOLD, 0.6), bevel=0.008)
            st.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler()
            p.append(st)
        p += [ball((0, -0.12, 1.12), 0.07, mat(WHITE, 0.8), (1.2, 0.7, 0.7))]
    if outfit == 'uniform':
        p.append(box((0, -0.235, 1.0), (0.05, 0.02, 0.2), mat(RED, 0.6), rot=(-0.16, 0, 0), bevel=0.006))
    if outfit == 'suit':
        bm = bmesh.new()
        vs = [bm.verts.new(v) for v in ((-0.085, -0.15, 1.14), (0.085, -0.15, 1.14), (0, -0.262, 0.8))]
        bm.faces.new(vs)
        shirt = add(bm, 'shirt', mat(WHITE, 0.8))
        shirt.modifiers.new('t', 'SOLIDIFY').thickness = 0.03
        shirt.location.y = -0.02
        p.append(shirt)
        p.append(box((0, -0.24, 1.0), (0.045, 0.02, 0.25), mat(BROWN, 0.6), rot=(-0.3, 0, 0), bevel=0.006))
    if hat:
        p.append(cap((0, 0.03, h + 0.135), (0.1, 0, 0), 1.02))
    if hold == 'bouquet':
        p.append(bouquet((0, -0.42, 0.98)))
    if hold == 'diploma':
        p.append(diploma((0, -0.46, 0.9), (0, 0.25, 0), 0.8))
    return group('person', p, (at[0], at[1], 0), (0, lean, turn), scale)


# ---------- Cảnh ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def stage(floor, sky, wall_y=None):
    """Sàn (cong lên thành phông khi có wall_y), nền trời, ba đèn."""
    if wall_y is None:
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=60)
        add(bm, 'floor', mat(floor, 0.95))
    else:
        bm = bmesh.new()
        prof = [(-14, 0)] + [(wall_y - 2 + 2 * math.sin(t), 2 - 2 * math.cos(t)) for t in (i * math.pi / 24 for i in range(13))] + [(wall_y, 14)]
        rows = [[bm.verts.new((x, y, z)) for x in (-20, 20)] for y, z in prof]
        for a, b in zip(rows, rows[1:]):
            bm.faces.new((a[0], a[1], b[1], b[0]))
        add(bm, 'floor', mat(floor, 0.95))
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value, bg.inputs[1].default_value = rgb(sky), 0.75


def lamp(at, look, size, power, color='#fff1dc'):
    li = bpy.data.lights.new('area', 'AREA')
    li.size, li.energy, li.color = size, power, rgb(color)[:3]
    o = bpy.data.objects.new('area', li)
    bpy.context.collection.objects.link(o)
    o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()


def sun(rot, power, color='#ffe2b8', angle=0.12):
    li = bpy.data.lights.new('sun', 'SUN')
    li.energy, li.color, li.angle = power, rgb(color)[:3], angle
    o = bpy.data.objects.new('sun', li)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = rot


def shot(at, look, lens, path, size=(1200, 800), draft=False, focus=None, transparent=False):
    sc = bpy.context.scene
    ca = bpy.data.cameras.new('cam')
    ca.lens = lens
    co = bpy.data.objects.new('cam', ca)
    bpy.context.collection.objects.link(co)
    co.location = at
    co.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    if focus:
        ca.dof.use_dof, ca.dof.focus_distance, ca.dof.aperture_fstop = True, focus, 1.2
    sc.camera = co
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL'):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            sc.cycles.device = 'GPU'
            break
    sc.cycles.samples = 24 if draft else 160
    sc.cycles.use_denoising = True
    sc.render.film_transparent = transparent
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.resolution_percentage = 50 if draft else 100
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = 0.35
    sc.render.image_settings.file_format = 'JPEG' if str(path).endswith('.jpg') else 'WEBP'
    sc.render.image_settings.quality = 86
    sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def tree(at, r=2.2, h=3.4, leaves=(RED, '#d9573a', '#e8794a', '#b5332a'), n=90):
    x, y, _ = at
    bark = mat('#7a5a44', 0.9)
    limb((x, y, 0), (x + 0.15, y, h * 0.7), 0.28, 0.18, bark)
    for dx, dy, dz in ((-1.2, 0, 1), (1.3, 0.2, 0.95), (0.1, -0.5, 1.25)):
        limb((x + 0.15, y, h * 0.65), (x + dx, y + dy, h * dz), 0.15, 0.07, bark)
    for _ in range(n):
        t, k = rnd.random() * math.tau, math.sqrt(rnd.random())
        p = (x + r * 1.45 * k * math.cos(t), y + r * 0.8 * k * math.sin(t), h + 0.75 * (1 - k * k) * r * 0.6 + rnd.uniform(-0.2, 0.25))
        ball(p, rnd.uniform(0.28, 0.5), mat(rnd.choice(leaves), 0.85), (1, 1, 0.75), seg=16)
    for _ in range(16):
        t, k = rnd.random() * math.tau, rnd.uniform(0.5, 1)
        ball((x + r * 1.4 * k * math.cos(t), y + r * 0.7 * k * math.sin(t), h - 0.12), 0.24, mat('#7d9a5c', 0.85), (1.2, 1, 0.5), seg=16)


def petals(n, x, y, colors):
    for _ in range(n):
        ball((rnd.uniform(-x, x), rnd.uniform(*y), 0.012), rnd.uniform(0.03, 0.055), mat(rnd.choice(colors), 0.8), (1.3, 0.8, 0.15), seg=8)


def school(y, wall='#f1dfbf', trim='#c98f5a'):
    box((0, y, 2.4), (16, 1, 4.8), mat(wall, 0.9), bevel=0.05)
    box((0, y - 0.1, 4.9), (16.6, 1.5, 0.28), mat(trim, 0.8), bevel=0.05)
    for i in range(-5, 6):
        box((i * 1.5, y - 0.5, 3.45), (0.8, 0.12, 1.1), mat('#7f9fa8', 0.25), bevel=0.03)
        box((i * 1.5, y - 0.5, 1.3), (0.8, 0.12, 1.5), mat('#7f9fa8', 0.25), bevel=0.03)
    for i in range(-5, 5):
        limb((i * 1.5 + 0.75, y - 0.85, 0), (i * 1.5 + 0.75, y - 0.85, 4.8), 0.13, 0.13, mat('#fbf1dd', 0.85))
    box((0, y - 0.8, 2.35), (16, 0.5, 0.16), mat(trim, 0.8), bevel=0.03)
    box((0, y - 1.3, 0.1), (17, 1.6, 0.2), mat('#e7d3b0', 0.9), bevel=0.03)


def confetti(n, x, y, z, colors=(GOLD, '#e58a7b', WHITE, '#7f9fa8')):
    for _ in range(n):
        box((rnd.uniform(-x, x), rnd.uniform(*y), rnd.uniform(*z)), (0.07, 0.045, 0.006), mat(rnd.choice(colors), 0.5), rot=[rnd.uniform(0, 3) for _ in range(3)], bevel=0)


def smp_1(path, draft):
    stage('#e9cfa6', '#cfe3e6')
    sun((0.75, 0.25, 0.5), 3.6)
    lamp((-4, -6, 4), (0, 0, 1), 5, 260)
    tree((-0.2, 2.4, 0), 2.6, 3.35, n=130)
    looks = [('aodai', WHITE, 'long'), ('uniform', WHITE, 'short'), ('aodai', WHITE, 'bun'), ('uniform', WHITE, 'short'), ('aodai', WHITE, 'long'), ('uniform', WHITE, 'short'), ('aodai', WHITE, 'long')]
    for i, (o, c, hr) in enumerate(looks):
        x = (i - 3) * 0.86
        person((x, 0.12 * abs(i - 3) - 0.1), -x * 0.09, 0.96 + 0.05 * (i % 3), o, c, i % 3, hr, ('wave', 'down') if i == 0 else ('down', 'wave') if i == 6 else 'front' if i == 3 else 'down', glasses=i == 1)
    petals(150, 5, (-3, 3), (RED, '#d9573a', '#e8794a'))
    for x in (-6, 5.8):
        for k in range(9):
            ball((x + rnd.uniform(-1.4, 1.4), 5 + rnd.uniform(-0.5, 0.5), rnd.uniform(0.2, 1.1)), 0.7, mat('#93ad72', 0.9), seg=16)
    shot((0, -8.4, 1.75), (0, 0, 1.72), 46, path, draft=draft, focus=8.3)


def smp_2(path, draft):
    stage('#dfb98c', '#bfdde6')
    sun((0.7, -0.35, -0.4), 3.6)
    lamp((4, -7, 4), (0, 0, 1.3), 5, 260)
    school(7)
    for i in range(7):
        x = (i - 3) * 0.95
        person((x, 0.35 * (i % 2)), -x * 0.06, 0.95 + 0.04 * (i % 3), 'uniform', ['#f7f3ec', '#8fb3c4', '#f7f3ec', '#e9b44c', '#f7f3ec', '#8fb3c4', '#f7f3ec'][i], i % 3, ['short', 'long', 'bun'][i % 3], 'up')
    for i in range(7):  # áo đang bay
        c = mat(['#f7f3ec', '#8fb3c4', '#e9b44c'][i % 3], 0.85)
        x, z = (i - 3) * 0.95 + rnd.uniform(-0.2, 0.2), 2.75 + 0.55 * rnd.random() + (0.25 if i % 2 else 0)
        torso = box((0, 0, 0), (0.42, 0.09, 0.46), c, bevel=0.04)
        l = box((-0.27, 0, 0.13), (0.24, 0.08, 0.17), c, rot=(0, -0.5, 0), bevel=0.035)
        r = box((0.27, 0, 0.13), (0.24, 0.08, 0.17), c, rot=(0, 0.5, 0), bevel=0.035)
        group('shirt', [torso, l, r], (x, 0.1, z), (rnd.uniform(-0.5, 0.5), rnd.uniform(-0.8, 0.8), rnd.uniform(-0.5, 0.5)))
    shot((0, -8.2, 1.2), (0, 0, 1.95), 40, path, draft=draft, focus=8.2)


def smp_3(path, draft):
    stage('#e6cba3', '#c5dfe6')
    sun((0.72, 0.3, 0.55), 3.6)
    lamp((-4, -7, 4), (0, 0, 1.3), 5, 280)
    school(6.5, '#f3e3c8', '#a86f3c')
    for i, x in enumerate((-1.9, -0.95, 0, 0.95, 1.9)):
        person((x, 0.18 * abs(i - 2)), -x * 0.08, 1 + 0.03 * (i % 2), 'gown', GOWN, i % 3, ['short', 'long', 'long', 'short', 'bun'][i], ['up', ('up', 'down'), 'up', ('down', 'up'), 'up'][i], glasses=i == 3)
    for i, (x, z) in enumerate(((-2.2, 2.75), (-1.15, 3.2), (-0.05, 2.85), (0.95, 3.35), (2.05, 2.7))):
        cap((x, 0, z), (rnd.uniform(-0.7, 0.1), rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6)), 0.95)
    confetti(110, 3.6, (-1.5, 2), (1.2, 4))
    shot((0, -8.2, 1.15), (0, 0, 1.9), 42, path, draft=draft, focus=8.2)


def smp_4(path, draft):
    stage('#e8d3ae', '#d4e4df')
    sun((0.75, 0.3, 0.5), 3.4)
    lamp((-3, -6, 3.5), (0, 0, 1.2), 4, 220)
    tree((-3.4, 3.2, 0), 1.8, 3, ('#8fac6b', '#7d9a5c', '#a3bd7e'), 80)
    tree((3.6, 3.6, 0), 1.8, 2.9, ('#8fac6b', '#7d9a5c', '#a3bd7e'), 80)
    person((-0.82, 0.12), 0.18, 1.06, 'suit', '#6b5643', 2, 'short', ('down', 'hug'), glasses=True)
    person((0.0, -0.12), 0, 1.0, 'gown', GOWN, 0, 'long', 'front', hat=True, hold='bouquet')
    person((0.8, 0.12), -0.18, 0.97, 'aodai', '#b65a4e', 1, 'bun', ('hug', 'down'))
    petals(60, 4, (-2, 3), ('#a3bd7e', '#e9b44c', '#f3c6b2'))
    shot((0, -5.8, 1.45), (0, 0, 1.1), 50, path, draft=draft, focus=5.75)


def smp_5(path, draft):
    stage('#efe6da', '#f3ece2', wall_y=3)
    lamp((-2.6, -2.6, 2.9), (0, 0, 1.3), 1.8, 130, '#fff3e4')
    lamp((2.8, -2, 1.9), (0, 0, 1.3), 2.2, 45, '#e6f0ff')
    lamp((1.8, 2.2, 2.8), (0, 0, 1.5), 1, 60)
    person((0, 0), 0.16, 1, 'suit', NAVY, 0, 'long', 'down')
    shot((0, -3.3, 1.42), (0, 0, 1.24), 70, path, draft=draft, focus=3.05)


# ---------- Ảnh preview trong booking ----------
def preview(i, path, draft):
    """36 ảnh của Linh (GS-1023: 5 bối cảnh, 8 dáng, 3 khung hình) rồi 4 ảnh gia đình (GS-1021)."""
    family = i >= 36
    place = (i // 8) % 5 if not family else 2
    floors = ['#e9cfa6', '#e6cba3', '#dfe3c4', '#e9c9a0', '#efe2d2']
    skies = ['#cfe3e6', '#c5dfe6', '#d4e8e2', '#f3c9a0', '#f3ece2']
    stage(floors[place], skies[place], wall_y=3 if place == 4 else None)
    if place == 4:
        lamp((-2.6, -2.8, 3), (0, 0, 1.2), 1.8, 170)
        lamp((2.8, -2.4, 2), (0, 0, 1.2), 2.2, 60, '#e6f0ff')
    else:
        sun((0.75, 0.3 - 0.2 * (i % 4), 0.5), 3.4, '#ffd09a' if place == 3 else '#ffe2b8')
        lamp((-3, -6, 3.5), (0, 0, 1.2), 4, 220)
    if place == 0:
        tree((-0.4, 2.6, 0), 2.4, 3.2, n=110)
        petals(110, 4, (-2, 3), (RED, '#d9573a', '#e8794a'))
    if place == 1:
        school(6.5, '#f3e3c8', '#a86f3c')
    if place in (2, 3):
        greens = ('#8fac6b', '#7d9a5c', '#a3bd7e') if place == 2 else ('#d98a4a', '#c9703a', '#e9b44c')
        for x in (-3.2, 3.4):
            tree((x, 3 + rnd.random(), 0), 1.8, 2.9, greens, 80)
        petals(60, 4, (-2, 3), greens)
    if family:
        person((-0.82, 0.12), 0.18, 1.06, 'suit', '#6b5643', 2, 'short', ('down', 'hug'), glasses=True)
        person((0.8, 0.12), -0.18, 0.97, 'aodai', '#b65a4e', 1, 'bun', ('hug', 'wave' if i % 2 else 'down'))
        person((0, -0.12), 0, 1, 'gown', GOWN, 0, 'long', 'front' if i < 38 else ('up', 'up'), hat=True, hold='bouquet' if i < 38 else None)
        shot((0.5 * (i - 37.5), -5.9, 1.4), (0, 0, 1.15), 48, path, (960, 720), draft, 5.8)
        return
    arms, hat, hold = [
        ('front', True, 'bouquet'),
        (('down', 'wave'), True, None),
        ('up', False, None),
        ('front', True, 'diploma'),
        ('down', True, None),
        (('up', 'down'), True, None),
        ('front', False, 'bouquet'),
        (('wave', 'wave'), True, None),
    ][i % 8]
    person((0, 0), rnd.uniform(-0.3, 0.3), 1, 'gown', GOWN, 0, 'long', arms, hat=hat, hold=hold, lean=rnd.uniform(-0.05, 0.05))
    if arms == 'up':
        cap((0.1, 0, 2.35), (-0.5, 0.35, 0.3))
        confetti(50, 2, (-1, 1.5), (1, 3.2))
    far = (i * 5 + i // 8) % 3  # toàn thân, nửa người, cận
    y, z, lens = [(-6.4, 1.2, 44), (-5, 1.25, 55), (-4.2, 1.45, 68)][far]
    look = (0, 0, [1.25, 1.2, 1.45][far] + (0.25 if arms == 'up' else 0))
    shot((rnd.uniform(-0.9, 0.9), y, z), look, lens - (8 if arms == 'up' and far else 0), path, (960, 720), draft, -y)


# ---------- Mô hình cho Three.js ----------
def hero(out):
    """Các nhóm graduate / cap / diploma / camera, mỗi nhóm gộp lưới theo vật liệu để ít lệnh vẽ."""
    girl = lambda: person(outfit='gown', hair='long', arms=('front', 'wave'))  # noqa: E731
    for name, build in (('graduate', girl), ('cap', cap), ('diploma', diploma), ('camera', camera_prop)):
        g = build()
        g.name = name
        bpy.context.view_layer.update()
        kids = [k for k in g.children_recursive if k.type != 'EMPTY']
        dg = bpy.context.evaluated_depsgraph_get()
        by_mat = {}
        for k in kids:
            me = bpy.data.meshes.new_from_object(k.evaluated_get(dg))
            me.transform(k.matrix_world)
            by_mat.setdefault(me.materials[0].name, []).append(me)
        for k in kids:
            bpy.data.objects.remove(k)
        for i, (m, meshes) in enumerate(by_mat.items()):
            bm = bmesh.new()
            for me in meshes:
                bm.from_mesh(me)
            flat = bpy.data.meshes.new(f'{name}-{i}')
            bm.to_mesh(flat)
            flat.materials.append(bpy.data.materials[m])
            o = bpy.data.objects.new(f'{name}-{i}', flat)
            bpy.context.collection.objects.link(o)
            o.parent = g
    path = out / 'hero.glb'
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_apply=True, export_texcoords=False, export_yup=True)
    print('GLB', path, path.stat().st_size // 1024, 'KB')


def poster(path, draft):
    """Ảnh tĩnh của phần đầu trang chủ, nền trong suốt: cùng bố cục với cảnh trong heroScene.js."""
    stage('#8a5e25', '#fff3df')
    bpy.data.objects.remove(bpy.data.objects['floor'])
    lamp((-3, -4, 5), (0, 0, 1), 2, 420, '#ffe2b8')
    lamp((3, 4, 3), (0, 0, 1), 1.5, 260, '#e0c48f')
    limb((0, 0, -0.26), (0, 0, -0.1), 1.06, 1.0, mat(BROWN, 0.7), 0)
    limb((0, 0, -0.1), (0, 0, 0), 0.82, 0.82, mat('#f1e8dc', 0.9), 0)
    person(outfit='gown', hair='long', arms=('front', 'wave'), hat=True, hold='diploma')
    camera_prop((-1.35, -0.55, 0.62), (0.1, 0.12, 0.5), 0.72)
    confetti(60, 1.9, (-1, 1), (0, 2.7))
    shot((0, -5.7, 1.55), (0, 0, 1.12), 62, path, (1000, 1000), draft, transparent=True)


ART = {
    'art-cap': lambda: cap((0, 0, -0.12), (0.45, 0.12, -0.3), 1.25),
    'art-camera': lambda: camera_prop((0, 0, 0), (0.12, 0.1, 0.55), 1.25),
    'art-diploma': lambda: diploma((0, 0, 0), (0.1, -0.45, 0.25), 1.4),
    'art-bouquet': lambda: bouquet((0, 0, 0), 1.9),
    'art-girl': lambda: person((0, 0.2), 0.15, 1, outfit='gown', hair='long', arms=('down', 'wave'), hat=True),
}


def art(name, path, draft):
    """Hình trang trí nền trong suốt cho phần đầu các trang bên trong."""
    stage('#8a5e25', '#fff3df')
    bpy.data.objects.remove(bpy.data.objects['floor'])
    lamp((-3, -4, 4), (0, 0, 0), 2, 380, '#ffe2b8')
    lamp((3, 3, 3), (0, 0, 0), 1.5, 240, '#e0c48f')
    ART[name]()
    if name == 'art-girl':
        shot((0, -5, 1.5), (0, 0, 1.28), 88, path, (720, 720), draft, transparent=True)
    else:
        shot((0, -4, 0.6), (0, 0, 0), 95, path, (560, 560), draft, transparent=True)


SHOTS = {'poster': poster, 'smp-1': smp_1, 'smp-2': smp_2, 'smp-3': smp_3, 'smp-4': smp_4, 'smp-5': smp_5}


def main(args):
    draft = '--draft' in args
    out = Path(args[args.index('--out') + 1]) if '--out' in args else None
    for name in [a for a in args if a == 'hero' or a in SHOTS or a in ART or a.startswith('ph-')]:
        reset()
        rnd.seed(name)
        if name == 'hero':
            hero(out or ROOT / 'client' / 'src' / 'assets' / '3d')
        elif name in ART:
            art(name, (out or ROOT / 'client/src/assets/3d') / f'{name}.webp', draft)
        elif name.startswith('ph-'):
            preview(int(name[3:]) - 1, (out or ROOT / 'server' / 'assets' / 'previews') / f'{name}.jpg', draft)
        else:
            home = ROOT / 'client/src/assets/3d/hero-poster.webp' if name == 'poster' else ROOT / 'server/assets/samples' / f'{name}.webp'
            SHOTS[name](out / f'{name}.webp' if out else home, draft)
            print('ẢNH', name)


main(sys.argv[sys.argv.index('--') + 1 :])
