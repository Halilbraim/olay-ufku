# OLAY UFKU - 1., 3. ve 4. boss parçaları (2. boss: leviathan.py). Hareketli parçalar ayrı modeldir, oyun onları menteşesinden oynatır.
import math, random
import bmesh
from mathutils import Vector, Matrix, noise
from araclar import donustur, model


def tekne(m, ks, mat, matfn=None, pah=.12, yumusak=22, yer=(0, 0, 0), don=(0, 0, 0), ayna=False):
    """köşeli gövde. ks: [(y, [(x, z), ...sağ yarı, üstten alta])]; sol yarı aynadır"""
    bm = bmesh.new(); once = None
    for y, yari in ks:
        tam = list(yari) + [(-x, z) for x, z in reversed(yari)]
        h = [bm.verts.new((x, y, z)) for x, z in tam]
        if once:
            for i in range(len(h)):
                j = (i + 1) % len(h); bm.faces.new((once[i], once[j], h[j], h[i]))
        else:
            bm.faces.new(h)
        once = h
    bm.faces.new(list(reversed(once)))
    donustur(bm, yer, don); m.ekle(bm, mat, pah, 1, ayna, matfn, aci=20, yumusak=yumusak)


def pencere(m, n, yer, adim, boy=(.05, .22, .10), mat='isik', ayna=True, tohum=1, dolu=.72):
    """gövde boyunca dizili küçük pencere ışıkları; bir kısmı karanlık kalır"""
    rg = random.Random(tohum)
    for i in range(n):
        if rg.random() < dolu:
            m.kutu(boy, [yer[k] + adim[k] * i for k in range(3)], mat=mat, pah=0, ayna=ayna)


def cevir(fn, a):
    """parçayı ağız eksenine (Y) göre a derece döndürerek yerleştirmek için konum ve açı"""
    r = math.radians(a)
    return lambda x, y, z: (math.cos(r) * x + math.sin(r) * z, y, -math.sin(r) * x + math.cos(r) * z)


