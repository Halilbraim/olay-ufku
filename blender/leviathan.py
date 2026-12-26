# OLAY UFKU - Leviathan: buzun altında uyuyan ejder. Bütün parçalar SDF ile yontulur (bkz. sdf.py).
# Eksen: ileri +Y, yukarı +Z. Oyun parçaları ayrı ayrı oynatır: çene ikiye ayrılır, yele açılır, yüzgeç çırpar.
import math
import bmesh, bpy
import numpy as np
from mathutils import Vector
from araclar import model
from sdf import (V, kapsul, zincir, elips, kure, smin, smax, oy, ayna, gecis, gur, fbm, yont, zar, egri, grad)

SIRT, YAN, KARIN, BUZ, KEMIK, ET = V(.045, .085, .125), V(.10, .25, .33), V(.58, .70, .70), V(.76, .92, .98), V(.50, .54, .52), V(.36, .045, .10)
kar = lambda a, b, t: a * (1 - t[:, None]) + b * t[:, None]


def ten(P, N, s=1.0):
    """sırttan karna koyudan açığa ten + leke"""
    l = fbm(P, 1.1 * s, 3)
    c = kar(np.broadcast_to(YAN, P.shape), SIRT, gecis(-.15, .75, N[:, 2] + l * .9))
    c = kar(c, KARIN, gecis(-.25, -.85, N[:, 2] + l * .5))
    return c * (1 + l * .55)[:, None]


def isik_hatti(m, f, noktalar, r, mat='isik2', gom=.012, ayna_=True, n=6):
    """noktaları yüzeye izdüşürüp (Newton) üstüne ince ışık borusu döşer: köşe boyasından farklı olarak kenarı keskin kalır"""
    P = np.array(egri(noktalar, n), dtype=np.float32)
    for _ in range(6):
        g = grad(f, P, .02); P = P - (f(P) + gom)[:, None] * g / np.maximum((g * g).sum(1), .2)[:, None]
    m.boru([Vector(p) for p in P.tolist()], lambda t: r * (.35 + .65 * math.sin(math.pi * min(1, max(0, t))) ** .5), mat, 6, ayna=ayna_)


def egik_dis(m, kok, uc, r, geri=(0, -.12, 0), mat='dis', ayna_=False):
    """kıvrık diş: kökten uca incelen üç boğumlu boru"""
    k, u = Vector(kok), Vector(uc)
    o = (k + u) / 2 - Vector(geri)
    m.boru([k, (k + o) / 2, o, (o + u) / 2, u], lambda t: r * (1 - t) ** .75 + .006, mat, 7, ayna=ayna_)


