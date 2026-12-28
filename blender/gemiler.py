# OLAY UFKU - oyuncu gemileri. Koyu iskeletin üstüne ayrı zırh plakaları oturur; kanat, kanatçık, dümen, namlu, hava freni,
# lüle yaprağı ve türbin ayrı modeldir, oyunda mafsallarından döner (src/iskelet.js).
# Bütün parçalar gemi eksenlerinde, yerli yerinde modellenir; m.mafsal dışa aktarırken başlangıç noktası olur.
import math
from mathutils import Vector
from araclar import model, MODELLER, Yuzey, Kanat, matris

sin, cos, rad = math.sin, math.cos, math.radians


def cift(fn):
    """sağ parçayı bir kez yaz, sol eşi aynalanarak üretilsin: ad -> adR, adL"""
    for ek, y in (('R', 1), ('L', -1)):
        def uret(m, y=y):
            m.yon = y; fn(m)
        MODELLER[fn.__name__ + ek] = ('gemi', uret)
    return fn


def plakalar(m, yz, dizi, ayna=True, **ek):
    """dizi: [(y0, y1, v0, v1, malzeme[, ek ayarlar])]"""
    for d in dizi:
        k = dict(ek); k.update(d[5] if len(d) > 5 else {}); k.setdefault('ayna', ayna)
        n = max(2, int(abs((d[0] if not callable(d[0]) else d[0](.5)) - (d[1] if not callable(d[1]) else d[1](.5))) / .16)); a = abs((d[2](.5) if callable(d[2]) else d[2]) - (d[3](.5) if callable(d[3]) else d[3]))
        m.plaka(yz, (d[0], d[1]), (d[2], d[3]), mat=d[4], nu=min(9, n), nv=max(2, int(a / 13)), **k)


def lule(m, x, z, y, r, L, ayna=True, seg=28):
    """motorun arka ucu: kabartmalı yaka, yanma odası, alev tutucu halkalar. Yaprak, türbin ve alev diski ayrı modeldir"""
    m.torna([(r * .90, y + L * .32), (r * 1.05, y + L * .30), (r * 1.07, y + L * .12), (r * 1.01, y + L * .10), (r * 1.01, y + L * .03), (r * 1.05, y + L * .02), (r * 1.05, y - L * .06), (r * .94, y - L * .08),
             (r * .90, y + L * .02), (r * .84, y + L * .9), (r * .84, y + L * 1.1), (0, y + L * 1.1)], seg, 'koyu', (x, 0, z), ayna=ayna, matfn=lambda c, n: 'siyah' if math.hypot(c.x - x, c.z - z) < r * .93 else 'gri' if c.y < y + L * .11 else 'koyu')
    for i in range(16):
        a = i * math.pi / 8
        m.kutu((r * .10, L * .15, r * .06), (x + cos(a) * r * 1.075, y + L * .21, z + sin(a) * r * 1.075), (0, 90 - math.degrees(a), 0), 'gri', .006, ayna=ayna)
    for q, t in ((.66, .036), (.36, .03)):
        m.halka(r * q, r * t, (x, y + L * .30, z), mat='bakir', seg=22, ks=6, ayna=ayna)
    for i in range(6):
        a = i * math.pi / 3 + .3
        m.boru([(x + cos(a) * r * q, y + L * .31, z + sin(a) * r * q) for q in (.14, .86)], r * .022, 'metal', 5, ayna)


def namlu_yivi(m, x, y0, y1, z, r):
    """soğutma delikli namlu"""
    m.torna([(0, y0), (r, y0), (r, y1 - .34), (r * 1.55, y1 - .32), (r * 1.55, y1 - .02), (r * 1.25, y1), (r * .72, y1), (r * .66, y1 - .25), (0, y1 - .25)], 14, 'metal', (x, 0, z), matfn=lambda c, n: 'siyah' if c.y > y1 - .3 and math.hypot(c.x - x, c.z - z) < r * .9 else 'metal')
    n = int((y1 - y0 - .45) / .13)
    for i in range(n):
        m.halka(r * 1.18, r * .2, (x, y0 + .1 + i * .13, z), mat='koyu', seg=12, ks=5)
    for i in range(4):
        a = i * math.pi / 2 + .78
        m.kutu((r * .5, .16, r * .4), (x + cos(a) * r * 1.5, y1 - .16, z + sin(a) * r * 1.5), (0, 90 - math.degrees(a), 0), 'siyah', .004)


# ================================================================ ORTAK HAREKETLİ PARÇALAR (birim yarıçap, oyunda ölçeklenir)
@model('gemi')
def g_yaprak(m):  # lüle yaprağı: mafsalı başlangıçta, geriye (-Y) uzanır, dışa bakan yüz +Z
    m.asinma = True
    m.levha([(-.205, 0), (-.215, -.22), (-.165, -.86), (-.125, -1.0), (.125, -1.0), (.165, -.86), (.215, -.22), (.205, 0)], .05, 'gri', pah=.012, matfn=lambda c, n: 'siyah' if n.z < -.5 else 'gri')
    m.kutu((.10, .66, .07), (0, -.40, .045), mat='koyu', pah=.018, ust=(.6, .85))
    m.kutu((.30, .09, .06), (0, -.86, .022), mat='beyaz', pah=.012)
    m.silindir(.045, .36, (0, -.01, .02), (0, 0, 90), 'koyu', 8)


@model('gemi')
def g_turbin(m):  # egzoz türbini: alevin önünde döner
    m.asinma = True
    m.torna([(0, -.26), (.10, -.22), (.17, -.08), (.18, .06), (0, .08)], 16, 'metal')
    for i in range(11):
        a = i * 360 / 11
        m.levha([(.14, .10), (.90, .05), (.92, -.05), (.14, -.12)], .03, 'koyu', don=(38, a, 0), pah=.006)
    m.halka(.93, .03, mat='bakir', seg=30, ks=6)


@model('gemi')
def g_pervane(m):  # hava alığı pervanesi: önden görünür
    m.torna([(0, .30), (.07, .24), (.17, .08), (.20, -.05), (0, -.06)], 18, 'metal', matfn=lambda c, n: 'vurgu' if .1 < c.y < .2 else 'metal')
    for i in range(16):
        a = i * 360 / 16
        m.levha([(.16, .07), (.55, .10), (.96, .06), (.96, -.05), (.16, -.07)], .022, 'gri', don=(42, a, 0), pah=.004)


