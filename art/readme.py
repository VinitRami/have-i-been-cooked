"""The product photos for the README, made with the same cookies as the website.
python art/readme.py SCENE OUT.png WIDTH HEIGHT SAMPLES      SCENE: hero how results reason private numbers next social
Needs bpy, and the real screens that `node scripts/readme-art.cjs shots` puts in docs/readme/shots/."""
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Matrix, Euler
SCENE, OUTF, W, H, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
HERE = os.path.dirname(os.path.abspath(__file__)); SHOTS = os.environ.get('SHOTS', os.path.join(HERE, '..', 'docs', 'readme', 'shots'))
# the cookie itself (mesh, chips, materials) comes from scene.py, up to its own lights and camera
sys.argv = ['scene.py', os.path.dirname(os.path.abspath(OUTF)), '8', '1', '']
src = open(os.path.join(HERE, 'scene.py')).read().split('# ---------- light, floor, camera')[0]
exec(compile(src, 'scene.py', 'exec'))
BATCHES = []; PLAIN = bpy.data.materials.new('plain')
def keep():
    BATCHES.append((dough, list(chipobs), list(salt)))
    for o in [dough] + chipobs + salt + crumbs: o.data.materials.append(PLAIN)
keep(); first_crumbs = list(crumbs)
def another_batch(a, b, turn):
    """a second and third cookie with other chips and cracks, so a pile is not one cookie repeated"""
    s = src.replace('default_rng(11)', f'default_rng({a})').replace('default_rng(23)', f'default_rng({b})').replace('+ .6)', f'+ {.6 + turn})').replace('+ 2.1)', f'+ {2.1 + turn * 2})')
    s = s.replace('bpy.ops.wm.read_factory_settings(use_empty=True)', ''); exec(compile(s, 'scene.py', 'exec'), globals()); keep()
    for o in crumbs: bpy.data.objects.remove(o)

MATS = {}
def mat_of(kind, d):
    k = kind + d
    if k not in MATS: MATS[k] = {'dough': dough_mat, 'choc': choc}[kind](d)
    return MATS[k]
def paint(ob, m): ob.material_slots[0].link = 'OBJECT'; ob.material_slots[0].material = m
def link(ob): bpy.context.collection.objects.link(ob); return ob
def empty(name): return link(bpy.data.objects.new(name, None))
def cookie(d, loc=(0, 0, 0), rot=(0, 0, 0), s=1, batch=0):
    root = empty('cookie'); do, ch, sa = BATCHES[batch]
    for ob, m in [(do, mat_of('dough', d))] + [(o, mat_of('choc', d)) for o in ch] + [(o, saltm) for o in sa]:
        c = link(ob.copy()); c.hide_render = c.hide_viewport = False; paint(c, m); c.parent = root
    root.location = loc; root.rotation_euler = [math.radians(a) for a in rot]; root.scale = (s, s, s); return root
def lowest(root):
    bpy.context.view_layer.update(); z = 1e9
    for c in root.children_recursive:
        if c.type != 'MESH': continue
        v = np.empty(len(c.data.vertices) * 3, np.float32); c.data.vertices.foreach_get('co', v); m = np.array(c.matrix_world)
        z = min(z, float((v.reshape(-1, 3) @ m[2, :3]).min() + m[2, 3]))
    return z
def rest(root, z=0): root.location.z += z - lowest(root); return root
def crumb(d, spots):
    for k, (x, y, s) in enumerate(spots):
        c = link(first_crumbs[k % len(first_crumbs)].copy()); c.hide_render = False; paint(c, mat_of('dough', d)); c.scale = (s, s, s); c.rotation_euler = (k, k * 2.1, k * .7); c.location = (x, y, .03 * s)

# ---------- materials
def surf(name, col, rough=.5, spec=.5, **kw):
    m, N, L, b = principled(name, Base_Color=lin(col) if isinstance(col, str) else col, Roughness=rough, **kw); b.inputs['Specular IOR Level'].default_value = spec; return m
def screen_mat(png, glow=1.0):
    m, N, L, b = principled('screen', Base_Color=(0, 0, 0, 1), Roughness=.12); b.inputs['Specular IOR Level'].default_value = .35
    t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(os.path.join(SHOTS, png))); t.interpolation = 'Cubic'
    L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow; return m
