# OLAY UFKU - modelleme araçları (Blender 5.x)
# Eksenler Blender'da: ileri = +Y, yukarı = +Z, sağ = +X.  Oyuna aktarırken (x, z, -y).
import bpy, bmesh, math, random, struct, json, os
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

# ad: (renk sRGB, metal, pürüz, ışıma, vurgu)   vurgu=1 -> oyunda gemiye göre renk alır
MALZEME = {
    'beyaz':  ((0.80, 0.79, 0.76), 0.25, 0.42, 0.0, 0),
    'gri':    ((0.42, 0.44, 0.47), 0.55, 0.45, 0.0, 0),
    'koyu':   ((0.105, 0.115, 0.135), 0.65, 0.42, 0.0, 0),
    'siyah':  ((0.03, 0.032, 0.038), 0.4, 0.55, 0.0, 0),
    'metal':  ((0.55, 0.53, 0.50), 1.0, 0.30, 0.0, 0),
    'bakir':  ((0.62, 0.34, 0.18), 1.0, 0.34, 0.0, 0),
    'cam':    ((0.02, 0.035, 0.05), 0.9, 0.06, 0.0, 0),
    'vurgu':  ((0.95, 0.38, 0.08), 0.15, 0.40, 0.0, 0),
    'kizil':  ((0.36, 0.045, 0.05), 0.45, 0.40, 0.0, 0),
    'pas':    ((0.30, 0.17, 0.10), 0.35, 0.75, 0.0, 0),
    'sari':   ((0.78, 0.52, 0.08), 0.2, 0.5, 0.0, 0),
    'buz':    ((0.45, 0.66, 0.78), 0.1, 0.22, 0.0, 0),
    'dis':    ((0.80, 0.86, 0.84), 0.0, 0.22, 0.0, 0),
    'et':     ((0.30, 0.05, 0.09), 0.0, 0.30, 0.0, 0),
    'isik':   ((1.0, 1.0, 1.0), 0.0, 0.5, 1.0, 1),
    'isik2':  ((1.0, 1.0, 1.0), 0.0, 0.5, 0.45, 1),
}


MODELLER = {}  # ad -> (grup, üretici)


def model(grup):
    def sar(fn):
        MODELLER[fn.__name__] = (grup, fn)
        return fn
    return sar


