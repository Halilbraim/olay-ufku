# OLAY UFKU - bütün modeller. Çalıştırma: blender -b -P modeller.py -- <grup> [--onizle]
import sys, os, math, random, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix, noise
from araclar import Model, disa_aktar, donustur

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'blender', 'cikti')
os.makedirs(CIKTI, exist_ok=True)
MODELLER = {}


def model(grup):
    def sar(fn):
        MODELLER[fn.__name__] = (grup, fn)
        return fn
    return sar


def motor(m, x, z, y0, y1, r, ayna=True, seg=22, kabuk='beyaz'):
    """motor yuvası: y0 ön ağız, y1 egzoz ucu"""
    L = y0 - y1
    m.torna([(0, y0 - L * 0.10), (r * 0.62, y0 - L * 0.06), (r * 0.80, y0), (r * 0.92, y0 - L * 0.02), (r * 1.04, y0 - L * 0.16),
             (r * 1.08, y0 - L * 0.45), (r * 1.0, y0 - L * 0.62)], seg, kabuk, (x, 0, z), ayna=ayna,
            matfn=lambda c, n: 'siyah' if ((c.x - x) ** 2 + (c.z - z) ** 2) ** .5 < r * 0.78 else kabuk)
    m.torna([(r * 1.0, y0 - L * 0.62), (r * 0.94, y0 - L * 0.63), (r * 0.94, y0 - L * 0.68), (r * 1.02, y0 - L * 0.69), (r * 0.98, y0 - L * 0.80)], seg, 'koyu', (x, 0, z), ayna=ayna)
    m.torna([(r * 0.98, y0 - L * 0.80), (r * 0.90, y0 - L * 0.81), (r * 0.74, y1), (r * 0.66, y1), (r * 0.72, y0 - L * 0.86), (r * 0.30, y0 - L * 0.84)], seg, 'metal', (x, 0, z), ayna=ayna)
    m.torna([(0, y0 - L * 0.845), (r * 0.70, y0 - L * 0.87)], seg, 'isik', (x, 0, z), ayna=ayna)
    for i in range(8):  # egzoz yaprakları
        a = i * math.pi / 4 + 0.39
        m.kutu((r * 0.10, L * 0.16, r * 0.34), (x + math.cos(a) * r * 0.88, y1 + L * 0.075, z + math.sin(a) * r * 0.88), (0, -math.degrees(a) + 90 + 90, 0), 'koyu', 0.008, ayna=ayna)


# ================================================================ OYUNCU GEMİLERİ
@model('gemi')
def gemi1(m):  # KIRLANGIÇ: dengeli, ileri ok kanatlı
    def renk(c, n):
        if 2.05 < c.y < 2.32: return 'vurgu'
        if n.z < -0.25: return 'koyu'
        if c.y < -1.7: return 'koyu'
        return 'beyaz'
    m.govde([(3.75, .03, .03, -.10), (3.45, .13, .085, -.085), (2.9, .24, .15, -.06), (2.33, .34, .22, -.03), (2.04, .385, .25, -.015), (1.4, .50, .33, .02),
             (.5, .66, .43, .05), (-.6, .76, .48, .06), (-1.7, .70, .45, .06), (-2.35, .54, .36, .06)], 24, matfn=renk)
    m.govde([(2.0, .05, .03, .22), (1.7, .17, .13, .27), (1.2, .255, .235, .32), (.6, .275, .28, .37), (.0, .22, .24, .42), (-.4, .12, .12, .46)], 18, 'cam', us=2.1)
    for y, w, h, z in ((1.28, .262, .238, .315), (.42, .272, .282, .385)):
        m.govde([(y + .03, w + .012, h + .012, z), (y - .03, w + .012, h + .012, z)], 18, 'koyu', us=2.1)
    m.kutu((.30, 2.3, .30), (0, -1.15, .56), mat='koyu', pah=.05, on=(.5, .5), ust=(.55, .95))
    m.kutu((.10, 1.5, .06), (0, -1.15, .735), mat='isik2', pah=.01)
    for i in range(4):
        m.kutu((.42, .07, .10), (0, -.55 - i * .36, .66), mat='gri', pah=.015, ust=(.7, .8))
    # hava alıkları
    m.kutu((.62, 1.9, .58), (.92, .0, .02), (0, 0, 2), 'beyaz', .07, on=(.86, .72), arka=(1.05, .9), ayna=True, seg=2)
    m.kutu((.46, .12, .34), (.93, .95, .02), mat='siyah', pah=.01, ayna=True)
    m.kutu((.03, .5, .30), (.93, .85, .02), mat='metal', pah=.005, ayna=True)
    m.kutu((.64, .16, .60), (.925, .56, .02), (0, 0, 2), 'vurgu', .03, on=(.93, .92), arka=(.99, .99), ayna=True)
    motor(m, .98, .03, .15, -3.05, .47)
    # kanatlar (ileri ok, hafif aşağı kırık)
    uc = lambda x, y: max(.28, 1 - (x - 1) / 3.3)
    m.levha([(1.05, .35), (2.35, .75), (3.55, 1.55), (3.72, 1.45), (3.62, .45), (2.55, -.85), (1.9, -1.45), (1.05, -1.85)], .24, 'beyaz', (0, 0, .02), (0, 7, 0), .035, True, uc=uc,
            matfn=lambda c, n: 'koyu' if n.z < -.3 else 'beyaz')
    m.levha([(2.72, .93), (3.12, 1.2), (2.98, -.28), (2.55, -.80)], .20, 'vurgu', (0, 0, .025), (0, 7, 0), .015, True, uc=lambda x, y: .72 - (x - 2.6) * .22)
    m.levha([(1.2, -.2), (2.3, .1), (2.2, -.75), (1.2, -1.25)], .30, 'gri', (0, 0, .03), (0, 7, 0), .03, True, uc=lambda x, y: 1 - (x - 1.2) * .28)
    m.kutu((1.35, .10, .05), (2.0, -1.28, -.17), (0, 7, 41), 'koyu', .01, ayna=True)
    # kanat ucu topları
    m.kutu((.26, 1.5, .24), (3.62, .62, -.38), mat='koyu', pah=.05, on=(.7, .7), arka=(.6, .6), ayna=True, seg=2)
    m.torna([(0, .3), (.075, .3), (.075, 1.5), (.11, 1.52), (.11, 1.85), (.06, 1.87), (.045, 1.6), (0, 1.6)], 12, 'metal', (3.62, .6, -.38), ayna=True)
    m.kutu((.05, .62, .05), (3.62, .5, -.245), mat='isik2', pah=.008, ayna=True)
    # çift kuyruk
    m.levha([(-1.35, .0), (-2.0, 1.05), (-2.75, 1.18), (-2.85, 1.0), (-2.65, .0)], .11, 'beyaz', (.72, 0, .36), (0, 24, 0), .025, True, 'yz')
    m.levha([(-2.12, .98), (-2.75, 1.10), (-2.80, .92), (-1.98, .80)], .13, 'vurgu', (.72, 0, .36), (0, 24, 0), .012, True, 'yz')
    m.kutu((.05, .35, .05), (1.19, -2.68, 1.44), mat='isik', pah=.01, ayna=True)
    m.levha([(-1.5, 0), (-2.2, -.5), (-2.6, -.5), (-2.5, 0)], .08, 'koyu', (.55, 0, -.32), (0, -28, 0), .02, True, 'yz')
    m.ayrinti((.35, .62), (-2.0, -.3), .50, 7, 3, (.08, .2), (.03, .05), ayna=True)
    m.ayrinti((-.3, .3), (-2.2, -.4), -.42, 8, 5, (.08, .22), (.03, .05))
    m.boru([(.5, -.3, .42), (.66, -.9, .47), (.62, -1.6, .46), (.74, -2.1, .36)], .035, 'bakir', ayna=True)
    m.kutu((.7, .3, .36), (0, -2.42, .06), mat='siyah', pah=.04, on=(1, 1), arka=(.8, .8))
    m.kutu((.42, .05, .09), (0, -2.585, .08), mat='isik', pah=.01)