def glass_mat():
    """clear glass that lets the light through to the cookies instead of a black shadow"""
    m = bpy.data.materials.new('glass'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    g, t, mx, lp, o = [N.new('ShaderNode' + n) for n in ('BsdfGlass', 'BsdfTransparent', 'MixShader', 'LightPath', 'OutputMaterial')]
    g.inputs['Roughness'].default_value = 0; g.inputs['IOR'].default_value = 1.45; t.inputs[0].default_value = (.93, .96, .95, 1)
    L.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); L.new(g.outputs[0], mx.inputs[1]); L.new(t.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0]); return m

# ---------- shapes
def rounded(w, h, r, n=14):
    """points of a rounded rectangle, corners a little squarer than a circle"""
    p = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n); c, s = math.cos(a), math.sin(a)
            p.append((cx + r * math.copysign(abs(c) ** .88, c), cy + r * math.copysign(abs(s) ** .88, s)))
    return np.array(p)
def slab(name, w, h, t, r, bev, mat, z0=0, steps=8, top=None):
    """a rounded plate from z0 to z0+t with soft edges"""
    prof = [(bev * (1 - math.sin(a)), bev * (1 - math.cos(a))) for a in np.linspace(0, math.pi / 2, steps)]
    rows = [(i, z0 + z) for i, z in prof] + [(i, z0 + t - z) for i, z in reversed(prof)]
    v, f = [], []; n = None
    for i, z in rows:
        p = rounded(w - 2 * i, h - 2 * i, max(r - i, .001)); n = len(p); v += [(x, y, z) for x, y in p]
    for a in range(len(rows) - 1):
        for k in range(n): f.append((a * n + k, a * n + (k + 1) % n, (a + 1) * n + (k + 1) % n, (a + 1) * n + k))
    f.append(tuple(range(n - 1, -1, -1))); f.append(tuple((len(rows) - 1) * n + k for k in range(n)))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    return link(bpy.data.objects.new(name, me))
def plate(name, w, h, r, z, mat):
    """a flat rounded picture, the picture fills it exactly"""
    p = rounded(w, h, r, 20); me = bpy.data.meshes.new(name); me.from_pydata([(x, y, z) for x, y in p], [], [tuple(range(len(p)))]); me.materials.append(mat)
    uv = me.uv_layers.new(name='uv'); [setattr(uv.data[k], 'uv', (p[k][0] / w + .5, p[k][1] / h + .5)) for k in range(len(p))]
    return link(bpy.data.objects.new(name, me))
