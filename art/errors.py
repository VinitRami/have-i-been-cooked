"""The pictures of the error pages, made with the same dough, light and camera as the cookie on the home page.
python art/errors.py CODE OUT.webp SIZE SAMPLES      CODE: 403 404 500 503 504        needs bpy"""
import sys, os, math
CODE, OUTF, SIZE, SAMPLES = sys.argv[1], os.path.abspath(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
HERE = os.path.dirname(os.path.abspath(__file__))
sys.argv = ['readme.py', '', OUTF, '8', '8', '1']; __file__ = os.path.join(HERE, 'readme.py')
exec(compile(open(__file__).read().split("\nif SCENE == 'hero': ")[0], 'readme.py', 'exec'))      # cookies, materials and shapes
light = open(os.path.join(HERE, 'scene.py')).read().split('# ---------- light, floor, camera')[1].split('\nbpy.context.view_layer.update()')[0]
RES, SPP = SIZE, SAMPLES; exec(compile(light, 'scene.py', 'exec')); sc.cycles.film_transparent_glass = True
rg = np.random.default_rng(8); deg = math.radians
lum = lambda x, y, s: fbm(np.asarray(x, float), np.asarray(y, float), 0 * np.asarray(x, float) + 71, s, 4)
def rim_at(a): return np.interp(np.mod(a, 2 * math.pi), np.r_[th, 2 * math.pi], np.r_[rim, rim[0]])

# ---------- a piece of the cookie
def crack(a, n=900, bend=.085, seed=0., start=(0, 0)):
    """a crack from `start` to the rim at angle a: it wanders, and it is ragged close up"""
    p0, p1 = np.array(start), rim_at(a) * np.array([math.cos(a), math.sin(a)]); t = np.linspace(0, 1, n)[:, None]; p = p0 + (p1 - p0) * t
    d = (p1 - p0) / np.linalg.norm(p1 - p0); side = np.array([-d[1], d[0]]); s = t[:, 0] * np.linalg.norm(p1 - p0)
    w = bend * fbm(s, 0 * s + seed, 0 * s + 3, 2.3, 2) * np.sin(math.pi * np.clip(t[:, 0] * 1.15, 0, 1)) + .034 * fbm(s, 0 * s + seed, 0 * s + 9, 11, 5, .62) * np.clip(t[:, 0] * 14, 0, 1)
    return p + side * w[:, None]
def piece(name, line, cut, nt=2200, nr=330, nw=90):
    """line: the outline seen from above, anticlockwise. cut: 1 where the cookie broke, 0 at the old rim. The broken side is pale and rough"""
    c0 = np.mean(line, 0); v = line - c0; a = np.unwrap(np.arctan2(v[:, 1], v[:, 0])); keep_ = np.r_[True, a[1:] > np.maximum.accumulate(a)[:-1]]; a, r_, q_ = a[keep_], np.hypot(*v[keep_].T), cut[keep_].astype(float)
    t = np.linspace(a[0], a[0] + 2 * math.pi, nt, endpoint=False); A3, R3, Q3 = np.r_[a, a + 2 * math.pi], np.r_[r_, r_], np.r_[q_, q_]
    rho = np.interp(t, A3, R3); q1 = np.interp(t, A3, Q3); k = np.ones(25) / 25; q1 = np.convolve(np.r_[q1[-12:], q1, q1[:12]], k, 'valid')
    g = 1 - (1 - np.linspace(0, 1, nr)) ** 1.5; G, TT = np.meshgrid(g, t, indexing='ij'); X, Y = c0[0] + G * rho * np.cos(TT), c0[1] + G * rho * np.sin(TT)
    rr = np.clip(np.hypot(X, Y) / rim_at(np.arctan2(Y, X)), 0, 1); Z, CR, LU, RG = surface(X, Y, rr, None); near = np.exp(-((1 - G) * rho / .035) ** 1.3) * q1
    Z = Z + .052 - near * (.030 + .055 * np.clip(fbm(X, Y, 0 * X + 80, 13, 4), 0, 1)); zt = Z[-1]
    S, _ = np.meshgrid(np.linspace(0, 1, nw + 1)[1:], t, indexing='ij'); ex, ey = X[-1], Y[-1]; sm = np.convolve(np.r_[rho[-60:], rho, rho[:60]], np.ones(121) / 121, 'valid')
    ox, oy = sm * np.cos(t), sm * np.sin(t); nx, ny = np.gradient(oy), -np.gradient(ox); l_ = np.hypot(nx, ny) + 1e-9; nx, ny = nx / l_, ny / l_
    WX, WY, WZ = ex + 0 * S, ey + 0 * S, zt * (1 - S)
    wall = (.060 * fbm(WX, WY, WZ * 1.3, 5.5, 3) + .042 * fbm(WX, WY, WZ, 17, 4, .6) + .012 * fbm(WX, WY, WZ, 55, 3)) * np.sin(math.pi * np.clip(S * .96 + .04, 0, 1)) ** .5 - .030 * S ** 6
    push = q1 * wall + (1 - q1) * (-.045 * S ** 2.2); WX, WY = WX + nx * push, WY + ny * push
    U, _ = np.meshgrid(np.linspace(1, .02, 14)[1:], t, indexing='ij'); BX, BY = c0[0] + (WX[-1] - c0[0]) * U, c0[1] + (WY[-1] - c0[1]) * U; BZ = 0 * BX + .002
    vv = np.concatenate([np.stack(m, -1).reshape(-1, 3) for m in ((X, Y, Z), (WX, WY, WZ), (BX, BY, BZ))]); rows = nr + nw + 13
    i, j = np.meshgrid(np.arange(rows - 1), np.arange(nt), indexing='ij'); ob = mesh_from(name, vv, np.stack([i * nt + j, (i + 1) * nt + j, (i + 1) * nt + (j + 1) % nt, i * nt + (j + 1) % nt], -1).reshape(-1, 4))
    brown = sstep(.62, 1.0, rr + .10 * fbm(X, Y, 0 * X + 40, 3, 3)) * (1 - near); inner = q1 * sstep(0, .10, S) * (1 - sstep(.90, 1, S)); crust = q1 * (1 - inner) * .75 + (1 - q1); low = 0 * BX
    for n, m in (('edge', (brown, crust, low + 1)), ('high', (np.clip(LU / .045 + .5, 0, 1) * (1 - near), .35 * (1 - inner) + inner * np.clip(.5 + fbm(WX, WY, WZ, 9, 3), 0, 1) * .5, low + .6)), ('crack', (np.clip(CR + near * .8, 0, 1), inner, low)), ('mott', (fbm(X, Y, Z, 5.5, 4) * .5 + .5, fbm(WX, WY, WZ, 14, 3) * .5 + .5, low + .5))):
        at = ob.data.attributes.new(n, 'FLOAT', 'POINT'); at.data.foreach_set('value', np.concatenate([x.ravel() for x in m]).astype(np.float32))
    root = empty(name + '_'); ob.parent = root; ob.data.materials.append(mat_of('dough', 'toasted'))
    def inside(x, y): return math.hypot(x - c0[0], y - c0[1]) < np.interp((math.atan2(y - c0[1], x - c0[0]) - a[0]) % (2 * math.pi) + a[0], A3, R3)
    for o, m in [(o, mat_of('choc', 'toasted')) for o in chipobs] + [(o, saltm) for o in salt]:
        if inside(o.location.x, o.location.y): d = link(o.copy()); d.hide_render = False; paint(d, m); d.parent = root
    root['mid'] = c0; return root
def move(root, by=(0, 0, 0), turn=0, tilt=(0, 0)):
    """turn and tilt a piece about its own middle, then put it on the table"""
    c0 = Vector((*root['mid'], 0)); m = Matrix.Translation(c0 + Vector(by)) @ Euler((deg(tilt[0]), deg(tilt[1]), deg(turn))).to_matrix().to_4x4() @ Matrix.Translation(-c0); root.matrix_world = m; bpy.context.view_layer.update(); return rest(root, by[2])

# ---------- crumbs: many small ones, a few big ones, some of them pale and some of them crust
def crumb_mat(col, crust):
    m, N, L, b = principled('crumb', Base_Color=lin(col), Roughness=.72); tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], n.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); L.new(n.outputs['Fac'], r.inputs[0]); r.inputs[1].default_value = .42; r.inputs[2].default_value = .62; x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(r.outputs[0], x.inputs[0]); x.inputs[6].default_value = lin(col); x.inputs[7].default_value = lin(crust); L.new(x.outputs[2], b.inputs['Base Color'])
    f = N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 5; f.inputs['Detail'].default_value = 9; L.new(tc.outputs['Object'], f.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .12; L.new(f.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Subsurface Weight'].default_value = .08; b.inputs['Subsurface Radius'].default_value = (.3, .16, .07); return m
def crumbs_at(spots, mats):
    shapes = []
    for k in range(9):
        o = blob(f'bit{k}', (0, 0, -9), 1, (1, .62 + .05 * (k % 6), .52 + .06 * (k % 4)), .62, 200 + k, 5); v = np.array([p.co[:] for p in o.data.vertices]); v = v * (1 + .22 * fbm(v[:, 0] + k, v[:, 1], v[:, 2], 2.6, 4)[:, None])
        o.data.vertices.foreach_set('co', v.astype(np.float32).ravel()); o.data.update(); o.data.materials.append(PLAIN); o.hide_render = True; shapes.append(o)
    for k, (x, y, s) in enumerate(spots):
        c = link(shapes[k % 9].copy()); c.hide_render = False; paint(c, mats[int(rg.integers(len(mats)))]); c.scale = (s,) * 3; c.rotation_euler = tuple(rg.uniform(0, 6.28, 3)); c.location = (x, y, 0); bpy.context.view_layer.update(); c.location.z = -min((c.matrix_world.to_3x3() @ Vector(b)).z for b in c.bound_box) * .82
def size(n, lo=.007, hi=.045, p=2.4): return lo + (hi - lo) * rg.random(n) ** p

def brushed(name, col):
    """metal that was polished in one direction and has been in many hands"""
    m, N, L, b = principled(name, Base_Color=lin(col), Metallic=1.0); tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.5, 90, 1.5); L.new(tc.outputs['Object'], mp.inputs['Vector'])
    f, g = N.new('ShaderNodeTexNoise'), N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 3; f.inputs['Detail'].default_value = 6; g.inputs['Scale'].default_value = 3.4; g.inputs['Detail'].default_value = 5; L.new(mp.outputs[0], f.inputs['Vector']); L.new(tc.outputs['Object'], g.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); L.new(g.outputs['Fac'], r.inputs[0]); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .35, .65, .20, .46; L.new(r.outputs[0], b.inputs['Roughness'])
    h = N.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value = lin(col); v = N.new('ShaderNodeMapRange'); L.new(g.outputs['Fac'], v.inputs[0]); v.inputs[1].default_value, v.inputs[2].default_value, v.inputs[3].default_value, v.inputs[4].default_value = .3, .7, .72, 1.1; L.new(v.outputs[0], h.inputs['Value']); L.new(h.outputs[0], b.inputs['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .16; bp.inputs['Distance'].default_value = .01; L.new(f.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return m
def tray():
    """a dark baking tray with a rolled edge and a sheet of baking paper"""
    root = empty('tray'); steel = surf('tray', '#3A3C40', .38, .5, Metallic=1.0); W_, H_ = 2.62, 2.18; rows = [(.20, .012), (.075, .016), (.045, .05), (.01, .125), (-.012, .145), (-.035, .150), (-.050, .138), (-.046, .120), (-.028, .110), (.02, .05), (.06, 0), (.20, -.003)]
    v, f = [], []; n = 0
    for i, z in rows: p = rounded(W_ - 2 * i, H_ - 2 * i, .24 - i * .6, 16); n = len(p); v += [(x, y, z) for x, y in p]
    for a in range(len(rows) - 1): f += [(a * n + k, a * n + (k + 1) % n, (a + 1) * n + (k + 1) % n, (a + 1) * n + k) for k in range(n)]
    f.append(tuple(range(n))); me = bpy.data.meshes.new('tray'); me.from_pydata(v, [], f); me.materials.append(steel); me.validate(); o = link(bpy.data.objects.new('tray', me)); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in me.polygons]; o.parent = root
    b = o.modifiers.new('soft', 'SUBSURF'); b.levels = b.render_levels = 0
    n = 260; x, y = np.meshgrid(np.linspace(-1.13, 1.13, n), np.linspace(-.93, .93, n), indexing='ij'); fold = lambda p, w: np.exp(-(p / w) ** 2)
    z = .022 + .010 * np.clip(fbm(x, y, 0 * x + 2, 1.7, 3), -.2, 1) + .012 * (fold(x - .41 - .02 * y, .012) + fold(x + .43 - .03 * y, .010) + .8 * fold(y - .05, .011)) + .10 * np.clip(np.abs(x) - 1.02, 0, 1) ** 1.1 + .16 * np.clip(np.abs(y) - .86, 0, 1) ** 1.1
    x = x + .010 * fbm(x, y, 0 * x + 5, 2.5, 3); i, j = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing='ij'); paper = mesh_from('paper', np.stack([x, y, z], -1).reshape(-1, 3), np.stack([i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1], -1).reshape(-1, 4)); paper.rotation_euler.z = deg(-2.5); paper.parent = root; return root, paper

PALE, CRUST, CHOC = crumb_mat('#E9CB92', '#D3A25C'), crumb_mat('#B5762F', '#8A4A1B'), mat_of('choc', 'toasted')
if CODE == '500':                                                               # the cookie broke in three
    J = (.07, -.02); C = [crack(deg(a), seed=k * 5.3, start=J) for k, a in enumerate((202, 336, 82))]
    def arc(a, b): t = np.linspace(deg(a), deg(b), 1400)[1:-1]; return rim_at(t)[:, None] * np.stack([np.cos(t), np.sin(t)], -1)
    def sector(k, a, b): l, r = C[k], C[(k + 1) % 3]; m = arc(a, b); return np.r_[l[:-1], m, r[::-1][:-1]], np.r_[np.ones(len(l) - 1), np.zeros(len(m)), np.ones(len(r) - 1)]
    move(piece('front', *sector(0, 202, 336)), (-.03, -.17, 0), 3, (0, 0)); move(piece('right', *sector(1, 336, 442)), (.20, .05, 0), -9, (0, 5)); move(piece('left', *sector(2, 82, 202)), (-.15, .13, 0), 5, (-3, -2))
    sp = []
    for k, c in enumerate(C):
        for t in rg.random(46): p = c[int(t * (len(c) - 1))]; sp.append((p[0] + rg.normal(0, .07) + (.06, .08, -.02)[k], p[1] + rg.normal(-.02, .07) + (-.05, -.05, .08)[k], 0))
    a = rg.uniform(0, 6.28, 44); r = rg.uniform(1.10, 1.42, 44); sp += [(r_ * math.cos(a_), r_ * math.sin(a_) * .92 - .06, 0) for a_, r_ in zip(a, r)]
    crumbs_at([(x, y, s) for (x, y, _), s in zip(sp, size(len(sp)))], [PALE, PALE, CRUST]); crumbs_at([(-1.20, -.62, .060), (1.22, -.58, .052), (.02, -1.30, .034), (-1.28, .10, .030)], [PALE, CRUST]); crumbs_at([(.52, -1.24, .040), (-.96, -.98, .028), (1.30, .16, .026)], [CHOC])
elif CODE == '404':                                                             # someone ate it: the last bite, and crumbs where the rest was
    t = np.linspace(deg(293), deg(347), 1500); out_ = rim_at(t)[:, None] * np.stack([np.cos(t), np.sin(t)], -1); a0, a1 = out_[-1], out_[0]; u = np.linspace(0, 1, 1500)[1:-1]; d = (a1 - a0) / np.linalg.norm(a1 - a0); nrm = np.array([d[1], -d[0]])
    bite = np.max([np.sqrt(np.clip(1 - ((u - c) / w) ** 2, 0, 1)) * h for c, w, h in ((.17, .18, .115), (.50, .19, .125), (.83, .18, .110))], 0); inn = a0 + (a1 - a0) * u[:, None] - nrm * (.44 * np.sin(math.pi * np.clip(u, 0, 1)) ** .5 - bite + .014 * fbm(u * 9, 0 * u, 0 * u + 4, 3, 4))[:, None] * (-1 if np.dot(nrm, a0) < 0 else 1)
    move(piece('bite', np.r_[out_, inn], np.r_[np.zeros(len(out_)), np.ones(len(inn))]), (0, 0, 0), 0)
    a, r = rg.uniform(0, 6.28, 230), np.clip(rg.normal(.93, .085, 230), .5, 1.2); sp = [(r_ * math.cos(a_), r_ * math.sin(a_)) for a_, r_ in zip(a, r) if not 5.0 < a_ < 6.15 or r_ > 1.04]
    sp += [(x, y) for x, y in zip(rg.normal(.10, .34, 60), rg.normal(-.05, .30, 60))] + [(1.32 * math.cos(a_), 1.18 * math.sin(a_)) for a_ in rg.uniform(0, 6.28, 26)] + [(x, y) for x, y in zip(rg.normal(.42, .10, 46), rg.normal(-.40, .10, 46))]
    crumbs_at([(x, y, s) for (x, y), s in zip(sp, size(len(sp), .007, .040, 2.6))], [PALE, PALE, CRUST]); crumbs_at([(-.82, -.40, .062), (-.90, .30, .046), (-.36, .84, .050), (.52, .74, .058), (-.38, -.84, .054), (.93, .16, .042)], [PALE, CRUST]); crumbs_at([(-.62, -.62, .060), (.24, .86, .046), (-.22, .10, .030), (.86, .44, .034), (-1.12, -.06, .026)], [CHOC])
elif CODE in ('503', '504'):                                                    # on the tray: not ready yet, or left in for far too long
    raw = CODE == '503'; root, paper = tray(); m, N, L, b = principled('paper', Base_Color=lin('#C99F66' if raw else '#C9A878'), Roughness=.62); b.inputs['Subsurface Weight'].default_value = .10; paper.data.materials.append(m)
    if not raw:                                                                 # the paper is scorched, most of all at its edge and near the cookie
        tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 7; L.new(tc.outputs['Object'], n.inputs['Vector']); c = paper.data.vertices; v = np.array([p.co[:] for p in c]); e = np.maximum(np.abs(v[:, 0]) / 1.13, np.abs(v[:, 1]) / .93)
        at = paper.data.attributes.new('burn', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.clip(sstep(.70, 1.02, e + .20 * fbm(v[:, 0], v[:, 1], 0 * v[:, 0] + 6, 2.4, 4)) + .75 * np.exp(-((np.hypot(v[:, 0], v[:, 1] - .02) - .74) / .10) ** 2), 0, 1).astype(np.float32))
        x = N.new('ShaderNodeAttribute'); x.attribute_name = 'burn'; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(x.outputs['Fac'], mx.inputs[0]); mx.inputs[6].default_value = lin('#CDAF80'); mx.inputs[7].default_value = lin('#2B170C'); L.new(mx.outputs[2], b.inputs['Base Color'])
    rest(cookie('raw' if raw else 'cooked', (0, .02, 0), (0, 0, 0 if raw else 150), .80), .026)
    K = [PALE] if raw else [crumb_mat('#1C0E07', '#0C0604')]; crumbs_at([(x, y, s) for x, y, s in zip(rg.uniform(-1.02, 1.02, 34), rg.uniform(-.82, .82, 34), size(34, .006, .024, 2)) if math.hypot(x, y) > .86], K)
    for o in bpy.data.objects:
        if o.name.startswith('bit') and not o.hide_render: o.location.z += .028
    if raw: lamp((5.0, .6, 1.2), 1.6, 430, (0, 0, .1), (1, .50, .13))            # the glow of the oven
    co.location = Vector((0, .02, 0)) + (co.location - Vector((0, .05, 0))) * 1.13; cam.dof.focus_distance *= 1.13
elif CODE == '403':                                                             # the jar of the README photo, with a padlock
    part = open(os.path.join(HERE, 'readme.py')).read().split("elif SCENE == 'private':\n")[1].split('\n    camera(')[0].replace("sweep('#A9DDB8'); studio(1, 1, (0, 0, 2)); ", ''); exec(compile('if 1:\n' + part, 'jar', 'exec')); allj = empty('all'); g.node_tree.nodes['Glass BSDF'].inputs['IOR'].default_value = 1.2; brass = brushed('brass', '#C48A34'); wire = surf('wire', '#DDE1E6', .20, .5, Metallic=1.0)
    def tube(pts, r, mat, cyc=False):
        cu = bpy.data.curves.new('tube', 'CURVE'); cu.dimensions = '3D'; q = cu.splines.new('POLY'); q.points.add(len(pts) - 1); q.use_cyclic_u = cyc; cu.bevel_depth = r; cu.bevel_resolution = 10
        for a, p in zip(q.points, pts): a.co = (*p, 1)
        o = link(bpy.data.objects.new('tube', cu)); cu.materials.append(mat); return o
    F = R0 - .16; zb = HJ - .20; turn = np.linspace(0, 2 * math.pi, 160, endpoint=False)
    band = lathe('band', [(F + .02, zb - .11), (F + .055, zb - .10), (F + .055, zb + .10), (F + .02, zb + .11)], wire, 200)       # a steel band around the neck, and a hasp from the lid over it
    hasp = slab('hasp', .46, 1.02, .05, .15, .015, wire, 0, 6); hasp.rotation_euler = (deg(90), 0, 0); hasp.location = (0, -(F + .06), HJ - .02)
    staple = tube([(-.0, -(F + .06), zb - .16 + .13)] + [(0, -(F + .06) - .20 * math.sin(a), zb - .16 + .13 * math.cos(a)) for a in np.linspace(0, math.pi, 30)], .040, wire)
    lk = empty('lock'); bd = slab('body', 1.02, .84, .30, .13, .045, brass, -.15, 10); bow = tube([(-.29, .30, 0)] + [(-.29 * math.cos(a), .62 + .29 * math.sin(a), 0) for a in np.linspace(0, math.pi, 60)] + [(.29, .30, 0)], .072, wire); hole = lathe('hole', [(0, .1630), (.075, .1630), (.078, .1575)], surf('dark', '#0B0805', .5, .2), 48); hole.location.y = .05; slot = slab('slot', .066, .21, .004, .02, .001, bpy.data.materials['dark'], .1590, 3); slot.location.y = -.07
    rim_ = slab('rim', .84, .66, .012, .09, .005, brass, .146, 4); under(lk, bd, bow, hole, slot, rim_); lk.rotation_euler = Euler((deg(90), 0, deg(0)), 'XYZ'); lk.rotation_euler = (deg(90 - 3), deg(-5), 0); lk.location = (.03, -(F + .30), zb - .16 - .93)
    for o in list(bpy.data.objects):
        if o.parent is None and o is not allj and o.type in ('MESH', 'EMPTY', 'CURVE') and o.name.split('.')[0] in ('glass', 'lid', 'knob', 'cookie', 'band', 'hasp', 'tube', 'lock'): o.parent = allj
    allj.scale = (.52,) * 3; allj.location.x = -.05; crumbs_at([(x, y, s) for x, y, s in ((-1.18, -.52, .034), (1.12, -.62, .040), (1.26, -.30, .018), (-.98, -.86, .020), (-1.30, -.20, .014))], [PALE, CRUST])
    co.location = (0, -5.6, 2.35); co.rotation_euler = (Vector((0, 0, 1.05)) - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens = 66; cam.dof.focus_distance = 4.7; c.max_bounces = 14; c.transmission_bounces = 12; c.transparent_max_bounces = 24
    lamp((-3.4, -3.6, 4.2), 1.6, 230, (0, 0, 1.2), (1, .97, .92)); lamp((1.5, -4.6, 2.9), .35, 70, (0, -1, .9), (1, 1, 1), 2.4)
for do, ch, sa in BATCHES:                                                      # the cookies that were only a mould for the others
    for o in [do, *ch, *sa]: o.hide_render = True
for o in first_crumbs: o.hide_render = True
c = sc.cycles; c.samples = SAMPLES; sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.filepath = OUTF + '.png'; bpy.ops.render.render(write_still=True)

from PIL import Image, ImageFilter
im = Image.open(OUTF + '.png').convert('RGBA'); px = np.asarray(im, float); a, n = px[..., 3], SIZE; near_edge = np.minimum(np.arange(n), np.arange(n)[::-1]) / n
fade = lambda w: (lambda e: np.minimum(e[None, :], e[:, None]))(sstep(0, 1, near_edge / w))
a = np.where(px[..., :3].max(-1) < 14, np.clip((a - 16) / 239, 0, 1) * 255 * fade(.27), a); a[a < 1.5] = 0      # a shadow ends well before the edge of the picture
im = Image.merge('RGBA', (*im.convert('RGB').filter(ImageFilter.UnsharpMask(1.2, 45, 2)).split(), Image.fromarray(a.astype(np.uint8))))
for w, tail_ in ((1200, ''), (840, '-840'), (600, '-600')):
    (im if w == n else im.convert('RGBa').resize((w, w), Image.LANCZOS).convert('RGBA')).save(OUTF.replace('.webp', tail_ + '.webp'), quality=80, alpha_quality=100, method=6)
print('done', CODE)