# ================================================================ BAŞ
def bas_sdf(P0):
    P = ayna(P0)
    d = zincir(P, [(0, -3.6, -.25), (0, -2.2, -.05), (0, -1.0, .15)], [1.28, 1.42, 1.5])                       # boyun
    d = smin(d, elips(P, (0, -.55, .35), (1.55, 2.0, 1.22)), .5)                                              # kafatası
    d = smin(d, elips(P, (1.12, -.5, -.05), (.82, 1.55, .85)), .45)                                          # çene kası
    d = smin(d, zincir(P, [(.30, .9, .28), (.30, 2.6, .20), (.20, 4.15, .06)], [.92, .66, .46]), .55)         # burun
    d = smin(d, elips(P, (0, 4.35, .12), (.60, .52, .40)), .25)
    d = smin(d, zincir(P, [(.42, 3.7, .46), (.80, 2.6, .74), (1.30, 1.45, 1.14), (1.72, .1, 1.50), (2.05, -1.35, 1.72)], [.10, .20, .33, .36, .10]), .20)  # kaş
    d = smin(d, zincir(P, [(.52, 3.7, .02), (1.06, 2.3, .06), (1.62, .8, .16), (2.05, -.6, .28), (2.35, -1.7, .30)], [.10, .24, .34, .34, .08]), .22)         # elmacık
    d = smin(d, zincir(P, [(0, 4.0, .42), (0, 2.4, .86), (0, .6, 1.36), (0, -1.2, 1.62), (0, -3.2, 1.34)], [.06, .15, .22, .26, .16]), .22)                 # sırt çizgisi
    for i in range(5):                                                                                       # omurga dikenleri
        y = .7 - i * .85
        d = smin(d, kapsul(P, (0, y, 1.38 + .1 * min(i, 2)), (0, y - .62, 2.05 + .16 * math.sin(i * .9 + .5)), .19, .02), .10)
    # boynuzlar: halkalı, geriye kıvrık
    t = P[:, 1] * 5.2 + P[:, 2] * 1.5
    hal = np.sin(t) * .030
    d = smin(d, zincir(P, [(1.10, -.75, 1.35), (1.72, -2.0, 2.18), (2.18, -3.7, 2.62), (2.30, -5.6, 2.36), (2.18, -7.0, 1.84)], [.46, .40, .30, .17, .02], 6) + hal, .16)
    d = smin(d, zincir(P, [(1.75, -.8, .62), (2.62, -2.0, .92), (3.22, -3.5, .74), (3.42, -5.0, .22)], [.38, .29, .17, .02], 6) + hal, .14)
    d = smin(d, zincir(P, [(1.72, -.1, -.42), (2.35, .75, -.92), (2.30, 1.95, -1.32), (1.95, 2.9, -1.42)], [.30, .22, .13, .02], 6) + hal * .6, .12)
    d = smin(d, kapsul(P, (1.10, 1.75, 1.05), (1.42, 1.15, 1.72), .16, .015), .10)
    d = smin(d, kapsul(P, (.72, 2.75, .74), (.86, 2.35, 1.22), .11, .012), .08)
    # oyuklar: göz, burun deliği, solungaç, damak
    d = oy(d, elips(P, (1.52, 1.10, .62), (.46, .64, .34)), .10)
    d = oy(d, elips(P, (1.98, -.02, .74), (.30, .42, .21)), .07)
    d = oy(d, kapsul(P, (.32, 4.45, .36), (.56, 3.85, .52), .07, .13), .05)
    for i in range(4):
        y = -1.55 - .46 * i
        d = oy(d, zincir(P, [(.95, y + .28, .98), (1.62, y, .25), (1.35, y - .12, -.62)], [.05, .105, .04], 3), .05)
    kes = P[:, 2] + .20 + 1.6 * gecis(.35, -1.5, P[:, 1])                                                    # ağız düzlemi
    d = smax(d, -kes, .10)
    d = oy(d, elips(P, (0, 2.0, -.36), (.78, 2.5, .44)), .10)
    # damarlı buruşukluk ve pul kabartısı
    d = d + (np.abs(gur(P0, 2.4)) - .16) * .050 + gur(P0, 7.0) * .012
    return d


def bas_boya(P0, N):
    P = ayna(P0)
    c = ten(P0, N)
    l = fbm(P0, 2.3, 3)
    boynuz = np.maximum(gecis(-1.35, -3.6, P[:, 1]) * gecis(1.75, 2.1, np.maximum(P[:, 0], (P[:, 2] - .55) * 1.05)), gecis(2.02, 2.3, P[:, 0]))
    boynuz = np.maximum(boynuz, gecis(1.72, 1.95, P[:, 2]) * (P[:, 1] < 1.4))
    c = kar(c, BUZ * .42, np.clip(boynuz * 1.6, 0, 1)); c = kar(c, BUZ, np.clip(boynuz * 1.3 - .35, 0, 1) * gecis(-1.6, -5.2, P[:, 1] - gecis(0, -2, P[:, 2]) * 4))
    agiz = gecis(-.12, -.30, P[:, 2]) * gecis(-.15, -.6, N[:, 2]) * (P[:, 1] > -1.2) * gecis(1.35, .95, P[:, 0])
    c = kar(c, ET, agiz)
    kenar = gecis(.05, -.02, np.abs(P[:, 2] + .19) - .05) * (P[:, 1] > .2) * (1 - agiz)
    c = kar(c, KARIN * .8, kenar)
    goz = np.maximum(gecis(.03, -.10, elips(P, (1.52, 1.10, .62), (.48, .66, .36))), gecis(.03, -.08, elips(P, (1.98, -.02, .74), (.32, .44, .23))))
    c = kar(c, V(.01, .012, .016), goz)
    return c, .10 + boynuz * .1, np.clip(.36 + l * .25 - boynuz * .18 - agiz * .1, .08, .8), 0