# ================================================================ 1. ÖĞÜTÜCÜ: ağzı +Y
@model('boss1')
def ogutucu(m):
    # kazan: arkaya doğru daralan rafineri gövdesi
    m.torna([(5.0, 1.6), (6.0, 1.7), (6.5, 1.0), (6.6, -.8), (6.1, -2.4), (5.0, -3.6), (3.4, -4.4), (0, -4.7)], 40, 'pas', yumusak=25,
            matfn=lambda c, n: 'koyu' if c.y < -2.6 or abs(c.y - .1) < .45 else 'pas')
    # boğaz: içe daralan, kaburgalı, dibi fırın
    m.torna([(5.0, 1.6), (4.3, .9), (3.7, -.2), (2.9, -1.7), (2.1, -2.7), (1.7, -3.1)], 40, 'siyah')
    for r, y in ((4.15, .72), (3.55, -.42), (2.95, -1.6)):
        m.halka(r, .1, (0, y, 0), kare=(.26, .22), mat='metal', seg=40)
    for i in range(20):
        a = i * math.pi / 10
        m.boru([(math.cos(a) * r, y, math.sin(a) * r) for r, y in ((4.5, 1.1), (3.75, -.2), (2.95, -1.7), (2.0, -2.8))], .09, 'isik2' if i % 2 else 'koyu', 5)
    m.torna([(1.75, -3.0), (1.2, -3.25), (0, -3.3)], 24, 'isik')
    # yaka: aralıklı on iki ağır zırh bloğu, uyarı şeritli
    for i in range(12):
        a = i * 30 + 15; p = cevir(None, a)
        m.kutu((3.05, 2.5, 1.5), p(0, 1.3, 6.55), (0, a, 0), 'sari' if i % 3 else 'koyu', .16, on=(.78, .62), arka=(1, .9), ust=(.86, .9), seg=2)
        if i % 3:
            for k in (-.85, 0, .85):
                m.kutu((.34, 1.7, .08), p(k, 1.25, 7.24), (0, a, 0), 'siyah', .01)
        m.kutu((.5, 2.2, 1.9), (lambda q: q)(cevir(None, a + 15)(0, .7, 6.5)), (0, a + 15, 0), 'metal', .08)
        m.kutu((.16, 1.5, .10), cevir(None, a + 15)(0, .8, 7.5), (0, a + 15, 0), 'isik2', .01)
    # yan tanklar ve bacalar
    for a in (45, 135, 225, 315):
        p = cevir(None, a)
        m.torna([(0, 1.9), (.8, 1.7), (1.2, 1.1), (1.25, -1.6), (.9, -2.3), (0, -2.5)], 18, 'gri', p(0, -3.6, 6.4), matfn=lambda c, n: 'gri')
        for y in (-2.5, -3.6, -4.7):
            m.halka(1.28, .1, p(0, y, 6.4), kare=(.14, .22), mat='koyu', seg=20)
        m.kutu((1.0, 2.6, 1.2), p(0, -3.4, 5.1), (0, a, 0), 'koyu', .1)
        m.boru([p(.9, -5.2, 6.4), p(1.4, -6.4, 5.4), p(1.0, -7.2, 3.4), p(.4, -7.4, 2.0)], .26, 'bakir', 8)
    for a in (0, 90, 180, 270):  # kol omuzları
        p = cevir(None, a)
        m.kutu((3.0, 2.8, 2.0), p(0, -1.6, 6.7), (0, a, 0), 'koyu', .22, ust=(.7, .8), seg=2)
        m.torna([(0, .9), (.8, .9), (.8, -.9), (0, -.9)], 20, 'metal', p(0, -1.6, 7.7))
    # arka: itki bloğu
    m.torna([(3.4, -4.2), (3.0, -5.6), (3.3, -6.0), (3.2, -7.4), (2.4, -8.6), (2.9, -9.6), (2.3, -9.7), (0, -8.9)], 28, 'koyu', matfn=lambda c, n: 'pas' if -7.4 < c.y < -6 else 'koyu')
    m.torna([(0, -9.05), (2.2, -9.80)], 28, 'isik')
    for i in range(10):
        a = i * 36; p = cevir(None, a); m.kutu((.18, 2.9, 1.3), p(0, -7.6, 3.3), (0, a, 0), 'metal', .03, arka=(1, .5))
    rg = random.Random(3)
    for i in range(80):
        a = rg.uniform(0, 360); y = rg.uniform(-3.0, -.4); r = 6.55 if y > -1.6 else 6.55 - (-1.6 - y) * .75
        m.kutu((rg.uniform(.3, 1.0), rg.uniform(.3, 1.1), rg.uniform(.2, .55)), cevir(None, a)(0, y, r), (0, a, 0), rg.choice(['koyu', 'pas', 'gri', 'metal']), .04)


@model('boss1')
def ogutucu_dis(m):  # dönen dişli halka
    m.halka(3.7, .1, kare=(.8, .9), mat='metal', seg=36)
    m.halka(3.72, .1, (0, .2, 0), kare=(.9, .2), mat='sari', seg=36)
    for i in range(12):
        a = i * 2 * math.pi / 12; c, s = math.cos(a), math.sin(a)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=.62, radius2=.03, depth=2.2)
        for v in bm.verts: v.co.x += .22 * (v.co.z + 1.1) ** 2 * .5  # orak gibi kıvrık diş
        q = Vector((-c, .55, -s)).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector((c * 3.0, .55, s * 3.0))) @ q, verts=bm.verts)
        m.ekle(bm, 'metal', pah=.03)


