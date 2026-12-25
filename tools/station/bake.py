"""يخبز ضوء المحطة والقطار ببلندر (سايكلز) ويضغطهن إلى assets/station. python bake.py [عينات] [station|train]"""
import os, sys, json, math, base64, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); OUT = '../../assets/station/'
import bpy
from shapes import MEAN
import station, train, steps
RAYS = int(sys.argv[1]) if len(sys.argv) > 1 else 256; WHAT = sys.argv[2:] or ['station', 'train', 'steps']; SIZE = 2048
RECTS = json.load(open('rects.json')); G = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)   # محاور اللعبة إلى بلندر
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = RAYS; c.use_adaptive_sampling = False; c.max_bounces = 6; c.diffuse_bounces = 6; c.use_denoising = False; c.sample_clamp_indirect = 4
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0; s.render.bake.margin = 3; return s
def material(name, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'alb'; t.links.new(a.outputs[0], b.inputs['Base Color'])
    if image: n = t.nodes.new('ShaderNodeTexImage'); n.image = image; t.nodes.active = n
    return m
def mesh(name, rows, tris, mat):
    me = bpy.data.meshes.new(name); me.from_pydata(G(rows[:, :3]).tolist(), [], tris[:, :3].tolist()); me.normals_split_custom_set_from_vertices(G(rows[:, 3:6]).tolist())
    kind = np.zeros(len(rows), int); kind[tris[:, :3].ravel()] = np.repeat(tris[:, 3], 3); alb = np.ones((len(rows), 4), 'f4'); alb[:, :3] = np.clip(rows[:, 8:11] * np.array([MEAN[k] for k in sorted(MEAN)])[kind], 0, .9)
    a = me.color_attributes.new('alb', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', alb.ravel())
    lm = me.uv_layers.new(name='lm'); lm.data.foreach_set('uv', rows[tris[:, :3].ravel()][:, 13:15].astype('f4').ravel())
    me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def lamps(lights):
    from mathutils import Matrix, Vector
    for c, u, v, p, col in lights:
        c, u, v = (G(np.array([a]))[0] for a in (c, u, v)); l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = np.linalg.norm(u), np.linalg.norm(v); l.energy = p; l.color = col
        x, y = Vector(u).normalized(), Vector(v).normalized(); z = -x.cross(y); o = bpy.data.objects.new('l', l); o.matrix_world = Matrix((x, z.cross(x), z)).transposed().to_4x4(); o.location = c; bpy.context.collection.objects.link(o)   # بلندر يضوّي باتجاه -z
def bake(o, target):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; t = time.time()
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target=target, margin=3, use_clear=True); print('خبز', o.name, round(time.time() - t, 1), 'ث', flush=True)
def corners(o, tris, n):                       # ضوء كل رأس، والمدفون داخل جسم ثاني ياخذ من جاره
    a = o.data.color_attributes['light']; E = np.zeros(len(a.data) * 4, 'f4'); a.data.foreach_get('color', E); E = E.reshape(-1, 4)[:, :3].copy(); T = tris[:, :3]
    ed = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); ed = np.concatenate([ed, ed[:, ::-1]]); dark = E.sum(1) < 1e-4
    for _ in range(6):
        m = ~dark[ed[:, 1]] & dark[ed[:, 0]]
        if not m.any(): break
        s, k = np.zeros_like(E), np.zeros(len(E)); np.add.at(s, ed[m, 0], E[ed[m, 1]]); np.add.at(k, ed[m, 0], 1); g = k > 0; E[g] = s[g] / k[g, None] * .7; dark[g] = False
    return E
tone = lambda E, k: 1.3 * (1 - np.exp(-E * k))
def pack(rows, tris, E, unit, lm=False):
    order = np.argsort(tris[:, 3], kind='stable'); tris = tris[order]; groups = [int((tris[:, 3] == k).sum() * 3) for k in sorted(MEAN)]; e = rows[:, 12:13]; tint = rows[:, 8:11]
    c = np.clip(tint * (np.where(e != 0, 1, E)) / 2, 0, 1) ** .5; pos = np.zeros((len(rows), 4), '<i2'); pos[:, :3] = np.rint(rows[:, :3] / unit)
    nor = np.zeros((len(rows), 4), 'i1'); nor[:, :3] = np.rint(rows[:, 3:6] * 127); nor[:, 3] = np.where(e[:, 0] < 0, -127, np.rint(e[:, 0] * 40)); col = np.concatenate([np.rint(c * 255), np.rint(rows[:, 11:12] * 255)], 1).astype('u1')
    raw = pos.tobytes() + nor.tobytes() + col.tobytes() + rows[:, 6:8].astype('<f4').tobytes() + (np.rint(rows[:, 13:15] * 65535).astype('<u2').tobytes() if lm else b'') + tris[:, :3].astype('<u4').tobytes()
    return dict(vertices=len(rows), groups=groups, unit=unit, light=lm, base64=base64.b64encode(raw).decode())
