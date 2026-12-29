# OLAY UFKU - düşmanların oynayan parçaları ve arka plan hayatı (Blender 5.x)
# Oynayan parça: m.mafsal dönme noktasıdır, model o noktaya göre dışa aktarılır. Eksenler: ileri +Y, yukarı +Z, sağ +X.
import math, random
from math import cos, sin, pi
import bmesh
from mathutils import Vector
from araclar import model, MODELLER


def cift(ad, grup='dusman'):
    """sağ ve sol eş: adR, adL"""
    def sar(fn):
        for ek, y in (('R', 1), ('L', -1)):
            def uret(m, fn=fn, y=y):
                m.yon = y; fn(m)
            MODELLER[ad + ek] = (grup, uret)
        return fn
    return sar


# ================================================================ DÜŞMAN PARÇALARI
@model('dusman')
def sinek_pence(m):  # +X'e uzanan pençe, üçü gövdenin çevresine dizilir
    m.mafsal = (.42, -.25, 0); m.eksen = (0, 0, 1)
    m.levha([(.35, -.35), (.75, -.55), (1.45, .10), (1.22, 1.15), (1.16, 1.15), (1.10, .25), (.72, -.05), (.35, .20)], .13, 'koyu', pah=.03,
            uc=lambda x, y: max(.25, 1 - max(0, y) * .7), matfn=lambda c, n: 'kizil' if c.y > .45 else 'koyu')
    m.levha([(.8, -.36), (1.28, .10), (1.18, .62), (1.12, .2)], .16, 'isik2', pah=.01)
    m.silindir(.13, .24, (.42, -.25, 0), (90, 0, 0), 'metal', 12); m.boru([(.45, -.05, .07), (.8, -.12, .09), (1.12, .12, .07)], .025, 'metal', 6)


@cift('mizrak_catal')
def _catal(m):  # çatal dişi: dolarken açılır, ateşte kapanır
    m.mafsal = (.78, -.55, 0); m.eksen = (0, 0, 1)
    m.levha([(.42, -.5), (.55, .7), (.95, 2.5), (1.05, 2.5), (1.18, 1.0), (1.05, -.5), (.8, -1.0)], .30, 'koyu', pah=.05, uc=lambda x, y: max(.22, 1 - max(0, y) * .32), matfn=lambda c, n: 'kizil' if n.z > .5 and c.y > .5 else 'koyu')
    m.levha([(.60, .55), (.93, 2.2), (.86, .55)], .33, 'isik2', pah=.008, uc=lambda x, y: max(.24, 1 - max(0, y) * .32))
    m.silindir(.19, .42, (.78, -.55, 0), (90, 0, 0), 'metal', 14)
    for y in (.1, .4, .7): m.kutu((.12, .08, .34 - y * .06), (.72 + y * .08, y, 0), mat='metal', pah=.015)


@cift('mizrak_kanat')
def _mkanat(m):
    m.mafsal = (1.0, -.65, 0); m.eksen = (0, 1, 0)
    m.levha([(1.0, -.2), (2.35, -1.35), (2.45, -2.1), (1.9, -1.7), (1.0, -1.1)], .16, 'koyu', pah=.03, uc=lambda x, y: max(.3, 1.5 - x * .5), matfn=lambda c, n: 'kizil' if c.x > 1.9 else 'koyu')
    m.kutu((.9, .05, .05), (1.65, -1.05, .07), (0, 0, -40), 'isik2', .01)


@model('dusman')
def nisanci_halka(m):  # ray topunun hızlandırıcı bileziği
    m.kutu((.32, .13, .52), mat='koyu', pah=.03); m.kutu((.36, .05, .56), mat='metal', pah=.012); m.kutu((.20, .06, .60), mat='isik2', pah=.01)


@cift('nisanci_kanat')
def _nkanat(m):
    m.mafsal = (.42, -.6, 0); m.eksen = (0, 1, 0)
    m.levha([(.4, .1), (1.9, .9), (2.2, .8), (1.7, -.4), (1.3, -1.5), (.4, -1.3)], .14, 'koyu', pah=.03, matfn=lambda c, n: 'kizil' if c.x > 1.4 else 'koyu')
    m.levha([(.7, -.1), (1.8, .5), (1.75, .42), (.7, -.25)], .17, 'isik2', pah=.006); m.silindir(.09, 1.2, (.42, -.6, 0), (0, 0, 0), 'metal', 10)