@model('gemi')
def g_yanma(m):  # yanma odasındaki ışık
    m.torna([(0, 0), (1, 0), (1, .02), (0, .02)], 24, 'isik')


@model('gemi')
def g_lamba(m):
    m.kure(1, mat='isik', bol=2, olcek=(.7, 1.5, .7))


@model('gemi')
def g_kanatcik(m):  # soğutucu panjur: ekseni x
    m.asinma = True
    m.levha([(-.5, .06), (.5, .06), (.5, -.94), (-.5, -.94)], .09, 'koyu', pah=.02)
    m.kutu((.92, .05, .03), (0, -.88, .05), mat='metal', pah=.01)


@model('gemi')
def g_kor(m):  # panjurun altındaki ısı peteği
    m.kutu((1, 1, .1), (0, 0, 0), mat='siyah', pah=.02)
    for i in range(5):
        m.kutu((.9, .10, .06), (0, -.4 + i * .2, .05), mat='isik', pah=.015)


@model('gemi')
def g_iticici(m):  # yön iticisi memesi
    m.torna([(0, 0), (.6, 0), (.6, .3), (1, .9), (.86, .92), (.42, .4), (0, .4)], 12, 'koyu', matfn=lambda c, n: 'siyah' if math.hypot(c.x, c.z) < .5 and c.y > .3 else 'metal')


# ================================================================ KIRLANGIÇ
G1 = Yuzey([(3.75, .045, .04, -.10, 2.1), (3.35, .16, .105, -.085, 2.3), (2.75, .285, .185, -.055, 2.5), (2.05, .40, .265, -.015, 2.7), (1.25, .50, .345, .025, 3.0), (.3, .60, .41, .05, 3.2), (-.7, .66, .455, .06, 3.2), (-1.7, .62, .43, .06, 3.2), (-2.5, .50, .35, .06, 3.0)])
N1 = Yuzey([(1.32, .375, .365, .0, 5.5), (.95, .395, .385, .0, 4.6), (.3, .445, .435, .0, 3.4), (-.6, .495, .49, .0, 2.4), (-1.5, .50, .50, .0, 2.05), (-2.3, .465, .465, .0, 2.0)], (.99, 0, .03))
K1 = [(1.36, -.13, .56, -1.78, .27), (1.53, -.15, .60, -1.60, .255), (1.535, -.151, .60, -1.20, .255), (2.0, -.215, .74, -.83, .215), (2.5, -.28, .92, -.42, .175), (2.94, -.34, 1.12, -.07, .15), (2.945, -.341, 1.12, -.34, .15), (3.55, -.42, 1.46, .13, .10)]
F1 = (0, -66, 0)      # kuyruk yüzgeci: açıklık ekseni yukarı ve dışa
F1Y = (.74, 0, .34)