@model('boss1')
def ogutucu_cene(m):  # ağzı kapatan dört plakadan biri. menteşe orijinde, plaka +Z'den ağız ortasına (-Z) uzanır
    m.torna([(0, 1.7), (.42, 1.7), (.42, -1.7), (0, -1.7)], 14, 'metal', don=(0, 0, 90))
    m.levha([(-2.6, -.2), (2.6, -.2), (3.1, -1.6), (2.2, -3.4), (.35, -5.1), (-.35, -5.1), (-2.2, -3.4), (-3.1, -1.6)], .62, 'sari', (0, .35, 0), (0, 0, 0), .10, False, 'xz')
    m.levha([(-1.9, -.7), (1.9, -.7), (2.3, -1.7), (1.6, -3.0), (.2, -4.3), (-.2, -4.3), (-1.6, -3.0), (-2.3, -1.7)], .86, 'koyu', (0, .38, 0), (0, 0, 0), .06, False, 'xz')
    for x, z in ((-1.2, -1.3), (0, -1.3), (1.2, -1.3), (-.6, -2.3), (.6, -2.3)):
        m.kutu((.7, .2, .5), (x, .82, z), mat='pas', pah=.04, ust=(.8, .9))
    m.kutu((2.6, .12, .16), (0, .84, -.9), mat='isik2', pah=.01)
    for s in (-1, 1):  # kenar dişleri
        for k in range(5):
            t = k / 5 + .1; x, z = (3.1 - 2.75 * t) * s, -1.6 - 3.5 * t
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=.34, radius2=.02, depth=1.0)
            q = Vector((s * .8, .1, -.6)).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
            bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector((x, .3, z))) @ q, verts=bm.verts); m.ekle(bm, 'metal', pah=.02)


@model('boss1')
def ogutucu_ust(m):  # kol, omuz-dirsek arası: orijinden +X'e 5 birim
    m.kure(.95, (0, 0, 0), 'koyu'); m.halka(.98, .1, don=(0, 0, 0), kare=(.18, .7), mat='sari', seg=24)
    for z in (.42, -.42):
        m.kutu((4.4, .5, .30), (2.5, 0, z), mat='sari', pah=.08, on=(1, 1)); m.kutu((3.2, .56, .12), (2.5, 0, z * 1.25), mat='koyu', pah=.03)
    for i in range(4):
        m.kutu((.16, .34, 1.0), (1.2 + i * .85, 0, 0), (0, 32 if i % 2 else -32, 0), 'gri', .02)
    m.torna([(0, 1.6), (.24, 1.6), (.24, -.2), (.15, -.2), (.15, -2.0), (0, -2.0)], 12, 'metal', (2.6, -.55, 0), (0, 0, 90))
    m.boru([(.3, .45, .3), (1.8, .62, .5), (3.6, .55, .3), (4.8, .4, .1)], .12, 'bakir'); m.boru([(.3, .45, -.3), (1.8, .7, -.4), (3.6, .6, -.3), (4.8, .4, -.1)], .09, 'siyah')


@model('boss1')
def ogutucu_alt(m):  # dirsekten başlığa: orijinden +X'e 4,2 birim; matkap +Y'ye bakar
    m.kure(.85, (0, 0, 0), 'koyu'); m.halka(.9, .1, kare=(.16, .6), mat='metal', seg=22)
    m.kutu((3.4, .8, .8), (2.0, 0, 0), mat='sari', pah=.12, seg=2); m.kutu((2.6, .9, .34), (2.0, 0, 0), mat='koyu', pah=.05)
    m.boru([(.4, .3, .5), (2.0, .4, .72), (3.6, .1, .7)], .11, 'bakir')
    X = 4.2
    m.torna([(0, -2.0), (.7, -1.95), (1.15, -1.3), (1.3, -.4), (1.3, .7), (1.05, 1.1), (0, 1.1)], 22, 'pas', (X, 0, 0), matfn=lambda c, n: 'sari' if -.1 < c.y < .45 else 'pas')
    for i in range(6):
        a = i * 60; p = cevir(None, a); q = p(0, -.1, 1.36); m.kutu((.4, 1.5, .22), (X + q[0], q[1], q[2]), (0, a, 0), 'koyu', .04)
    m.halka(1.36, .1, (X, -.75, 0), kare=(.14, .28), mat='isik2', seg=24)
    # sarmal yivli matkap
    m.torna([(1.0, 1.0), (.98, 1.4), (.80, 2.2), (.52, 3.2), (.22, 4.1), (0, 4.5)], 20, 'metal', (X, 0, 0))
    for k in range(3):
        m.boru([(X + math.cos(t * 7 + k * 2.094) * (1.06 - t * .98), 1.15 + t * 3.1, math.sin(t * 7 + k * 2.094) * (1.06 - t * .98)) for t in [i / 16 for i in range(17)]], lambda t: .17 * (1 - t * .7), 'koyu', 6)
    m.torna([(1.02, 1.05), (1.14, 1.12), (1.02, 1.22)], 20, 'isik', (X, 0, 0))
    m.torna([(0, -2.05), (.6, -2.1), (.7, -2.6), (.5, -2.6), (0, -2.3)], 16, 'metal', (X, 0, 0))