def lathe(name, prof, mat, n=160):
    v, f = [], []
    for r, z in ((float(a), float(b)) for a, b in prof): v += [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for k in range(n)]
    for a in range(len(prof) - 1): f += [(a * n + k, a * n + (k + 1) % n, (a + 1) * n + (k + 1) % n, (a + 1) * n + k) for k in range(n)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(mat); me.validate()
    for p in me.polygons: p.use_smooth = True
    return link(bpy.data.objects.new(name, me))
def under(root, *obs):
    for o in obs: o.parent = root
    return root
def phone(png, frame='#C9CDD3'):
    """a plain phone, 7.2 by 15 cm. It faces +z and its middle is at 0. A cookie is 8.5 cm wide."""
    r = empty('phone'); metal = surf('frame', frame, .28, .5, Metallic=1.0); black = surf('bezel', '#050506', .10, .5)
    sw, sh = 1.60, 1.60 * 852 / 393; w, h = sw + .115, sh + .115
    body = slab('body', w, h, .19, .285, .055, metal, -.095, 12); face = slab('face', w - .034, h - .034, .02, .268, .012, black, .083, 6)
    scr = plate('screen', sw, sh, .225, .1036, screen_mat(png)); cam = lathe('cam', [(0, .1042), (.034, .1042), (.036, .1038)], surf('hole', '#020203', .2), 48); cam.location.y = sh / 2 - .115
    lens = lathe('lens', [(0, .1050), (.013, .1048), (.016, .1043)], surf('lens', '#1B2440', .05, 1), 32); lens.location.y = sh / 2 - .115
    k = [slab('key', .062, .42, .03, .03, .012, metal, 0, 4), slab('key', .062, .27, .03, .03, .012, metal, 0, 4), slab('key', .062, .27, .03, .03, .012, metal, 0, 4)]
    for b, (x, y, s) in zip(k, ((w / 2 - .012, .62, 1), (-w / 2 + .012, .78, -1), (-w / 2 + .012, .44, -1))): b.matrix_world = Matrix.Translation((x, y, 0)) @ Euler((0, s * math.pi / 2, 0)).to_matrix().to_4x4() @ Matrix.Identity(4)
    return under(r, body, face, scr, cam, lens, *k)
def laptop(png, tilt=16):
    """a plain laptop, 31 cm wide. The hinge is at y=0 and the keyboard comes toward the camera."""
    r = empty('laptop'); metal = surf('shell', '#C4C7CC', .34, .5, Metallic=1.0); black = surf('bezel', '#060607', .38, .25); keym = surf('keys', '#17181B', .42, .4); pit = surf('pit', '#0C0D0F', .5, .3)
    w, d, lh = 7.35, 5.05, 4.85; base = slab('base', w, d, .20, .28, .06, metal, 0); base.location = (0, -d / 2, .04)
    top = empty('lid'); lid = slab('lid', w, lh, .10, .28, .035, metal, -.10); bez = slab('bezel', w - .05, lh - .05, .012, .26, .006, black, -.001, 4)
    sw = w - .30; sh = sw * 900 / 1440; scr = plate('screen', sw, sh, .10, .0125, screen_mat(png)); scr.location.y = .04
    eye = lathe('eye', [(0, .013), (.022, .013)], surf('eye', '#1B2440', .05, 1), 32); eye.location.y = .04 + sh / 2 + .075
    under(top, lid, bez, scr, eye); top.parent = r; top.rotation_euler = (math.radians(90 - tilt), 0, 0); a = math.radians(90 - tilt); top.location = (0, .02 + math.cos(a) * lh / 2, .24 + math.sin(a) * lh / 2)
    well = slab('well', 6.05, 2.18, .01, .08, .004, pit, .2365, 3); well.location = (0, -1.52, 0)
    keys = []; rows = [[.44] * 13, [.44] * 13, [.66] + [.44] * 12, [.78] + [.44] * 11, [1.0] + [.44] * 11, [.44] * 3 + [.56, 2.48, .56] + [.44] * 3]
    for q, row in enumerate(rows):
        gap = (5.95 - sum(row)) / (len(row) - 1) if len(row) > 1 else 0; gap = min(gap, .09); x = -(sum(row) + gap * (len(row) - 1)) / 2
        for kw in row:
            o = slab('key', kw * .93, .30 if q else .17, .035, .05, .012, keym, .243, 4); o.location = (x + kw / 2, -.56 - q * .355 - (.04 if q else 0), 0); x += kw + gap; keys.append(o)
    pad = slab('pad', 2.6, 1.55, .004, .09, .002, surf('pad', '#BABDC2', .30, .5, Metallic=1.0), .2385, 3); pad.location = (0, -3.62, 0)
    return under(r, base, well, pad, *keys)
def sweep(col, back=2.5, bend=9.0, half=40, front=-16, rough=.85):
    """paper that runs along the floor and up the wall, so there is no corner"""
    p = [(front, 0)] + [(back + bend * math.sin(a), bend * (1 - math.cos(a))) for a in np.linspace(0, math.pi / 2, 90)] + [(back + bend, 40)]
    v = [(x, y, z) for y, z in p for x in (-half, half)]; f = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(len(p) - 1)]
    me = bpy.data.meshes.new('sweep'); me.from_pydata(v, [], f); me.materials.append(surf('paper', col, rough, .12)); [setattr(q, 'use_smooth', True) for q in me.polygons]
    return link(bpy.data.objects.new('sweep', me))

# ---------- light, camera
def lamp(loc, size, power, aim=(0, 0, 1), col=(1, 1, 1), size_y=None):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.color = col; l.size = size
    if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    o = link(bpy.data.objects.new('l', l)); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def world(col, s):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = s
