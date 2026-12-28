"""Renders the artwork of the themes: one material each, lit, in the theme's three colours.

    uv run --with numpy,scipy,pillow scripts/art/render.py [theme ...] [--scale 0.5] [--out art]

A scene gives light (0 dark to 1 pale), where the third colour is, and what shines. The colours are put on
afterwards. Nothing is random: the same picture every time.
"""
import json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[2]
W, H = 1600, 1000


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(seed, w, h, cells):
    """Soft hills, about `cells` across."""
    r = np.random.default_rng(seed)
    n = r.standard_normal((int(cells * h / w) + 5, cells + 5))
    y = np.linspace(1, 1 + cells * h / w, h)[:, None] * np.ones((1, w))
    x = np.linspace(1, 1 + cells, w)[None, :] * np.ones((h, 1))
    return nd.map_coordinates(n, [y, x], order=3)


def shift(a, dx, dy):
    return nd.shift(a, (dy, dx), order=1, mode="nearest")


def relief(h, s, light=(-0.55, -0.6, 0.58), reach=60, soft=1.0):
    """Light on a surface of height h (in pixels): diffuse, shine, cast shadow and the dark of hollows."""
    gy, gx = np.gradient(h)
    n = np.stack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=0)
    l = np.array(light) / np.linalg.norm(light)
    diff = np.clip(np.tensordot(l, n, 1), 0, 1)
    half = l + np.array([0, 0, 1]); half /= np.linalg.norm(half)
    spec = np.clip(np.tensordot(half, n, 1), 0, 1)
    flat = np.hypot(l[0], l[1]); above = np.zeros_like(h)
    steps = np.unique(np.geomspace(2, reach, 14).astype(int))
    for d in steps:
        d = d * s
        above = np.maximum(above, shift(h, -l[0] / flat * d, -l[1] / flat * d) - h - d * l[2] / flat)
    shadow = 1 - smooth(0, 9 * soft * s, above)
    ao = np.clip(1 + (h - nd.gaussian_filter(h, 22 * s)) / (46 * s), 0.35, 1.15)
    return diff, spec, shadow, ao, n


# ── Scenes ──────────────────────────────────────────────────────────────────────────

def canyon(w, h, s, x, y):
    """Sheets of cut paper, one below the other, down to a coloured floor."""
    f = np.hypot((x - 1080 * s) * 0.8, (y - 500 * s) * 1.15) / s
    f = f + 95 * noise(4, w, h, 5) + 34 * noise(9, w, h, 11)
    rims = [64, 122, 186, 256, 332, 415, 505, 604, 712, 830]
    t = np.full((h, w), 0.5); k = np.ones((h, w)); g = nd.gaussian_filter(np.random.default_rng(1).standard_normal((h, w)), 0.8 * s)
    t += 0.10 * np.clip(1 - f / 90, 0, 1)
    for i, r in enumerate(rims):
        sheet = smooth(-1.1 * s, 1.1 * s, (f - r) * s)
        cast = np.maximum(nd.gaussian_filter(shift(sheet, 13 * s, 17 * s), 9 * s) * 0.62, nd.gaussian_filter(shift(sheet, 4 * s, 5 * s), 2.4 * s) * 0.5)
        t = t * (1 - cast * 0.8)
        tone = 0.26 + 0.60 * (i / (len(rims) - 1)) ** 0.9
        lit = tone + 0.035 * (y / h - 0.5) - 0.03 * (x / w - 0.5)
        rim = np.clip(sheet - shift(sheet, 2.4 * s, 3 * s), 0, 1) * 0.22
        edge = np.clip(shift(sheet, -2 * s, -2.6 * s) - sheet, 0, 1)
        t = t * (1 - sheet) + sheet * (lit + rim * 0.0) + edge * 0.10
        k = k * (1 - sheet)
    return t + g * 0.018, k, 0 * t