def smooth(img, mask, passes=2):               # تنعيم يحترم الحواف: يشيل حبيبات الخبز، والظلال تبقى
    for r in range(1, passes + 1):
        a = np.zeros_like(img); w = np.zeros(img.shape[:2]); L = np.log(img.mean(2) + .02)
        for dy in (-r, 0, r):
            for dx in (-r, 0, r): b = np.roll(img, (dy, dx), (0, 1)); k = np.exp(-((np.roll(L, (dy, dx), (0, 1)) - L) / .22) ** 2) * (np.roll(mask, (dy, dx), (0, 1)) == mask) * (mask >= 0); a += b * k[..., None]; w += k
        img = np.where(w[..., None] > 0, a / np.maximum(w, 1e-6)[..., None], img)
    return img
def whole(name, S, SIZE, around=()):          # يخبز شكل كامل: صورة للكبير ورؤوس للصغير. around = جيران يظللون ويضوّون بس
    s = scene(); big, Tb = S.out(S.big, SIZE); small, Ts = S.out(S.small); im = bpy.data.images.new('lm', SIZE, SIZE, float_buffer=True, alpha=False)
    B = mesh('big', big, Tb, material('b', im)); D = mesh('small', small, Ts, material('s')); a = D.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); D.data.color_attributes.active_color = a; lamps(S.lights)
    for i, (N, move) in enumerate(around):
        for w in (w for w in (N.big, N.small) if w[0]): r, t = N.out(w); r = r.copy(); r[:, :3] += move; o = mesh(f'n{i}', r, t, material(f'n{i}'))
        lamps([(c + np.array(move), *l) for c, *l in N.lights])
    s.cycles.samples = RAYS; bake(B, 'IMAGE_TEXTURES'); s.cycles.samples = RAYS * 2; bake(D, 'VERTEX_COLORS')
    px = np.zeros(SIZE * SIZE * 4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(SIZE, SIZE, 4)[..., :3].astype('f8'); mask = np.full((SIZE, SIZE), -1)
    for i in range(0, len(big), 4): q = big[i:i + 4, 13:15] * SIZE; x0, y0 = q.min(0).astype(int) - 2; x1, y1 = q.max(0).astype(int) + 2; mask[max(y0, 0):y1, max(x0, 0):x1] = i
    E = corners(D, Ts, len(small)); np.savez(name + '.npz', px=px.astype('f4'), mask=mask, E=E); print('ضوء', np.percentile(px[mask >= 0].mean(1), [5, 25, 50, 75, 95]).round(3), np.percentile(E.mean(1), [5, 50, 95]).round(3))
if 'station' in WHAT: whole('station', station.build(RECTS), SIZE)
if 'steps' in WHAT:
    F = lambda: steps.make(RECTS, steps.flight); U, L = station.UP, station.LONG
    whole('flight', F(), 1024, [(F(), (0, U * k, L * k)) for k in (-1, 1)]); whole('top', steps.make(RECTS, steps.top), 512, [(F(), (0, -U, -L)), (steps.make(RECTS, lambda S: S.push(steps.CX - steps.DW / 2, 0, steps.DOOR + .03) and steps.leaf(S)), (0, 0, 0))])
if 'train' in WHAT:
    s = scene(); parts = [train.body(RECTS), train.leaves(RECTS, -1), train.leaves(RECTS, 1)]; made = []; keep = {}
    for i, S in enumerate(parts): r, T = S.out(S.small); o = mesh(f'p{i}', r, T, material(f'p{i}')); a = o.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; lamps(S.lights); made.append((o, r, T))
    s.cycles.samples = RAYS * 2
    for i, (o, r, T) in enumerate(made): bake(o, 'VERTEX_COLORS'); keep[f'E{i}'] = corners(o, T, len(r))
    np.savez('train.npz', **keep); print('ضوء القطار', np.percentile(keep['E0'].mean(1), [5, 50, 95]).round(3))