@model('dusman')
def kale_cark(m):  # çekirdeğin çevresinde dönen dişli
    m.halka(1.42, .1, kare=(.16, .22), mat='koyu', seg=36)
    for i in range(12):
        a = i * pi / 6; m.kutu((.22, .30, .26), (cos(a) * 1.52, 0, sin(a) * 1.52), (0, -math.degrees(a), 0), 'kizil' if i % 3 == 0 else 'metal', .03, ust=(.8, .8))
        if i % 3 == 0: m.kutu((.06, .32, .10), (cos(a) * 1.64, 0, sin(a) * 1.64), (0, -math.degrees(a), 0), 'isik2', .008)


@model('dusman')
def tasiyici_kapak(m):  # hangar kapağının üst yarısı (alt yarı ters çevrilir)
    m.kutu((1.52, .12, .52), (0, 0, .26), mat='koyu', pah=.03); m.kutu((1.30, .16, .10), (0, 0, .12), mat='kizil', pah=.015)
    for i in range(5): m.kutu((.06, .17, .40), (-.56 + i * .28, 0, .27), mat='gri', pah=.01)
    m.kutu((1.40, .18, .04), (0, 0, .02), mat='isik2', pah=.006)


@model('dusman')
def tasiyici_radar(m):
    m.silindir(.10, .5, (0, 0, 0), (90, 0, 0), 'metal', 10); m.kutu((1.9, .10, .50), (0, .05, .34), mat='koyu', pah=.03); m.kutu((1.7, .06, .34), (0, .11, .34), mat='metal', pah=.01)
    for i in range(6): m.kutu((.05, .12, .44), (-.75 + i * .3, .08, .34), mat='gri', pah=.008)
    m.kure(.08, (0, 0, .72), 'isik', bol=2)


@model('dusman')
def taret_namlu(m):
    for dx in (-.26, .26): m.torna([(0, 0), (.14, 0), (.12, 1.2), (.17, 1.22), (.17, 1.6), (.09, 1.61), (.07, 1.3), (0, 1.3)], 12, 'metal', (dx, 0, 0))
    m.kutu((.72, .16, .20), (0, .62, 0), mat='koyu', pah=.03)


@model('dusman')
def diken_ok(m):  # mayının oku, +Z'ye uzanır
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=7, radius1=.20, radius2=.012, depth=.75)
    for v in bm.verts: v.co.z += .375
    m.ekle(bm, 'kizil', yumusak=50); m.torna([(.10, 0), (.10, -.25), (0, -.25)], 8, 'isik2', don=(90, 0, 0))


@model('cevre')
def kapi_cark(m):
    m.halka(1.05, .1, kare=(.2, .5), mat='metal', seg=28)
    for a in range(0, 360, 60): m.kutu((.3, .9, .9), (cos(math.radians(a)) * 1.25, 0, sin(math.radians(a)) * 1.25), (0, -a + 90, 0), 'sari' if a % 120 == 0 else 'koyu', .07, ust=(.6, .6))


# ================================================================ ARKA PLAN HAYATI
@model('dekor')
def ist_halka(m):  # maden istasyonunun dönen halkası (yarıçap 10)
    rg = random.Random(3); m.halka(10, .1, kare=(1.5, 1.9), mat='gri', seg=56); m.halka(9.2, .1, kare=(.14, 1.2), mat='siyah', seg=56)
    for i in range(24):
        a = i * pi / 12; k = lambda r, y=0: (cos(a) * r, y, sin(a) * r); d = (0, -math.degrees(a), 0)
        m.kutu((1.8, .5 if i % 2 else 2.2, 1.5), k(10), d, ('koyu', 'beyaz', 'pas', 'gri')[i % 4], .08)
        for y in (-.5, .5): m.kutu((.05, .34, .9), k(10.80, y), d, 'isik2', .008)
        if i % 6 == 0: m.kutu((9.4, .5, .5), k(5.2), d, 'koyu', .05); m.kutu((9.0, .14, .62), k(5.2), d, 'gri', .02)
        if i % 4 == 1: m.kutu((.7, .7, .7), k(11.2), d, 'vurgu', .06, ust=(.7, .7))
        if rg.random() < .4: m.boru([k(10.8, .9), k(11.6, 1.2), k(12.3, 1.1)], .07, 'metal', 5)