@model('gemi')
def gemi1(m):  # KIRLANGIÇ: dengeli, ileri ok kanatlı
    m.asinma = True
    m.govde(G1.sik(26), 28, 'koyu')
    # burun: sonda, algılayıcı, halka
    m.torna([(0, 4.35), (.012, 4.33), (.014, 4.0), (.026, 3.98), (.034, 3.72), (0, 3.70)], 10, 'metal', (0, 0, -.10))
    m.kure(.075, (0, 3.05, -.27), 'cam', (1, 1.5, 1), 2)
    m.kutu((.17, .34, .10), (0, 2.95, -.225), mat='gri', pah=.02, on=(.5, .6))
    egik = lambda a, b: (lambda t: a + (b - a) * t)
    plakalar(m, G1, [
        (3.42, 3.06, 6, 84, 'beyaz'), (3.42, 3.06, -84, 0, 'gri'),
        (3.03, 2.40, 8, 86, 'beyaz'), (3.03, 2.62, -46, 4, 'beyaz'), (2.58, 2.40, -84, 4, 'gri'),
        (2.36, 2.10, 2, 86, 'vurgu'), (2.36, 2.10, -60, -2, 'vurgu'),
        (2.06, 1.42, -8, egik(38, 48), 'beyaz'), (1.38, .62, -8, 47, 'beyaz'), (.58, -.36, 4, 50, 'beyaz'),
        (2.06, 1.30, -84, -12, 'gri'), (1.26, .30, -84, -12, 'koyu'), (.26, -.9, -84, -20, 'gri'), (-.94, -2.2, -84, -20, 'koyu'),
        (-.40, -.62, 8, 74, 'vurgu', {'kalin': .034}), (-1.62, -2.36, 8, 74, 'beyaz'), (-.66, -1.58, 8, 40, 'gri', {'kalin': .02}),
    ])
    # kokpit: cam, çerçeve, boydan kiriş
    cam = Yuzey([(2.16, .035, .02, .20, 2.1), (1.8, .175, .145, .255, 2.1), (1.3, .262, .262, .305, 2.1), (.7, .29, .315, .355, 2.1), (.1, .25, .27, .41, 2.1), (-.46, .15, .16, .47, 2.1)])
    m.govde(cam.sik(18), 24, 'cam', yumusak=60)
    for y, en in ((1.62, .05), (.88, .06), (.08, .07)):
        w, h, z, p = cam.ara(y)
        m.govde([(y + en / 2, w + .004, h + .004, z, p), (y + en / 3, w + .02, h + .02, z, p), (y - en / 3, w + .02, h + .02, z, p), (y - en / 2, w + .004, h + .004, z, p)], 24, 'koyu', yumusak=30)
    m.boru([cam.nokta(y, 90) + Vector((0, 0, .004)) for y in (2.05, 1.8, 1.5, 1.2, .9, .6, .3, 0, -.3)], .016, 'koyu', 6)
    m.boru([cam.nokta(y, 26 - y * 4) + Vector((.008, 0, 0)) for y in (2.0, 1.6, 1.2, .8, .4, 0, -.35)], .024, 'gri', 6, True)
    # sırt: omurga, ışık şeridi, soğutma dilimleri
    m.kutu((.30, 2.25, .26), (0, -1.28, .55), mat='koyu', pah=.03, on=(.5, .55), ust=(.62, .96))
    for y0, y1, mt in ((-.42, -.92, 'beyaz'), (-.96, -1.10, 'vurgu'), (-1.14, -1.62, 'beyaz'), (-1.66, -2.28, 'beyaz')):
        for s in (1, -1): m.kutu((.075, y0 - y1, .20), (s * .125, (y0 + y1) / 2, .585), (0, s * 16, 0), mt, .012)
    m.kutu((.07, 1.62, .05), (0, -1.35, .69), mat='isik2', pah=.012)
    for i in range(3): m.kutu((.12, .05, .07), (0, -.62 - i * .6, .70), mat='koyu', pah=.01)
    m.torna([(.022, 0), (.014, .34), (0, .35)], 6, 'metal', (0, -.36, .66), (68, 0, 0))
    # hava freni yuvası
    for y in (-.80, -1.02, -1.24, -1.46):
        p = G1.nokta(y, 57); m.kutu((.24, .10, .05), (p.x, y, p.z - .01), (0, 33, 0), 'metal', .012, ayna=True)
    # hava alığı ve motor kaportası
    egim = lambda v: Vector((v.x, v.y + (.42 * (v.z - .03) / .36 if v.y > .9 else 0) * min(1, (v.y - .9) / .42 if v.y > .9 else 0), v.z))
    m.govde(N1.sik(20), 28, 'koyu', yer=N1.yer, kapak=(False, True), bicim=egim, ayna=True)
    m.govde([(1.30, .378, .368, 0, 5.5), (1.385, .372, .362, 0, 5.5), (1.40, .345, .335, 0, 5.5), (1.36, .328, .318, 0, 5.5), (.95, .315, .305, 0, 4.5), (.42, .325, .325, 0, 2.2), (.40, .32, .32, 0, 2.1)], 28, 'siyah', yer=N1.yer, kapak=(False, True), bicim=egim, ayna=True,
            matfn=lambda c, n: 'metal' if c.y > 1.30 else 'siyah')
    m.kutu((.028, .50, .60), (.99, .92, .03), (0, 0, 0), 'gri', .006, ayna=True)
    plakalar(m, N1, [
        (.86, .54, 4, 86, 'beyaz'), (.86, .54, 94, 172, 'beyaz'), (.86, .54, -86, 0, 'gri'),
        (.50, .28, -40, 86, 'vurgu', {'kalin': .036}), (.50, .28, 94, 150, 'vurgu', {'kalin': .036}),
        (.24, -.74, 2, 62, 'beyaz'), (.24, -.74, 66, 112, 'beyaz', {'kalin': .034}), (.24, -.74, 116, 160, 'beyaz'), (.24, -.74, -86, -30, 'gri'),
        (-.78, -1.72, 2, 56, 'beyaz'), (-.78, -1.72, 124, 165, 'beyaz'), (-.78, -1.72, -86, -30, 'koyu'), (-.78, -.92, 60, 120, 'gri'), (-1.60, -1.72, 60, 120, 'gri'),
        (-1.77, -2.18, 4, 86, 'beyaz', {'kalin': .02}), (-1.77, -2.18, 94, 172, 'beyaz', {'kalin': .02}), (-1.77, -2.18, -86, -4, 'koyu', {'kalin': .02}),
    ])
    lule(m, .99, .03, -2.42, .47, .55)
    # gövde ile motor arası dolgu, borular, kablo demeti
    m.kutu((.60, 1.9, .34), (.62, -1.1, .02), mat='koyu', pah=.04, on=(.8, .7), ayna=True)
    m.boru([(.60, -.55, .36), (.68, -.9, .42), (.66, -1.5, .42), (.76, -2.05, .37)], .032, 'bakir', ayna=True)
    m.boru([(.57, -.6, .42), (.60, -1.0, .45), (.58, -1.6, .44), (.64, -2.15, .36)], .022, 'metal', ayna=True)
    m.ayrinti((.52, .72), (-2.2, -.7), .30, 9, 3, (.06, .15), (.03, .05), ayna=True)
    m.ayrinti((-.3, .3), (-2.2, -1.0), -.41, 9, 5, (.08, .22), (.02, .04))
    # kuyruk yüzgeci (dümen ayrı)
    f = Kanat([(0, 0, -1.30, -2.32, .15), (.55, 0, -1.68, -2.42, .11), (1.22, 0, -2.13, -2.52, .07)], F1Y, F1)
    m.kanat(f, 'beyaz', ayna=True, matfn=lambda c, n: 'vurgu' if c.z > 1.14 else 'beyaz')
    for yz in (1, -1):
        f.yuz = yz; m.plaka(f, (.06, .52), (.16, .90), .014, 'beyaz', .008, 4, 3, .01, True); m.plaka(f, (.56, .74), (.14, .90), .014, 'gri', .008, 2, 3, .01, True)
    p = matris(F1Y, F1) @ Vector((1.25, -2.34, 0)); m.kutu((.07, .52, .07), p, (0, 24, 0), 'koyu', .015, ayna=True)
    # alt yüzgeç, kuyruk konisi
    m.levha([(-1.5, 0), (-2.15, -.46), (-2.55, -.46), (-2.45, 0)], .07, 'koyu', (.55, 0, -.30), (0, -28, 0), .018, True, 'yz')
    m.kutu((.72, .34, .40), (0, -2.52, .06), mat='koyu', pah=.05, arka=(.8, .8)); m.kutu((.50, .05, .20), (0, -2.70, .07), mat='siyah', pah=.015)
    m.kutu((.42, .04, .07), (0, -2.725, .07), mat='isik', pah=.01)
    for s in (.15, -.01): m.kutu((.52, .06, .025), (0, -2.72, s), mat='metal', pah=.006)


