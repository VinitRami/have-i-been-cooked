"""Photoreal cookie, v2. python scene.py OUT RES SAMPLES variant,variant...   (raw|toasted|cooked)_(tl|tr|br|bl)
Dough is a dense polar height field, so cracks and chip rims stay smooth at print size; colour is painted per vertex from
the same maps that shape it (edges and bumps brown first, cracks stay pale)."""
import bpy, sys, os, math, json, time
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
OUT, RES, SPP, VARS = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(11)

# ---------- noise
LAT = np.random.default_rng(5).random((64, 64, 64)).astype(np.float32)
def vnoise(x, y, z):
    xi, yi, zi = np.floor(x).astype(int), np.floor(y).astype(int), np.floor(z).astype(int)
    f = [a - b for a, b in ((x, xi), (y, yi), (z, zi))]
    u, v, w = [t * t * t * (t * (t * 6 - 15) + 10) for t in f]
    g = lambda a, b, c: LAT[(xi + a) % 64, (yi + b) % 64, (zi + c) % 64]
    L = lambda a, b, t: a + (b - a) * t
    return L(L(L(g(0,0,0), g(1,0,0), u), L(g(0,1,0), g(1,1,0), u), v), L(L(g(0,0,1), g(1,0,1), u), L(g(0,1,1), g(1,1,1), u), v), w) * 2 - 1
def fbm(x, y, z, s, o=4, gain=.5):
    t = 0; a = 1; n = 0
    for k in range(o): t = t + a * vnoise(x * s + 17 * k, y * s + 31 * k, z * s + 7 * k); n += a; a *= gain; s *= 2.03
    return t / n
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------- chips: placed by hand-tuned dart throwing, bigger ones in the middle
chips = []
tries = 0
while len(chips) < 17 and tries < 4000:
    tries += 1
    r, a = .84 * math.sqrt(rng.random()), rng.random() * 2 * math.pi
    s = rng.uniform(.058, .098) * (1 - .18 * r)
    p = np.array([r * math.cos(a), r * math.sin(a)])
    if all(np.hypot(*(p - q[:2])) > (s + q[2]) * 1.45 for q in chips): chips.append((p[0], p[1], s))

# ---------- dough
NT, NR = 1500, 420
def surface(X, Y, rr, th):
    """height and maps of the top side at plan position X,Y (rr = 0..1 of the rim)"""
    dome = (1 - np.clip(rr, 0, 1) ** 2.7) ** .60
    ridge = 1 - np.abs(fbm(X, Y, 0 * X + 33, 6.5, 4)) * 2.6
    lump = fbm(X, Y, 0 * X + 1.7, 2.6, 3) * .050 + fbm(X, Y, 0 * X + 4.1, 8.5, 4, .6) * .030 + np.clip(ridge, 0, 1) ** 3 * .012 + fbm(X, Y, 0 * X + 5, 34, 3, .6) * .0095
    wx, wy = X + fbm(X, Y, 0 * X + 9, 2.2, 5, .62) * .27, Y + fbm(X, Y, 0 * X + 12, 2.2, 5, .62) * .27
    d1 = np.full(X.shape, 9.); d2 = np.full(X.shape, 9.)
    for sx, sy in SEEDS:
        d = np.hypot(wx - sx, wy - sy); m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    edge = d2 - d1
    open_ = sstep(-.22, .30, fbm(X, Y, 0 * X + 21, 1.7, 2)) * sstep(1.0, .72, rr)      # cracks open and close along their length
    width = (.014 + .075 * open_) * (1 + .55 * fbm(X, Y, 0 * X + 27, 11, 3))
    crack = (1 - sstep(0, 1, edge / width)) * (.25 + .75 * open_) * sstep(1.0, .8, rr)
    lip = np.exp(-((edge - width * 1.25) / (width * .8)) ** 2) * open_
    floor_ = fbm(X, Y, 0 * X + 51, 26, 4, .62) * .030 * crack                            # torn crumb at the bottom of a crack
    z = .215 * dome + lump * sstep(1.03, .80, rr) * dome ** .25 - .066 * crack + floor_ + .013 * lip
    ring = np.zeros(X.shape)
    for cx, cy, s in chips:
        d = np.hypot(X - cx, Y - cy) / s
        z = z - .026 * np.exp(-(d / .85) ** 2) + .013 * np.exp(-((d - 1.18) / .34) ** 2) * (1 + 1.4 * fbm(X, Y, 0 * X + 61, 5, 2))
        ring = np.maximum(ring, np.exp(-((d - 1.05) / .28) ** 2))
    return z, crack, lump, ring