@model('boss2')
def lev_bas(m):
    yont(m, bas_sdf, (-4.1, -7.6, -1.9), (4.1, 5.3, 3.2), .052, 21000, bas_boya)
    ust = [(.16, 4.72, .85, .105), (.46, 4.50, 1.12, .13), (.68, 3.98, .62, .10), (.84, 3.42, .78, .11), (.98, 2.86, .52, .09), (1.12, 2.30, .62, .095), (1.26, 1.76, .46, .085), (1.40, 1.26, .40, .08), (1.52, .78, .32, .07)]
    for x, y, b, r in ust:
        egik_dis(m, (x, y, -.12), (x * 1.06, y - .22 * b, -.12 - b), r, (0, -.10 * b, 0), ayna_=True)
    for i in range(4):  # solungaç yarıklarının dibindeki ışık
        y = -1.55 - .46 * i
        m.boru([Vector(p) * .965 for p in egri([(.95, y + .28, .98), (1.62, y, .25), (1.35, y - .12, -.62)], 5)], lambda t: .085 * math.sin(math.pi * (.08 + .84 * t)), 'isik', 6, ayna=True)
    isik_hatti(m, bas_sdf, [(.62, 3.75, .22), (1.05, 2.6, .34), (1.5, 1.75, .30)], .045)
    isik_hatti(m, bas_sdf, [(1.95, .62, .42), (2.15, -.5, .50), (2.2, -1.2, .52)], .045)
    isik_hatti(m, bas_sdf, [(.24, 3.6, .75), (.52, 1.6, 1.2), (.75, .1, 1.6)], .032)
    m.kure(.62, (0, -.35, -.35), 'isik2', (1.1, .7, .5), 2)  # boğazdaki kor


@model('boss2')
def lev_goz(m):  # gözler ayrı: rengi öfkeye göre değişir
    for x, y, z, r in ((1.30, 1.10, .60, .40), (1.80, -.02, .72, .26)):
        m.kure(r, (x, y, z), 'isik', bol=3, ayna=True, matfn=lambda c, n, x=x, y=y, z=z, r=r: 'siyah' if abs((c.y - y) + (abs(c.x) - x) * -.25) < r * .17 and abs(c.z - z) < r * .82 else 'isik')


# ================================================================ ALT ÇENE (iki yarım; menteşe orijinde)
def cene_sdf(P0, yon):
    P = P0 * V(yon, 1, 1)
    d = zincir(P, [(1.52, -.55, .12), (1.62, .7, -.18), (1.36, 2.3, -.36), (.86, 3.8, -.34), (.30, 4.85, -.24)], [.50, .44, .36, .30, .24], 6)
    d = smin(d, elips(P, (.66, 2.35, -.38), (.95, 2.5, .17)), .18)
    d = smin(d, zincir(P, [(1.85, -.2, -.25), (1.80, 1.3, -.52), (1.36, 2.9, -.66), (.72, 4.4, -.52)], [.10, .17, .16, .06]), .12)
    for a, b, r in (((.52, 4.45, -.46), (.70, 4.75, -1.42), .19), ((1.08, 3.25, -.60), (1.42, 3.10, -1.36), .15), ((1.50, 1.95, -.52), (1.98, 1.55, -1.14), .14), ((1.72, .65, -.32), (2.30, .02, -.72), .13)):
        d = smin(d, kapsul(P, a, b, r, .014), .10)
    d = smax(d, .03 - P[:, 0], .05)
    d = oy(d, elips(P, (.55, 2.5, .05), (.62, 2.2, .30)), .10)
    return d + (np.abs(gur(P0, 2.4)) - .16) * .045 + gur(P0, 7.0) * .010


def cene_boya(P0, N, yon):
    P = P0 * V(yon, 1, 1)
    c = ten(P0, N)
    ic = gecis(.15, .7, N[:, 2]) * gecis(1.45, 1.0, P[:, 0]) * gecis(.1, .5, P[:, 1])
    ic = np.maximum(ic, gecis(.12, .05, P[:, 0]))
    c = kar(c, ET, ic)
    diken = gecis(-.80, -1.15, P[:, 2]) + gecis(1.88, 2.15, P[:, 0])
    c = kar(c, BUZ * .8, np.clip(diken, 0, 1))
    return c, .08, .34 + ic * -.08, ic * gecis(.25, .06, P[:, 0]) * .30


def _cene(m, yon):
    yont(m, lambda P: cene_sdf(P, yon), (-2.6 if yon < 0 else -.2, -1.3, -1.7), (.2 if yon < 0 else 2.6, 5.4, .75), .048, 5200, lambda P, N: cene_boya(P, N, yon), False)
    for x, y, b, r in ((.22, 4.92, .78, .10), (.52, 4.55, 1.05, .125), (.80, 3.98, .52, .09), (1.02, 3.36, .66, .10), (1.20, 2.72, .46, .085), (1.36, 2.08, .52, .085), (1.48, 1.44, .36, .075)):
        egik_dis(m, (x * yon, y, -.16), (x * 1.05 * yon, y - .16 * b, -.12 + b), r, (0, -.08 * b, 0))