@model('dekor')
def ist_govde(m):  # göbek, dok kolları, güneş panelleri (dönmez)
    m.torna([(0, 6.4), (.7, 6.2), (1.1, 5.0), (1.1, 3.4), (1.9, 2.8), (2.2, 1.2), (2.2, -1.2), (1.7, -2.8), (1.7, -5.2), (1.0, -5.8), (.8, -8.0), (0, -8.2)], 24, 'gri', matfn=lambda c, n: 'koyu' if int(c.y * 1.2) % 3 == 0 else 'gri')
    for y in (4.2, -4.0): m.halka(1.75 if y < 0 else 1.15, .1, (0, y, 0), kare=(.1, .22), mat='isik2', seg=24)
    for s in (1, -1):
        m.kutu((9.5, .3, .3), (s * 5.4, -6.9, 0), mat='metal', pah=.03)
        for q in (1, -1):
            for i in range(3): m.kutu((2.5, 2.3, .06), (s * (3.2 + i * 2.8), -6.9 + q * 1.5, 0), (0, 14 * s, 0), 'cam', .01); m.kutu((2.6, .06, .10), (s * (3.2 + i * 2.8), -6.9 + q * 1.5, 0), (0, 14 * s, 0), 'metal', .01)
        m.boru([(s * 1.0, 5.2, 0), (s * 2.6, 5.8, .3), (s * 3.2, 7.4, .3)], .22, 'koyu', 7); m.kutu((.8, .8, .8), (s * 3.2, 7.8, .3), mat='sari', pah=.08)
    m.kutu((.5, .5, 3.6), (0, 2.0, 2.6), mat='koyu', pah=.06); m.kure(.24, (0, 2.0, 4.6), 'isik', bol=2); m.torna([(.1, 0), (1.3, .5), (1.25, .56), (.1, .1)], 18, 'beyaz', (0, 6.6, 1.2), (40, 0, 0))


@model('dekor')
def maden(m):  # maden dronu
    m.kutu((1.1, 1.5, .8), mat='sari', pah=.14, on=(.8, .8), seg=2); m.kutu((.86, .12, .44), (0, .74, .06), mat='cam', pah=.03); m.kutu((1.3, .5, .5), (0, -.5, 0), mat='koyu', pah=.05)
    for s in (1, -1):
        m.boru([(s * .5, .2, -.2), (s * .95, .5, -.45), (s * .8, 1.25, -.35)], .08, 'metal', 6); m.kutu((.10, .34, .10), (s * .8, 1.35, -.35), mat='isik', pah=.015); m.torna([(.16, -.8), (.24, -1.15), (.18, -1.15), (0, -.95)], 10, 'metal', (s * .42, 0, 0)); m.torna([(0, -.98), (.18, -1.05)], 10, 'isik', (s * .42, 0, 0))


@model('dekor')
def vatoz(m):  # buz vatozu: kanatlar ve kuyruk gölgelendiricide dalgalanır. Kanat açıklığı 2 × 4
    NX, NY = 40, 16; bm = bmesh.new(); ust, alt = [], []
    for i in range(NX + 1):
        x = -4 + 8 * i / NX; u = abs(x) / 4; on = 1.75 * (1 - u ** 1.7) - .55 * u; ar = -1.35 * (1 - u) ** .75 - .75 * u + .0; on -= .22 * math.exp(-((abs(x) - .42) / .16) ** 2) * 0; a, b = [], []
        for j in range(NY + 1):
            v = j / NY; y = on + (ar - on) * v; k = .62 * math.sqrt(max(0, v * (1 - v))) * 2 * (math.exp(-(x / .95) ** 2) + .16 * (1 - u)); a.append(bm.verts.new((x, y, k * .8 + .004))); b.append(bm.verts.new((x, y, -k * .55 - .004)))
        ust.append(a); alt.append(b)
    for i in range(NX):
        for j in range(NY): bm.faces.new((ust[i][j], ust[i][j + 1], ust[i + 1][j + 1], ust[i + 1][j])); bm.faces.new((alt[i][j], alt[i + 1][j], alt[i + 1][j + 1], alt[i][j + 1]))
        for j, t in ((0, 1), (NY, -1)):
            f = (ust[i][j], ust[i + 1][j], alt[i + 1][j], alt[i][j]); bm.faces.new(f if t > 0 else tuple(reversed(f)))
    def renk(c, n):
        u = abs(c.x) / 4
        if n.z > 0 and (abs(u - .275) < .02 or abs(u - .525) < .02 or abs(u - .775) < .02): return 'isik2'
        if n.z > 0 and u < .03 and -.9 < c.y < 1.0: return 'isik2'
        return 'buz' if n.z > 0 else 'dis'
    m.ekle(bm, 'buz', matfn=renk, yumusak=60)
    m.boru([(0, -1.1 - i * .5, .03) for i in range(13)], lambda t: .10 * (1 - t) + .012, 'buz', 6)
    for s in (1, -1): m.levha([(.30, 1.55), (.52, 2.15), (.60, 2.1), (.62, 1.5)], .09, 'buz', (0, 0, 0) if s > 0 else (0, 0, 0), pah=.01, ayna=True) if s > 0 else None
    m.kure(.07, (.62, 1.35, .17), 'isik', bol=2, ayna=True)