sr = np.random.default_rng(23)
SEEDS = [(.02, .05)] + [(.52 * math.cos(a) * u, .52 * math.sin(a) * u) for a, u in zip(np.linspace(0, 2 * math.pi, 6)[:-1] + sr.uniform(-.3, .3, 5), sr.uniform(.85, 1.2, 5))] + \
        [(.95 * math.cos(a), .95 * math.sin(a)) for a in np.linspace(.35, 2 * math.pi + .35, 9)[:-1] + sr.uniform(-.25, .25, 8)]
th = np.linspace(0, 2 * np.pi, NT, endpoint=False)
rim = 1 + .022 * np.sin(2 * th + .6) + .016 * np.sin(3 * th + 2.1) + .5 * fbm(np.cos(th) * 1.0, np.sin(th) * 1.0, 0 * th + 3, 2.4, 4) * .075
rad = 1 - (1 - np.linspace(0, 1, NR)) ** 1.55                       # rows crowd toward the rim, where the surface turns
R, T = np.meshgrid(rad, th, indexing='ij')
RR = R * rim[None, :]
X, Y = RR * np.cos(T), RR * np.sin(T)
Z, CR, LU, RG = surface(X, Y, R, T)
base = .040 * (1 - R ** 6)                                             # a soft, slightly undercut bottom edge
top = np.stack([X, Y, Z + .052], -1)
under_r = np.linspace(1, .05, 40)
U, T2 = np.meshgrid(under_r, th, indexing='ij')
bulge = np.sin(np.clip((1 - U) / .10, 0, 1) * np.pi / 2)
UX, UY = U * rim[None, :] * np.cos(T2), U * rim[None, :] * np.sin(T2)
UZ = .052 * (1 - bulge) + fbm(UX, UY, 0 * UX + 6, 9, 2) * .004
verts = np.concatenate([top.reshape(-1, 3), np.stack([UX, UY, UZ], -1)[1:].reshape(-1, 3)])
rows = NR + 39
i, j = np.meshgrid(np.arange(rows - 1), np.arange(NT), indexing='ij')
q = np.stack([i * NT + j, (i + 1) * NT + j, (i + 1) * NT + (j + 1) % NT, i * NT + (j + 1) % NT], -1).reshape(-1, 4)

def mesh_from(name, v, f):
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel())
    n = f.shape[1]
    me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, n, dtype=np.int32))
    me.update(calc_edges=True); me.validate()
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
dough = mesh_from('dough', verts, q)
pad = np.zeros((39, NT))
edgeb = np.concatenate([sstep(.62, 1.0, R + .10 * fbm(X, Y, 0 * X + 40, 3, 3)), pad + 1]).ravel()
high = np.concatenate([np.clip(LU / .045 + .5, 0, 1), pad + .6]).ravel()
crk = np.concatenate([np.clip(CR, 0, 1), pad]).ravel()
mott = np.concatenate([fbm(X, Y, Z, 5.5, 4) * .5 + .5, pad + .5]).ravel()
def attr(name, a):
    at = dough.data.attributes.new(name, 'FLOAT', 'POINT'); at.data.foreach_set('value', a.astype(np.float32))
for n, a in (('edge', edgeb), ('high', high), ('crack', crk), ('mott', mott)): attr(n, a)