@model('gemi')
def gemi2(m):  # ATMACA: ince, hızlı, delta kanat, tek büyük motor
    def renk(c, n):
        if 1.5 < c.y < 1.75 or (abs(c.x) < .16 and n.z > .5 and c.y < 1.6): return 'vurgu'
        return 'koyu' if n.z < -.2 or c.y < -1.9 else 'gri'
    m.govde([(4.5, .02, .02, -.05), (4.0, .09, .06, -.05), (3.2, .17, .12, -.03), (2.2, .27, .19, 0), (1.76, .32, .22, 0), (1.49, .345, .24, .01), (.4, .46, .33, .04), (-.9, .56, .42, .06), (-2.1, .55, .46, .06), (-2.6, .5, .42, .06)], 22, matfn=renk)
    m.govde([(2.35, .04, .03, .17), (1.9, .15, .13, .22), (1.2, .21, .21, .30), (.4, .2, .22, .37), (-.3, .1, .1, .42)], 16, 'cam', us=2.1)
    motor(m, 0, .06, -1.7, -3.7, .56, False, 26, 'gri')
    uc = lambda x, y: max(.18, 1 - (x - .4) / 3.0)
    m.levha([(.4, 1.5), (1.0, .55), (3.0, -1.9), (3.05, -2.5), (2.2, -2.2), (1.2, -2.35), (.4, -2.2)], .22, 'gri', (0, 0, .0), (0, -4, 0), .03, True, uc=uc, matfn=lambda c, n: 'koyu' if n.z < -.3 else 'gri')
    m.levha([(1.25, .15), (3.02, -1.95), (3.05, -2.3), (1.45, -.35)], .19, 'vurgu', (0, 0, .005), (0, -4, 0), .012, True, uc=lambda x, y: .74 - (x - 1.2) * .27)
    m.levha([(.45, -.2), (1.3, -.9), (1.25, -1.9), (.45, -1.9)], .30, 'koyu', (0, 0, .03), (0, -4, 0), .03, True, uc=lambda x, y: 1 - (x - .45) * .4)
    m.levha([(2.6, 0), (2.2, .55), (1.9, .55), (1.95, 0)], .06, 'gri', (.3, 0, 0), (0, 90, 0), .012, True, 'yz')
    m.levha([(-1.4, 0), (-2.3, 1.35), (-3.0, 1.45), (-2.9, 0)], .10, 'gri', (.42, 0, .38), (0, 16, 0), .022, True, 'yz')
    m.levha([(-2.25, 1.25), (-2.98, 1.36), (-2.96, 1.05), (-2.06, .98)], .115, 'vurgu', (.42, 0, .38), (0, 16, 0), .01, True, 'yz')
    m.kutu((.16, 2.2, .16), (1.35, .1, -.13), mat='koyu', pah=.03, on=(.6, .6), ayna=True)
    m.silindir(.05, 1.5, (1.35, 1.6, -.13), mat='metal', seg=10, ayna=True)
    m.kutu((.05, 1.0, .05), (1.35, -.1, -.03), mat='isik2', pah=.008, ayna=True)
    m.kutu((.09, .9, .09), (3.03, -2.1, .19), mat='koyu', pah=.02, ayna=True)
    m.kutu((.05, .3, .05), (3.03, -2.6, .19), mat='isik', pah=.008, ayna=True)
    m.ayrinti((-.25, .25), (-1.6, -.5), .50, 9, 11, (.06, .18), (.03, .05))
    m.kutu((.12, 1.3, .22), (0, -1.1, .56), mat='koyu', pah=.03, on=(.4, .3))


@model('gemi')
def gemi3(m):  # BALYOZ: ağır, dört motor, kalın zırh
    def renk(c, n):
        return 'koyu' if n.z < -.3 else ('vurgu' if 1.35 < c.y < 1.6 else 'beyaz')
    m.govde([(2.7, .30, .18, -.08, 4), (2.3, .52, .30, -.05, 4), (1.62, .66, .42, 0, 4), (1.34, .70, .45, .01, 4), (0, .86, .56, .05, 4), (-1.6, .92, .60, .06, 4), (-2.5, .74, .5, .06, 4)], 24, matfn=renk, us=4, yumusak=30)
    m.govde([(2.0, .1, .05, .26, 3), (1.6, .26, .17, .34, 3), (.9, .34, .26, .42, 3), (.2, .30, .24, .52, 3), (-.2, .2, .12, .58, 3)], 16, 'cam')
    m.kutu((.1, 1.7, .08), (0, 1.0, .665), (-9, 0, 0), 'koyu', .02)
    for z, s in ((.42, 1), (-.42, .92)):
        motor(m, 1.42, z, .2, -2.9, .46 * s, True, 20, 'gri')
    m.kutu((.7, 2.2, 1.25), (1.35, .1, 0), mat='beyaz', pah=.1, on=(.65, .6), arka=(1, .95), ayna=True, seg=2)
    m.kutu((.74, .22, 1.18), (1.355, .55, 0), mat='vurgu', pah=.05, on=(.93, .93), ayna=True)
    m.kutu((.18, 2.5, .8), (1.86, -.1, 0), mat='koyu', pah=.05, on=(.7, .6), ayna=True)
    uc = lambda x, y: max(.4, 1 - (x - 1.8) / 2.6)
    m.levha([(1.7, .5), (2.9, .75), (3.25, .4), (3.2, -1.2), (2.8, -1.5), (1.7, -1.5)], .34, 'beyaz', (0, 0, 0), (0, 0, 0), .05, True, uc=uc)
    m.kutu((.5, 2.3, .5), (3.15, .1, 0), mat='koyu', pah=.07, on=(.75, .75), arka=(.8, .8), ayna=True, seg=2)
    for dz in (.13, -.13):
        m.torna([(0, 0), (.085, 0), (.085, 1.2), (.12, 1.22), (.12, 1.55), (.06, 1.56), (.05, 1.3), (0, 1.3)], 12, 'metal', (3.15, .95, dz), ayna=True)
    m.kutu((.06, 1.0, .14), (3.42, 0, 0), mat='isik2', pah=.01, ayna=True)
    m.levha([(-1.4, 0), (-2.1, .85), (-2.7, .9), (-2.6, 0)], .16, 'beyaz', (.55, 0, .58), (0, 12, 0), .03, True, 'yz')
    m.kutu((.5, 1.8, .34), (0, -1.1, .72), mat='koyu', pah=.05, on=(.6, .5))
    m.kutu((.12, 1.2, .06), (0, -1.15, .91), mat='isik2', pah=.01)
    m.ayrinti((.3, .8), (-2.2, .2), .64, 12, 21, (.1, .26), (.04, .07), ayna=True)
    m.kutu((.9, .1, .22), (0, -2.52, .06), mat='isik', pah=.02)