def camera(loc, aim, lens, fstop=None, focus=None, shift=(0, 0)):
    c = bpy.data.cameras.new('cam'); o = link(bpy.data.objects.new('cam', c)); sc.camera = o; c.lens = lens; o.location = loc; c.shift_x, c.shift_y = shift
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.clip_end = 500
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus or aim) - Vector(loc)).length
def studio(key=1.0, fill=1.0, aim=(0, 0, 1)):
    lamp((-7, -6, 9), 5, 1500 * key, aim, (1, .985, .96)); lamp((7, -10, 5), 8, 900 * fill, aim, (.95, .975, 1)); lamp((0, 1, 13), 10, 900 * key, (0, 0, 0)); world((1, 1, 1), .42)

def standing(p, x, y, yaw, lean=0): p.rotation_euler = Euler((math.radians(90 - lean), 0, math.radians(yaw)), 'XYZ'); p.location = (x, y, 0); return rest(p)
def hero(cam, aim, lens, shift=(0, 0)):
    sweep('#8FC1F0'); studio(1, 1, (1, 0, 1.5)); standing(phone('phone-result.png'), 1.12, .35, -20, 4)
    c = cookie('cooked', (2.42, -1.0, 1), (72, 0, -14), .96); rest(c); crumb('cooked', [(1.25, -1.45, 1.2), (3.5, -1.35, .9), (1.02, -1.15, .7), (3.42, -.9, 1.2)])
    lamp((4.5, -7, 1.6), 3, 260, (2.9, -1, 1)); camera(cam, aim, lens, 14, (2.2, -.5, 1.5), shift)

if SCENE == 'hero': hero((-.6, -17, 2.6), (.38, 0, 1.80), 88)
elif SCENE == 'social': hero((-.6, -17, 2.6), (-.42, 0, 1.76), 71)
elif SCENE == 'how':
    sweep('#ECEEF1', 5, 9); studio(1.05, 1.1, (0, 0, 2)); laptop('laptop-check.png'); camera((0, -26, 6.2), (0, 0, 3.4), 88)
elif SCENE == 'results':
    for k, col in enumerate(('#A9DDB8', '#FFCF5C', '#FF8F78')):
        me = bpy.data.meshes.new('floor'); x0 = (-20, -1.6, 1.6)[k]; x1 = (-1.6, 1.6, 20)[k]; me.from_pydata([(x0, -20, 0), (x1, -20, 0), (x1, 20, 0), (x0, 20, 0)], [], [(0, 1, 2, 3)]); me.materials.append(surf('paper', col, .85, .12)); link(bpy.data.objects.new('floor', me))
    another_batch(31, 47, 1.7); another_batch(58, 92, 3.1)
    for k, d in enumerate(('raw', 'toasted', 'cooked')): rest(cookie(d, ((k - 1) * 3.2, .42, 0), (0, 0, (25, 140, 250)[k]), 1.26, k))
    lamp((-7, 7, 6.5), 3, 1700, (0, 0, 0), (1, .98, .95)); lamp((2, -8, 8), 7, 900, (0, 0, 0), (.95, .97, 1)); world((1, 1, 1), .5); camera((0, 0, 24), (0, 0, 0), 90)
elif SCENE == 'reason':
    sweep('#FF8F78', 8, 12); studio(1, 1, (0, 0, 1)); p = phone('phone-reason.png'); p.rotation_euler = Euler((math.radians(52), math.radians(0), math.radians(-24)), 'XYZ'); p.location = (1.5, 0, 0); rest(p, .5)
    camera((.1, -6.6, 3.6), (.62, 0, 2.05), 62, 2.8, (1.3, -.1, 2.1))
