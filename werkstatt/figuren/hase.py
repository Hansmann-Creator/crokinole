"""Hanni, die Häsin: klein und leicht, Eierkopf mit weit aussen sitzenden Augen, riesige Löffel, Pfötchen ohne einzelne Finger."""
from tier import *
A, B, H, R = C('#dcb78c'), C('#b0815a'), C('#fff6ea'), C('#f0a59c')
s = Tier('hase', (7.0, 2.6, 4.1))
def kopf():
    f = s.feld(); f.ell((0, 3.4, -1.4), (11.0, 11.8, 11.4)); f.ell((0, -3.8, 1), (10.2, 7.4, 9.6), 5); s.paar(f, (5.8, -5.2, 5), (5.8, 4.7, 5.6), 3); f.ell((0, 8, 1), (8.4, 7.4, 9.4), 4)
    for a, b, c, r in [((8.0, -4.6, 3), (12.2, -7.2, 1.6), (14.2, -7.6, 0), 3.3), ((5.2, -7.6, 3.4), (8.0, -11.2, 2.6), (9.2, -12.8, 1.4), 3.0)]: s.spiegel(f, [a, b, c], [r, r * 0.7, 0.35], 1.6)
    f.strang([(0, 1, 9.6), (0, -2.4, 11.4)], [2.0, 2.0], 2.4, n=5); tasthaar(f, -5.2, 12.0, (3.0, 2.5, 3.0)); f.ell((0, -3.2, 12.6), (2.0, 1.6, 2.2), 1.4); s.augen(f, 10.4)
    for p, r in [([(0, 14, 4), (-1.0, 17.0, 5.6), (-3.6, 17.8, 7.2)], 2.0), ([(0.8, 14, 3.4), (1.6, 17.4, 4.6), (4.2, 18.4, 5.4)], 1.9)]: f.strang(p, [r, r * 0.74, 0.25], 1.2, n=11)
    def male(P, x, y, z, m):
        n1 = rausch(P, 0.9, 3); c = misch(A[None], B, np.clip(stufe(5, 17, y) * 0.6 + stufe(5, -9, z) * 0.3 + n1 * 0.12, 0, 1)); w = np.maximum(stufe(0.6, -0.5, y + 3.4 - 0.12 * (x - 4) + n1 * 0.4) * stufe(-6, -1, z), stufe(1.5, 1.32, q0(x - 7.0, y - 2.6) / 4.0) * stufe(3, 6, z)); w = np.maximum(w, stufe(1.7, 0.7, x + (y - 1) * 0.06 + n1 * 0.3) * stufe(11, 7, y) * stufe(5, 7, z)); c = misch(c, H, w); return misch(c, C('#f79c94'), 0.6 * stufe(1, 0.2, q0((x - 8.6) / 2.8, (y + 4.6) / 2.2)) * stufe(3, 6, z))
    s.kopf(f, male, lambda P, x, y, z: 0.56 + 0.28 * stufe(9.5, 13, x) + 0.1 * stufe(11, 16, y), (-7.6, 4.4), (11, 13.5))
def ohren():
    """Beide Löffel gerade modelliert, geknickt und gebogen werden sie im Spiel von ihren vier Gelenken."""
    tf = [([(-1.4, -1.4, 0.6), (-0.8, 3.2, 2.4), (-0.2, 7.0, 2.6)], 1.3), ([(1.4, -1.4, 0.6), (1.0, 2.8, 2.4), (0.9, 6.0, 2.7)], 1.3)]
    global Feld; alt = Feld
    import tier; tier.Feld = lambda lo, hi, h: alt((-9, -6, -7), (9, 37, 9), 0.29)
    s.ohr('ohr', [(0, -2.5, 0), (0.2, 6, 0), (0.5, 15, 0.2), (0.4, 24, 0.4), (0, 32, 0.8)], [2.6, 3.7, 4.6, 4.1, 0.7], [(0, 1.5, 0), (0.2, 7, 0), (0.5, 15, 0.2), (0.4, 23, 0.4), (0.1, 28.5, 0.6)], [1.7, 2.5, 3.2, 2.7, 0.5], (A, B), (R, H, 3.0), tf, (1.5, 1.7), 2.3, L=0.36); tier.Feld = alt
def koerper():
    f = Feld((-12, 6, -20), (12, 28, 6), 0.36); f.strang([(0, 11, -8.4), (0, 16, -8), (0, 23, -6.6)], [5.4, 5.2, 6.4], 0, n=9); f.ell((0, 16.6, -3.4), (5.0, 4.4, 4.0), 2.4)
    leib(s, 'hals', f, lambda P, n1: misch(A[None], H, stufe(-9, -5, P[:, 2])), 0.55, 1000, 500)
    f = Feld((-5, -5, -5), (5, 5, 5), 0.3); f.ell((0, 0, 0), (3.2, 3.0, 3.0)); leib(s, 'blume', f, lambda P, n1: np.tile(H, (len(P), 1)), 1.0, 500, 400)
def pfote(): tatze(s, [None, None, None, [0, 1.5, 0.52, [-1.75, 0, 1.75]]], [3.0, 2.1, 1.7], None, lambda P, N, b: misch(misch(H[None], A, stufe(1, -5, P[:, 2]) * 0.8), R, b), (3.2, 2.0, 4.0), 0.5, 0.3, gelenk=2.3, ziel=2600)
if __name__ == '__main__': kopf(); ohren(); koerper(); pfote(); s.fertig()