def silk(w, h, s, x, y):
    """Heavy satin in long folds, with a lining that shows."""
    a = 90 * noise(12, w, h, 3); b = 40 * noise(5, w, h, 6)
    u = (x * 0.80 + y * 0.60) / s + a * 1.5 + b
    v = (-x * 0.60 + y * 0.80) / s
    p = u / 88 + 0.35 * np.sin(v / 210)
    fold = np.sin(p) + 0.36 * np.sin(2.03 * p + 1.2 + v / 260) + 0.12 * np.sin(4.7 * p + 0.6 - v / 330)
    q = u + 26 * np.sin(v / 150); lip = smooth(1290, 1300, q) - smooth(1560, 1570, q)
    z = nd.gaussian_filter((fold * 30 + 30 * noise(8, w, h, 4)) * s, 3 * s) + nd.gaussian_filter(lip, 2.5 * s) * 16 * s
    d, sp, sh, ao, n = relief(z, s, (-0.62, -0.40, 0.72), 90, 3)
    along = n[0] * 0.80 + n[1] * 0.60
    broad = np.exp(-((along + 0.42) / 0.34) ** 2); thin = np.exp(-((along + 0.50) / 0.11) ** 2); back = np.exp(-((along - 0.62) / 0.16) ** 2)
    weave = 0.012 * np.sin((x * 0.8 + y * 0.6) / s * 2.1) * np.sin((y * 0.8 - x * 0.6) / s * 2.1)
    t = 0.10 + 0.30 * d * ao + (0.42 * broad + 0.24 * thin) * (0.4 + 0.6 * sh) + 0.13 * back + weave
    return t * (0.72 + 0.28 * ao), smooth(1294, 1297, q) * (1 - smooth(1563, 1566, q)), thin ** 3 * 0.25 * sh


def dune(w, h, s, x, y):
    """Sand under a low sun."""
    X = (x / w - 0.5) * 1.6; Y = (0.5 - y / h)
    def ground(px, pz):
        q = px + 0.55 * np.sin(pz * 0.55 + 0.6) + 0.22 * np.sin(pz * 1.3 + px * 0.5)
        r = (q * 0.62 + pz * 0.34) % 1.0
        crest = np.where(r < 0.68, (r / 0.68) ** 1.7, ((1 - r) / 0.32) ** 1.15)
        r2 = (q * 0.21 - pz * 0.13 + 0.3) % 1.0
        big = 0.5 - 0.5 * np.cos(2 * np.pi * r2)
        return 0.50 * crest * (0.45 + 0.55 * big) + 0.55 * big
    cam = np.array([0.0, 2.15, -3.2]); pitch = -0.30
    dy = Y * 1.0; dz = np.full_like(X, 1.25)
    ry = dy * np.cos(pitch) + dz * np.sin(pitch); rz = -dy * np.sin(pitch) + dz * np.cos(pitch); rx = X
    L = np.sqrt(rx**2 + ry**2 + rz**2); rx, ry, rz = rx / L, ry / L, rz / L
    T = np.full_like(X, 0.5); hit = np.zeros(X.shape, bool)
    for _ in range(170):
        px, py, pz = cam[0] + rx * T, cam[1] + ry * T, cam[2] + rz * T
        gap = py - ground(px, pz)
        hit |= gap < 0.0015 * T
        T = np.where(hit, T, T + np.clip(gap * 0.33, 0.0012 * T, 0.6))
    hit &= T < 26
    px, pz = cam[0] + rx * T, cam[2] + rz * T; e = 0.004 * np.maximum(T, 1) * 0.5
    g0 = ground(px, pz); nx = (g0 - ground(px + e, pz)) / e; nz = (g0 - ground(px, pz + e)) / e
    rip = np.sin((px * 1.0 + pz * 0.42 + 0.15 * np.sin(pz * 3)) * 74) * np.exp(-T / 5.5) * 0.16
    nx = nx + rip
    m = np.sqrt(nx**2 + nz**2 + 1); sun = np.array([0.70, 0.36, 0.42]); sun /= np.linalg.norm(sun)
    d = np.clip((nx * sun[0] + sun[1] + nz * sun[2]) / m, 0, 1)
    sh = np.ones_like(X)
    for q in np.geomspace(0.03, 2.6, 26):
        sh = np.minimum(sh, np.clip(0.5 + (g0 + sun[1] * q + 0.012 - ground(px + sun[0] * q, pz + sun[2] * q)) / (0.05 * q + 0.01), 0, 1))
    sand = 0.24 + 0.72 * d * (0.10 + 0.90 * sh) + 0.10 * np.clip(-nx / m, 0, 1)
    haze = 1 - np.exp(-np.maximum(T - 3, 0) / 11)
    sky = 0.46 + 0.30 * smooth(0.55, 0.05, Y)
    t = np.where(hit, sand * (1 - haze) + 0.62 * haze, sky)
    cx, cy, r = 1130 * s, 215 * s, 165 * s
    disc = smooth(r + 1.2 * s, r - 1.2 * s, np.hypot(x - cx, y - cy)) * ~hit
    glow = np.exp(-(np.maximum(np.hypot(x - cx, y - cy) - r, 0) / (190 * s)) ** 1.0)
    return t + np.where(hit, 0.05, 0.12) * glow, np.maximum(disc, 0.20 * glow * np.where(hit, 0.6, 1)), 0 * t