@model('dekor')
def kruvazor(m):  # uzakta savaşan büyük gemi, boyu 20
    rg = random.Random(21)
    m.govde([(10, .5, .3, 0, 3.5), (7, 1.3, .8, 0, 3.5), (1, 1.9, 1.2, 0, 4), (-6, 2.1, 1.5, .1, 4), (-9, 1.6, 1.3, .1, 4)], 20, 'koyu', yumusak=30, matfn=lambda c, n: 'gri' if n.z > .5 else 'koyu')
    m.levha([(1.5, 3), (3.6, -3), (4.6, -8), (3.8, -8.6), (1.5, -6)], .5, 'koyu', pah=.05, ayna=True)
    for i, y in enumerate((-1.0, -3.4, -5.8)): m.kutu((2.0 - i * .3, 2.0, 1.0 + i * .5), (0, y, 1.6 + i * .25), mat='gri' if i % 2 else 'koyu', pah=.08, ust=(.75, .8))
    m.kutu((1.2, .12, .22), (0, -4.7, 2.9), mat='isik2', pah=.02); m.kutu((.10, 11, .16), (1.98, -2.2, .2), mat='isik2', pah=.01, ayna=True)
    for y in (5.0, 2.4): m.kutu((1.0, 1.1, .5), (0, y, 1.1), mat='gri', pah=.05, ust=(.7, .7)); m.silindir(.10, 2.0, (.25, y + 1.2, 1.2), (0, 0, 0), 'metal', 7, ayna=True)
    for i in range(26): m.kutu((rg.uniform(.2, .7), rg.uniform(.3, 1.2), .2), (rg.uniform(-1.5, 1.5), rg.uniform(-8, 6), rg.choice((1.25, -1.2))), mat=rg.choice(('koyu', 'gri', 'metal')), pah=.02)
    for x in (-1.1, 0, 1.1): m.torna([(.42, -8.8), (.55, -10), (.4, -10), (0, -9.4)], 12, 'metal', (x, 0, .1)); m.torna([(0, -9.5), (.42, -9.7)], 12, 'isik', (x, 0, .1))


@model('dekor')
def dikit(m):  # kadim dikilitaş: üstündeki yazılar sırayla yanar. Boyu 12 (Z ekseni)
    rg = random.Random(4); bm = bmesh.new(); N = 6; hal = []
    for z, r in ((-6, .25), (-4.6, 1.0), (3.6, 1.25), (4.6, .95), (6, .10)): hal.append([bm.verts.new((cos(i * pi / 3) * r, sin(i * pi / 3) * r * .72, z)) for i in range(N)])
    for a, b in zip(hal, hal[1:]):
        for i in range(N): bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]))
    bm.faces.new(list(reversed(hal[0]))); bm.faces.new(hal[-1]); m.ekle(bm, 'siyah', pah=.05, yumusak=20)
    for q in (1, -1):
        for i in range(9):
            z = -3.8 + i * .85; g = rg.choice((.28, .5, .7)); m.kutu((g, .05, .09), (rg.uniform(-.2, .2), q * (.86 + (z + 4.6) * .021), z), mat='isik2', pah=.006)
            if rg.random() < .6: m.kutu((.09, .05, .55), (rg.choice((-.34, .34)), q * (.86 + (z + 4.6) * .021), z + .25), mat='isik2', pah=.006)
    for z in (-4.0, 3.2): m.halka(1.35, .1, (0, 0, z), (90, 0, 0), 'metal', 24, kare=(.10, .22))