elif SCENE == 'private':
    sweep('#A9DDB8'); studio(1, 1, (0, 0, 2)); g = glass_mat(); jar = empty('jar')
    R0, HJ, GW = 1.72, 3.7, .06
    out = [(0, 0), (R0 - .25, 0), (R0 - .08, .05), (R0, .22), (R0, HJ - .75), (R0 - .06, HJ - .45), (R0 - .24, HJ - .20), (R0 - .30, HJ - .05), (R0 - .30, HJ + .12)]
    def smooth(p, n=10):
        p = np.array(p); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; t = np.linspace(0, d[-1], n * len(p)); q = np.stack([np.interp(t, d, p[:, k]) for k in (0, 1)], -1)
        for _ in range(6): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
        return q
    a = smooth(out); b = np.array([(max(0, x - GW), max(z, .16) if x < R0 - .2 and z < 1 else z + (.16 if z < .1 else 0)) for x, z in a]); b = b[b[:, 1] >= .159]; b = np.r_[[(0, .16)], b]
    lathe('glass', [tuple(p) for p in a] + [(a[-1][0] - GW / 2, a[-1][1] + .02)] + [tuple(p) for p in b[::-1]], g, 200)
    steel = surf('lid', '#D7DADF', .24, .5, Metallic=1.0); lathe('lid', smooth([(0, HJ + .36), (R0 - .36, HJ + .36), (R0 - .24, HJ + .33), (R0 - .21, HJ + .26), (R0 - .21, HJ - .06), (R0 - .25, HJ - .08), (R0 - .27, HJ - .06)], 8), steel, 200)
    lathe('knob', smooth([(0, HJ + .72), (.18, HJ + .72), (.27, HJ + .64), (.27, HJ + .54), (.14, HJ + .46), (.12, HJ + .34)], 8), steel, 96)
    another_batch(31, 47, 1.7)
    # let the cookies fall into the jar, with simple discs standing in for them
    sc.frame_start, sc.frame_end = 1, 260; bpy.ops.rigidbody.world_add(); sc.rigidbody_world.point_cache.frame_end = 260
    def body(o, kind, shape):
        bpy.context.view_layer.objects.active = o; [x.select_set(False) for x in bpy.data.objects]; o.select_set(True); bpy.ops.rigidbody.object_add(type=kind); o.rigid_body.collision_shape = shape; o.rigid_body.friction = .7; o.rigid_body.restitution = 0; o.rigid_body.use_margin = True; o.rigid_body.collision_margin = .004
    inner = lathe('inner', [(0, .16), (R0 - GW - .12, .16), (R0 - GW, .30), (R0 - GW, 12)], steel, 48); body(inner, 'PASSIVE', 'MESH'); discs = []; q = np.random.default_rng(4); S0 = .86
    for k in range(17):
        o = lathe('disc', [(0, 0), (.92, 0), (1.0, .06), (.98, .14), (.80, .25), (.45, .30), (0, .31)], steel, 40); o.scale = (S0,) * 3; o.location = (q.uniform(-.65, .65), q.uniform(-.65, .65), 1.0 + k * .7); o.rotation_euler = (q.uniform(-.4, .4), q.uniform(-.4, .4), q.uniform(0, 6)); body(o, 'ACTIVE', 'CONVEX_HULL'); o.rigid_body.linear_damping = .2; o.rigid_body.angular_damping = .4; discs.append(o)
    for fr in range(1, 261): sc.frame_set(fr)
    dg = bpy.context.evaluated_depsgraph_get(); ms = [o.evaluated_get(dg).matrix_world.copy() for o in discs]; print('tops', sorted(round(m.translation.z, 2) for m in ms))
    bpy.ops.rigidbody.world_remove(); [bpy.data.objects.remove(o) for o in discs + [inner]]
    for k, m in enumerate(ms):
        if m.col[2].y > .15 * S0: m = m @ Matrix.Translation((0, 0, .28)) @ Euler((math.pi, 0, 0)).to_matrix().to_4x4()      # turn the good side to the camera
        if m.translation.z < HJ - .55: cookie(('toasted', 'toasted', 'toasted', 'raw')[k % 4], batch=k % 2).matrix_world = m
    camera((0, -17, 3.9), (-1.85, 0, 2.02), 69)