def pebble(w, h, s, x, y):
    """Glazed beads on a wall."""
    r = np.random.default_rng(21); balls = []
    for size in [170, 128, 96, 70, 50, 34, 22]:
        for _ in range(900):
            c = r.uniform([-60, -60], [1660, 1060])
            if all(np.hypot(*(c - b[:2])) > (size + b[2]) * 1.015 + 3 for b in balls): balls.append((*c, size))
            if sum(b[2] == size for b in balls) >= {170: 4, 128: 7, 96: 13, 70: 26, 50: 48, 34: 80, 22: 90}[size]: break
    balls = np.array(balls) * s
    z = np.zeros((h, w)); idx = np.full((h, w), -1)
    for i, (cx, cy, R) in enumerate(balls):
        q = R * R - (x - cx) ** 2 - (y - cy) ** 2
        top = np.where(q > 0, R * 0.55 + np.sqrt(np.maximum(q, 0)), 0); up = top > z
        z = np.where(up, top, z); idx = np.where(up, i, idx)
    on = idx >= 0; c = balls[np.maximum(idx, 0)]
    n = np.stack([np.where(on, (x - c[..., 0]) / c[..., 2], 0), np.where(on, (y - c[..., 1]) / c[..., 2], 0), np.zeros((h, w))])
    n[2] = np.sqrt(np.clip(1 - n[0] ** 2 - n[1] ** 2, 0, 1))
    l = np.array([-0.52, -0.62, 0.60]); l /= np.linalg.norm(l)
    vis = np.ones((h, w)); occ = np.zeros((h, w))
    for i, (cx, cy, R) in enumerate(balls):
        dx, dy, dz = cx - x, cy - y, R * 0.55 - z
        b = dx * l[0] + dy * l[1] + dz * l[2]; dist = np.sqrt(np.maximum(dx * dx + dy * dy + dz * dz - b * b, 0))
        vis = np.minimum(vis, np.where((b > 0) & (idx != i), smooth(-0.16, 0.20, (dist - R) / np.maximum(b, 1) * 1.0), 1))
        d2 = np.sqrt(dx * dx + dy * dy + dz * dz); facing = np.clip((dx * n[0] + dy * n[1] + dz * n[2]) / d2, 0, 1)
        occ += np.where(idx != i, facing * (R / np.maximum(d2, R)) ** 2, 0)
    ao = np.clip(1 - 0.48 * occ, 0.42, 1); d = np.clip(np.tensordot(l, n, 1), 0, 1)
    ref = 2 * n[2] * n - np.array([0, 0, 1])[:, None, None]
    # A round window that reflects in the glaze.
    box = smooth(0.90, 0.955, np.tensordot(l * [1, 1, 1.15] / np.linalg.norm(l * [1, 1, 1.15]), ref, 1)); strip = 0.10 * smooth(0.55, 0.98, np.tensordot(l, ref, 1))
    fres = 0.04 + 0.5 * (1 - n[2]) ** 4
    tone = r.choice([0.34, 0.92, 1.06, 1.12], len(balls), p=[0.30, 0.16, 0.30, 0.24])[np.maximum(idx, 0)]
    t = np.where(on, tone * (0.30 + 0.86 * d * (0.18 + 0.82 * vis)) * ao + 0.25 * fres * ao, 0.40 * (0.34 + 0.66 * vis) * ao)
    big = np.argsort(-balls[:, 2]); near = np.hypot(balls[:, 0] / s - 1130, balls[:, 1] / s - 480)
    pick = set([i for i in np.argsort(near + np.where(balls[:, 2] / s > 120, 0, 260))[:1]] + list(np.argsort(near + np.where(np.abs(balls[:, 2] / s - 50) < 25, 0, 400))[[3, 9]]))
    k = np.isin(idx, list(pick)).astype(float)
    t = np.where(k > 0, 0.30 + 0.55 * d * (0.3 + 0.7 * vis) * ao, t)
    return t, k, np.where(on, (box * 0.85 + strip) * (0.3 + 0.7 * vis), 0)