@cift
def g1_kanat(m):  # ana kanat: kökünden esner ve geriye süpürülür
    m.asinma = True; m.mafsal = (1.36, -.5, -.13)
    k = Kanat(K1, kn=9)
    m.kanat(k, 'beyaz', matfn=lambda c, n: 'metal' if n.y > .55 else 'koyu' if n.z < -.25 else 'beyaz')
    for u, v, mt in (((.17, .30), (.10, .92), 'gri'), ((.31, .56), (.09, .48), 'beyaz'), ((.31, .56), (.52, .95), 'beyaz'), ((.575, .70), (.08, .95), 'vurgu'), ((.88, .97), (.10, .88), 'beyaz')):
        m.plaka(k, u, v, .016, mt, .008, 4, 4, .01)
    k.yuz = -1; m.plaka(k, (.31, .70), (.12, .9), .016, 'gri', .008, 5, 4, .01); k.yuz = 1
    m.kutu((1.30, .10, .05), (2.16, -.90, -.13), (0, 7.5, 41), 'koyu', .012)          # kanatçık menteşesi
    for x, y in ((1.80, -.72), (2.62, -.10)): m.kutu((.07, .44, .10), (x, y, -.12 - (x - 1.3) * .125), (0, 8, 0), 'metal', .015)
    m.boru([(1.42, .30, .03), (1.9, .46, -.04), (2.5, .70, -.12), (3.2, 1.02, -.24)], .018, 'bakir')
    # füze yuvası
    m.kutu((.24, 1.0, .20), (2.12, .28, -.42), mat='koyu', pah=.04, on=(.8, .7), arka=(.85, .8), seg=2)
    for i in (-1, 1): m.torna([(0, .5), (.045, .44), (.06, .3), (.06, -.4), (0, -.42)], 10, 'beyaz', (2.12 + i * .13, .42, -.47), matfn=lambda c, n: 'vurgu' if .62 < c.y < .76 else 'beyaz')
    # kanat ucu top yuvası
    m.kutu((.30, 1.42, .28), (3.62, .52, -.43), mat='koyu', pah=.05, on=(.72, .72), arka=(.6, .6), seg=2)
    m.kutu((.25, .62, .06), (3.62, .44, -.275), mat='beyaz', pah=.014, on=(.85, 1)); m.kutu((.06, .56, .20), (3.775, .46, -.43), mat='vurgu', pah=.014)
    m.kutu((.05, .50, .04), (3.62, .42, -.235), mat='isik2', pah=.008)
    m.torna([(.085, 0), (.11, .02), (.11, .16), (.085, .18)], 14, 'gri', (3.62, 1.16, -.43))


@cift
def g1_kanatcik(m):  # arka kenar kanatçığı
    m.asinma = True; m.mafsal = (2.24, -.635, -.245); m.eksen = (1.405, 1.13, -.19)
    k = Kanat([(1.56, -.153, -1.13, -1.58, .15), (2.0, -.215, -.78, -1.20, .13), (2.5, -.28, -.37, -.78, .11), (2.92, -.338, -.03, -.41, .09)], arka=.16)
    m.kanat(k, 'beyaz', matfn=lambda c, n: 'gri' if n.z < -.25 else 'beyaz'); m.plaka(k, (.06, .94), (.30, .62), .010, 'vurgu', .006, 5, 2, .008)


@cift
def g1_top(m):  # kanat ucu topu: atışta geri teper
    m.asinma = True; m.mafsal = (3.62, 1.2, -.43); namlu_yivi(m, 3.62, .9, 2.42, -.43, .062)


@cift
def g1_kanard(m):  # burun kanatçığı
    m.asinma = True; m.mafsal = (.42, 1.66, -.02); m.eksen = (1, 0, .04)
    k = Kanat([(.38, -.02, 1.98, 1.42, .07), (.75, -.005, 1.78, 1.34, .05), (1.14, .012, 1.52, 1.26, .03)])
    m.kanat(k, 'beyaz', matfn=lambda c, n: 'vurgu' if c.x > .92 else 'beyaz'); m.silindir(.06, .1, (.42, 1.66, -.02), (0, 0, 90), 'metal', 10)


@cift
def g1_dumen(m):  # kuyruk dümeni
    m.asinma = True; M = matris(F1Y, F1); m.mafsal = M @ Vector((.55, -2.44, 0)); m.eksen = M.to_3x3() @ Vector((1, -.13, 0))
    k = Kanat([(.06, 0, -2.36, -2.78, .10), (.55, 0, -2.44, -2.80, .08), (1.10, 0, -2.53, -2.78, .055)], F1Y, F1, arka=.16)
    m.kanat(k, 'beyaz', matfn=lambda c, n: 'vurgu' if c.z > 1.0 else 'beyaz')


@cift
def g1_fren(m):  # sırt hava freni: öndeki menteşesinden kalkar
    m.asinma = True; p = G1.nokta(-.66, 57); m.mafsal = tuple(p); m.eksen = (cos(rad(-33)), 0, sin(rad(-33)))
    m.plaka(G1, (-.66, -1.58), (42, 73), .034, 'beyaz', .012, 6, 3, .0)
    for y in (-.95, -1.3): q = G1.nokta(y, 57); m.kutu((.20, .05, .03), (q.x, y, q.z + .045), (0, 33, 0), 'vurgu', .008)


# ================================================================ ATMACA
G2 = Yuzey([(4.55, .03, .025, -.05, 2.0), (4.0, .10, .07, -.05, 2.2), (3.2, .19, .135, -.03, 2.4), (2.2, .29, .205, .0, 2.6), (1.4, .37, .26, .015, 2.8), (.4, .48, .345, .04, 2.8), (-.9, .585, .445, .06, 2.6), (-2.0, .60, .52, .06, 2.2), (-2.75, .585, .565, .06, 2.0)])
K2 = [(.44, .0, 1.55, -2.30, .24), (.95, .035, .62, -2.38, .21), (.955, .035, .62, -1.98, .21), (1.6, .08, -.18, -1.90, .16), (2.3, .13, -1.04, -1.88, .11), (2.305, .13, -1.04, -2.24, .11), (3.05, .19, -1.94, -2.52, .06)]
F2, F2Y = (0, -74, 0), (.40, 0, .42)


