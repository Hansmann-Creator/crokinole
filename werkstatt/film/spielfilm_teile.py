import numpy as np, fast_simplification as fs
stufe = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x) - a) / (b - a), 0, 1))
tri = lambda t: np.asarray(t) if np.asarray(t).shape[1] == 3 else np.vstack([np.asarray(t)[:, [0, 1, 2]], np.asarray(t)[:, [0, 2, 3]]])
def norm(V, t):
    N = np.zeros((len(V), 3)); f = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]])
    for i in range(3): np.add.at(N, t[:, i], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
def klein(V, t, n):
    for a in (4, 6, 8):
        if len(t) > n * 1.1: V, t = fs.simplify(np.ascontiguousarray(V, 'f4'), np.ascontiguousarray(t).astype('u4'), target_count=n, agg=a)
    return np.asarray(V, float), np.asarray(t, int)
B = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) / 10
def bild(k, p):
    q = B(p) @ k['M'][:3, :3].T + k['M'][:3, 3]; return np.stack([k['f'] * q[..., 0] / -q[..., 2] / k['W'] + .5, k['f'] * q[..., 1] / -q[..., 2] / k['H'] + .5], -1), -q[..., 2]