class Model:
    def __init__(self, ad):
        self.ad = ad
        self.parcalar = []

    # ---- çekirdek: bmesh -> nesne (pah kırma + ayna)
    def ekle(self, bm, mat, pah=0.0, seg=1, ayna=False, matfn=None, aci=32, yumusak=34):
        if ayna:
            kop = bm.copy()
            bmesh.ops.transform(kop, matrix=Matrix.Scale(-1, 4, (1, 0, 0)), verts=kop.verts)
            bmesh.ops.reverse_faces(kop, faces=kop.faces)
            self._yap(kop, mat, pah, seg, matfn, aci, yumusak)
        self._yap(bm, mat, pah, seg, matfn, aci, yumusak)

    def _yap(self, bm, mat, pah, seg, matfn, aci, yumusak):
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if len(bm.faces) else None
        adlar = [mat] if isinstance(mat, str) else list(mat)
        bm.normal_update()
        if matfn:
            for f in bm.faces:
                m = matfn(f.calc_center_median(), f.normal)
                if m not in adlar:
                    adlar.append(m)
                f.material_index = adlar.index(m)
        if pah > 0:
            kenar = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(aci)]
            if kenar:
                bmesh.ops.bevel(bm, geom=kenar, offset=pah, offset_type='OFFSET', segments=seg,
                                profile=0.5, affect='EDGES', clamp_overlap=True, material=-1)
        bm.normal_update()
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            e.smooth = not (len(e.link_faces) != 2 or e.calc_face_angle(0) > math.radians(yumusak))
        me = bpy.data.meshes.new(self.ad)
        bm.to_mesh(me)
        bm.free()
        for a in adlar:
            me.materials.append(malzeme(a))
        ob = bpy.data.objects.new(self.ad, me)
        bpy.context.scene.collection.objects.link(ob)
        self.parcalar.append(ob)
        return ob

    def bitir(self):
        dep = {'object': self.parcalar[0], 'active_object': self.parcalar[0],
               'selected_objects': self.parcalar, 'selected_editable_objects': self.parcalar}
        with bpy.context.temp_override(**dep):
            bpy.ops.object.join()
        ob = self.parcalar[0]
        ob.name = self.ad
        return ob

    # ---- hazır biçimler
    def kutu(self, boy, yer=(0, 0, 0), don=(0, 0, 0), mat='gri', pah=0.03, on=(1, 1), arka=(1, 1), ust=(1, 1), ayna=False, seg=1):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            k = on if v.co.y > 0 else arka
            v.co.x *= k[0]; v.co.z *= k[1]
            if v.co.z > 0:
                v.co.x *= ust[0]; v.co.y *= ust[1]
            v.co = Vector((v.co.x * boy[0], v.co.y * boy[1], v.co.z * boy[2]))
        donustur(bm, yer, don)
        self.ekle(bm, mat, pah, seg, ayna)

    def govde(self, kesit, n=20, mat='beyaz', matfn=None, pah=0, us=2.6, ayna=False, yer=(0, 0, 0), don=(0, 0, 0), yumusak=40):
        """kesit: [(y, yarıEn, yarıBoy, zMerkez[, üs])] -> süperelips kesitlerden gövde"""
        bm = bmesh.new()
        halkalar = []
        for k in kesit:
            y, w, h, z = k[:4]
            p = k[4] if len(k) > 4 else us
            hal = []
            for i in range(n):
                a = 2 * math.pi * (i + 0.5) / n
                c, s = math.cos(a), math.sin(a)
                x = math.copysign(abs(c) ** (2 / p), c) * w
                zz = math.copysign(abs(s) ** (2 / p), s) * h
                hal.append(bm.verts.new((x, y, z + zz)))
            halkalar.append(hal)
        for a, b in zip(halkalar, halkalar[1:]):
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((a[i], a[j], b[j], b[i]))
        bm.faces.new(halkalar[0]); bm.faces.new(list(reversed(halkalar[-1])))
        donustur(bm, yer, don)
        self.ekle(bm, mat, pah, 1, ayna, matfn, yumusak=yumusak)

    def levha(self, nokta, kalin, mat='beyaz', yer=(0, 0, 0), don=(0, 0, 0), pah=0.03, ayna=False, duzlem='xy', uc=None, matfn=None):
        """çokgen levha. uc(x,y)->kalınlık çarpanı (kanat ucu incelsin diye)"""
        bm = bmesh.new()
        us, al = [], []
        for (a, b) in nokta:
            k = kalin * (uc(a, b) if uc else 1) / 2
            if duzlem == 'xy':
                us.append(bm.verts.new((a, b, k))); al.append(bm.verts.new((a, b, -k)))
            elif duzlem == 'yz':
                us.append(bm.verts.new((k, a, b))); al.append(bm.verts.new((-k, a, b)))
            else:
                us.append(bm.verts.new((a, k, b))); al.append(bm.verts.new((a, -k, b)))
        bm.faces.new(us); bm.faces.new(list(reversed(al)))
        n = len(us)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((us[i], al[i], al[j], us[j]))
        donustur(bm, yer, don)
        self.ekle(bm, mat, pah, 1, ayna, matfn)

    def torna(self, profil, seg=20, mat='metal', yer=(0, 0, 0), don=(0, 0, 0), ayna=False, matfn=None, pah=0, kapali=False, yumusak=34):
        """profil: [(r, y)] Y ekseni etrafında döndürülür"""
        bm = bmesh.new()
        hal = []
        for r, y in profil:
            if r < 1e-4:
                hal.append([bm.verts.new((0, y, 0))])
            else:
                hal.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg), y, r * math.sin(2 * math.pi * i / seg))) for i in range(seg)])
        cift = list(zip(hal, hal[1:])) + ([(hal[-1], hal[0])] if kapali else [])
        for a, b in cift:
            for i in range(seg):
                j = (i + 1) % seg
                if len(a) == 1 and len(b) == 1:
                    continue
                if len(a) == 1:
                    bm.faces.new((a[0], b[j], b[i]))
                elif len(b) == 1:
                    bm.faces.new((a[i], a[j], b[0]))
                else:
                    bm.faces.new((a[i], a[j], b[j], b[i]))
        donustur(bm, yer, don)
        self.ekle(bm, mat, pah, 1, ayna, matfn, yumusak=yumusak)

    def silindir(self, r, boy, yer=(0, 0, 0), don=(0, 0, 0), mat='metal', seg=14, r2=None, pah=0.0, ayna=False):
        r2 = r if r2 is None else r2
        self.torna([(0, -boy / 2), (r, -boy / 2), (r2, boy / 2), (0, boy / 2)], seg, mat, yer, don, ayna, pah=pah)

    def kure(self, r, yer=(0, 0, 0), mat='gri', olcek=(1, 1, 1), bol=3, ayna=False, matfn=None):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=bol, radius=r)
        for v in bm.verts:
            v.co = Vector((v.co.x * olcek[0], v.co.y * olcek[1], v.co.z * olcek[2]))
        donustur(bm, yer, (0, 0, 0))
        self.ekle(bm, mat, 0, 1, ayna, matfn, yumusak=60)

    def halka(self, R, r, yer=(0, 0, 0), don=(0, 0, 0), mat='metal', seg=36, ks=8, ayna=False, kare=None):
        """torus (Y ekseni etrafında). kare=(en, boy) verilirse dikdörtgen kesit"""
        if kare:
            e, b = kare[0] / 2, kare[1] / 2
            pr = [(R - e, -b), (R + e, -b), (R + e, b), (R - e, b)]
        else:
            pr = [(R + r * math.cos(2 * math.pi * i / ks), r * math.sin(2 * math.pi * i / ks)) for i in range(ks)]
        self.torna(pr, seg, mat, yer, don, ayna, kapali=True, pah=0.03 if kare else 0)

    def boru(self, nokta, r, mat='koyu', seg=7, ayna=False):
        bm = bmesh.new()
        nokta = [Vector(p) for p in nokta]
        onceki = None
        for i, p in enumerate(nokta):
            t = (nokta[min(i + 1, len(nokta) - 1)] - nokta[max(i - 1, 0)]).normalized()
            q = t.to_track_quat('Y', 'Z')
            rr = r(i / (len(nokta) - 1)) if callable(r) else r
            hal = [bm.verts.new(p + q @ Vector((rr * math.cos(2 * math.pi * k / seg), 0, rr * math.sin(2 * math.pi * k / seg)))) for k in range(seg)]
            if onceki:
                for k in range(seg):
                    j = (k + 1) % seg
                    bm.faces.new((onceki[k], onceki[j], hal[j], hal[k]))
            else:
                bm.faces.new(hal)
            onceki = hal
        bm.faces.new(list(reversed(onceki)))
        self.ekle(bm, mat, 0, 1, ayna, yumusak=60)

    def ayrinti(self, x, y, z, n, tohum=1, boy=(0.12, 0.3), yuk=(0.03, 0.09), mat=('koyu', 'gri', 'metal'), ayna=False, yon='z'):
        """yüzeye serpilmiş küçük makine parçaları. x,y: (min,max) aralık"""
        rg = random.Random(tohum)
        for _ in range(n):
            sx, sy, sz = rg.uniform(*boy), rg.uniform(*boy) * 1.5, rg.uniform(*yuk) * 2
            px, py = rg.uniform(*x), rg.uniform(*y)
            m = rg.choice(mat)
            if yon == 'z':
                self.kutu((sx, sy, sz), (px, py, z), mat=m, pah=0.012, ust=(0.85, 0.9), ayna=ayna)
            else:
                self.kutu((sz, sy, sx), (z, py, px), mat=m, pah=0.012, ayna=ayna)