@model('gemi')
def gemi2(m):  # ATMACA: ince, hızlı, delta kanat, tek büyük motor
    m.asinma = True
    m.govde(G2.sik(28), 28, 'koyu')
    m.torna([(0, 5.25), (.010, 5.23), (.012, 4.9), (.022, 4.88), (.028, 4.5), (0, 4.48)], 10, 'metal', (0, 0, -.05))
    plakalar(m, G2, [
        (4.0, 3.30, 6, 84, 'gri'), (4.0, 3.30, -84, 0, 'koyu'), (3.26, 2.42, -10, 74, 'gri'), (3.26, 2.42, 78, 102, 'vurgu', {'ayna': False}), (3.26, 2.42, -84, -14, 'koyu'),
        (2.38, 1.76, -10, 44, 'gri'), (1.72, 1.46, -30, 46, 'vurgu', {'kalin': .034}), (1.42, .50, 4, 48, 'gri'), (.46, -.30, 10, 50, 'gri'), (1.72, .50, -84, -34, 'koyu'), (.46, -1.0, -84, -20, 'gri'), (-1.04, -2.3, -84, -20, 'koyu'),
        (-.34, -.52, 12, 78, 'vurgu', {'kalin': .034}), (-1.56, -2.10, 16, 80, 'gri'), (-2.14, -2.62, 6, 84, 'gri', {'kalin': .02}), (-2.14, -2.62, -84, 0, 'gri', {'kalin': .02}),
    ])
    cam = Yuzey([(2.42, .03, .02, .165, 2.1), (1.9, .155, .135, .215, 2.1), (1.2, .215, .225, .295, 2.1), (.4, .205, .23, .37, 2.1), (-.32, .10, .11, .43, 2.1)])
    m.govde(cam.sik(18), 24, 'cam', yumusak=60)
    for y, en in ((1.55, .05), (.62, .06)):
        w, h, z, p = cam.ara(y); m.govde([(y + en / 2, w + .004, h + .004, z, p), (y + en / 3, w + .018, h + .018, z, p), (y - en / 3, w + .018, h + .018, z, p), (y - en / 2, w + .004, h + .004, z, p)], 24, 'koyu', yumusak=30)
    m.boru([cam.nokta(y, 90) + Vector((0, 0, .003)) for y in (2.3, 1.9, 1.5, 1.1, .7, .3, -.1)], .014, 'koyu', 6)
    # yanak hava alıkları
    m.govde([(1.30, .10, .19, 0, 4), (1.34, .085, .17, 0, 4), (1.28, .075, .16, 0, 4), (.7, .07, .15, 0, 4)], 20, 'siyah', yer=(.47, 0, -.02), kapak=(False, True), ayna=True, matfn=lambda c, n: 'metal' if c.y > 1.26 else 'siyah')
    m.govde([(1.30, .10, .19, 0, 4), (.6, .15, .24, .01, 3.4), (-.4, .15, .26, .03, 3), (-1.6, .04, .16, .05, 3)], 20, 'gri', yer=(.47, 0, -.02), kapak=(False, True), ayna=True, matfn=lambda c, n: 'vurgu' if .86 < c.y < 1.1 else 'gri', yumusak=40)
    # sırt
    m.kutu((.16, 1.7, .26), (0, -1.18, .56), mat='koyu', pah=.03, on=(.45, .4), ust=(.7, .95)); m.kutu((.05, 1.2, .05), (0, -1.25, .70), mat='isik2', pah=.01)
    for y in (-.70, -.95, -1.20, -1.42):
        p = G2.nokta(y, 58); m.kutu((.20, .10, .05), (p.x, y, p.z - .01), (0, 32, 0), 'metal', .012, ayna=True)
    m.ayrinti((-.25, .25), (-1.9, -.6), -.44, 9, 11, (.06, .18), (.02, .04))
    m.boru([(.40, -.5, .30), (.47, -1.0, .36), (.47, -1.7, .40), (.44, -2.3, .42)], .026, 'bakir', ayna=True)
    lule(m, 0, .06, -2.95, .585, .62, False, 32)
    # kuyruk
    f = Kanat([(0, 0, -1.45, -2.62, .13), (.7, 0, -2.0, -2.80, .09), (1.42, 0, -2.52, -2.96, .055)], F2Y, F2)
    m.kanat(f, 'gri', ayna=True, matfn=lambda c, n: 'vurgu' if c.z > 1.42 else 'gri')
    for yz in (1, -1): f.yuz = yz; m.plaka(f, (.08, .62), (.18, .88), .012, 'gri', .008, 4, 3, .01, True)
    p = matris(F2Y, F2) @ Vector((1.44, -2.76, 0)); m.kutu((.055, .5, .055), p, (0, 16, 0), 'koyu', .012, ayna=True)
    m.levha([(-1.7, 0), (-2.3, -.55), (-2.75, -.55), (-2.6, 0)], .06, 'koyu', (.32, 0, -.40), (0, -24, 0), .016, True, 'yz')


@cift
def g2_kanat(m):
    m.asinma = True; m.mafsal = (.50, -.6, .0); k = Kanat(K2, kn=9)
    m.kanat(k, 'gri', matfn=lambda c, n: 'metal' if n.y > .5 else 'koyu' if n.z < -.25 else 'gri')
    for u, v, mt in (((.02, .15), (.22, .92), 'koyu'), ((.35, .49), (.08, .94), 'gri'), ((.52, .65), (.08, .94), 'vurgu'), ((.86, .97), (.08, .9), 'gri')): m.plaka(k, u, v, .014, mt, .008, 4, 5, .01)
    k.yuz = -1; m.plaka(k, (.36, .64), (.12, .9), .014, 'koyu', .008, 4, 5, .01)
    m.boru([(.62, 1.02, .06), (1.2, .12, .09), (1.9, -.72, .13), (2.7, -1.66, .18)], .014, 'bakir')
    # top yuvası
    m.kutu((.20, 2.2, .20), (1.35, .05, -.12), mat='koyu', pah=.035, on=(.6, .6), arka=(.6, .6), seg=2); m.kutu((.16, .8, .05), (1.35, .25, -.0), mat='gri', pah=.012); m.kutu((.04, .9, .04), (1.35, -.2, .03), mat='isik2', pah=.008)
    m.torna([(.075, 0), (.095, .02), (.095, .16), (.075, .18)], 14, 'gri', (1.35, 1.05, -.12))
    m.kutu((.09, .95, .09), (3.05, -2.12, .19), mat='koyu', pah=.02, on=(.5, .5))


@cift
def g2_kanatcik(m):
    m.asinma = True; m.mafsal = (1.62, -1.93, .08); m.eksen = (1, .07, .07)
    k = Kanat([(.98, .037, -1.94, -2.38, .12), (1.6, .08, -1.86, -2.34, .10), (2.28, .128, -1.84, -2.27, .07)], arka=.16)
    m.kanat(k, 'gri', matfn=lambda c, n: 'koyu' if n.z < -.25 else 'gri'); m.plaka(k, (.06, .94), (.35, .66), .009, 'vurgu', .005, 5, 2, .008)


@cift
def g2_top(m):
    m.asinma = True; m.mafsal = (1.35, 1.1, -.12); namlu_yivi(m, 1.35, .8, 2.38, -.12, .05)