@model('boss1')
def cekirdek(m):  # ortak zayıf nokta
    m.kure(1.5, mat='isik', bol=3, matfn=lambda c, n: 'isik' if abs(noise.noise(c * 1.1)) < .16 else 'siyah')
    for d in ((0, 0, 0), (90, 0, 0), (0, 0, 90)):
        m.halka(1.72, .1, don=d, kare=(.22, .42), mat='koyu', seg=32)
    for v in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)):
        m.kure(.42, Vector(v) * 1.75, 'metal', bol=2)


# ================================================================ 3. KARA SANCAK: burnu +Y, boyu ~70. Ana top çekirdeği (0, 35.5, -2)'de, çatalın arasında
@model('boss3')
def amiral(m):
    yar = lambda w, h, z=0: [(w * .22, z + h), (w * .74, z + h * .66), (w, z + h * .12), (w * .94, z - h * .30), (w * .52, z - h * .86), (w * .18, z - h)]
    kirmizi = lambda c, n: 'kizil' if (n.z > .55 and int((c.y + 100) / 4) % 5 == 0) or (abs(n.x) > .6 and c.z > .2 and c.y > 12) else 'koyu'
    ks = []
    for (y0, w0, h0, z0), (y1, w1, h1, z1) in zip(*(lambda L: (L, L[1:]))([(31, .8, .7, .5), (27, 2.0, 1.5, .3), (17, 3.5, 2.6, 0), (5, 4.7, 3.3, 0), (-9, 5.3, 3.7, 0), (-20, 5.6, 3.9, 0), (-27, 4.6, 3.4, 0)])):
        for t in (0, 1 / 3, 2 / 3):
            ks.append((y0 + (y1 - y0) * t, yar(w0 + (w1 - w0) * t, h0 + (h1 - h0) * t, z0 + (z1 - z0) * t)))
    ks.append((-27, yar(4.6, 3.4))); tekne(m, ks, 'koyu', kirmizi, .08)
    # çatal burun: ana topu kucaklayan iki bıçak
    m.levha([(2.3, 6), (3.0, 20), (2.7, 32), (3.0, 41.5), (3.9, 38), (5.0, 26), (5.6, 14), (5.5, 4)], 2.3, 'koyu', (0, 0, -2.0), pah=.22, ayna=True, uc=lambda x, y: max(.28, 1.15 - max(0, y - 12) * .029), matfn=lambda c, n: 'kizil' if n.z > .6 and c.y > 24 else 'koyu')
    m.levha([(3.3, 12), (3.4, 30), (3.35, 37), (3.75, 35), (4.5, 25), (4.9, 12)], 2.5, 'gri', (0, 0, -2.0), pah=.08, ayna=True, uc=lambda x, y: max(.28, 1.15 - max(0, y - 12) * .029))
    for y in (22, 25, 28, 31, 34):  # hızlandırıcı bobinleri
        m.kutu((.5, .9, 1.5 - (y - 22) * .05), (2.62, y, -2.0), mat='metal', pah=.06, ayna=True); m.kutu((.14, .5, .9 - (y - 22) * .03), (2.34, y, -2.0), mat='isik', pah=.02, ayna=True)
    m.torna([(0, 0), (1.05, 0), (1.05, 6.5), (1.35, 6.7), (1.35, 8.6), (.95, 8.7), (.8, 6.8), (0, 6.8)], 22, 'metal', (0, 22, -2.0)); m.torna([(0, 6.9), (.8, 7.0)], 20, 'isik', (0, 22, -2.0))
    # üst güverte: üst üste binen zırh plakaları, aralarında ışık
    for i, (y, w, z) in enumerate(((19, 2.2, 2.55), (12.5, 2.8, 2.95), (6, 3.3, 3.3), (-.5, 3.6, 3.55), (-7, 3.8, 3.75))):
        m.levha([(-w * .5, y + 4.2), (w * .5, y + 4.2), (w * .92, y + 1.2), (w * .92, y - 2.6), (w * .5, y - 3.2), (-w * .5, y - 3.2), (-w * .92, y - 2.6), (-w * .92, y + 1.2)], .55, 'gri' if i % 2 else 'koyu', (0, 0, z), (-3.2, 0, 0), .10)
        m.kutu((w * 1.1, .12, .14), (0, y - 3.32, z + .30), mat='isik2', pah=.01)
    # yan zırh kuşağı, hangarlar
    for i in range(5):
        y = 10 - i * 6.6; w = 4.35 + min(i, 3) * .33
        m.levha([(y + 3.0, -.5), (y + 2.2, 1.0), (y - 2.4, 1.2), (y - 3.1, -.3), (y - 2.4, -1.5), (y + 2.2, -1.4)], .7, 'koyu' if i % 2 else 'gri', (w, 0, .1), (0, 0, -2.6 if i < 3 else 0), .09, True, 'yz')
    for y in (4.2, -9.0):
        m.kutu((.5, 4.0, 1.5), (5.35, y, -.2), mat='siyah', pah=.04, ayna=True)
        for z in (.52, -.92): m.kutu((.12, 3.8, .10), (5.62, y, z), mat='isik', pah=0, ayna=True)
        for k in (-1.95, 1.95): m.kutu((.5, .3, 1.9), (5.5, y + k, -.2), mat='sari', pah=.03, ayna=True)
    # köşk: geriye yaslı, kademeli
    tekne(m, [(-7.5, [(.9, 4.6), (1.6, 4.2), (2.4, 3.2)]), (-10, [(1.5, 6.6), (2.2, 5.4), (3.0, 3.2)]), (-19, [(1.4, 7.0), (2.2, 5.8), (3.1, 3.2)]), (-22, [(.8, 5.4), (1.6, 4.6), (2.5, 3.2)])], 'koyu', None, .14)
    tekne(m, [(-11.0, [(.9, 7.9), (1.2, 7.2), (1.4, 6.2)]), (-12.6, [(1.1, 9.7), (1.5, 8.6), (1.7, 6.2)]), (-17.0, [(1.0, 10.0), (1.4, 8.8), (1.7, 6.2)]), (-18.6, [(.6, 8.0), (1.0, 7.2), (1.4, 6.2)])], 'gri', lambda c, n: 'kizil' if n.z > .7 else 'gri', .10)
    m.kutu((6.4, 1.9, .75), (0, -13.8, 9.9), mat='koyu', pah=.12, on=(.86, .6)); m.kutu((5.4, .1, .22), (0, -12.80, 9.95), mat='isik', pah=0); m.kutu((1.7, 2.4, 1.0), (0, -14.4, 10.6), mat='gri', pah=.14, on=(.8, .6), ust=(.7, .8))
    m.kutu((1.3, .1, .2), (0, -13.18, 10.55), mat='isik', pah=0)
    for x, h in ((-1.6, 3.2), (-.5, 5.6), (.5, 4.4), (1.6, 2.8)): m.boru([(x, -15.4, 10.8), (x * 1.1, -15.9, 10.8 + h)], lambda t: .12 - t * .09, 'metal', 6)
    m.halka(1.0, .1, (0, -16.2, 12.6), (70, 0, 0), kare=(.12, .3), mat='metal', seg=20)
    # sancaklar: geminin adını veren dört dev kara yelken
    for don, kk, z0 in ((22, 1.0, 3.4), (-26, .72, -2.8)):
        s = 1 if don > 0 else -1
        m.levha([(-13, 0), (-18.5, 8.8 * kk * s), (-24, 13.2 * kk * s), (-30.5, 14.4 * kk * s), (-28.6, 9 * kk * s), (-30, 5.5 * kk * s), (-26.6, 3.6 * kk * s), (-26.2, 0)], .42, 'siyah', (2.7, 0, z0), (0, don, 0), .06, True, 'yz')
        m.levha([(-20.4, 7.6 * kk * s), (-24.6, 11.4 * kk * s), (-28.8, 12.6 * kk * s), (-27.2, 8.4 * kk * s), (-28.2, 6.2 * kk * s), (-25.2, 4.6 * kk * s)], .52, 'kizil', (2.7, 0, z0), (0, don, 0), .03, True, 'yz')
        m.boru([(2.7 + math.sin(math.radians(don)) * q * kk * s, y, z0 + math.cos(math.radians(don)) * q * kk * s) for y, q in ((-13, 0), (-18.5, 8.8), (-24, 13.2), (-30.5, 14.4))], lambda t: .34 - t * .24, 'metal', 7, True)
        m.boru([(2.9 + math.sin(math.radians(don)) * q * kk * s, y + .5, z0 + math.cos(math.radians(don)) * q * kk * s) for y, q in ((-15.5, 3.4), (-18.5, 8.2), (-23, 12.0))], .09, 'isik', 5, True)
    # yan kanatlar ve makine dairesi
    m.levha([(4.6, -10), (9.4, -19), (12.4, -29.5), (10.2, -28.2), (8.2, -25.6), (4.6, -26)], .8, 'koyu', don=(0, 9, 0), pah=.12, ayna=True, uc=lambda x, y: 1.3 - (x - 4.5) * .12, matfn=lambda c, n: 'kizil' if c.x > 9 else 'koyu')
    m.boru([(5.4, -11, -.7), (9.3, -18.6, -1.3), (12.2, -28.8, -1.9)], .10, 'isik2', 5, True)
    m.kutu((9.6, 7.5, 6.2), (0, -24.6, 0), mat='koyu', pah=.35, on=(1.0, 1.0), arka=(.88, .86), seg=2)
    for i in range(7): m.kutu((10.0, .34, 6.5), (0, -21.6 - i * .92, 0), mat='gri' if i % 2 else 'koyu', pah=.05)
    for x, z, r in ((-2.5, .9, 1.75), (2.5, .9, 1.75), (0, -1.7, 1.7), (-3.9, -1.7, .75), (3.9, -1.7, .75), (-.75, 2.4, .6), (.75, 2.4, .6)):
        m.torna([(0, 0), (r * .92, 0), (r * 1.04, -1.2), (r * .98, -1.5), (r * .98, -2.0), (r * .82, -3.8), (r * .72, -3.8), (r * .8, -1.6), (0, -1.2)], 24, 'metal', (x, -28.0, z)); m.torna([(0, -1.5), (r * .78, -2.0)], 24, 'isik', (x, -28.0, z))
    # pencereler ve yüzey makineleri
    pencere(m, 34, (3.02, 15.5, 1.75), (.052, -.95, .02), tohum=2); pencere(m, 30, (4.62, 9.0, .78), (.034, -1.05, 0), tohum=3)
    pencere(m, 26, (4.0, 13.0, -1.65), (.05, -1.2, -.02), tohum=4); pencere(m, 9, (2.68, -10.5, 5.0), (.012, -.9, .02), tohum=5, dolu=.9); pencere(m, 6, (1.62, -12.6, 8.0), (0, -.7, 0), tohum=6, dolu=.95)
    m.ayrinti((-3.2, 3.2), (-20, 16), 3.35, 70, 31, (.4, 1.5), (.1, .5)); m.ayrinti((-2.2, 2.2), (-24, -8), 5.35, 46, 32, (.5, 1.6), (.12, .45), yon='x', ayna=True)
    m.ayrinti((-2.6, 2.6), (-20, 10), -3.45, 60, 36, (.5, 1.7), (.15, .6)); m.ayrinti((2.6, 4.2), (-20, 4), 2.7, 36, 33, (.3, .9), (.08, .3), ayna=True)