# ---------- chips, salt, crumbs
import bmesh
def blob(name, loc, s, sq=(1, 1, .72), amp=.16, seed=0, sub=5, rot=0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    v = np.array([p.co[:] for p in bm.verts])
    n = fbm(v[:, 0] + seed * 3.1, v[:, 1], v[:, 2] + seed, .95, 2)
    v = np.sign(v) * np.abs(v) ** (.86 if amp < .3 else .72)                                 # a slightly squared chunk, not a ball
    v = v * (1 + amp * n[:, None]) * np.array(sq)
    c, si = math.cos(rot), math.sin(rot); v = v @ np.array([[c, si, 0], [-si, c, 0], [0, 0, 1]])
    for p, co in zip(bm.verts, v): p.co = co * s
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    ob = bpy.data.objects.new(name, me); ob.location = loc; bpy.context.collection.objects.link(ob); return ob
def zat(x, y):
    r = math.hypot(x, y); a = math.atan2(y, x) % (2 * math.pi); rm = np.interp(a, th, rim)
    return float(surface(np.array([x]), np.array([y]), np.array([r / rm]), None)[0][0]) + .052
chipobs = []
for k, (cx, cy, s) in enumerate(chips):
    ob = blob(f'chip{k}', (cx, cy, zat(cx, cy) + s * .07), s * 1.04, (1, rng.uniform(.66, .95), rng.uniform(.58, .80)), .34, k, 5, rng.random() * 3.1)
    ob.rotation_euler = (rng.uniform(-.25, .25), rng.uniform(-.25, .25), 0); chipobs.append(ob)
salt = []
for k in range(9):
    a, r = rng.random() * 6.28, .72 * math.sqrt(rng.random()); x, y = r * math.cos(a), r * math.sin(a)
    if any(np.hypot(x - c[0], y - c[1]) < c[2] * 1.2 for c in chips): continue
    ob = blob(f'salt{k}', (x, y, zat(x, y) + .006), rng.uniform(.010, .017), (1, .8, .45), .25, 40 + k, 2, rng.random() * 3); salt.append(ob)
crumbs = []
for k, (x, y, s) in enumerate([(-1.24, -.42, .040), (-1.36, -.25, .017), (-1.27, -.66, .023), (-1.02, -.86, .024), (1.20, -.86, .028), (1.12, .52, .013), (-1.10, -1.02, .012), (1.30, -.62, .012)]):
    ob = blob(f'crumb{k}', (x, y, s * .52), s, (1, rng.uniform(.65, .9), .62), .42, 70 + k, 4, rng.random() * 3); crumbs.append(ob)

# ---------- materials
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def principled(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m, m.node_tree.nodes, m.node_tree.links, b
DONE = {  # body, browned, crack, roughness, char
 'raw': ('#E8CF9A', '#D9B473', '#F2E2B8', .55, 0), 'toasted': ('#CF9B52', '#7F4318', '#EBCB90', .70, 0), 'cooked': ('#4A2814', '#150B06', '#6E3A1C', .80, 1)}
def dough_mat(d):
    body, brown, crack, rough, char = DONE[d]
    m, N, L, b = principled('dough_' + d, Roughness=rough)
    A = lambda n: (lambda x: (setattr(x, 'attribute_name', n), x)[1])(N.new('ShaderNodeAttribute')).outputs['Fac']
    def math_(op, a, c):
        n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = True
        for s, v in zip(n.inputs, (a, c)): (L.new(v, s) if hasattr(v, 'links') else setattr(s, 'default_value', v))
        return n.outputs[0]
    def mix(f, a, c):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; L.new(f, n.inputs[0]) if hasattr(f, 'links') else setattr(n.inputs[0], 'default_value', f)
        for s, v in ((n.inputs[6], a), (n.inputs[7], c)): (L.new(v, s) if hasattr(v, 'links') else setattr(s, 'default_value', v))
        return n.outputs[2]
    bf = math_('ADD', math_('MULTIPLY', A('edge'), .74 if d != 'raw' else .55), math_('MULTIPLY', math_('MULTIPLY', A('high'), A('mott')), 1.05 if d != 'raw' else .35))
    col = mix(bf, lin(body), lin(brown))
    col = mix(math_('MULTIPLY', A('crack'), .85), col, lin(crack))
    tc = N.new('ShaderNodeTexCoord')
    def noise(scale, detail):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; L.new(tc.outputs['Object'], n.inputs['Vector']); return n.outputs['Fac']
    fine = noise(150, 6); grain = noise(46, 5)
    ramp = N.new('ShaderNodeMapRange'); L.new(grain, ramp.inputs[0]); ramp.inputs[1].default_value = .35; ramp.inputs[2].default_value = .68; ramp.inputs[3].default_value = .86; ramp.inputs[4].default_value = 1.08
    hsv = N.new('ShaderNodeHueSaturation'); L.new(col, hsv.inputs['Color']); L.new(ramp.outputs[0], hsv.inputs['Value']); L.new(hsv.outputs[0], b.inputs['Base Color'])
    mx = N.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; L.new(grain, mx.inputs[0]); mx.inputs[1].default_value = 1.7; L.new(fine, mx.inputs[2])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .016; L.new(mx.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    if d != 'cooked':
        b.inputs['Subsurface Weight'].default_value = .10 if d == 'toasted' else .16; b.inputs['Subsurface Radius'].default_value = (.06, .032, .014); b.inputs['Subsurface Scale'].default_value = .5
    b.inputs['Specular IOR Level'].default_value = .34 if d != 'raw' else .46
    return m
def choc(d):
    m, N, L, b = principled('choc_' + d, Base_Color=lin('#2A130A' if d != 'cooked' else '#160A06'), Roughness=.33 if d != 'cooked' else .46)
    b.inputs['Specular IOR Level'].default_value = .5
    tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 30; n.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], n.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); L.new(n.outputs['Fac'], mr.inputs[0]); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .34; mr.inputs[4].default_value = .58; L.new(mr.outputs[0], b.inputs['Roughness'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .10; bp.inputs['Distance'].default_value = .01; L.new(n.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
saltm, *_ = principled('salt', Base_Color=(.93, .93, .92, 1), Roughness=.16, Transmission_Weight=.35)

# ---------- light, floor, camera
def area(name, loc, size, power, col):
    l = bpy.data.lights.new(name, 'AREA'); l.size = size; l.energy = power; l.color = col
    o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = (Vector((0, 0, .1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
AZ = {'tl': 138, 'tr': 42, 'br': -42, 'bl': -138}
def polar(az, el, d): a, e = math.radians(az), math.radians(el); return (d * math.cos(e) * math.cos(a), d * math.cos(e) * math.sin(a), d * math.sin(e))
key = area('key', polar(138, 40, 4.6), 2.2, 620, (1, .955, .89))
area('fill', polar(-70, 50, 6), 6, 190, (.90, .95, 1)); area('rim', polar(92, 28, 5), 3, 210, (1, .97, .93))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.82, .86, .92, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .30
bpy.ops.mesh.primitive_plane_add(size=30); floor = bpy.context.object; floor.is_shadow_catcher = True
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
cam.lens = 62; co.location = (0, -3.75, 3.35); aim = Vector((0, .05, 0)); co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True; cam.dof.focus_distance = (Vector((0, -.25, .2)) - co.location).length; cam.dof.aperture_fstop = 7.1

sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .015; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4; c.caustics_reflective = c.caustics_refractive = False
sc.render.resolution_x = sc.render.resolution_y = RES; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.render.threads_mode = 'FIXED'; sc.render.threads = 3; sc.render.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .12

bpy.context.view_layer.update()
P = lambda v: (lambda t: [round(t.x, 4), round(1 - t.y, 4)])(world_to_camera_view(sc, co, Vector(v)))
best = max(range(len(R.ravel())), key=lambda k: CR.ravel()[k] * (R.ravel()[k] < .55) * (X.ravel()[k] > .12) * (Y.ravel()[k] > .1))
json.dump({'chips': [P((x, y, zat(x, y) + s * .6)) for x, y, s in chips], 'crack': P(top.reshape(-1, 3)[best]), 'edge': P((-1.0 * float(np.interp(math.pi, th, rim)) + .01, -.02, .11)),
           'salt': [P(o.location) for o in salt], 'center': P((0, 0, .28))}, open(OUT + '/anchors.json', 'w'))
for v in VARS:
    d, k = v.split('_'); t0 = time.time()
    dm, cm = (bpy.data.materials.get(p + d) or f(d) for p, f in (('dough_', dough_mat), ('choc_', choc)))
    for o in [dough] + crumbs: o.data.materials.clear(); o.data.materials.append(dm)
    for o in chipobs: o.data.materials.clear(); o.data.materials.append(cm)
    for o in salt: o.data.materials.clear(); o.data.materials.append(saltm)
    loc = polar(AZ[k], 40, 4.6); key.location = loc; key.rotation_euler = (Vector((0, 0, .1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{OUT}/{v}.png'; bpy.ops.render.render(write_still=True); print('rendered', v, round(time.time() - t0), 's', flush=True)