# ================================================================ HİKÂYE: Fener, İlk Işık, kara kutu, kurtarma kapsülü
@model('dekor')
def fener(m):  # sinyali dinleyen istasyon: göktaşına dikilmiş bir deniz feneri. Kule ekseni Z, lamba z = 8.35
    from mathutils import noise
    rg = random.Random(31); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=3.6)
    for v in bm.verts:
        n = v.co.normalized(); k = 1 + .30 * noise.noise(n * 1.3 + Vector((3, 1, 7))) + .13 * noise.noise(n * 3.4) + .05 * noise.noise(n * 8); v.co = Vector((n.x * 3.9 * k, n.y * 3.5 * k, n.z * 2.5 * k - 5.6))
    m.ekle(bm, 'gri', matfn=lambda c, n: 'pas' if n.z > .55 else 'koyu' if n.z < -.2 else 'gri', yumusak=28)
    D = (90, 0, 0); T = [(1.75, -4.4), (1.62, -3.2), (1.42, -.8), (1.25, 1.8), (1.10, 4.4), (1.02, 6.4)]
    r = lambda z: next(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) for a, b in zip(T, T[1:]) if z <= b[1] + 1e-6)
    m.torna([(0, -5.2), (2.5, -5.2), (2.4, -4.5), (0, -4.5)], 28, 'koyu', don=D, pah=.05)
    kat = [-4.5, -3.0, -1.4, .3, 1.9, 3.5, 5.0, 6.4]
    for i, (a, b) in enumerate(zip(kat, kat[1:])):
        A, B = r(max(a, -4.4)), r(b); m.torna([(0, a), (A, a), (A, a + .02), (B, b - .02), (B, b), (0, b)], 28, 'beyaz' if i % 2 else 'kizil', don=D); m.torna([(B + .10, b - .07), (B + .10, b + .07), (B - .1, b + .07), (B - .1, b - .07)], 28, 'metal', don=D, kapali=True)
    for i in range(46):  # lambaya çıkan merdiven
        u = i / 45; z = -4.2 + u * 10.2; a = u * 5.2 * pi; R = r(min(6.4, max(-4.4, z))) + .26; m.kutu((.50, .15, .06), (cos(a) * R, sin(a) * R, z), (0, 0, math.degrees(a)), 'metal', .01)
        if i < 45: u2 = (i + 1) / 45; z2 = -4.2 + u2 * 10.2; b = u2 * 5.2 * pi; R2 = r(min(6.4, max(-4.4, z2))) + .50; m.boru([(cos(a) * (R + .24), sin(a) * (R + .24), z + .42), (cos(b) * R2, sin(b) * R2, z2 + .42)], .025, 'koyu', 5)
    for i, z in enumerate((-3.6, -2.2, -.5, 1.1, 2.7, 4.3, 5.6)):  # pencereler: biri hep yanık
        for k in range(3):
            a = i * 1.1 + k * 2 * pi / 3; R = r(z); m.kutu((.10, .30, .46), (cos(a) * R, sin(a) * R, z), (0, 0, math.degrees(a)), 'koyu', .02); m.kutu((.12, .20, .34), (cos(a) * R, sin(a) * R, z), (0, 0, math.degrees(a)), 'isik2', .01)
    m.torna([(0, 6.4), (1.75, 6.5), (1.85, 6.75), (1.85, 6.95), (0, 6.95)], 32, 'koyu', don=D, pah=.03)
    for i in range(20): a = i * pi / 10; m.boru([(cos(a) * 1.72, sin(a) * 1.72, 6.9), (cos(a) * 1.72, sin(a) * 1.72, 7.5)], .025, 'metal', 5)
    m.halka(1.72, .035, (0, 0, 7.5), D, 'metal', 32, 6); m.halka(1.72, .025, (0, 0, 7.22), D, 'metal', 32, 6)
    for i in range(8): a = i * pi / 4 + .2; m.boru([(cos(a) * 1.0, sin(a) * 1.0, 6.95), (cos(a) * 1.0, sin(a) * 1.0, 9.55)], .055, 'metal', 6)
    m.torna([(1.0, 6.95), (1.12, 6.95), (1.12, 7.25), (1.0, 7.25)], 28, 'kizil', don=D, kapali=True); m.torna([(0, 9.5), (1.35, 9.5), (1.25, 9.75), (.7, 10.35), (.18, 10.6), (.12, 11.3), (0, 11.4)], 28, 'kizil', don=D, matfn=lambda c, n: 'kizil' if c.z < 10.5 else 'metal')
    m.kure(.13, (0, 0, 11.55), 'isik', bol=2)
    # dinleme çanakları: hepsi aynı yöne, kelimenin geldiği yere bakar
    for x, y, z, R in ((3.4, 1.2, -3.2, 1.5), (-3.3, .6, -3.4, 1.2), (.6, 3.3, -3.6, 1.0)):
        m.boru([(x * .75, y * .75, z - 1.2), (x, y, z)], .10, 'metal', 6); m.torna([(.08, 0), (R * .5, .12 * R), (R, .5 * R), (R * .97, .54 * R), (R * .48, .17 * R), (.08, .06)], 26, 'beyaz', (x, y, z), (18, 0, 0)); m.boru([(x, y, z), (x, y + R * .75, z + R * .25)], .03, 'metal', 5); m.kure(.08, (x, y + R * .78, z + R * .26), 'isik', bol=2)
    m.kutu((2.0, 1.4, .9), (-1.9, -2.2, -3.9), (0, 0, 20), 'beyaz', .10, ust=(.9, .9)); m.kutu((1.3, .06, .3), (-2.12, -2.88, -3.8), (0, 0, 20), 'isik2', .01); m.kutu((.7, 2.6, .16), (2.0, -3.4, -4.2), (0, 0, -20), 'koyu', .03); m.kutu((.12, 2.2, .05), (2.0, -3.4, -4.1), (0, 0, -20), 'isik2', .008)
    for i in range(14): a = rg.uniform(0, 2 * pi); q = rg.uniform(2.3, 3.0); m.kutu((rg.uniform(.2, .5), rg.uniform(.2, .6), rg.uniform(.2, .5)), (cos(a) * q, sin(a) * q, -4.0), (0, 0, rg.uniform(0, 90)), rg.choice(('koyu', 'gri', 'sari')), .03)


