"""يخبز ضوء المدرسة: شمس ظهر من جهة الضلع المفتوح، وسماء. python bake.py [عينات | clean]. وكلمة bags بعد العينات = الجنط وحدهن
أرض الساحة إلها ثلاث صور: ٠ والشبكة مرفوعة، ١ بلاها، ٢ والجنط مصفوفة."""
import os, sys, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__)); BASE = HERE + '/../station'
def base(name):                                # نفس أدوات المحطة. بالمسار لأن الأسماء تتشابه
    argv, sys.argv = sys.argv, ['base', '0', 'none']; spec = importlib.util.spec_from_file_location('base_' + name, f'{BASE}/{name}.py'); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); sys.argv = argv; os.chdir(HERE); return m
import json, math
import numpy as np
sys.path.insert(0, HERE); B = base('bake'); import school
RECTS = json.load(open('rects.json')); SIZE, COURT, DENS = 2048, (1024, 1536), 41
SUN, SKY = (.38, .80, -.46), (.62, .76, 1.0)    # وين الشمس من مكاننا. نفس الرقم داخل js/layers/school.js
def part(f, *a): S = school.School(RECTS); f(S, *a); return S
def court():
    S = part(school.court, DENS); r, T = S.out(S.big, 2048); w, h = S.lm[0]; r[:, 13:15] = [(0, 0), (1, 0), (0, 1), (1, 1)]; return r, T
def clean(px):                       # مزيل حبيبات بلندر (OIDN) على صورة الضوء نفسها، بمشهد فارغ إله هو بس
    import bpy, tempfile
    h, w = px.shape[:2]; s = bpy.data.scenes.new('clean'); s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.camera = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(s.camera); im = bpy.data.images.new('n', w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.concatenate([px, np.ones((h, w, 1), 'f4')], 2).astype('f4').ravel()); im.update(); im.pack()
    g = bpy.data.node_groups.new('g', 'CompositorNodeTree'); g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); s.compositing_node_group = g
    a, d, o = g.nodes.new('CompositorNodeImage'), g.nodes.new('CompositorNodeDenoise'), g.nodes.new('NodeGroupOutput'); a.image = im; g.links.new(a.outputs[0], d.inputs[0]); g.links.new(d.outputs[0], o.inputs[0])
    f = s.render.image_settings; f.file_format = 'OPEN_EXR'; f.color_mode = 'RGB'; f.color_depth = '32'; s.view_settings.view_transform = 'Raw'
    with tempfile.TemporaryDirectory() as t:
        s.render.filepath = t + '/o.exr'; bpy.ops.render.render(write_still=True, scene=s.name); r = bpy.data.images.load(t + '/o.exr'); r.colorspace_settings.name = 'Non-Color'; q = np.zeros(w * h * r.channels, 'f4'); r.pixels.foreach_get(q)
    q = q.reshape(h, w, -1)[..., :3]; print('تنظيف', w, h, 'فرق المعدل', round(float(q.mean() / px.mean()), 3), flush=True); assert .9 < q.mean() / px.mean() < 1.1; return q.copy()
def finish():                                  # منفصل عن الخبز: الخام محفوظ، والتنظيف ينعاد وحده بـ bake.py clean
    z = dict(np.load('raw.npz')); np.savez('school.npz', **{k: clean(v) if k in ('px', 'c0', 'c1', 'c2') else v for k, v in z.items()})
if sys.argv[1:] == ['clean']: finish()
elif __name__ == '__main__':
    import bpy
    from mathutils import Vector
    B.RAYS = RAYS = int(sys.argv[1]) if len(sys.argv) > 1 else 192; s = B.scene(); s.cycles.sample_clamp_indirect = 8
    bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (*SKY, 1); bg.inputs[1].default_value = 1.15
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 11.5; l.color = (1, .93, .80); l.angle = math.radians(.8); o = bpy.data.objects.new('sun', l); o.rotation_euler = (Vector((0, 0, 1))).rotation_difference(Vector(B.G(np.array([SUN]))[0])).to_euler(); bpy.context.collection.objects.link(o)
    S = school.build(RECTS); big, Tb = S.out(S.big, SIZE); small, Ts = S.out(S.small)
    img = lambda n, w, h: bpy.data.images.new(n, w, h, float_buffer=True, alpha=False)
    def read(im): w, h = im.size; px = np.zeros(w * h * 4, 'f4'); im.pixels.foreach_get(px); return px.reshape(h, w, 4)[..., :3].copy()
    def loose(name, S): r, T = S.out(S.small); o = B.mesh(name, r, T, B.material(name)); a = o.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; return o, T, len(r)
    im = img('lm', SIZE, SIZE); A = B.mesh('big', big, Tb, B.material('b', im)); D = loose('small', S); cr, cT = court(); ci = img('court', *COURT); C = B.mesh('court', cr, cT, B.material('c', ci))
    bags, roll, net = loose('bags', part(school.bags)), loose('roll', part(school.roll)), loose('net', part(school.net)); out = {}
    def show(*on):
        for o in (bags, roll, net): o[0].hide_render = o not in on
    verts = lambda k, o: (setattr(s.cycles, 'samples', RAYS * 2), B.bake(o[0], 'VERTEX_COLORS'), out.__setitem__(k, B.corners(*o)), setattr(s.cycles, 'samples', RAYS))
    s.cycles.samples = RAYS; ALL = 'bags' not in sys.argv; out.update({} if ALL else np.load('raw.npz'))
    if ALL: show(net); B.bake(C, 'IMAGE_TEXTURES'); out['c0'] = read(ci)
    if ALL: show(); B.bake(C, 'IMAGE_TEXTURES'); out['c1'] = read(ci); B.bake(A, 'IMAGE_TEXTURES'); out['px'] = read(im); verts('E', D)
    if ALL: show(roll); verts('roll', roll)
    show(bags); B.bake(C, 'IMAGE_TEXTURES'); out['c2'] = read(ci); verts('bags', bags)
    out.pop('mask', None); m = np.full((SIZE, SIZE), -1)
    for i in range(0, len(big), 4): q = big[i:i + 4, 13:15] * SIZE; x0, y0 = q.min(0).astype(int) - 2; x1, y1 = q.max(0).astype(int) + 2; m[max(y0, 0):y1, max(x0, 0):x1] = i
    np.savez('raw.npz', mask=m, **out); print('ضوء', *[(k, np.percentile(v[m >= 0] if k == 'px' else v, [5, 25, 50, 75, 95]).round(3)) for k, v in out.items()])
    finish()