def reed(w, h, s, x, y):
    """Fluted glass, and a sun and a hill behind it."""
    P = 64 * s; c = (x / P) % 1 - 0.5
    X = (x - c * P * 2.75 - np.sign(c) * np.abs(c) ** 3 * P * 5) / s; Y = y / s + 10 * np.sin(c * 6)
    def behind(X, Y):
        sun = smooth(262, 236, np.hypot(X - 1090, Y - 430)); 
        hill = smooth(-14, 14, Y - (650 - 150 * np.sin(X / 330 + 0.5) - 45 * np.sin(X / 150)))
        hill2 = smooth(-14, 14, Y - (800 - 110 * np.sin(X / 260 + 2.4)))
        sky = 0.80 - 0.34 * Y / 1000 - 0.18 * smooth(900, 100, X)
        t = sky * (1 - hill) + hill * (0.40 - 0.10 * (Y - 600) / 400)
        t = t * (1 - hill2) + hill2 * 0.17
        return t, sun * (1 - hill) + 0.0 * hill, sun * (1 - hill)
    t = k = 0
    for j, wgt in zip(range(-3, 4), [1, 2, 3, 4, 3, 2, 1]):
        a, b, _ = behind(X + j * 5, Y + j * 2); t = t + a * wgt / 16; k = k + b * wgt / 16
    lens = np.cos(c * np.pi)
    t = t * (0.72 + 0.34 * lens) + 0.15 * smooth(0.12, 0.0, np.abs(c + 0.27)) + 0.05 * smooth(0.10, 0.0, np.abs(c - 0.34))
    t = np.where(k > 0.5, t * 0.6 + 0.22, t) * (1 - 0.55 * smooth(0.455, 0.5, np.abs(c)))
    return t, k, 0.35 * smooth(0.05, 0.0, np.abs(c + 0.29)) * (0.5 + 0.5 * np.cos(Y / 330 + 0.4)) + 0 * t


