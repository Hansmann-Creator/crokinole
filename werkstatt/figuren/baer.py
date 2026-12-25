"""Bruno, der Bär: ein Berg von einem Kerl. Kleiner Kopf auf mächtigem Nacken, breite Schnauze, eng stehende kleine Augen, Pranken mit Krallen."""
from tier import *
A, B, H = C('#99603a'), C('#633619'), C('#f0d3aa')
s = Tier('baer', (4.9, 3.0, 2.35))
def kopf():
    f = s.feld(); f.ell((0, 2.4, -2), (13.4, 10.6, 11.6)); f.ell((0, -3.4, 0), (13.2, 8.4, 10.6), 4); s.paar(f, (8.6, -4.6, 2.4), (6.4, 5.8, 6.4), 3.5)
    for a, b, c, r in [((9.8, -2.5, 0.6), (14.6, -6.2, -1), (16.4, -8.8, -2.8), 4.2), ((8.4, -6.6, 1.2), (11.8, -11.4, 0), (12.8, -14, -1.6), 4.0)]: s.spiegel(f, [a, b, c], [r, r * 0.74, 0.5], 2.0)
    s.spiegel(f, [(1.6, 6.4, 9.0), (4.9, 6.9, 8.6), (8.4, 5.4, 6)], [1.9, 2.1, 1.2], 2.6, 7)                       # schwere Stirnwülste
    f.strang([(0, -2.2, 6), (0, -3.6, 11), (0, -3.9, 15)], [7.0, 6.2, 5.2], 3.0, n=9); f.ell((0, -1.8, 16.6), (3.9, 2.9, 3.2), 1.6); s.paar(f, (2.9, -5.4, 16), (3.4, 2.7, 3.2), 1.6); f.ell((0, -8.2, 13.2), (3.9, 2.1, 4.0), 1.5); s.augen(f, 10.8, 1.2, 2.4)
    for p, r in [([(0, 11, 3), (-1.0, 13.6, 4.6), (-3.2, 14.6, 5.6)], 2.2), ([(1.0, 11, 2.6), (2.4, 13.8, 3.8), (4.8, 14.2, 4.6)], 2.0)]: f.strang(p, [r, r * 0.74, 0.3], 1.3, n=11)
    def male(P, x, y, z, m):
        n1 = rausch(P, 0.8, 3); c = misch(A[None], B, np.clip(stufe(0, 13, y) * 0.5 + stufe(5, -9, z) * 0.35 + n1 * 0.12, 0, 1)); hell = stufe(1.06, 0.94, q0(x / 7.2, (y + 4.6) / 5.6) + n1 * 0.05) * stufe(8, 11, z); c = misch(c, H, hell); return misch(c, C('#d98a5e'), 0.35 * stufe(1, 0.2, q0((x - 9.8) / 3.0, (y + 3.0) / 2.4)) * stufe(3, 6, z))
    s.kopf(f, male, lambda P, x, y, z: 0.62 + 0.3 * stufe(9, 14, x), (-7.6, 5.0), (11, 14.5))
def ohr(): s.ohr('ohr', [(0, -1.5, 0), (0.3, 1.8, 0), (0.5, 2.8, 0)], [3.5, 3.9, 3.7], [(0.2, 1.4, 0), (0.4, 2.4, 0)], [2.2, 2.3], (A, B), (H, C('#e8b58c'), 0), [], (1.6, 2.2), 2.6, L=0.5)
def koerper():
    # Buckel und Nacken in einem, der Kopf hängt davor; unten schaut der Bauch aus dem zu kurzen Pullover
    f = Feld((-28, 18, -36), (28, 58, 16), 0.5); f.ell((0, 32, -16), (17.5, 10.5, 13)); f.ell((0, 39, -15), (12.5, 8.5, 11), 6); f.strang([(0, 37, -13), (0, 41, -8), (0, 44, -4)], [11.5, 11, 10], 4, n=9)
    leib(s, 'hals', f, lambda P, n1: misch(A[None], B, np.clip(stufe(-4, -20, P[:, 2]) * 0.6 + n1 * 0.15, 0, 1)), 0.75, 2400, 1000)
    f = Feld((-28, -14, -34), (28, 18, 12), 0.5); f.ell((0, 0, -11), (22, 14.5, 18)); f.ell((0, 3, -5), (15, 9, 13.5), 4)
    leib(s, 'bauch', f, lambda P, n1: misch(misch(A[None], B, 0.3 + n1 * 0.15), H, stufe(1.05, 0.85, q0(P[:, 0] / 12, (P[:, 1] - 1) / 11) + n1 * 0.05) * stufe(-4, 1, P[:, 2])), 0.6, 1800, 800)
def pranke(): s.tatze = tatze(s, [[-3.3, 1.5, 0.5], [-1.1, 1.6, 0.58], [1.1, 1.6, 0.58], [3.3, 1.5, 0.5]], [3.0, 2.1, 1.7], None, lambda P, N, b: misch(misch(C('#7a4826')[None], C('#5a3319'), stufe(3, 9, P[:, 2])), C('#c98f74'), b), (4.9, 2.5, 4.8), 0.55, 0.42, gelenk=3.3, kralle=(1.7, 0.52), ziel=4200)
if __name__ == '__main__': kopf(); ohr(); koerper(); pranke(); s.fertig()