@model('dekor')
def fener_lamba(m):  # dönen mercek: iki yana bakan iki büyük göz
    D = (90, 0, 0); m.torna([(0, 7.0), (.5, 7.0), (.42, 7.4), (0, 7.4)], 18, 'metal', don=D); m.kure(.42, (0, 0, 8.35), 'isik', bol=3)
    for s in (1, -1):
        m.halka(.66, .05, (0, s * .52, 8.35), (0, 0, 0), 'metal', 28, 6)
        for R in (.52, .38, .24): m.halka(R, .028, (0, s * (.56 + (.6 - R) * .22), 8.35), (0, 0, 0), 'isik2', 26, 5)
        m.torna([(0, .66), (.13, .64), (.13, .60), (0, .58)], 16, 'isik', (0, 0, 8.35), (0, 0, 0 if s > 0 else 180)); m.boru([(.62, s * .5, 8.35), (.62, 0, 8.35)], .05, 'metal', 6); m.boru([(-.62, s * .5, 8.35), (-.62, 0, 8.35)], .05, 'metal', 6)
        m.boru([(s * .62, 0, 7.4), (s * .62, 0, 9.3)], .05, 'metal', 6)


@model('dekor')
def ilk_isik(m):  # Kaptan Suna'nın gemisi. İleri +Y, boyu 20; dönen halkası ayrı parça
    rg = random.Random(12); m.torna([(0, 10.4), (.35, 10.3), (1.0, 9.7), (1.5, 8.6), (1.62, 7.4), (1.5, 6.2), (1.0, 5.3), (.7, 5.0), (0, 5.0)], 32, 'beyaz', matfn=lambda c, n: 'koyu' if 6.55 < c.y < 6.9 else 'beyaz')
    for i in range(16):
        a = i * pi / 8 + .1; m.kutu((.24, .30, .08), (cos(a) * 1.60, 7.7, sin(a) * 1.60), (0, -math.degrees(a) + 90, 0), 'isik2', .01)
        if i % 2 == 0: m.kutu((.18, .22, .08), (cos(a) * 1.36, 8.95, sin(a) * 1.36), (0, -math.degrees(a) + 90, 0), 'isik2', .01)
    m.torna([(.62, 9.95), (1.02, 9.62), (1.06, 9.72), (.66, 10.06)], 28, 'cam', kapali=True); m.torna([(0, 5.1), (.62, 5.1), (.62, 2.4), (.9, 2.2), (.9, .2), (.62, 0), (.62, -4.4), (1.2, -5.0), (1.35, -7.2), (1.0, -8.4), (0, -8.4)], 22, 'gri', matfn=lambda c, n: 'beyaz' if -7.3 < c.y < -4.9 else 'koyu' if .2 < c.y < 2.2 else 'gri')
    for a in (45, 135, 225, 315):  # omurga kafesi ve yakıt küreleri
        q = math.radians(a); x, z = cos(q), sin(q); m.boru([(x * 1.05, 4.9, z * 1.05), (x * 1.05, -4.8, z * 1.05)], .06, 'metal', 6); m.kure(.62, (x * 1.15, -2.0, z * 1.15), 'beyaz', bol=3); m.kure(.62, (x * 1.15, -3.5, z * 1.15), 'gri', bol=3)
        for y in (4, 3, -1, -2.7, -4.3): m.boru([(x * .55, y, z * .55), (x * 1.05, y - .4, z * 1.05)], .04, 'metal', 5)
        m.torna([(.34, -8.2), (.42, -8.6), (.62, -9.7), (.55, -9.7), (.36, -8.7), (0, -8.6)], 18, 'metal', (x * .72, 0, z * .72)); m.torna([(0, -8.75), (.42, -9.2)], 16, 'isik', (x * .72, 0, z * .72))
    for s in (1, -1):  # kanat gibi iki ısıl panel
        m.kutu((3.4, 1.5, .07), (s * 2.9, -6.1, 0), (0, 0, s * -10), 'beyaz', .02); m.kutu((3.4, .08, .14), (s * 2.9, -6.1, 0), (0, 0, s * -10), 'metal', .01)
        for i in range(4): m.kutu((.06, 1.5, .10), (s * (1.6 + i * .9), -6.1 - i * .15, 0), (0, 0, s * -10), 'vurgu', .01)
        m.kure(.10, (s * 4.7, -6.4, 0), 'isik', bol=2)
    m.boru([(0, 3.6, .6), (0, 3.6, 2.4)], .12, 'metal', 7); m.torna([(.1, 0), (.9, .16), (1.75, .62), (1.70, .68), (.85, .24), (.1, .08)], 32, 'beyaz', (0, 3.4, 2.6), (62, 0, 0)); m.boru([(0, 3.4, 2.6), (0, 4.0, 3.7)], .04, 'metal', 5); m.kure(.13, (0, 4.05, 3.8), 'isik', bol=2)
    m.boru([(0, 3.0, -.6), (0, 2.8, -2.6)], .05, 'metal', 5); m.kure(.10, (0, 2.8, -2.7), 'isik', bol=2)
    for i in range(20): a = rg.uniform(0, 2 * pi); y = rg.uniform(-7.0, -5.2); m.kutu((.14, rg.uniform(.2, .5), rg.uniform(.15, .4)), (cos(a) * 1.28, y, sin(a) * 1.28), (0, -math.degrees(a), 0), rg.choice(('gri', 'koyu', 'metal')), .02)