def fan(w, h, s, x, y):
    """Folded paper rosettes, pinned over each other."""
    X, Y = x / s, y / s
    fans = [(180, 160, 330, 44), (1500, 120, 300, 40), (620, 900, 340, 46), (1560, 900, 330, 44), (60, 760, 270, 38), (840, 40, 240, 34), (480, 470, 250, 36), (1330, 690, 215, 32), (1090, 420, 300, 42), (760, 610, 150, 26), (1415, 330, 160, 26)]
    z = np.zeros((h, w)); tone = np.full((h, w), 0.30); k = np.zeros((h, w)); floor = 0
    for i, (cx, cy, R, n) in enumerate(fans):
        dx, dy = X - cx, Y - cy; r = np.hypot(dx, dy); a = np.arctan2(dy, dx) + i * 0.7
        zig = lambda m, q=0.0: np.abs(((a + q) * m / (2 * np.pi)) % 1 * 2 - 1)
        rings = [(R, n, 1.0), (R * 0.70, n - 6, 0.0), (R * 0.42, n - 14, 1.0)] if R > 200 else [(R, n, 0.0), (R * 0.58, n - 8, 1.0)]
        for j, (Q, m, dark) in enumerate(rings):
            f = zig(m, j); rim = Q * (1 - 0.035 * f); on = r < rim; floor += 13
            height = floor + f * 21 * np.clip(r / Q, 0.08, 1) * (Q / R) ** 0.4
            z = np.where(on, height, z); special = i == 8 and j == 1 or i == 9 and j == 1
            c = [0.99, 0.42, 0.80, 0.27][(i + int(dark) * 1 + (j == 2) * 2) % 4]
            tone = np.where(on, c, tone); k = np.where(on, float(special), k)
        knob = r < R * 0.115; floor += 9
        z = np.where(knob, floor + np.sqrt(np.maximum((R * 0.115) ** 2 - r * r, 0)) * 0.35, z); tone = np.where(knob, 0.95 if i % 2 else 0.35, tone); k = np.where(knob, float(i in (6, 10)), k)
    d, sp, sh, ao, _ = relief(z * s, s, (-0.55, -0.62, 0.62), 110, 1.0)
    t = (tone * 0.9 + 0.05) * (0.20 + 0.98 * d * (0.30 + 0.70 * sh)) * (0.55 + 0.45 * ao)
    return np.where(k > 0.5, 0.18 + 0.52 * d * (0.35 + 0.65 * sh), t), k, 0 * t


def agate(w, h, s, x, y):
    """A slice of polished stone, band after band around its heart."""
    X, Y = x / s, y / s
    wx = 120 * noise(4, w, h, 4) + 42 * noise(7, w, h, 9); wy = 120 * noise(5, w, h, 4) + 42 * noise(8, w, h, 9)
    f = np.minimum(np.hypot((X + wx - 1130) * 0.82, Y + wy - 470), np.hypot(X + wx - 260, (Y + wy - 900) * 0.9) * 0.92 + 40)
    f = f + 9 * noise(9, w, h, 22) + 2.2 * noise(10, w, h, 70)
    r = np.random.default_rng(29); edge, tone = [0], []
    while edge[-1] < 1500:
        edge.append(edge[-1] + r.choice([5, 9, 15, 26, 44], p=[0.26, 0.28, 0.22, 0.16, 0.08])); tone.append(r.choice([0.10, 0.24, 0.42, 0.66, 0.86, 1.02], p=[0.16, 0.18, 0.14, 0.16, 0.18, 0.18]))
    edge, tone = np.array(edge), np.array(tone); i = np.clip(np.searchsorted(edge, f) - 1, 0, len(tone) - 1)
    within = (f - edge[i]) / (edge[i + 1] - edge[i])
    fibre = noise(17, w, h, 260) * 0.035
    t = tone[i] * (0.90 + 0.14 * within) + fibre
    band = lambda a, b: ((f > a) & (f < b)).astype(float)
    k = band(118, 150) + band(163, 170) + band(268, 290); t = np.where(k > 0, 0.50 + 0.12 * within + fibre, t)
    # Crystals in the heart.
    g = np.random.default_rng(3); pts = np.stack([g.uniform(850, 1420, 900), g.uniform(200, 740, 900)], 1)
    from scipy.spatial import cKDTree
    _, c = cKDTree(pts).query(np.stack([X, Y], -1)); facet = g.uniform(0.25, 1.10, 900)[c] + ((X - pts[c][..., 0]) * g.uniform(-1, 1, 900)[c] + (Y - pts[c][..., 1]) * g.uniform(-1, 1, 900)[c]) / 60
    heart = smooth(86, 80, f) * (X > 700); t = t * (1 - heart) + heart * facet * (0.35 + 0.65 * smooth(0, 80, f))
    t = nd.gaussian_filter(t, 0.7 * s); k = nd.gaussian_filter(k * (X > 640), 0.7 * s)
    gloss = np.exp(-(((X * 0.5 + Y) - 520 + 60 * noise(6, w, h, 2)) / 130) ** 2) * 0.10
    return t * (1.0 - 0.22 * smooth(500, 1000, np.hypot(X - 1000, Y - 450))), k, gloss