@cift
def g2_dumen(m):
    m.asinma = True; M = matris(F2Y, F2); m.mafsal = M @ Vector((.7, -2.82, 0)); m.eksen = M.to_3x3() @ Vector((1, -.24, 0))
    k = Kanat([(.10, 0, -2.67, -3.10, .09), (.7, 0, -2.82, -3.20, .07), (1.32, 0, -2.96, -3.24, .045)], F2Y, F2, arka=.16); m.kanat(k, 'gri', matfn=lambda c, n: 'vurgu' if c.z > 1.42 else 'gri')


@cift
def g2_fren(m):
    m.asinma = True; p = G2.nokta(-.56, 58); m.mafsal = tuple(p); m.eksen = (cos(rad(-32)), 0, sin(rad(-32))); m.plaka(G2, (-.56, -1.52), (42, 74), .032, 'gri', .012, 6, 3, .0)
    q = G2.nokta(-1.0, 58); m.kutu((.18, .05, .03), (q.x, -1.0, q.z + .042), (0, 32, 0), 'vurgu', .008)


@cift
def g2_kanard(m):
    m.asinma = True; m.mafsal = (.28, 2.2, .0); m.eksen = (1, 0, .05)
    k = Kanat([(.24, .0, 2.55, 1.95, .055), (.6, .018, 2.22, 1.86, .04), (.98, .036, 1.88, 1.70, .024)]); m.kanat(k, 'gri', matfn=lambda c, n: 'vurgu' if c.x > .78 else 'gri'); m.silindir(.05, .1, (.28, 2.2, 0), (0, 0, 90), 'metal', 10)


# ================================================================ BALYOZ
G3 = Yuzey([(2.75, .36, .20, -.08, 5), (2.3, .54, .33, -.05, 5), (1.6, .68, .44, .0, 5), (.6, .80, .53, .03, 5), (-.6, .90, .60, .05, 5), (-1.7, .92, .62, .06, 5), (-2.55, .78, .52, .06, 5)])
N3 = Yuzey([(1.18, .40, .72, 0, 7), (.6, .47, .80, 0, 6), (-.4, .50, .86, 0, 5), (-1.5, .50, .90, 0, 4.4), (-2.1, .47, .88, 0, 4)], (1.42, 0, 0))


@model('gemi')
def gemi3(m):  # BALYOZ: ağır, dört motor, kalın zırh
    m.asinma = True
    m.govde(G3.sik(20), 32, 'koyu', yumusak=30)
    kl = {'kalin': .055, 'pah': .02}
    plakalar(m, G3, [
        (2.62, 2.10, 30, 86, 'beyaz', kl), (2.62, 2.10, -24, 24, 'gri', kl), (2.62, 2.10, -86, -30, 'gri', kl), (2.05, 1.62, 38, 60, 'beyaz', kl), (2.05, 1.62, -30, 32, 'beyaz', kl), (2.05, .8, -86, -36, 'koyu', kl),
        (1.57, 1.32, -30, 56, 'vurgu', {'kalin': .065, 'pah': .02}), (1.27, .30, -30, 56, 'beyaz', kl), (.24, -.30, 34, 62, 'beyaz', kl), (.75, -.9, -86, -36, 'gri', kl), (-.95, -2.4, -86, -36, 'koyu', kl),
        (-.36, -.62, 32, 74, 'vurgu', {'kalin': .065, 'pah': .02}), (-1.72, -2.42, 32, 74, 'beyaz', kl),
    ])
    cam = Yuzey([(2.02, .16, .05, .27, 3), (1.6, .27, .17, .34, 3), (.9, .345, .265, .42, 3), (.2, .305, .245, .52, 3), (-.22, .2, .12, .59, 3)])
    m.govde(cam.sik(16), 24, 'cam', yumusak=60)
    for y, en in ((1.5, .08), (.82, .08), (.16, .09)):
        w, h, z, p = cam.ara(y); m.govde([(y + en / 2, w + .004, h + .004, z, p), (y + en / 3, w + .035, h + .035, z, p), (y - en / 3, w + .035, h + .035, z, p), (y - en / 2, w + .004, h + .004, z, p)], 24, 'koyu', yumusak=30)
    m.boru([cam.nokta(y, 90) for y in (1.95, 1.6, 1.25, .9, .55, .2, -.1)], .034, 'koyu', 6); m.boru([cam.nokta(y, 40) for y in (1.95, 1.6, 1.25, .9, .55, .2, -.1)], .026, 'gri', 6, True)
    # çene zırhı ve algılayıcılar
    m.kutu((.62, .5, .20), (0, 2.42, -.34), mat='beyaz', pah=.04, on=(.7, .6)); m.kure(.10, (.24, 2.72, -.14), 'cam', (1, 1.2, 1), 2, True)
    for s in (.12, -.12): m.kutu((.40, .06, .05), (0, 2.80, -.08 + s * .5), mat='metal', pah=.01)
    # sırt: reaktör kapağı
    m.kutu((.52, 1.9, .36), (0, -1.25, .74), mat='koyu', pah=.05, on=(.7, .5), ust=(.8, .95)); m.kutu((.12, 1.4, .06), (0, -1.3, .94), mat='isik2', pah=.014)
    for y0, y1, mt in ((-.42, -.95, 'beyaz'), (-1.0, -1.16, 'vurgu'), (-1.21, -2.1, 'beyaz')):
        for s in (1, -1): m.kutu((.13, y0 - y1, .30), (s * .215, (y0 + y1) / 2, .78), (0, s * 14, 0), mt, .02)
    for y in (-.8, -1.02, -1.24, -1.46): p = G3.nokta(y, 52); m.kutu((.30, .11, .06), (p.x, y, p.z - .01), (0, 6, 0), 'metal', .015, ayna=True)
    # motor blokları
    m.govde(N3.sik(16), 32, 'koyu', yer=N3.yer, kapak=(False, True), yumusak=30, ayna=True)
    for z in (.36, -.36):
        m.govde([(1.12, .36, .315, 0, 5), (1.26, .35, .305, 0, 5), (1.28, .32, .275, 0, 5), (1.2, .30, .255, 0, 5), (.5, .29, .27, 0, 2.4), (.48, .28, .28, 0, 2)], 28, 'siyah', yer=(1.42, 0, z), kapak=(False, True), ayna=True, matfn=lambda c, n: 'metal' if c.y > 1.18 else 'siyah')
    m.kutu((.80, .16, .10), (1.42, 1.14, 0), mat='metal', pah=.02, ayna=True)
    plakalar(m, N3, [
        (1.06, .66, -56, 56, 'beyaz', kl), (1.06, .66, 62, 118, 'beyaz', kl), (.60, .30, -56, 56, 'vurgu', {'kalin': .065, 'pah': .02}), (.60, .30, 62, 118, 'vurgu', {'kalin': .065, 'pah': .02}), (.24, -.70, 4, 54, 'beyaz', kl), (.24, -.70, -54, -4, 'beyaz', kl), (.24, -.70, 62, 118, 'beyaz', kl),
        (-.76, -1.86, 14, 54, 'beyaz', kl), (-.76, -1.86, -54, -14, 'beyaz', kl), (-.76, -.95, 62, 118, 'gri', kl), (-1.74, -1.9, 62, 118, 'gri', kl), (.6, -.70, -118, -62, 'gri', kl), (-.76, -1.86, -118, -62, 'koyu', kl),
    ])
    for z, r in ((.42, .40), (-.42, .37)): lule(m, 1.42, z, -2.22, r, .48, True, 24)
    m.boru([(.86, -.3, .52), (.94, -.9, .60), (.94, -1.7, .60), (1.02, -2.2, .52)], .045, 'bakir', ayna=True); m.boru([(.84, -.5, .60), (.86, -1.1, .68), (.86, -1.8, .66)], .03, 'metal', ayna=True)
    m.ayrinti((.80, 1.0), (-2.2, -.4), .50, 9, 21, (.08, .2), (.04, .06), ayna=True); m.ayrinti((-.45, .45), (-2.2, .4), -.62, 14, 8, (.1, .26), (.03, .05))
    # kuyruk ve arka panel
    f = Kanat([(0, 0, -1.45, -2.52, .20), (.5, 0, -1.92, -2.66, .15), (.98, 0, -2.28, -2.76, .10)], (.60, 0, .58), (0, -78, 0)); m.kanat(f, 'beyaz', ayna=True, matfn=lambda c, n: 'vurgu' if c.z > 1.32 else 'beyaz')
    for yz in (1, -1): f.yuz = yz; m.plaka(f, (.08, .62), (.18, .86), .02, 'gri', .01, 3, 3, .01, True)
    m.kutu((1.0, .16, .56), (0, -2.60, .06), mat='koyu', pah=.05); m.kutu((.84, .05, .10), (0, -2.69, .16), mat='isik', pah=.015); m.kutu((.84, .05, .05), (0, -2.69, -.06), mat='metal', pah=.01)


