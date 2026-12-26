"""Gemeinsames der drei Menschen: Kopfform mit Mund, Nase, Ohren"""
from bau import *
def menschenkopf(f, nase=1.0, wange=1.0, kinn=1.0, ohr=1.0, stirn=1.0, breit=1.0, nz=5.0):
    AX, AY, AZ, AR = E['A']; m = E['mund']; kd = -AUF * m['auf'] * .55
    f.ell((0, 1.0, -.6), (4.35 * breit, 4.9, 4.4)); f.ell((0, -2.2, .3), (3.9 * breit, 3.1, 3.8), 2.0); f.ell((0, -4.1 * kinn + kd * .8, 1.9), (2.1 * kinn, 1.5, 1.8), 1.8); f.ell((0, 2.2, 2.6), (2.9, .8 * stirn, 1.1), 1.7); f.ell((0, m['y'] - .1, 3.0), (2.0, 1.4, 1.35), 1.0)
    f.strang([(0, -2.4, -1.2), (0, -8.5, -1.6)], [2.5 * breit, 2.4 * breit], 1.4, n=8)
    for s in (-1, 1):
        f.ell((s * 2.55, -1.0 + .25 * max(0, ECK), 2.6), (1.45 * wange, 1.1 * wange, 1.25 * wange), 1.0); f.ell((s * 4.45 * breit, -.1, -.7), (.7, 1.45 * ohr, 1.0 * ohr), .5, R=dreh(0, s * .5, -s * .12)); f.ell((s * 4.95 * breit, .1, -.25), (.38, .9 * ohr, .5), .4, minus=True)
        f.strang([(s * .7, 2.15 + BH + BN, 3.35), (s * 1.9, 2.45 + BH, 3.15), (s * 3.1, 1.95 + BH - BN * .7, 2.2)], [.2, .32, .2], .8, n=12)
    f.strang([(0, 1.5, 3.3), (0, .3, 3.9), (0, -.75, nz - .3)], [.55, .55 * nase, .75 * nase], .8, n=12); f.ell((0, -.9, nz), (.95 * nase, .85 * nase, .9 * nase), .45)
    for s in (-1, 1): f.ell((s * .75 * nase, -1.1, nz - .5), (.55 * nase, .5 * nase, .6 * nase), .3); f.ell((s * .38 * nase, -1.62 * nase ** .5, nz + .05), (.22, .22, .34), .16, minus=True)
    if AUF: f.strang([(-BR * m['breit'] * .7, m['y'] - 1.0 + kd * 1.1, 3.6), (0, m['y'] - 1.35 + kd * 1.6, 4.0), (BR * m['breit'] * .7, m['y'] - 1.0 + kd * 1.1, 3.6)], [.3, .42, .3], .5, n=14)
    else: f.strang([(-1.0, m['y'] - .38, 3.95), (0, m['y'] - .45, 4.25), (1.0, m['y'] - .38, 3.95)], [.16, .28, .16], .4, n=12); f.strang([(-1.0, m['y'] + .22, 3.95), (0, m['y'] + .22, 4.2), (1.0, m['y'] + .22, 3.95)], [.12, .22, .12], .4, n=12)
def brille(rund, dick, metall, z=.55, hoch=0., nase=None):
    """Drahtbrille um die Augen, Steg über der Nase, Bügel zu den Ohren"""
    AX, AY, AZ, AR = E['A']; w = np.linspace(0, 2 * np.pi, 60); vz = AZ + AR + z
    for s in (-1, 1):
        a = .22 * s; p = np.stack([s * AX + rund * np.cos(w) * math.cos(a), AY + hoch + rund * .94 * np.sin(w), vz - rund * np.cos(w) * math.sin(a) * 1.3], -1); loft('brille', p, np.full(60, dick), metall, 140, 10)
        loft('brille', [(s * (AX + rund * .97), AY + hoch + .1, vz - .35), (s * (AX + rund + .5), AY + .1, vz - 1.4), (s * 4.75, AY, .8), (s * 4.7, AY - .2, -.8)], [dick * .9] * 4, metall, 50, 8)
    loft('brille', [(-(AX - rund * .96), AY + hoch + .1, vz + .15), (0, AY + hoch + .55, vz + .35), (AX - rund * .96, AY + hoch + .1, vz + .15)], [dick] * 3, metall, 40, 10)