def hoop(w, h, s, x, y):
    """Satin rings that hold each other."""
    X, Y = (x / s - 800) / 250, (y / s - 500) / 250
    r = np.random.default_rng(5)
    rings = [(1.30, -0.05, 0.0, 1.05, 0.21, 0.55, 0.30), (2.35, 0.55, 0.1, 0.88, 0.17, -0.75, 0.5), (0.35, 0.75, 0.15, 0.80, 0.16, 0.85, -0.65), (2.25, -1.05, -0.1, 0.80, 0.15, 0.7, 0.75), (0.25, -1.05, -0.05, 0.92, 0.18, -0.60, -0.45), (-0.85, 0.10, 0.0, 0.85, 0.16, 0.65, 0.55), (3.2, -0.2, 0.0, 0.85, 0.16, 0.4, -0.8), (-1.75, -0.9, 0, 0.8, 0.15, -0.7, 0.4), (-1.9, 0.95, 0, 0.85, 0.16, 0.5, -0.5), (1.35, 1.55, 0, 0.8, 0.15, -0.5, 0.7), (-2.9, 0.1, 0, 0.8, 0.15, 0.7, 0.3)]
    M = []
    for (_, _, _, _, _, a, b) in rings:
        ca, sa, cb, sb = np.cos(a), np.sin(a), np.cos(b), np.sin(b)
        M.append(np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]) @ np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]))
    def scene(p, which=False):
        best = p[2] + 0.62; no = np.full(p[0].shape, -1)
        for i, (cx, cy, cz, R, q, _, _) in enumerate(rings):
            v = np.tensordot(M[i], np.stack([p[0] - cx, p[1] - cy, p[2] - cz]), 1)
            e = np.hypot(np.hypot(v[0], v[1]) - R, v[2]) - q
            if which: no = np.where(e < best, i, no)
            best = np.minimum(best, e)
        return (best, no) if which else best
    p = np.stack([X, Y, np.full_like(X, 1.6)]).astype(np.float32)
    for _ in range(46): p[2] -= scene(p) * 0.95
    _, no = scene(p, True); e = 0.004; n = []
    for a in range(3):
        o = np.zeros((3, 1, 1), np.float32); o[a] = e; n.append(scene(p + o) - scene(p - o))
    n = np.stack(n); n /= np.linalg.norm(n, axis=0) + 1e-9
    l = np.array([-0.50, -0.58, 0.64]); l /= np.linalg.norm(l); sh = np.ones_like(X); q = 0.03
    for _ in range(44):
        e = scene(p + n * 0.012 + l[:, None, None] * q); sh = np.minimum(sh, np.clip(0.5 + 3.2 * e / q, 0, 1)); q += 0.045
    sh = nd.gaussian_filter(sh * sh * (3 - 2 * sh), 1.6 * s)
    ao = 1
    for q in (0.05, 0.12, 0.24): ao = ao * np.clip(0.55 + 0.45 * scene(p + n * q) / q, 0, 1)
    ao = nd.gaussian_filter(ao, 1.2 * s)
    d = np.clip(np.tensordot(l, n, 1), 0, 1); hv = l + np.array([0, 0, 1]); hv /= np.linalg.norm(hv); sp = np.clip(np.tensordot(hv, n, 1), 0, 1)
    tone = np.array([0.5, 0.92, 0.40, 0.84, 0.94, 0.42, 0.45, 0.88, 0.40, 0.90, 0.5, 0.74])[no]
    k = (no == 0).astype(float); fl = no < 0
    t = tone * (0.24 + 0.88 * d * (0.12 + 0.88 * sh)) * (0.30 + 0.70 * ao) + 0.10 * (1 - n[2]) ** 3 * ~fl
    return np.where(k > 0, 0.26 + 0.62 * d * (0.25 + 0.75 * sh) * (0.4 + 0.6 * ao), t), k, np.where(fl, 0, (sp ** 38 * 0.42 + sp ** 240 * 0.5) * sh)