@model('boss2')
def lev_ceneR(m): _cene(m, 1)


@model('boss2')
def lev_ceneL(m): _cene(m, -1)


# ================================================================ YELE: tek yelpaze parçası (kök orijinde, geriye -Y uzanır)
@model('boss2')
def lev_yele(m):
    I = [[(-1.05 + k * .70, -.1, 0), ((-1.05 + k * .70) * 1.35, -2.2, .55), ((-1.05 + k * .70) * 1.75, -b, .30)] for k, b in enumerate((4.1, 5.6, 5.2, 3.7))]
    for i, q in enumerate(I):
        f = lambda P, q=q: zincir(P, q, [.17, .12, .02], 5)
        lo = [min(p[k] for p in q) - .35 for k in range(3)]; hi = [max(p[k] for p in q) + .35 for k in range(3)]
        yont(m, f, lo, hi, .06, 420, lambda P, N: (kar(np.broadcast_to(SIRT * 1.6, P.shape), BUZ, gecis(-1, -4.6, P[:, 1])), .1, .24, gecis(-3.2, -5.2, P[:, 1]) * .30), False)
    zar(m, I, .20, .018, lambda P, U: (kar(np.broadcast_to(V(.10, .05, .16), P.shape), V(.20, .62, .70), gecis(.1, .95, U[:, 0])), .0, .30, .10 + .34 * gecis(.35, 1, U[:, 0]) * (.5 + .5 * np.cos(U[:, 1] * 12.566)) + .16 * gecis(.86, 1, U[:, 0])))


# ================================================================ GÖVDE HALKASI
def _R(y):  # koni: arkaya doğru açılır ki sonraki halkanın önü altına girsin
    return np.interp(y, [-2.4, -1.7, -.6, .9, 1.7], [1.70, 1.62, 1.44, 1.16, .96])


def govde_sdf(P0):
    P = ayna(P0); x, y, z = P.T
    r = np.sqrt((x / 1.03) ** 2 + ((z + .06) / .95) ** 2); fi = np.arctan2(x, z)
    R = _R(y)
    d = (r - R) * .93
    d = smax(d, y - 1.55, .12); d = smax(d, -1.62 - y, .06)
    ic = smax((r - R + .30) * .93, y + .55, .1)
    d = oy(d, ic, .05)                                                                                       # arka boşluk
    # kalkan pullar: sırtta bir, yanlarda ikişer; ucu sivri, arkaya taşar
    for merkez, gen, one, uc, kal in ((0, .40, 1.25, -2.55, .15), (.66, .36, .95, -2.30, .125), (1.27, .33, .65, -2.05, .105)):
        u = np.abs(fi - merkez) * R; s = np.clip((y - uc) / (one - uc), 0, 1)
        w = gen * 1.55 * np.minimum(1, s * 1.9) ** .7
        kn = np.maximum(u - w, np.maximum(y - one, uc - y))
        yuk = (r - R - .02) * .93 - (one - y) * .035
        lv = np.maximum(np.abs(yuk) - kal, kn * .8) - .025
        lv = smin(lv, np.maximum(np.abs(yuk) - kal - .11 * np.clip(1 - u / (w * .55 + .01), 0, 1), kn * .8), .05)   # sırtı keskin
        d = smin(d, lv, .035)
    # karın plakaları: enine oluk
    kar_ = gecis(1.95, 2.25, np.abs(fi)); d = d + kar_ * (.040 * np.cos(y * 6.2) + .01)
    d = d + .07 * gecis(.16, .0, np.abs(np.abs(fi) - 1.86) * R - .05) * gecis(1.5, 1.1, np.abs(y + .1))          # yan ışık oluğu
    return d + gur(P0, 3.2) * .020 + gur(P0, 8.5) * .010


