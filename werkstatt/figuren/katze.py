"""Minka, die Katze: flacher breiter Kopf mit grossen schrägen Augen, langer Hals, schmaler Leib nur aus Fell, langer Ringelschwanz."""
from tier import *
A, B, H, R = C('#a39cad'), C('#544c60'), C('#fffaf2'), C('#f2a7ab')
s = Tier('katze', (6.7, 0.9, 4.35))
def streifen(q): return stufe(0.35, 0.75, np.sin(q))
def kopf():
    f = s.feld(); f.ell((0, 1.0, -1), (14.4, 9.8, 10.8)); f.ell((0, -4, 0.4), (12.0, 6.6, 9.8), 4); s.paar(f, (8.2, -3.8, 3.2), (5.8, 4.4, 5.4), 3)
    for a, b, c, r in [((10, -1.8, 1.6), (16.0, -1.6, -0.2), (20.4, 0.6, -2.4), 3.3), ((9.4, -4.4, 2), (15.0, -5.8, 0.4), (19.0, -5.2, -1.8), 3.1), ((7.4, -6.4, 2.6), (11.6, -9.8, 1.4), (14.8, -10.6, -0.2), 2.8)]: s.spiegel(f, [a, b, c], [r, r * 0.66, 0.3], 1.4)
    f.strang([(0, 4, 8.6), (0, 0.4, 10.6), (0, -2.4, 12.4)], [1.9, 1.8, 1.7], 2.2, n=7); tasthaar(f, -4.5, 12.4, (2.9, 2.1, 2.7), (0, -7.0, 9.6), (2.2, 1.5, 2.4)); s.augen(f, 11.2)
    def male(P, x, y, z, m):
        n1 = rausch(P, 0.9, 3); c = misch(A[None], C('#8a8296'), np.clip(stufe(3, 11, y) * 0.5 + stufe(5, -9, z) * 0.4 + n1 * 0.15, 0, 1))
        st = np.maximum(stufe(0.42, 0.7, np.cos(P[:, 0] * 1.5)) * stufe(4.8, 6.2, y - 0.1 * x) * stufe(8.5, 7, x), streifen(y * 1.7 + x * 0.35 + 0.6) * stufe(11, 12, x) * stufe(-9, -5, y)); st = np.maximum(st, stufe(0.4, 0.75, np.sin(z * 1.1)) * stufe(1, -2, z) * stufe(-4, 0, y))
        st = np.maximum(st, stufe(0.55, 0.3, np.abs(y - 2.6 - 0.42 * (x - 11))) * stufe(10.6, 11.4, x) * stufe(17, 15, x) * stufe(-2, 1, z)); c = misch(c, B, st * 0.9)                                      # Lidstrich nach aussen
        w = np.maximum(stufe(0.6, -0.5, y + 3.0 - 0.2 * (x - 4) + n1 * 0.4) * stufe(-6, -1, z), stufe(1.7, 0.7, x + (y - 1) * 0.16 + n1 * 0.3) * stufe(6, 3, y) * stufe(6, 8, z)); c = misch(c, H, w); return misch(c, C('#f5a3a0'), 0.45 * stufe(1, 0.2, q0((x - 10) / 2.8, (y + 4.2) / 2.0)) * stufe(3, 6, z))
    s.kopf(f, male, lambda P, x, y, z: 0.42 + 0.36 * stufe(11.5, 17, x), (-6.8, 4.2), (10.5, 13))
def ohr(): s.ohr('ohr', [(0, -3, 0), (0.6, 3.4, -0.2), (2.0, 10, 0), (4.0, 16.6, 0.8)], [5.4, 5.2, 3.2, 0.35], [(0.1, 0.6, 0), (0.6, 4.4, 0), (1.9, 9.4, 0.1), (3.2, 13.6, 0.5)], [3.9, 3.7, 2.2, 0.4], (A, B), (R, H, 2.0), [([(-2.4, -1.4, 0.4), (-1.4, 3.2, 2.2), (0.0, 7.4, 2.4)], 1.3), ([(0.4, -1.6, 0.8), (0.9, 2.8, 2.8), (1.9, 6.2, 3.2)], 1.4)], (1.6, 2.1), 3.0, L=0.32)
def koerper():
    f = Feld((-17, -14, -26), (17, 40, 6), 0.42); f.strang([(0, -14, -9), (0, 0, -9.5), (0, 9, -10), (0, 17, -10), (0, 24, -9), (0, 34, -6)], [11, 10, 8.3, 7.7, 5.5, 5.0], 0, n=18); s.paar(f, (6.0, 18.0, -9.4), (4.2, 4.6, 4.6), 3.5); f.ell((0, 14, -4.6), (4.8, 7.4, 3.6), 3)
    for x, y0, r in [(0, 21, 2.2), (-2.2, 19, 1.8), (2.2, 19, 1.8), (-1.0, 16, 1.8), (1.4, 14.6, 1.7)]: f.strang([(x, y0, -3.6), (x * 1.1, y0 - 3.4, -1.0), (x * 1.3, y0 - 6.4, -0.2)], [r, r * 0.7, 0.25], 1.2, n=8)      # Brustlatz
    def male(P, n1): c = misch(A[None], B, streifen(P[:, 1] * 1.05 + 0.5 * np.sin(P[:, 0] * 0.3)) * stufe(3.4, 5.6, np.abs(P[:, 0]) - 2.6 * stufe(-3, -8, P[:, 2]) + n1) * 0.85); return misch(c, H, stufe(1.08, 0.88, q0(P[:, 0] / 6.6, (P[:, 1] - 12) / 17) + n1 * 0.05) * stufe(-8, -4.5, P[:, 2]))
    leib(s, 'hals', f, male, lambda P: 0.42 + 0.3 * stufe(-6, -2, P[:, 2]) * stufe(4, 10, P[:, 1]), 4200, 1900)
def schwanz():
    f = Feld((-12, -6, -12), (28, 58, 14), 0.36); ach = [(0, 0, 0), (8, 5, -1), (14, 15, -1.5), (14, 27, -0.5), (10, 38, 1), (11, 47, 2.5), (16, 51.5, 3.5)]; f.strang(ach, [2.4, 2.8, 3.0, 3.1, 3.2, 3.3, 2.2], 0, n=36); p = kurve(ach, 60); s.extra['schwanzlinie'] = ach
    def male2(m): j = ((m['p'][:, None] - p[None]) ** 2).sum(2).argmin(1); t = j / 59; c = misch(A[None], B, stufe(0.25, 0.6, np.sin(t * 50)) * 0.9); m['c'] = misch(c, H, stufe(0.86, 0.9, t)); m['fell'] = np.full(len(t), 0.6, F); kaemme(m, np.gradient(p, axis=0)[j])
    zweimal(s.teile, 'schwanz', f, 2600, 1400, 0.8, male2)
def pfote(): tatze(s, [[-2.6, 1.25, 0.42], [-0.9, 1.35, 0.52], [0.9, 1.35, 0.52], [2.6, 1.25, 0.42]], [3.0, 2.1, 1.7], None, lambda P, N, b: misch(misch(H[None], A, stufe(1.5, -3, P[:, 2]) * 0.9), R, b), (3.4, 1.9, 3.8), 0.4, 0.25, gelenk=2.4, ziel=3200)
if __name__ == '__main__': kopf(); ohr(); koerper(); schwanz(); pfote(); s.fertig()