def donustur(bm, yer, don):
    m = Matrix.Translation(Vector(yer)) @ (Matrix.Rotation(math.radians(don[2]), 4, 'Z') @ Matrix.Rotation(math.radians(don[1]), 4, 'Y') @ Matrix.Rotation(math.radians(don[0]), 4, 'X'))
    bmesh.ops.transform(bm, matrix=m, verts=bm.verts)


def dogrusal(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def malzeme(ad):
    m = bpy.data.materials.get(ad)
    if m:
        return m
    m = bpy.data.materials.new(ad)
    renk, metal, puruz, isima, _ = MALZEME[ad]
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    lin = tuple(dogrusal(c) for c in renk) + (1,)
    b.inputs['Base Color'].default_value = lin
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = puruz
    if isima:
        b.inputs['Emission Color'].default_value = (1.0, 0.35, 0.12, 1)
        b.inputs['Emission Strength'].default_value = 6 * isima
    return m


# ---------------------------------------------------------------- dışa aktarma
def disa_aktar(ob, yol, ao_isin=40):
    me = ob.data
    me.calc_loop_triangles()
    kn = me.corner_normals
    kos = [v.co.copy() for v in me.vertices]
    agac = BVHTree.FromPolygons(kos, [tuple(p.vertices) for p in me.polygons])
    boyut = max(ob.dimensions)
    menzil = max(0.35, boyut * 0.16)
    rg = random.Random(7)
    yonler = []
    for i in range(ao_isin):  # kosinüs dağılımlı yarım küre
        u, w = (i + 0.5) / ao_isin, (i * 0.61803398875) % 1
        r, a = math.sqrt(u), 2 * math.pi * w
        yonler.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    ao_on = {}

    def ao(vi, n):
        k = (vi, round(n.x, 1), round(n.y, 1), round(n.z, 1))
        if k in ao_on:
            return ao_on[k]
        t = n.orthogonal().normalized(); b = n.cross(t)
        o = kos[vi] + n * (boyut * 0.0012 + 0.004)
        acik = 0.0
        for dx, dy, dz in yonler:
            h = agac.ray_cast(o, t * dx + b * dy + n * dz, menzil)
            acik += 1.0 if h[0] is None else min(1.0, (h[3] / menzil) ** 0.8)
        v = acik / len(yonler)
        ao_on[k] = v
        return v

    # yontulmuş yüzeylerde renk, malzeme ve normal köşede durur (bkz. sdf.py)
    oz = None
    if 'o_mat' in me.attributes:
        oz = [[tuple(d.color) for d in me.attributes['o_mat'].data], [tuple(d.color) for d in me.attributes['o_renk'].data], [d.vector.copy() for d in me.attributes['o_nrm'].data]]
    adlar = [m.name.split('.')[0] for m in me.materials]
    tekil, vert, idx = {}, [], []
    lo = [1e9] * 3; hi = [-1e9] * 3
    for t in me.loop_triangles:
        ad = adlar[t.material_index]
        if ad != 'ozel':
            renk, metal, puruz, isima, vurgu = MALZEME[ad]
        for li, vi in zip(t.loops, t.vertices):
            n = Vector(kn[li].vector)
            c = kos[vi]
            if ad == 'ozel':
                n = oz[2][vi].normalized(); renk = oz[1][vi][:3]; metal, puruz, isima, _ = oz[0][vi]; vurgu = 1 if isima > .04 else 0
            anah = (vi, round(n.x, 2), round(n.y, 2), round(n.z, 2), ad)
            j = tekil.get(anah)
            if j is None:
                j = len(vert); tekil[anah] = j
                a = 1.0 if isima > .3 else ao(vi, n)
                p = (c.x, c.z, -c.y)
                for q in range(3):
                    lo[q] = min(lo[q], p[q]); hi[q] = max(hi[q], p[q])
                vert.append((p, (n.x, n.z, -n.y), renk, a, metal, puruz, isima, vurgu))
            idx.append(j)
    ek = max(max(abs(v) for v in lo), max(abs(v) for v in hi))
    d = bytearray()
    d += struct.pack('<IIf', len(vert), len(idx), ek)
    for p, *_ in vert:
        d += struct.pack('<3h', *[int(round(max(-1, min(1, q / ek)) * 32767)) for q in p])
    for v in vert:
        d += struct.pack('<3b', *[int(round(max(-1, min(1, q)) * 127)) for q in v[1]])
    for v in vert:
        d += struct.pack('<4B', *[int(round(q * 255)) for q in v[2]], int(round(v[3] * 255)))
    for v in vert:
        d += struct.pack('<4B', int(v[4] * 255), int(v[5] * 255), int(v[6] * 255), int(v[7] * 255))
    genis = len(vert) > 65535
    for i in idx:
        d += struct.pack('<I' if genis else '<H', i)
    with open(yol, 'wb') as f:
        f.write(d)
    return len(vert), len(idx) // 3