# ================================================================ 4. TEKİLLİK GÖZÜ: bebek +Y
@model('boss4')
def goz_kure(m):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=3.4)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if (lambda c: c.y > 0 and (c.x ** 2 + c.z ** 2) ** .5 < 2.06)(f.calc_center_median())], context='FACES')  # iris çukuru
    m.ekle(bm, 'koyu', matfn=lambda c, n: 'siyah' if noise.noise(c * .8) > .1 else 'koyu', yumusak=60)
    rg = random.Random(11)
    for i in range(30):  # kabukta gezinen ışıklı çatlaklar
        p = Vector((rg.uniform(-1, 1), rg.uniform(-1, .55), rg.uniform(-1, 1))).normalized(); d = p.orthogonal().normalized(); d.rotate(Matrix.Rotation(rg.uniform(0, 6.28), 3, p)); L = [p * 3.405]
        for k in range(rg.randint(5, 10)):
            d.rotate(Matrix.Rotation(rg.uniform(-.9, .9), 3, p)); p = (p + d * rg.uniform(.08, .16)).normalized(); d = (d - p * d.dot(p)).normalized()
            if p.y > .74: break
            L.append(p * 3.405)
        if len(L) > 2: m.boru(L, lambda t: .045 * (1 - t * .8), 'isik' if i % 3 == 0 else 'isik2', 5)
    # iris: her lif ayrı; parlaklığı gürültüyle değişir, kenarda koyulaşır
    bm = bmesh.new(); N = 96; R = (.92, 1.12, 1.42, 1.74, 1.98); hal = []
    for j, r in enumerate(R):
        y = 2.72 - .50 * (1 - (r - .92) / 1.06) ** 1.6
        hal.append([bm.verts.new((r * math.cos(2 * math.pi * i / N), y + .05 * math.sin(i * 2.7 + j), r * math.sin(2 * math.pi * i / N))) for i in range(N)])
    for j in range(len(R) - 1):
        for i in range(N): k = (i + 1) % N; bm.faces.new((hal[j][i], hal[j][k], hal[j + 1][k], hal[j + 1][i]))
    def iris(c, n):
        a = math.atan2(c.z, c.x); r = (c.x ** 2 + c.z ** 2) ** .5; q = noise.noise(Vector((math.cos(a) * 9, math.sin(a) * 9, r * .8)))
        return 'isik' if q > (.02 if r < 1.4 else .16) or r < 1.05 else ('isik2' if q > -.18 else 'siyah')
    m.ekle(bm, 'isik', matfn=iris)
    m.torna([(0, 1.2), (.7, 1.5), (.93, 2.24)], 40, 'siyah')                                 # bebek: dipsiz kuyu
    m.halka(2.12, .1, (0, 2.78, 0), kare=(.26, .42), mat='metal', seg=48); m.halka(2.32, .1, (0, 2.60, 0), kare=(.16, .5), mat='koyu', seg=48)
    for i in range(24):
        a = i * 15; q = cevir(None, a)(0, 3.02, 2.12); m.kutu((.16, .14, .34), q, (0, a, 0), 'bakir' if i % 2 else 'isik2', .02)
    for i in range(14):  # taç: geriye yatık uzun dikenler
        a = i * 360 / 14; u = 1.35 if i % 2 else 1
        m.levha([(-.62, 3.0), (.62, 3.0), (.40, 4.2 * u), (0, 5.3 * u), (-.40, 4.2 * u)], .34, 'koyu', (0, -.5, 0), (0, a, 0), .06, False, 'xz')
        m.levha([(-.16, 3.2), (.16, 3.2), (0, 4.7 * u)], .42, 'isik2', (0, -.5, 0), (0, a, 0), .01, False, 'xz')
    for r, y in ((3.42, -.9), (3.05, -1.7), (2.3, -2.6)): m.halka(r, .1, (0, y, 0), kare=(.22, .26), mat='bakir', seg=44)