@model('gemi')
def namlu(m):  # gövdeye eklenen ekstra top
    m.kutu((.26, 1.1, .24), (0, 0, 0), mat='koyu', pah=.05, on=(.7, .7), seg=2)
    m.torna([(0, 0), (.07, 0), (.07, .9), (.10, .92), (.10, 1.2), (.05, 1.21), (.04, 1.0), (0, 1.0)], 12, 'metal', (0, .4, 0))
    m.kutu((.05, .6, .04), (0, -.05, .13), mat='isik2', pah=.008)


@model('gemi')
def dron(m):
    m.kure(.30, mat='beyaz', bol=3, matfn=lambda c, n: 'siyah' if c.y > .2 else 'beyaz')
    m.torna([(0, .30), (.13, .285), (.13, .33), (0, .34)], 14, 'isik')
    m.halka(.40, .05, don=(0, 0, 0), kare=(.09, .16), mat='koyu', seg=24)
    m.levha([(.36, .22), (.80, .02), (.80, -.12), (.36, -.22)], .07, 'vurgu', pah=.02, ayna=True)
    m.kutu((.07, .5, .10), (.80, .02, 0), mat='koyu', pah=.02, ayna=True)
    m.torna([(.12, -.22), (.16, -.42), (.12, -.42), (0, -.30)], 12, 'metal')


@model('gemi')
def fuze(m):
    m.torna([(0, .75), (.05, .68), (.10, .5), (.115, .3), (.115, -.55), (.09, -.62), (0, -.60)], 12, 'beyaz', matfn=lambda c, n: 'vurgu' if .28 < c.y < .52 else ('siyah' if c.y < -.56 else 'beyaz'))
    for k in range(4):
        m.levha([(-.25, .10), (-.62, .30), (-.70, .30), (-.60, .10)], .025, 'koyu', don=(0, 45 + 90 * k, 0), pah=.006, duzlem='yz')


# ================================================================ DÜŞMANLAR (yüzleri +Y'ye bakar)
@model('dusman')
def sinek(m):  # hızlı sürü dronu
    m.kure(.52, mat='koyu', olcek=(1, 1.15, .82), matfn=lambda c, n: 'siyah' if c.y > .36 else ('kizil' if c.z > .2 else 'koyu'))
    m.torna([(0, .66), (.18, .60), (.20, .54), (.27, .50)], 16, 'isik', matfn=lambda c, n: 'isik' if (c.x ** 2 + c.z ** 2) ** .5 < .2 else 'metal')
    for a in (90, 210, 330):
        m.levha([(.35, -.35), (.75, -.55), (1.45, .10), (1.22, 1.15), (1.16, 1.15), (1.10, .25), (.72, -.05), (.35, .20)], .13, 'koyu', don=(0, -a, 0), pah=.03,
                uc=lambda x, y: max(.25, 1 - max(0, y) * .7), matfn=lambda c, n: 'kizil' if c.y > .45 else 'koyu')
        m.levha([(.8, -.36), (1.28, .10), (1.18, .62), (1.12, .2)], .16, 'isik2', don=(0, -a, 0), pah=.01)
    m.torna([(.30, -.42), (.36, -.72), (.28, -.72), (0, -.5)], 14, 'metal')
    m.torna([(0, -.56), (.27, -.62)], 14, 'isik')


@model('dusman')
def mizrak(m):  # avcı: çatal burunlu
    def renk(c, n): return 'kizil' if n.z > .35 and c.y > -.6 else 'koyu'
    m.govde([(1.0, .16, .14, 0), (.5, .42, .30, .02), (-.3, .58, .40, .05), (-1.2, .50, .36, .06), (-1.7, .34, .26, .06)], 18, matfn=renk, us=3)
    m.levha([(.42, -.5), (.55, .7), (.95, 2.5), (1.05, 2.5), (1.18, 1.0), (1.05, -.5), (.8, -1.0)], .30, 'koyu', pah=.05, ayna=True, uc=lambda x, y: max(.22, 1 - max(0, y) * .32),
            matfn=lambda c, n: 'kizil' if n.z > .5 and c.y > .5 else 'koyu')
    m.levha([(.60, .55), (.93, 2.2), (.86, .55)], .33, 'isik2', pah=.008, ayna=True, uc=lambda x, y: max(.24, 1 - max(0, y) * .32))
    m.levha([(1.0, -.2), (2.35, -1.35), (2.45, -2.1), (1.9, -1.7), (1.0, -1.1)], .16, 'koyu', don=(0, -14, 0), pah=.03, ayna=True, uc=lambda x, y: max(.3, 1.5 - x * .5), matfn=lambda c, n: 'kizil' if c.x > 1.9 else 'koyu')
    m.levha([(.35, -.1), (2.0, -1.2), (2.1, -1.7), (.35, -1.2)], .12, 'koyu', don=(0, 26, 0), pah=.02, ayna=True)
    m.kutu((.42, .12, .07), (0, .83, .10), mat='isik', pah=.015)
    m.torna([(.3, -1.5), (.36, -1.95), (.28, -1.95), (0, -1.7)], 14, 'metal', (0, 0, .05))
    m.torna([(0, -1.74), (.27, -1.8)], 14, 'isik', (0, 0, .05))
    m.ayrinti((-.3, .3), (-1.2, 0), .43, 6, 4, (.08, .2), (.03, .06))


@model('dusman')
def diken(m):  # güdümlü mayın
    m.kure(.72, mat='koyu', bol=3, matfn=lambda c, n: 'isik' if abs(noise.noise(c * 2.6)) < .055 else 'koyu')
    g = (1 + 5 ** .5) / 2
    for v in [(0, 1, g), (0, 1, -g), (0, -1, g), (0, -1, -g), (1, g, 0), (1, -g, 0), (-1, g, 0), (-1, -g, 0), (g, 0, 1), (g, 0, -1), (-g, 0, 1), (-g, 0, -1)]:
        v = Vector(v).normalized()
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=7, radius1=.20, radius2=.012, depth=.75)
        q = v.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation(v * 1.02) @ q, verts=bm.verts)
        m.ekle(bm, 'kizil', yumusak=50)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=.29, radius2=.24, depth=.12)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(v * .72) @ q, verts=bm.verts)
        m.ekle(bm, 'metal')