SCENES = {"canyon": canyon, "silk": silk, "dune": dune, "pebble": pebble, "reed": reed, "fan": fan, "agate": agate, "hoop": hoop}

# ── Colours ─────────────────────────────────────────────────────────────────────────
A = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
B = np.array([[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]])


def lab(hexa):
    c = np.array([int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]); c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return B @ np.cbrt(A @ c)


def rgb(o):
    c = np.linalg.inv(A) @ (np.linalg.inv(B) @ o.reshape(3, -1)) ** 3
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
    return np.clip(c, 0, 1).reshape(o.shape)


def ramp(stops, t):
    at = [a for a, _ in stops]; return np.stack([np.interp(t, at, [c[i] for _, c in stops]) for i in range(3)])


def colours(p, t, k, shine):
    base, support, spark = lab(p["base"]), lab(p["support"]), lab(p["spark"])
    at = lambda c, L, ch=1.0: np.array([L, c[1] * ch, c[2] * ch])
    mid = (base * 0.42 + support * 0.58); mid[1:] = base[1:] * 0.75 + support[1:] * 0.7
    body = [(0, at(base, base[0] * 0.52)), (0.26, base), (0.62, mid), (0.92, support), (1.15, at(support, 0.985, 0.5))]
    third = [(0, at(spark, spark[0] * 0.42, 0.75)), (0.32, at(spark, spark[0] * 0.78)), (0.55, spark), (0.85, at(spark, min(spark[0] + 0.10, 0.95), 0.92)), (1.2, at(spark, 0.98, 0.3))]
    o = ramp(body, t) * (1 - k) + ramp(third, t) * k
    white = np.array([0.985, support[1] * 0.3, support[2] * 0.3])[:, None, None]
    return rgb(o * (1 - np.clip(shine, 0, 1)) + white * np.clip(shine, 0, 1))


def main():
    a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
    scale = float(opt("--scale", 1)); out = Path(opt("--out", ROOT / "art")); out.mkdir(parents=True, exist_ok=True)
    src = (ROOT / "src/theme/palettes.ts").read_text()
    pal = {m[0]: dict(base=m[1], support=m[2], spark=m[3]) for m in re.findall(r"id: '(\w+)'.*?base: '(#\w+)', support: '(#\w+)', spark: '(#\w+)'", src)}
    for name in [n for n in SCENES if n in a] or pal:
        # Drawn larger, then made smaller: clean edges. The rings take minutes at twice the size.
        ss = 1.4 if name == "hoop" else 2; s = scale * ss; w, h = int(W * s), int(H * s)
        y, x = np.mgrid[0:h, 0:w].astype(float)
        t, k, shine = SCENES[name](w, h, s, x, y)
        img = Image.fromarray((colours(pal[name], t, k, shine).transpose(1, 2, 0) * 255 + 0.5).astype(np.uint8)).resize((int(W * scale), int(H * scale)), Image.LANCZOS)
        img.save(out / f"{name}.webp", quality=80, method=6)
        if scale == 1: img.resize((480, 300), Image.LANCZOS).save(out / f"{name}-small.webp", quality=78, method=6)
        print(name, flush=True)


main()