@cift
def g3_kanat(m):  # güdük kanat ve zırhlı uç
    m.asinma = True; m.mafsal = (1.86, -.4, 0)
    k = Kanat([(1.84, 0, .62, -1.62, .40), (2.2, 0, .70, -1.60, .36), (2.205, 0, .70, -1.12, .36), (3.0, 0, .78, -1.08, .26)], kn=9)
    m.kanat(k, 'beyaz', matfn=lambda c, n: 'metal' if n.y > .55 else 'koyu' if n.z < -.3 else 'beyaz')
    for u, v, mt in (((.03, .30), (.12, .90), 'gri'), ((.36, .62), (.10, .92), 'beyaz'), ((.66, .82), (.10, .92), 'vurgu')): m.plaka(k, u, v, .03, mt, .014, 4, 4, .01)
    m.kutu((.52, 2.3, .52), (3.18, .08, 0), mat='koyu', pah=.07, on=(.78, .78), arka=(.75, .75), seg=2)
    for y0, y1, mt in ((.98, .52, 'beyaz'), (.47, .30, 'vurgu'), (.25, -.65, 'beyaz')):
        for s in (1, -1): m.kutu((.46, y0 - y1, .07), (3.18, (y0 + y1) / 2, s * .27), mat=mt, pah=.02)
        m.kutu((.07, y0 - y1, .42), (3.45, (y0 + y1) / 2, 0), mat=mt, pah=.02)
    m.kutu((.05, .8, .07), (3.49, -.2, 0), mat='isik2', pah=.012)
    for dz in (.14, -.14): m.torna([(.10, 0), (.13, .02), (.13, .18), (.10, .20)], 14, 'gri', (3.18, 1.16, dz))


@cift
def g3_kanatcik(m):
    m.asinma = True; m.mafsal = (2.6, -1.14, 0); m.eksen = (1, 0, 0); k = Kanat([(2.23, 0, -1.08, -1.66, .22), (2.92, 0, -1.05, -1.58, .17)], arka=.2); m.kanat(k, 'beyaz', matfn=lambda c, n: 'gri' if n.z < -.25 else 'beyaz'); m.plaka(k, (.08, .92), (.35, .66), .016, 'vurgu', .008, 4, 2, .01)


@cift
def g3_top(m):
    m.asinma = True; m.mafsal = (3.18, 1.2, 0)
    for dz in (.14, -.14): namlu_yivi(m, 3.18, .9, 2.44, dz, .075)


@cift
def g3_dumen(m):
    m.asinma = True; Y, D = (.60, 0, .58), (0, -78, 0); M = matris(Y, D); m.mafsal = M @ Vector((.5, -2.68, 0)); m.eksen = M.to_3x3() @ Vector((1, -.24, 0))
    m.kanat(Kanat([(.06, 0, -2.56, -2.98, .13), (.5, 0, -2.68, -3.05, .11), (.90, 0, -2.76, -3.08, .08)], Y, D, arka=.18), 'beyaz', matfn=lambda c, n: 'vurgu' if c.z > 1.32 else 'beyaz')


@cift
def g3_fren(m):
    m.asinma = True; p = G3.nokta(-.66, 52); m.mafsal = tuple(p); m.eksen = (cos(rad(-6)), 0, sin(rad(-6))); m.plaka(G3, (-.68, -1.66), (36, 72), .06, 'beyaz', .02, 6, 3, .0)
    q = G3.nokta(-1.1, 52); m.kutu((.24, .07, .04), (q.x, -1.1, q.z + .07), (0, 6, 0), 'vurgu', .01)