@model('dusman')
def kale(m):  # ağır zırhlı
    m.govde([(1.2, .5, .5, 0, 4), (.7, .85, .75, 0, 4), (-.8, 1.0, .85, 0, 4), (-1.9, .7, .6, 0, 4)], 24, 'koyu', yumusak=30)
    for s in (1, -1):  # ön zırh plakaları
        m.levha([(.12, .15), (.12, 1.35), (1.0, 1.75), (1.95, 1.05), (2.05, .15)], .32, 'kizil', (0, 1.25, 0), (0 if s > 0 else 180, 0, -14 if s > 0 else 14), .07, True, 'xz')
        m.levha([(.35, .35), (.35, 1.05), (1.0, 1.3), (1.6, .85), (1.65, .35)], .40, 'koyu', (0, 1.27, 0), (0 if s > 0 else 180, 0, -14 if s > 0 else 14), .04, True, 'xz')
    m.kutu((.16, .5, 2.7), (0, 1.2, 0), mat='koyu', pah=.04)
    m.torna([(0, 1.72), (.24, 1.66), (.30, 1.5), (.42, 1.5), (.42, 1.2)], 18, 'isik', matfn=lambda c, n: 'isik' if c.y > 1.55 else 'metal')
    m.kutu((.7, 2.2, .7), (1.75, -.3, 0), mat='koyu', pah=.1, on=(.8, .8), ayna=True, seg=2)
    for dx in (-.16, .16):
        m.torna([(0, 0), (.13, 0), (.13, 1.3), (.18, 1.32), (.18, 1.75), (.10, 1.76), (.08, 1.4), (0, 1.4)], 12, 'metal', (1.75 + dx, .7, 0), ayna=True)
    m.kutu((.05, 1.4, .4), (2.12, -.3, 0), mat='isik2', pah=.01, ayna=True)
    m.levha([(-.4, 0), (-1.5, 1.1), (-2.3, 1.2), (-1.9, 0)], .2, 'kizil', (.5, 0, .7), (0, 20, 0), .04, True, 'yz')
    m.ayrinti((-.7, .7), (-1.5, .3), .86, 14, 9, (.12, .32), (.05, .1))
    for x in (.45, -.45):
        m.torna([(.32, -1.7), (.40, -2.3), (.3, -2.3), (0, -2.0)], 14, 'metal', (x, 0, 0))
        m.torna([(0, -2.04), (.3, -2.12)], 14, 'isik', (x, 0, 0))


@model('dusman')
def nisanci(m):  # keskin nişancı: tek uzun ray topu
    m.govde([(.6, .25, .25, 0, 3), (.1, .5, .42, 0, 3), (-.9, .62, .48, 0, 3), (-1.8, .36, .3, 0, 3)], 18, 'koyu', matfn=lambda c, n: 'kizil' if n.z > .4 else 'koyu')
    for z in (.17, -.17):
        m.kutu((.16, 3.6, .12), (0, 1.9, z), mat='metal', pah=.02, on=(.6, .7))
    for i in range(6):
        m.kutu((.30, .12, .50), (0, .7 + i * .5, 0), mat='koyu', pah=.03)
    m.kutu((.07, 3.3, .14), (0, 1.9, 0), mat='isik', pah=.01)
    m.levha([(.4, .1), (1.9, .9), (2.2, .8), (1.7, -.4), (1.3, -1.5), (.4, -1.3)], .14, 'koyu', don=(0, -32, 0), pah=.03, ayna=True, matfn=lambda c, n: 'kizil' if c.x > 1.4 else 'koyu')
    m.levha([(.4, .1), (1.3, .7), (1.5, .6), (1.1, -.6), (.4, -.9)], .12, 'koyu', don=(0, 38, 0), pah=.03, ayna=True)
    m.kure(.2, (0, .25, .36), 'isik', bol=2)
    m.torna([(.26, -1.6), (.32, -2.0), (.24, -2.0), (0, -1.8)], 12, 'metal'); m.torna([(0, -1.82), (.24, -1.88)], 12, 'isik')


@model('dusman')
def tasiyici(m):  # taşıyıcı: dron bırakan büyük gemi
    def renk(c, n): return 'kizil' if n.z > .5 and c.y > 1 else 'koyu'
    m.govde([(5.2, .5, .35, -.1, 4), (4.2, 1.3, .8, 0, 4), (1.5, 1.9, 1.1, .1, 4), (-2.5, 2.1, 1.25, .1, 4), (-4.2, 1.5, 1.0, .1, 4)], 28, matfn=renk, yumusak=30)
    m.kutu((2.0, 6.0, 1.7), (2.9, -.6, -.1), mat='koyu', pah=.18, on=(.6, .7), arka=(.9, .9), ayna=True, seg=2)
    m.kutu((1.5, .3, 1.0), (2.75, 2.3, -.1), mat='siyah', pah=.05, ayna=True)
    m.kutu((1.3, .1, .09), (2.75, 2.44, .32), mat='isik', pah=.02, ayna=True)
    m.kutu((1.3, .1, .09), (2.75, 2.44, -.52), mat='isik', pah=.02, ayna=True)
    m.kutu((.12, 4.6, .3), (3.93, -.7, 0), mat='isik2', pah=.02, ayna=True)
    m.levha([(3.6, 1.0), (5.6, -1.4), (6.0, -3.6), (5.0, -3.0), (3.6, -3.0)], .4, 'kizil', don=(0, 10, 0), pah=.08, ayna=True, uc=lambda x, y: 1.4 - (x - 3.6) * .4)
    m.kutu((1.2, 2.2, .9), (0, -1.7, 1.6), mat='koyu', pah=.12, on=(.6, .6), ust=(.7, .8), seg=2)
    m.kutu((.9, .1, .14), (0, -.75, 1.75), mat='isik', pah=.02)
    m.boru([(0, -2.0, 2.0), (0, -2.0, 3.2)], lambda t: .08 - t * .05, 'metal')
    for i in range(3):
        m.torna([(0, 0), (.3, 0), (.36, -.7), (.28, -.7), (0, -.3)], 14, 'metal', (-1 + i, -4.1, .1))
        m.torna([(0, -.35), (.28, -.42)], 14, 'isik', (-1 + i, -4.1, .1))
    m.ayrinti((-1.5, 1.5), (-3.6, 3.0), 1.24, 34, 14, (.2, .6), (.06, .16))
    m.ayrinti((2.2, 3.6), (-3.0, 1.6), .80, 16, 15, (.2, .5), (.05, .13), ayna=True)
    m.torna([(0, .0), (.5, -.05), (.62, -.3), (.62, -.7)], 22, 'isik', (0, 5.35, -.1), matfn=lambda c, n: 'isik' if (c.x ** 2 + (c.z + .1) ** 2) ** .5 < .5 else 'metal')