@model('dekor')
def ilk_halka(m):  # yaşam halkası, omurganın çevresinde döner
    Y0 = 1.2; m.halka(4.5, .1, (0, Y0, 0), kare=(.7, 1.1), mat='beyaz', seg=52); m.halka(4.14, .1, (0, Y0, 0), kare=(.08, .8), mat='koyu', seg=52); m.halka(4.5, .1, (0, Y0, 0), kare=(.76, .10), mat='vurgu', seg=52)
    for i in range(28): a = i * 2 * pi / 28; m.kutu((.05, .34, .30), (cos(a) * 4.87, Y0, sin(a) * 4.87), (0, -math.degrees(a), 0), 'isik2', .008) if i % 7 != 3 else m.kutu((.3, .9, .8), (cos(a) * 4.8, Y0, sin(a) * 4.8), (0, -math.degrees(a), 0), 'gri', .06)
    for i in range(4): a = i * pi / 2 + .3; m.boru([(cos(a) * .85, Y0, sin(a) * .85), (cos(a) * 4.2, Y0, sin(a) * 4.2)], .17, 'gri', 9); m.halka(.24, .05, (cos(a) * 2.6, Y0, sin(a) * 2.6), (0, 0, math.degrees(a) - 90), 'metal', 12, 5) if False else None


@model('dekor')
def karakutu(m):  # uçuş kayıt cihazı: turuncu, ezilmiş, hâlâ sinyal veriyor
    m.kutu((1.5, 1.0, .9), mat='vurgu', pah=.16, seg=3)
    for x in (-.48, .48): m.kutu((.16, 1.08, .98), (x, 0, 0), mat='koyu', pah=.03)
    m.torna([(0, .72), (.30, .70), (.36, .60), (.36, .45), (0, .45)], 20, 'metal'); m.torna([(0, .76), (.18, .74), (.18, .68)], 16, 'isik'); m.kutu((.70, .04, .16), (0, -.51, .12), mat='isik2', pah=.008); m.kutu((.70, .04, .06), (0, -.51, -.10), mat='koyu', pah=.008)
    for x in (-.62, .62):
        for z in (-.36, .36): m.silindir(.07, 1.12, (x, 0, z), (0, 0, 0), 'metal', 8)
    m.boru([(.3, -.1, .42), (.34, -.12, 1.1)], .025, 'metal', 5); m.kure(.075, (.34, -.12, 1.14), 'isik', bol=2); m.boru([(-.75, .2, 0), (-1.0, .4, .2), (-1.15, .3, .5)], .04, 'koyu', 5); m.boru([(-.75, -.1, .1), (-.95, -.3, .1), (-1.0, -.6, -.1)], .03, 'bakir', 5)