def govde_boya(P0, N):
    P = ayna(P0); x, y, z = P.T; fi = np.abs(np.arctan2(x, z)); R = _R(y); r = np.sqrt((x / 1.03) ** 2 + ((z + .06) / .95) ** 2)
    l = fbm(P0, 1.7, 3)
    c = kar(np.broadcast_to(YAN * .9, P.shape), SIRT, gecis(1.3, .2, fi + l)); c = kar(c, KARIN, gecis(1.92, 2.3, fi + l * .3)); c = c * (1 + l * .5)[:, None]
    pul = gecis(.05, .16, r - R) * (fi < 1.75)
    c = kar(c, YAN * 1.25, pul * .65); c = kar(c, BUZ, pul * gecis(-1.35, -2.45, y) * .85)
    ice = gecis(-.10, -.18, r - R) * (y < -.2)
    c = kar(c, V(.02, .03, .04), ice); c = kar(c, V(.03, .045, .06), gecis(1.25, 1.45, y) * gecis(-.02, -.12, r - R))
    return c, .12 + pul * .1, np.clip(.38 + l * .3 - pul * .10, .1, .8), 0


@model('boss2b')
def lev_segman(m):
    yont(m, govde_sdf, (-2.4, -2.9, -2.1), (2.4, 1.95, 2.4), .055, 5200, govde_boya)
    nk = lambda fi, y, e=0: (math.sin(fi) * (float(_R(y)) + e) * 1.03, y, math.cos(fi) * (float(_R(y)) + e) * .95 - .06)
    isik_hatti(m, govde_sdf, [nk(1.86, 1.05), nk(1.86, .3), nk(1.86, -.5), nk(1.86, -1.35)], .040)
    for yy, rr in ((.62, .13), (-.15, .18), (-.95, .13)):  # yan ışık gözleri
        m.kure(rr, nk(2.06, yy), 'isik', bol=2, ayna=True)


@model('boss2b')
def lev_kemik(m):  # zırhı kopan halkanın altındaki iskelet ve parlayan ilik
    def f(P0):
        P = ayna(P0)
        d = zincir(P, [(0, 1.5, .55), (0, 0, .62), (0, -1.6, .55)], [.30, .38, .30])
        d = smin(d, kapsul(P, (0, .2, .7), (0, -.7, 1.65), .20, .04), .15)
        d = smin(d, kapsul(P, (.2, .1, .6), (1.0, -.2, .95), .16, .05), .14)
        for y in (.95, .05, -.85):
            d = smin(d, zincir(P, [(.15, y, .62), (.98, y - .12, .52), (1.24, y - .30, -.20), (.86, y - .42, -.92), (.26, y - .46, -1.18)], [.15, .13, .12, .10, .05], 5), .08)
        return d + gur(P0, 4.0) * .03
    yont(m, f, (-1.7, -2.1, -1.5), (1.7, 2.0, 1.95), .055, 3000, lambda P, N: (KEMIK * (.75 + .5 * fbm(P, 2.0, 3) + .25 * N[:, 2])[:, None], .0, .55, 0))
    m.boru([(0, 1.6, -.1), (0, .5, -.16), (0, -.6, -.12), (0, -1.7, -.1)], lambda t: .20 + .14 * math.sin(t * 9.4) ** 2, 'isik', 10)


@model('boss2b')
def lev_pul(m):  # kopan zırhtan uçan tek pul (sırtı +Z, ucu -Y)
    def f(P):
        x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2] + .30 * P[:, 0] ** 2 + .06 * P[:, 1]
        s = np.clip((y + 1.5) / 2.6, 0, 1); w = .78 * np.minimum(1, s * 1.9) ** .7
        return np.maximum(np.abs(z) - .06 - .10 * np.clip(1 - x / (w * .55 + .01), 0, 1), np.maximum(x - w, np.maximum(y - 1.1, -1.5 - y)) * .8) - .02 + gur(P, 3.0) * .03
    yont(m, f, (-1.1, -1.8, -.7), (1.1, 1.4, .5), .05, 340, lambda P, N: (kar(kar(np.broadcast_to(SIRT * 1.4, P.shape), YAN * 1.3, gecis(-.2, .6, N[:, 2])), BUZ, gecis(-.4, -1.4, P[:, 1])), .15, .28, 0))


@model('boss2b')
def lev_diken(m):  # sırt dikeni: buz bıçağı
    f = lambda P: smin(zincir(P, [(0, .9, -.3), (0, .35, .9), (0, -.65, 2.1), (0, -2.3, 3.2)], [.95, .74, .42, .02], 6, (.20, 1, 1)), kapsul(P / V(.4, 1, 1), (0, 1.3, .1), (0, .95, 1.55), .30, .02) * .4, .10) + np.sin(P[:, 1] * 5 + P[:, 2] * 3.4) * .012
    yont(m, f, (-.6, -2.9, -.9), (.6, 2.0, 3.4), .05, 900, lambda P, N: (kar(np.broadcast_to(SIRT * 1.4, P.shape), BUZ, gecis(.3, 2.3, P[:, 2] + gur(P, 2.0) * .8)), .1, .20, gecis(1.7, 3.0, P[:, 2]) * .22))