@model('dusman')
def taret(m):  # namlular +Y'ye bakar, taban -Z'de
    m.torna([(0, -.5), (1.0, -.5), (.95, -.2), (.7, -.05), (0, -.05)], 18, 'koyu', don=(90, 0, 0))
    m.kure(.62, (0, 0, .15), 'koyu', matfn=lambda c, n: 'kizil' if c.z > .45 else 'koyu')
    m.kutu((1.0, .9, .5), (0, -.1, .25), mat='koyu', pah=.08, on=(.8, .7), seg=2)
    for dx in (-.26, .26):
        m.torna([(0, 0), (.14, 0), (.12, 1.2), (.17, 1.22), (.17, 1.6), (.09, 1.61), (.07, 1.3), (0, 1.3)], 12, 'metal', (dx, .4, .22), ayna=False)
    m.kutu((.4, .08, .10), (0, .52, .47), mat='isik', pah=.02)


# ================================================================ BOSS PARÇALARI
@model('boss1')
def ogutucu(m):  # 1. boss gövdesi: dev maden öğütücüsü. ağzı +Y'de
    m.torna([(4.2, 2.6), (5.2, 2.9), (6.4, 2.3), (7.2, 1.0), (7.3, -1.5), (6.4, -3.4), (4.6, -4.4), (2.0, -4.8), (0, -4.8)], 40, 'pas', pah=.0,
            matfn=lambda c, n: 'sari' if 2.35 < c.y or (abs(c.y + .3) < 1.3 and int((math.atan2(c.z, c.x) + 4) * 6.366) % 5 == 0) else ('koyu' if c.y < -3 else 'pas'), yumusak=25)
    m.torna([(4.2, 2.6), (3.9, 1.4), (3.4, 0), (2.6, -1.6), (1.6, -2.6), (0, -2.8)], 40, 'siyah')
    m.halka(6.0, .1, (0, 2.45, 0), kare=(.7, .5), mat='koyu', seg=40)
    for i in range(16):
        a = i * math.pi / 8
        c, s = math.cos(a), math.sin(a)
        m.kutu((.8, 4.2, .5), (c * 7.15, -.4, s * 7.15), (0, -math.degrees(a) + 90, 0), 'koyu', .08, on=(.6, .8))
        if i % 2 == 0:
            m.kutu((.24, 2.4, .12), (c * 7.45, -.3, s * 7.45), (0, -math.degrees(a) + 90, 0), 'isik2', .02)
    for i in range(6):  # iskelet bacakları
        a = i * math.pi / 3 + .26
        c, s = math.cos(a), math.sin(a)
        m.boru([(c * 5.4, -3.2, s * 5.4), (c * 6.4, -5.2, s * 6.4), (c * 4.2, -7.4, s * 4.2), (0, -8.4, 0)], .34, 'gri', 8)
    m.torna([(0, -4.6), (2.2, -4.6), (2.4, -6.2), (1.9, -8.6), (2.3, -9.4), (1.8, -9.5), (0, -8.8)], 24, 'koyu')
    m.torna([(0, -8.9), (1.8, -9.2)], 24, 'isik')
    rg = random.Random(3)
    for i in range(70):
        a = rg.uniform(0, 6.283); y = rg.uniform(-2.6, 1.4); r = 7.2 if y > -1.5 else 6.7
        m.kutu((rg.uniform(.3, .9), rg.uniform(.3, 1.2), rg.uniform(.2, .5)), (math.cos(a) * r, y, math.sin(a) * r), (0, -math.degrees(a) + 90, 0), rg.choice(['koyu', 'pas', 'gri', 'metal']), .04)


@model('boss1')
def ogutucu_dis(m):  # dönen dişli halka
    m.halka(3.7, .1, kare=(.8, .9), mat='metal', seg=36)
    m.halka(3.72, .1, (0, .2, 0), kare=(.9, .2), mat='sari', seg=36)
    for i in range(14):
        a = i * 2 * math.pi / 14
        c, s = math.cos(a), math.sin(a)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=.52, radius2=.03, depth=1.9)
        yon = Vector((-c, .55, -s)).normalized()
        q = yon.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector((c * 3.0, .55, s * 3.0))) @ q, verts=bm.verts)
        m.ekle(bm, 'metal', pah=.03)


@model('boss1')
def ogutucu_kol(m):  # kol + matkap/top başlığı. kök (0,0,0), kol +X yönünde uzanır, başlık +Y'ye bakar
    m.kure(1.0, (0, 0, 0), 'koyu')
    m.kutu((4.4, .9, .9), (2.4, 0, 0), mat='sari', pah=.12, seg=2)
    m.kutu((3.8, 1.05, .35), (2.4, 0, 0), mat='koyu', pah=.05)
    m.boru([(.6, .2, .6), (2.4, .1, .85), (4.4, .2, .6)], .13, 'bakir'); m.boru([(.6, .2, -.6), (2.4, .1, -.85), (4.4, .2, -.6)], .13, 'bakir')
    m.kure(1.1, (4.9, 0, 0), 'koyu')
    m.torna([(0, -1.6), (.9, -1.5), (1.25, -.6), (1.3, 1.0), (1.0, 1.5), (0, 1.5)], 20, 'pas', (4.9, 0, 0), matfn=lambda c, n: 'sari' if .2 < c.y < .8 else 'pas')
    m.torna([(1.0, 1.4), (.95, 2.3), (1.1, 2.4), (1.05, 2.9), (.7, 2.95), (.6, 2.0), (0, 1.9)], 20, 'metal', (4.9, 0, 0))
    m.torna([(0, 2.1), (.62, 2.2)], 20, 'isik', (4.9, 0, 0))
    m.halka(1.32, .1, (4.9, -.3, 0), kare=(.16, .5), mat='isik2', seg=24)


@model('boss1')
def cekirdek(m):  # ortak zayıf nokta
    m.kure(1.5, mat='isik', bol=3, matfn=lambda c, n: 'isik' if abs(noise.noise(c * 1.1)) < .16 else 'siyah')
    for d in ((0, 0, 0), (90, 0, 0), (0, 0, 90)):
        m.halka(1.72, .1, don=d, kare=(.22, .42), mat='koyu', seg=32)
    for i in range(6):
        v = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)][i]
        m.kure(.42, Vector(v) * 1.75, 'metal', bol=2)