@model('boss4')
def goz_kapak(m):  # üst göz kapağı: küre kabuğu; X ekseninde dönerek kapanır. alt kapak aynı modelin 180° dönmüşü
    bm = bmesh.new(); nu, nv = 26, 12; ic, ds = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            f = math.radians(8 + 92 * j / nv); a = math.pi * i / nu; ust = 1 - .16 * math.sin(a) * (j == 0)
            c = Vector((math.cos(a), math.sin(a) * math.cos(f * ust), math.sin(a) * math.sin(f * ust)))
            r = 3.66 + .16 * math.sin(a) + (.10 if j == 0 else 0)
            ds.append(bm.verts.new(c * r)); ic.append(bm.verts.new(c * 3.5))
    W = nu + 1
    for j in range(nv):
        for i in range(nu):
            a, b, c, d = j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i
            for L, y in ((ds, 1), (ic, -1)):
                q = (L[a], L[b], L[c], L[d])
                try: bm.faces.new(q if y > 0 else tuple(reversed(q)))
                except ValueError: pass
    for i in range(nu): bm.faces.new((ds[i], ic[i], ic[i + 1], ds[i + 1]))
    m.ekle(bm, 'koyu', matfn=lambda c, n: 'bakir' if c.length < 3.72 and c.z < .8 and c.y > 1 and n.z < -.2 else ('siyah' if noise.noise(c * 1.3) > .12 else 'koyu'), yumusak=30)
    for i in range(11):  # kirpik gibi dikenler
        a = math.radians(24 + i * 13.2); p = Vector((math.cos(a), math.sin(a) * math.cos(.15), math.sin(a) * math.sin(.15))) * 3.75
        m.boru([p, p + Vector((math.cos(a) * .4, .55, .35)), p + Vector((math.cos(a) * .7, .75, 1.0))], lambda t: .11 * (1 - t) + .008, 'metal', 6)


