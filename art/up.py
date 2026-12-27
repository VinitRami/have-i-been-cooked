"""The cookie of the "back to top" button: the dough of scene.py seen from above, with a bite and a chocolate arrow.
python up.py OUT.webp [SAMPLES]"""
import sys, pathlib, math
dst, spp = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else '96'
s = (pathlib.Path(__file__).parent / 'scene.py').read_text()
def sub(a, b):
    global s
    assert s.count(a) == 1, a; s = s.replace(a, b)
sub('tries = 0\n', 'chips += [(-.60, -.34, .105), (.50, -.46, .115), (-.52, .46, .085), (.70, -.06, .075)]\ntries = 4000\n')
# the bite: three tooth marks at the top right, with pale crumb where the crust is gone
sub('rad = 1 -', 'BITE = np.sum([(d * np.exp(-((th - a) / w) ** 4)) ** 3 for a, w, d in ((.60, .20, .20), (.92, .23, .29), (1.24, .20, .19))], 0) ** (1 / 3)\nrim = rim - BITE\nrad = 1 -')
sub("high = np.conc", "edgeb = edgeb * (1 - np.tile(np.clip(BITE / .12, 0, 1), rows))\nhigh = np.conc")
s = s[:s.index('\nbpy.context.view_layer.update()\nP = lambda')]
sys.argv = ['scene.py', str(pathlib.Path(dst).parent), '640', spp, 'toasted_tl']
exec(compile(s, 'scene.py', 'exec'))
for o in crumbs + salt: bpy.data.objects.remove(o)

# the arrow: a flat piece of chocolate with soft corners and edges that are not quite straight
P = [(0, .50), (.50, .03), (.335, -.145), (.13, .045), (.13, -.52), (-.13, -.52), (-.13, .045), (-.335, -.145), (-.50, .03)]
pts = []
for k, p in enumerate(P):
    a, c = P[k - 1], P[(k + 1) % len(P)]; p, a, c = (np.array(v) for v in (p, a, c)); r = .075
    e, f = p + (a - p) / np.linalg.norm(a - p) * r, p + (c - p) / np.linalg.norm(c - p) * r
    pts += [(1 - t) ** 2 * e + 2 * t * (1 - t) * p + t * t * f for t in np.linspace(0, 1, 9)]
    g = c + (p - c) / np.linalg.norm(p - c) * r; pts += [f + (g - f) * t for t in (.25, .5, .75)]
pts = np.array(pts); pts = pts * (1 + .10 * fbm(pts[:, 0], pts[:, 1], 0 * pts[:, 0] + 3, 3.2, 2))[:, None]
cu = bpy.data.curves.new('arrow', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
for q_, (x, y) in zip(sp.points, pts): q_.co = (x, y, 0, 1)
cu.extrude = .02; cu.bevel_depth = .045; cu.bevel_resolution = 8; cu.offset = -.012
arrow = bpy.data.objects.new('arrow', cu); arrow.location = (0, 0, .285); bpy.context.collection.objects.link(arrow)
dough.data.materials.append(dough_mat('toasted'))
for o in chipobs: o.data.materials.append(choc('toasted'))
arrow.data.materials.append(principled('arrow', Base_Color=lin('#260F07'), Roughness=.42, Specular_IOR_Level=.38)[0])

co.location = (0, -.7, 6.2); cam.lens = 92; co.rotation_euler = (Vector((0, 0, .1)) - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.dof.use_dof = False
floor.hide_render = True                                              # the website draws the shadow
loc = polar(125, 42, 4.6); key.location = loc; key.rotation_euler = (Vector((0, 0, .1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
sc.render.filepath = dst + '.png'; bpy.ops.render.render(write_still=True)
from PIL import Image
im = Image.open(dst + '.png').convert('RGBA'); x0, y0, x1, y1 = im.getbbox(); n = max(x1 - x0, y1 - y0) + 6
sq = Image.new('RGBA', (n, n)); sq.paste(im.crop((x0, y0, x1, y1)), ((n - x1 + x0) // 2, (n - y1 + y0) // 2))
sq.convert('RGBa').resize((192, 192), Image.LANCZOS).convert('RGBA').save(dst, quality=88, alpha_quality=95, method=6)