@model('boss2')
def lev_bas(m):  # Leviathan başı, ağzı +Y
    def renk(c, n): return 'buz' if n.z > .3 else 'koyu'
    m.govde([(3.8, .5, .35, .9, 2.6), (3.0, 1.2, .7, .95, 2.6), (1.6, 1.9, 1.1, .8, 2.6), (0, 2.3, 1.7, .4, 2.6), (-1.6, 2.1, 1.9, 0, 2.6), (-2.6, 1.7, 1.6, 0, 2.6)], 26, matfn=renk)
    for i, (x, y, z, r) in enumerate([(.9, 2.3, 1.45, 1.0), (1.4, 1.2, 1.7, 1.5), (1.8, -.1, 1.8, 2.1), (1.9, -1.4, 1.6, 2.6)]):  # boynuzlar
        m.boru([(x, y, z), (x * 1.35, y - .8 * r, z + .55 * r), (x * 1.6, y - 1.9 * r, z + .75 * r)], lambda t, r=r: .20 * r * (1 - t) + .02, 'buz', 7, ayna=True)
    for x, y, z in ((1.25, 2.35, 1.05), (1.75, 1.35, 1.05), (2.05, .4, .95)):
        m.kure(.27, (x, y, z), 'isik', bol=2, ayna=True)
    for i in range(7):
        x = -1.05 + i * .35
        y = 3.1 - abs(x) * .55
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.15, radius2=.01, depth=.8)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, .22)) @ Matrix.Rotation(math.pi, 4, 'X'), verts=bm.verts)
        m.ekle(bm, 'metal', yumusak=60)
    m.torna([(0, 1.0), (.8, .9), (1.0, .2)], 18, 'isik', (0, .3, -.2))
    m.levha([(1.9, .4), (3.6, -1.6), (3.8, -2.8), (2.6, -2.2), (1.7, -1.9)], .22, 'buz', (0, 0, .4), (0, -18, 0), .05, True)


@model('boss2')
def lev_cene(m):  # alt çene, menteşe (0,0,0)
    m.govde([(3.4, .4, .16, -.1, 2.6), (2.4, 1.1, .3, -.15, 2.6), (.8, 1.7, .45, -.2, 2.6), (-.6, 1.6, .5, -.2, 2.6)], 20, matfn=lambda c, n: 'koyu' if n.z > .2 else 'buz')
    for i in range(6):
        x = -.9 + i * .36
        y = 2.9 - abs(x) * .7
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.14, radius2=.01, depth=.75)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, .4)), verts=bm.verts)
        m.ekle(bm, 'metal', yumusak=60)


@model('boss2')
def lev_segman(m):
    m.torna([(0, 1.5), (1.0, 1.5), (1.15, 1.1), (1.75, .7), (1.95, -.2), (1.7, -1.0), (1.1, -1.4), (0, -1.4)], 24, 'koyu', matfn=lambda c, n: 'koyu' if c.y > .9 or c.y < -.9 else ('buz' if c.z > -.5 else 'koyu'))
    m.halka(1.12, .1, (0, 1.32, 0), kare=(.12, .16), mat='isik', seg=28)
    for a in (-52, 0, 52):  # sırt plakaları
        m.levha([(-1.5, 0), (-1.9, 1.3), (-.2, .95), (1.0, 0)], .26, 'buz', (0, 0, 0), (0, a, 0), .05, False, 'yz') if False else None
        bm = bmesh.new()
        ps = [(-1.2, 1.65), (-2.1, 2.9), (-.1, 2.25), (1.0, 1.6)]
        L = [bm.verts.new((.13, y, z)) for y, z in ps]; R = [bm.verts.new((-.13, y, z)) for y, z in ps]
        bm.faces.new(L); bm.faces.new(list(reversed(R)))
        for i in range(4):
            j = (i + 1) % 4; bm.faces.new((L[i], R[i], R[j], L[j]))
        donustur(bm, (0, 0, 0), (0, a, 0)); m.ekle(bm, 'buz', pah=.05)
    m.levha([(1.7, .6), (3.2, -.6), (3.3, -1.6), (1.6, -.7)], .16, 'koyu', don=(0, 20, 0), pah=.04, ayna=True)
    for i in range(5):
        a = math.radians(200 + i * 35)
        m.kutu((.3, 1.1, .3), (math.cos(a) * 1.78, 0, math.sin(a) * 1.78), (0, -math.degrees(a) + 90, 0), 'metal', .05)


@model('boss2')
def lev_kuyruk(m):
    m.govde([(1.4, 1.1, 1.1, 0, 2.2), (0, 1.2, 1.2, 0, 2.2), (-2, .7, .7, 0, 2.2), (-4.4, .12, .12, 0, 2.2)], 18, matfn=lambda c, n: 'buz' if n.z > .2 else 'koyu')
    m.levha([(-1.5, .6), (-3.8, 2.6), (-5.2, 2.9), (-4.2, .1), (-5.2, -2.9), (-3.8, -2.6), (-1.5, -.6)], .18, 'buz', pah=.05, duzlem='yz')
    m.halka(1.12, .1, (0, 1.2, 0), kare=(.12, .16), mat='isik', seg=24)


@model('boss3')
def amiral(m):  # 3. boss: savaş gemisi (boy ~64). Burun +Y
    def renk(c, n):
        if n.z > .5 and int((c.y + 100) / 5) % 4 == 0: return 'kizil'
        return 'koyu'
    ks = [(32, .6, .8, -.6, 5), (28, 2.2, 1.6, -.3, 5), (18, 3.6, 2.6, 0, 5), (6, 4.4, 3.2, 0, 5), (-8, 5.0, 3.6, 0, 5), (-20, 5.4, 3.9, 0, 5), (-28, 4.4, 3.4, 0, 5)]
    tam = []
    for a, b in zip(ks, ks[1:]):
        for t in range(3):
            f = t / 3
            tam.append(tuple(a[i] + (b[i] - a[i]) * f for i in range(4)) + (5,))
    tam.append(ks[-1])
    m.govde(tam, 28, matfn=renk, yumusak=25)
    m.kutu((2.2, 26, 1.0), (4.6, -6, 1.4), mat='gri', pah=.15, on=(.4, .5), ayna=True, seg=2)
    m.kutu((2.2, 30, 1.2), (4.7, -5, -1.6), mat='koyu', pah=.15, on=(.4, .5), ayna=True, seg=2)
    m.kutu((.25, 24, .3), (5.75, -6, -.1), mat='isik2', pah=.03, ayna=True)
    m.kutu((3.6, 9, 2.4), (0, -14, 4.6), mat='koyu', pah=.25, on=(.8, .7), ust=(.8, .85), seg=2)
    m.kutu((2.6, 5, 2.6), (0, -15.5, 6.8), mat='gri', pah=.2, on=(.8, .8), ust=(.75, .8), seg=2)
    m.kutu((4.8, 2.0, .9), (0, -14.6, 8.2), mat='koyu', pah=.12, on=(.85, .7))
    m.kutu((4.0, .12, .3), (0, -13.58, 8.25), mat='isik', pah=.02)
    m.kutu((2.3, .12, .25), (0, -12.95, 7.1), mat='isik2', pah=.02)
    for x, h in ((-1.2, 4), (0, 6), (1.2, 3.4)):
        m.boru([(x, -16.5, 8.3), (x, -16.8, 8.3 + h)], lambda t: .14 - t * .1, 'metal')
    m.kutu((1.4, 14, .7), (0, 12, 2.9), (-4, 0, 0), 'gri', .1, on=(.5, .6), seg=2)
    m.levha([(4.5, -14), (9.5, -20), (10.5, -27), (8, -25), (4.5, -26)], .7, 'kizil', don=(0, 14, 0), pah=.12, ayna=True, uc=lambda x, y: 1.3 - (x - 4.5) * .13)
    m.levha([(4.5, -14), (8.0, -19), (8.8, -25), (4.5, -26)], .6, 'koyu', don=(0, -20, 0), pah=.12, ayna=True)
    for x, z, r in ((-2.4, .9, 1.7), (2.4, .9, 1.7), (0, -1.6, 1.8)):
        m.torna([(0, 0), (r * .9, 0), (r, -1.2), (r * .84, -3.6), (r * .72, -3.6), (r * .8, -1.6), (0, -1.2)], 24, 'metal', (x, -27.5, z))
        m.torna([(0, -1.5), (r * .78, -1.9)], 24, 'isik', (x, -27.5, z))
    m.torna([(0, 0), (1.0, 0), (1.0, 5.2), (1.25, 5.3), (1.25, 6.4), (.8, 6.4), (.7, 5), (0, 5)], 20, 'metal', (0, 27.2, -2.0))
    m.torna([(0, 5.1), (.72, 5.2)], 20, 'isik', (0, 27.2, -2.0))
    m.ayrinti((-3.2, 3.2), (-26, 16), 3.35, 110, 31, (.4, 1.6), (.1, .5))
    m.ayrinti((-2.2, 2.2), (-24, -6), 5.05, 60, 32, (.5, 1.8), (.12, .5), yon='x', ayna=True)
    m.ayrinti((-1.8, 1.8), (-4, 6), 4.5, 26, 35, (.5, 1.5), (.12, .4), yon='x', ayna=True)
    m.ayrinti((4.0, 5.4), (-18, 5), 1.95, 30, 33, (.3, .9), (.08, .25), ayna=True)
    for i in range(9):
        m.kutu((.14, .8, .14), (3.95 + .12 * i, 14 - i * 2.2, .75), mat='isik', pah=.02, ayna=True)