# ================================================================ KIZIL AS (rakip pilot): Atmaca'nın kalıbı, kendi boyası ve süngüleriyle
AS_BOYA = {'gri': 'al', 'vurgu': 'beyaz', 'koyu': 'siyah', 'beyaz': 'al', 'bakir': 'koyu'}


@model('gemi')
def as_govde(m):
    m.boya = AS_BOYA; gemi2(m)
    for s in (0, 1):  # burun süngüleri ve yanak dişleri
        m.levha([(3.9, 0), (2.5, .0), (2.2, -.34), (2.7, -.30)], .05, 'vurgu', (.20 + s * .10, 0, -.06 - s * .05), (0, -34 - s * 26, 0), .012, True, 'yz')
    m.kutu((.03, .5, .03), (.235, 2.75, .02), (0, 0, 4), 'isik', .006, ayna=True)


for _p in ('kanat', 'kanatcik', 'top', 'dumen', 'fren', 'kanard'):
    for _y in 'RL':
        def _uret(m, fn=MODELLER['g2_' + _p + _y][1]):
            m.boya = AS_BOYA; fn(m)
        MODELLER['as_' + _p + _y] = ('gemi', _uret)


# ================================================================ YOL KAPISI: yaklaşınca pençeleri açılır, ortasında yolun simgesi döner
@model('gemi')
def yol_halka(m):
    m.asinma = True
    m.halka(4.35, .1, kare=(.40, .95), mat='koyu', seg=48)
    m.halka(4.06, .1, kare=(.06, .30), mat='isik', seg=48)
    for i in range(12):
        a = i * math.pi / 6; k = lambda r, y=0: (cos(a) * r, y, sin(a) * r)
        m.kutu((1.5, .86, .16), k(4.60), (0, 90 - math.degrees(a), 0), 'beyaz' if i % 2 else 'gri', .04, ust=(.92, .8))
        if i % 2 == 0:
            m.kutu((.62, 1.25, .46), k(4.72), (0, 90 - math.degrees(a), 0), 'koyu', .06, ust=(.7, .75), seg=2); m.kutu((.30, .5, .06), k(4.97), (0, 90 - math.degrees(a), 0), 'isik2', .015)
        else:
            m.kutu((.9, .16, .08), k(4.70, .2), (0, 90 - math.degrees(a), 0), 'vurgu', .015); m.silindir(.05, .9, k(4.72, -.1), (0, 0, 0), 'metal', 8)
        for y in (.44, -.44): m.kutu((.5, .10, .10), k(4.33, y), (0, 90 - math.degrees(a), 0), 'metal', .02)


@model('gemi')
def yol_pence(m):  # mafsal başlangıçta; +X içeri (merkeze) uzanır
    m.asinma = True
    m.levha([(-.10, -.34), (.55, -.30), (1.55, -.10), (2.0, .0), (1.55, .10), (.55, .30), (-.10, .34)], .20, 'gri', pah=.03, uc=lambda x, y: 1 - max(0, x) * .33)
    m.levha([(.15, -.20), (1.35, -.06), (1.35, .06), (.15, .20)], .30, 'vurgu', pah=.02, uc=lambda x, y: 1 - max(0, x) * .4)
    m.kutu((.9, .04, .05), (.75, 0, .13), mat='isik', pah=.01); m.silindir(.16, .8, (0, 0, 0), (0, 0, 0), 'koyu', 12)


# ================================================================ MEKİK: kayıp konvoyun yük gemisi (burnu +Y)
MK = Yuzey([(3.4, .22, .20, .1, 2.6), (3.0, .55, .44, .08, 2.8), (2.2, .74, .62, .05, 3.2), (1.5, .72, .62, .05, 4)])


@model('gemi')
def mekik(m):
    m.asinma = True
    m.govde(MK.sik(12), 26, 'koyu'); plakalar(m, MK, [(2.95, 2.45, -30, 28, 'beyaz'), (2.40, 1.62, -40, 84, 'beyaz'), (2.40, 1.62, -86, -46, 'gri')])
    m.kutu((.95, .10, .24), (0, 2.98, .34), (52, 0, 0), 'cam', .02); m.kutu((1.02, .9, .10), (0, 2.62, .60), (12, 0, 0), 'gri', .03)
    m.kutu((.34, 5.0, .34), (0, -.9, .06), mat='koyu', pah=.03)                               # omurga
    for i in range(12): m.kutu((.52, .07, .52), (0, 1.2 - i * .4, .06), mat='gri', pah=.015)
    for i, y in enumerate((.75, -.62, -1.99)):                                                  # yük kapları
        for s, z in ((1, .56), (1, -.46)):
            mt = ('vurgu', 'beyaz', 'gri')[(i + (z < 0)) % 3]; m.kutu((.86, 1.18, .82), (.60, y, z), mat=mt, pah=.05, ayna=True)
            for q in range(5): m.kutu((.90, .05, .70), (.60, y - .46 + q * .23, z), mat='koyu', pah=.01, ayna=True)
            m.kutu((.10, .5, .04), (.60, y, z + (.43 if z > 0 else -.43)), mat='isik2', pah=.008, ayna=True)
    m.kutu((1.5, .8, 1.3), (0, -3.3, .06), mat='koyu', pah=.08, on=(.7, .7), seg=2)
    for s in (1, -1): m.kutu((.10, .72, 1.1), (s * .80, -3.3, .06), mat='beyaz', pah=.03)
    for x, z in ((.42, .38), (.42, -.26)): lule(m, x, z, -3.95, .30, .40, True, 18); m.torna([(0, -3.60), (.24, -3.60), (.24, -3.62), (0, -3.63)], 16, 'isik', (x, 0, z), ayna=True)
    m.boru([(.0, 2.0, .68), (.0, 2.0, 1.2)], .03, 'metal'); m.kutu((.04, .5, .04), (0, 2.0, 1.2), mat='metal', pah=.008)


@model('gemi')
def mekik_canak(m):  # dönen çanak anten
    m.torna([(.05, 0), (.34, .10), (.52, .26), (.50, .28), (.32, .13), (.05, .04), (0, .04)], 20, 'beyaz', don=(-60, 0, 0)); m.boru([(0, .02, .02), (0, .2, .36)], .02, 'metal'); m.kure(.05, (0, .22, .38), 'isik', bol=2); m.silindir(.05, .3, (0, 0, -.15), (90, 0, 0), 'koyu', 8)