elif SCENE == 'numbers':
    sweep('#FFCF5C'); studio(1, 1, (0, 0, 2)); another_batch(31, 47, 1.7); another_batch(58, 92, 3.1); q = np.random.default_rng(8)
    for side in (-1, 1):
        z = 0
        for k in range(11):
            c = cookie('toasted', (3.02 + side * 1.06 + q.uniform(-.07, .07), q.uniform(-.05, .05), 0), (q.uniform(-1.8, 1.8), q.uniform(-1.8, 1.8), q.uniform(0, 360)), .82, k % 3); c.scale = (.82, .82, 1.02); rest(c, z); z += .274
    crumb('toasted', [(.95, -.7, 1), (5.0, -.5, 1.1)]); camera((-.6, -17, 5.0), (1.05, 0, 1.40), 74); bpy.context.view_layer.update()
    print('labels', [[round(t, 4) for t in world_to_camera_view(sc, sc.camera, Vector((3.02 + d * 1.06, -.9, 0)))[:2]] for d in (-1, 1)])
elif SCENE == 'next':
    sweep('#234C9E', 30, 5); studio(1.1, .8, (0, 0, 0)); another_batch(31, 47, 1.7); another_batch(58, 92, 3.1)
    steel = surf('tray', '#B9BEC6', .33, .5, Metallic=1.0); paper = surf('baking', '#F3EFE6', .8, .2); tw, th_ = 7.6, 5.4
    def ring(w, h, r, z): return [(x, y, z) for x, y in rounded(w, h, r, 16)]
    rows = [ring(tw - .5, th_ - .5, .30, 0), ring(tw - .44, th_ - .44, .32, .02), ring(tw - .16, th_ - .16, .42, .36), ring(tw - .06, th_ - .06, .46, .40), ring(tw + .02, th_ + .02, .50, .39), ring(tw + .04, th_ + .04, .51, .34)]
    n = len(rows[0]); v = [p for r_ in rows for p in r_]; f = [tuple(range(n))] + [(a * n + k, a * n + (k + 1) % n, (a + 1) * n + (k + 1) % n, (a + 1) * n + k) for a in range(len(rows) - 1) for k in range(n)]
    me = bpy.data.meshes.new('tray'); me.from_pydata(v, [], f); me.materials.append(steel); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in me.polygons]; tray = link(bpy.data.objects.new('tray', me)); so = tray.modifiers.new('s', 'SOLIDIFY'); so.thickness = .03; so.offset = -1
    g = 90; gx, gy = np.meshgrid(np.linspace(-3.4, 3.4, g), np.linspace(-2.35, 2.35, g), indexing='ij'); gz = .035 + .012 * (fbm(gx, gy, 0 * gx + 2, .9, 3) + 1); e = np.maximum(np.abs(gx) / 3.4, np.abs(gy) / 2.35); gz += .10 * np.clip((e - .93) / .07, 0, 1) ** 2
    i_, j_ = np.meshgrid(np.arange(g - 1), np.arange(g - 1), indexing='ij'); pf = np.stack([i_ * g + j_, (i_ + 1) * g + j_, (i_ + 1) * g + j_ + 1, i_ * g + j_ + 1], -1).reshape(-1, 4); ob = mesh_from('paper', np.stack([gx, gy, gz], -1).reshape(-1, 3), pf); ob.data.materials.append(paper)
    grp = empty('batch'); under(grp, tray, ob)
    for k in range(6): c = cookie('raw', ((k % 3 - 1) * 2.25, (k // 3 - .5) * 2.2, .055), (0, 0, 57 * k), .96, k % 3); c.parent = grp
    grp.rotation_euler = (0, 0, math.radians(-9)); grp.location = (0, 0, .02); camera((0, -17, 12.5), (0, 1.55, .1), 72)

for do, ch, sa in BATCHES:                                               # the first of each batch only lends its shape
    for o in [do] + ch + sa: o.hide_render = True
for o in first_crumbs: o.hide_render = True
sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
c.max_bounces = 10 if SCENE == 'private' else 6; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 10; c.transparent_max_bounces = 10; c.caustics_reflective = c.caustics_refractive = False
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.film_transparent = False; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'; sc.render.filepath = os.path.abspath(OUTF)
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.view_settings.exposure = float(os.environ.get('EV', 0))
bpy.ops.render.render(write_still=True); print('DONE', SCENE, flush=True)