# ================================================================ YÜZGEÇ: kök orijinde, dışa ±X
def _yuzgec(m, yon):
    uc = [(10.2, -2.2, .55), (9.8, -4.6, .25), (8.5, -6.4, 0), (6.7, -7.6, -.15), (4.6, -7.8, -.22), (2.5, -6.6, -.22)]
    I = [[(.0, .55 - .22 * i, 0), (u[0] * .30 + .5, 1.30 - i * .72, .75 - i * .08), (u[0] * .68 + .2, (u[1] * .42 + .8 - i * .25), .95 - i * .12), u] for i, u in enumerate(uc)]
    I = [[(p[0] * yon, p[1], p[2]) for p in q] for q in I]
    for i, q in enumerate(I):
        R = [.50, .36, .20, .03] if i == 0 else [.26, .19, .12, .02]
        f = lambda P, q=q, R=R: zincir(P, q, R, 6, (1, 1, .8)) + np.sin(P[:, 0] * 3.1) * .012
        lo = [min(p[k] for p in q) - .8 for k in range(3)]; hi = [max(p[k] for p in q) + .8 for k in range(3)]
        yont(m, f, lo, hi, .10 if i == 0 else .085, 900 if i == 0 else 420, lambda P, N: (kar(ten(P, N), BUZ, gecis(4.5, 9.5, np.abs(P[:, 0]) - P[:, 1] * .35) * .9), .1, .30, gecis(7.5, 11.5, np.abs(P[:, 0]) - P[:, 1] * .35) * .30), False)
    zar(m, I, .16, .022, lambda P, U: (kar(np.broadcast_to(V(.05, .07, .13), P.shape), V(.14, .50, .60), gecis(.15, 1, U[:, 0])), .0, .30, .04 + .26 * gecis(.3, 1, U[:, 0]) * (.5 + .5 * np.cos(U[:, 1] * 12.566)) + .16 * gecis(.90, 1, U[:, 0])), 14, 4)


@model('boss2b')
def lev_yuzgecR(m): _yuzgec(m, 1)


@model('boss2b')
def lev_yuzgecL(m): _yuzgec(m, -1)


@model('boss2b')
def lev_kuyruk(m):  # kuyruk: incelen gövde + dikey hilal yüzgeç
    f = lambda P: zincir(P, [(0, 1.6, 0), (0, -1.2, 0), (0, -4.2, .05), (0, -8.2, .2)], [1.12, .92, .46, .03], 6, (.86, 1, 1)) + gur(P, 2.6) * .03 + np.sin(P[:, 1] * 4.2) * .02
    yont(m, f, (-1.5, -8.8, -1.6), (1.5, 2.2, 1.7), .07, 2200, lambda P, N: (ten(P, N), .1, .36, gecis(-6.0, -8.2, P[:, 1]) * .4))
    for s in (1, -1):
        k = 1.0 if s > 0 else .78
        I = [[(0, -1.2 - .55 * i, s * .5), (0, (-1.6 - .9 * i), s * k * (2.1 - .30 * i)), (0, y, s * k * z)] for i, (y, z) in enumerate(((-5.4, 5.6), (-6.9, 4.9), (-7.6, 3.7), (-7.8, 2.3), (-7.6, 1.0)))]
        for i, q in enumerate(I):
            R = [.30, .20, .02] if i == 0 else [.17, .11, .015]
            g = lambda P, q=q, R=R: zincir(P, q, R, 6, (.7, 1, 1))
            lo = [min(p[j] for p in q) - .5 for j in range(3)]; hi = [max(p[j] for p in q) + .5 for j in range(3)]
            yont(m, g, lo, hi, .075, 420, lambda P, N: (kar(np.broadcast_to(SIRT * 1.5, P.shape), BUZ, gecis(-3.2, -7.2, P[:, 1])), .1, .26, gecis(-5.2, -7.8, P[:, 1]) * .32), False)
        zar(m, I if s > 0 else I, .16, .02, lambda P, U: (kar(np.broadcast_to(V(.05, .07, .13), P.shape), V(.16, .54, .64), gecis(.1, 1, U[:, 0])), .0, .30, .06 + .28 * gecis(.3, 1, U[:, 0]) * (.5 + .5 * np.cos(U[:, 1] * 12.566)) + .18 * gecis(.88, 1, U[:, 0])), 10, 4)