@model('boss4')
def goz_kure(m):  # 4. boss: Tekillik Gözü. Bebek +Y
    def renk(c, n):
        r = (c.x ** 2 + c.z ** 2) ** .5
        if c.y > 0 and r < .95: return 'siyah'
        if c.y > 0 and r < 1.7: return 'isik'
        if c.y > 0 and r < 1.95: return 'metal'
        return 'koyu' if abs(noise.noise(c * .9 + Vector((3, 1, 2)))) > .05 else 'isik2'
    m.kure(3.4, mat='koyu', bol=5, matfn=renk)
    m.halka(2.05, .1, (0, 2.72, 0), kare=(.3, .4), mat='metal', seg=40)
    for i in range(12):
        a = i * math.pi / 6
        c, s = math.cos(a), math.sin(a)
        m.levha([(-.6, 3.2), (.6, 3.2), (.35, 4.3), (0, 4.9), (-.35, 4.3)], .3, 'koyu', (0, .4, 0), (0, math.degrees(a), 0), .06, False, 'xz')


@model('boss4')
def goz_halka(m):  # jiroskop halkası
    m.halka(7.0, .1, kare=(.55, 1.0), mat='koyu', seg=72)
    m.halka(7.0, .1, kare=(.70, .34), mat='metal', seg=72)
    m.halka(7.32, .1, kare=(.08, .16), mat='isik', seg=72)
    for i in range(12):
        a = i * math.pi / 6
        c, s = math.cos(a), math.sin(a)
        m.kutu((1.7, 1.35, .95), (c * 7, 0, s * 7), (0, -math.degrees(a) + 90, 0), 'koyu' if i % 3 else 'bakir', .12, ust=(.8, .8), seg=2)
        m.kutu((.5, 1.42, .3), (c * 7.42, 0, s * 7.42), (0, -math.degrees(a) + 90, 0), 'isik2', .03)


@model('boss4')
def goz_plaka(m):  # gözün etrafında uçan taş levha
    m.levha([(-1.2, -2.6), (1.0, -2.9), (1.5, .4), (.7, 3.0), (-.9, 2.7), (-1.6, .2)], .7, 'siyah', pah=.14, duzlem='xz')
    m.levha([(-.6, -1.6), (.5, -1.8), (.8, .3), (.3, 1.9), (-.5, 1.7), (-.9, .1)], .82, 'koyu', pah=.05, duzlem='xz')
    m.kutu((.12, .9, 2.6), (0, 0, 0), mat='isik', pah=.02)


# ================================================================ ÇEVRE / HEDEF
@model('cevre')
def konteyner(m):
    m.kutu((1.7, 2.8, 1.7), mat='gri', pah=.12, seg=2)
    for y in (-1.15, -.4, .4, 1.15):
        m.kutu((1.86, .26, 1.86), (0, y, 0), mat='sari' if abs(y) > 1 else 'koyu', pah=.05)
    for a in range(4):
        m.kutu((.9, .42, .08), (0, 0, .87), mat='isik', pah=.02) if a == 0 else None
    for d in (0, 90, 180, 270):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector((v.co.x * .9, v.co.y * .5, v.co.z * .1 + .88))
        donustur(bm, (0, 0, 0), (0, d, 0)); m.ekle(bm, 'isik', pah=.02)
    m.kutu((.5, .3, .5), (0, 1.45, 0), mat='metal', pah=.05); m.kutu((.5, .3, .5), (0, -1.45, 0), mat='metal', pah=.05)


@model('cevre')
def kapi_dugum(m):  # lazer kapısı jeneratörü
    m.kure(.85, mat='koyu', matfn=lambda c, n: 'isik' if abs(c.y) < .16 else 'koyu')
    m.halka(1.05, .1, kare=(.2, .5), mat='metal', seg=28)
    for a in range(0, 360, 60):
        m.kutu((.3, .9, .9), (math.cos(math.radians(a)) * 1.25, 0, math.sin(math.radians(a)) * 1.25), (0, -a + 90, 0), 'sari' if a % 120 == 0 else 'koyu', .07, ust=(.6, .6))
    m.kutu((.3, 1.8, .3), mat='metal', pah=.05)


@model('cevre')
def gecit(m):  # hız halkası
    m.halka(4.2, .1, kare=(.34, .7), mat='beyaz', seg=48)
    m.halka(3.98, .1, kare=(.08, .4), mat='isik', seg=48)
    for i in range(8):
        a = i * math.pi / 4
        m.kutu((.9, 1.1, .4), (math.cos(a) * 4.42, 0, math.sin(a) * 4.42), (0, -math.degrees(a) + 90, 0), 'vurgu' if i % 2 else 'koyu', .07, ust=(.7, .8), seg=2)