@model('dekor')
def kapsul(m):  # Kızıl As'ın kurtarma kapsülü
    m.torna([(0, 1.35), (.28, 1.28), (.62, .7), (.92, -.2), (1.0, -.6), (.96, -.8), (.5, -.98), (0, -1.0)], 26, 'kizil', matfn=lambda c, n: 'koyu' if c.y < -.55 else 'kizil'); m.halka(.80, .05, (0, .18, 0), mat='metal', seg=26, ks=6)
    for i in range(3): a = i * 2 * pi / 3 + pi / 2; m.kutu((.30, .34, .10), (cos(a) * .66, .52, sin(a) * .66), (0, -math.degrees(a) + 90, 0), 'cam', .03); m.kutu((.12, .5, .22), (cos(a + 1) * .92, -.35, sin(a + 1) * .92), (0, -math.degrees(a + 1) + 90, 0), 'metal', .03)
    for i in range(3): a = i * 2 * pi / 3; m.torna([(.10, -.9), (.19, -1.25), (.14, -1.25), (0, -1.05)], 10, 'metal', (cos(a) * .42, 0, sin(a) * .42)); m.torna([(0, -1.08), (.14, -1.18)], 10, 'isik', (cos(a) * .42, 0, sin(a) * .42))
    m.kure(.08, (0, 1.42, 0), 'isik', bol=2)

@model('dekor')
def umut(m):  # Umut: filoya maden olsun diye öğütülen gezegen. Yarıçap 10; çukur (-.45, -.75, .5) yönünde, basamak basamak, dibinde kor çekirdek
    import numpy as np
    from sdf import V, fbm, gur, oy, smin, gecis, yont
    B = V(-.45, -.75, .5); B = B / np.linalg.norm(B); M = B * 10.4; kar = lambda a, b, t: a * (1 - t[:, None]) + b * t[:, None]
    boy = lambda P: np.maximum(np.linalg.norm(P, axis=1), 1e-4)
    kabuk = lambda P: (lambda r: r - (10 + .75 * fbm(P / r[:, None], 1.7, 4) + .22 * fbm(P / r[:, None], 7.0, 3)))(boy(P))
    def cukur(P):  # spiral maden ocağı: derinlik arttıkça yarıçap basamakla daralır
        h = P @ B; x = P - h[:, None] * B; a = np.arctan2(x @ V(.86, -.5, 0), x @ V(.2, .35, .9)); k = h * .95 + a / (2 * np.pi); k = k - np.floor(k); t = np.where(k < .82, k / .82, (1 - k) / .18)
        return np.linalg.norm(P - M, axis=1) - (7.7 + .75 * t + .8 * fbm(P, .35, 3))
    def yarik(P):  # kabuğu boydan boya bölen çatlaklar
        r = boy(P); n = P / r[:, None]; return np.maximum(np.abs(gur(n, 1.35, 2.2)) * 9 - .20 - .10 * gur(n, 6.0), 8.3 - r)
    kor = lambda P: boy(P) - (4.5 + .5 * fbm(P, .55, 3))
    f = lambda P: np.minimum(oy(oy(kabuk(P), cukur(P), .10), yarik(P), .10), kor(P))
    def boya(P, N):
        r = boy(P); n = P / r[:, None]; y = fbm(n, 1.7, 4); d = fbm(P, 1.3, 3); ic = 1 - gecis(.05, .45, cukur(P)); c = kar(np.broadcast_to(V(.13, .15, .18), P.shape), V(.40, .30, .21), gecis(-.06, .05, y)); c = kar(c, V(.58, .50, .42), gecis(.12, .30, y)); c = kar(c, V(.80, .82, .84), gecis(8.0, 8.9, np.abs(P[:, 2]) + d * 1.6)); c = c * (.85 + .7 * d)[:, None]
        s = .5 + .5 * np.sin(r * 9 + d * 5); k = kar(np.broadcast_to(V(.17, .11, .08), P.shape), V(.36, .20, .11), s); k = kar(k, V(.42, .12, .04), gecis(8.2, 5.6, r)); c = kar(c, k, ic)
        isi = ic * gecis(7.6, 4.8, r) * (.10 + .40 * gecis(.10, -.12, np.abs(gur(P, .9)) - .10)); e = gecis(5.6, 5.1, r) * (kor(P) < .25); isi = np.maximum(isi, e * (.30 + .70 * gecis(.22, .02, np.abs(gur(P, .75))))); isi = np.maximum(isi, (1 - ic) * gecis(9.3, 8.5, r) * .55); c = kar(c, V(.30, .07, .02), e)
        return c, 0., .9, isi
    k = yont(m, f, (-11.6, -11.6, -11.6), (11.6, 11.6, 11.6), .15, 11000, boya, False).data.attributes['o_mat'].data
    q = np.empty(len(k) * 4, dtype=np.float32); k.foreach_get('color', q); q[3::4] = 0; k.foreach_set('color', q)  # ton yalnız kor çekirdeği boyar, kabuk kendi renginde kalır