@model('boss4')
def goz_halka(m):  # jiroskop halkası
    m.halka(7.0, .1, kare=(.55, 1.0), mat='koyu', seg=72)
    m.halka(7.0, .1, kare=(.70, .34), mat='metal', seg=72)
    m.halka(7.32, .1, kare=(.08, .16), mat='isik', seg=72)
    for i in range(12):
        a = i * math.pi / 6; c, s = math.cos(a), math.sin(a)
        m.kutu((1.7, 1.35, .95), (c * 7, 0, s * 7), (0, -math.degrees(a) + 90, 0), 'koyu' if i % 3 else 'bakir', .12, ust=(.8, .8), seg=2)
        m.kutu((.5, 1.42, .3), (c * 7.42, 0, s * 7.42), (0, -math.degrees(a) + 90, 0), 'isik2', .03)
    rg = random.Random(4)
    for i in range(60):  # çentik yazılar
        a = rg.uniform(0, 360); m.kutu((rg.uniform(.08, .4), .06, .10), cevir(None, a)(0, .52 * rg.choice((-1, 1)), 7.0 + rg.uniform(-.2, .2)), (0, a, 0), 'isik2', 0)


@model('boss4')
def goz_plaka(m):  # gözün etrafında uçan taş levha
    m.levha([(-1.2, -2.6), (1.0, -2.9), (1.5, .4), (.7, 3.0), (-.9, 2.7), (-1.6, .2)], .7, 'siyah', pah=.14, duzlem='xz')
    m.levha([(-.6, -1.6), (.5, -1.8), (.8, .3), (.3, 1.9), (-.5, 1.7), (-.9, .1)], .82, 'koyu', pah=.05, duzlem='xz')
    m.kutu((.12, .9, 2.6), (0, 0, 0), mat='isik', pah=.02)
    rg = random.Random(6)
    for i in range(9): z = -2.0 + i * .5; m.kutu((rg.uniform(.2, .8), .86, .07), (rg.uniform(-.25, .25), 0, z), mat='isik2', pah=0)