@model('cevre')
def enkaz1(m):  # parçalanmış gemi omurgası
    rg = random.Random(5)
    for i in range(9):
        y = -8 + i * 2
        a0 = rg.randint(0, 5)
        bm = bmesh.new(); N = 12
        hal = []
        for k in range(N - rg.randint(2, 5)):
            a = 2 * math.pi * (k + a0) / N
            hal.append(a)
        for a, b in zip(hal, hal[1:]):
            for r0, r1 in ((3.0, 3.35),):
                vs = []
                for yy in (y - .16, y + .16):
                    for r in (r0, r1):
                        for q in (a, b):
                            vs.append(bm.verts.new((math.cos(q) * r, yy, math.sin(q) * r * .8)))
                for f in ((0, 1, 3, 2), (4, 6, 7, 5), (2, 3, 7, 6), (0, 4, 5, 1), (0, 2, 6, 4), (1, 5, 7, 3)):
                    bm.faces.new([vs[z] for z in f])
        m.ekle(bm, 'pas')
    for i in range(26):
        a = rg.uniform(0, 6.28); y = rg.uniform(-8, 7)
        m.kutu((rg.uniform(1.2, 2.6), rg.uniform(1.5, 4), .14), (math.cos(a) * 3.3, y, math.sin(a) * 2.7), (rg.uniform(-6, 6), -math.degrees(a) + 90, rg.uniform(-5, 5)), rg.choice(['koyu', 'gri', 'pas', 'kizil']), .03)
    m.boru([(0, -9, 0), (.3, -3, .2), (-.2, 3, 0), (.4, 9, .5)], .5, 'koyu', 8)
    for i in range(14):
        y = rg.uniform(-8, 8); a = rg.uniform(0, 6.28)
        m.boru([(0, y, 0), (math.cos(a) * 1.6, y + rg.uniform(-.5, .5), math.sin(a) * 1.4), (math.cos(a) * 3.0, y, math.sin(a) * 2.5)], .10, 'metal', 6)


@model('cevre')
def enkaz2(m):  # kopmuş kanat + motor
    rg = random.Random(8)
    m.levha([(-4, -2), (-1, -3), (3, -2.2), (5.5, .5), (3.8, 1.2), (4.4, 2.2), (1, 2.6), (.2, 1.6), (-2, 2.8), (-4.4, 1.2)], .8, 'koyu', pah=.1, uc=lambda x, y: 1 - (x + 4) * .07)
    m.levha([(-3.4, -1.6), (-1, -2.3), (1.6, -1.8), (1.2, 1.4), (-2, 2.0)], 1.0, 'gri', pah=.06)
    m.levha([(1.9, -1.6), (3.0, -1.4), (2.8, 1.2), (1.8, 1.6)], .74, 'kizil', pah=.04)
    m.torna([(0, 2), (.9, 1.9), (1.2, 1), (1.25, -1.4), (1.0, -2.2), (.8, -2.2), (.9, -1.2), (0, -1.0)], 20, 'metal', (-3.2, 0, -.7), (0, 0, 8))
    m.ayrinti((-3, 2), (-1.6, 1.6), .52, 26, 8, (.2, .7), (.06, .2))
    for i in range(9):
        a = rg.uniform(-1, 1)
        m.boru([(4, .8 + a, 0), (5 + rg.random(), 1 + a * 1.4, rg.uniform(-.6, .6))], .06, 'bakir', 5)


@model('cevre')
def enkaz3(m):  # istasyon halkası parçası
    rg = random.Random(12)
    for i in range(9):
        a = math.radians(-50 + i * 12.5)
        c, s = math.cos(a), math.sin(a)
        m.kutu((2.0, 1.9, 2.0), (c * 9 - 8, s * 9, 0), (0, 0, math.degrees(a)), rg.choice(['gri', 'koyu', 'beyaz', 'pas']), .14, seg=1)
        if i % 2:
            m.kutu((.2, 1.0, .3), (c * 10.05 - 8, s * 10.05, 0), (0, 0, math.degrees(a)), 'isik2', .03)
        m.kutu((2.2, .22, 2.2), (math.cos(a + .11) * 9 - 8, math.sin(a + .11) * 9, 0), (0, 0, math.degrees(a + .11)), 'koyu', .04)
    m.boru([(-1, 0, 0), (-4, .3, .2), (-6.5, -.2, .8)], .45, 'gri', 8)
    m.ayrinti((-.2, 1.2), (-5, 5), 1.05, 24, 5, (.2, .6), (.05, .16))


# ================================================================ ÇALIŞTIR
def temizle():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def onizle(adlar, dosya):
    """modelleri yan yana dizip Cycles/EEVEE ile kontrol görüntüsü al"""
    sc = bpy.context.scene
    N = len(adlar); sutun = min(4, N); satir = math.ceil(N / sutun)
    for i, ad in enumerate(adlar):
        ob = bpy.data.objects[ad]
        s = 3.3 / max(ob.dimensions)
        for k, aci in enumerate((205, 20)):
            kp = ob if k == 0 else ob.copy()
            if k: sc.collection.objects.link(kp)
            kp.scale = (s, s, s)
            kp.rotation_euler = (math.radians(24), 0, math.radians(aci))
            kp.location = ((i % sutun) * 7.6 + k * 3.7, 0, -(i // sutun) * 3.7)
    cam = bpy.data.cameras.new('k'); co = bpy.data.objects.new('k', cam); sc.collection.objects.link(co); sc.camera = co
    cam.type = 'ORTHO'; w = sutun * 7.6; h = satir * 3.7
    cam.ortho_scale = max(w, h * 1.0)
    co.location = (w / 2 - 1.95, -30, -(h / 2) + 1.85); co.rotation_euler = (math.radians(90), 0, 0)
    for rot, en, renk in (((50, 10, 30), 3.5, (1, .93, .85)), ((70, 0, -120), 2.2, (.5, .7, 1)), ((-60, 0, 20), .7, (1, .5, .3))):
        l = bpy.data.lights.new('g', 'SUN'); l.energy = en; l.color = renk
        lo = bpy.data.objects.new('g', l); lo.rotation_euler = [math.radians(a) for a in rot]; sc.collection.objects.link(lo)
    wd = bpy.data.worlds.new('d'); sc.world = wd
    try:
        wd.use_nodes = True
        bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.10, .12, .16, 1)
    except Exception:
        pass
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = True
    try:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
        for d in p.devices: d.use = d.type == 'OPTIX'
        sc.cycles.device = 'GPU'
    except Exception as e:
        print('GPU yok:', e)
    sc.view_settings.view_transform = 'AgX'
    sc.render.resolution_x = 1600; sc.render.resolution_y = int(1600 * h / w) if w >= h else 1600
    sc.render.filepath = dosya
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    onz = '--onizle' in arg
    secim = [a for a in arg if not a.startswith('--')]
    temizle()
    adlar = [a for a, (g, _) in MODELLER.items() if not secim or g in secim or a in secim]
    for ad in adlar:
        t = time.time()
        m = Model(ad)
        MODELLER[ad][1](m)
        ob = m.bitir()
        v, u = disa_aktar(ob, os.path.join(CIKTI, ad + '.bin'))
        print(f'MODEL {ad:14s} kose={v:6d} ucgen={u:6d} boy={tuple(round(d, 1) for d in ob.dimensions)} {time.time() - t:.1f}s')
    etiket = '_'.join(secim) or 'hepsi'
    if onz:
        onizle(adlar, os.path.join(CIKTI, f'onizleme_{etiket}.png'))
    else:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(KOK, 'blender', f'{etiket}.blend'))
