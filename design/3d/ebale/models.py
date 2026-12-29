"""Pirogues, pontons et pavillon de l'invitation « Ebale » (voir README.md).

Aucune texture : la couleur et l'ombre sont rangées dans les sommets (en racine
carrée, pour garder du détail dans le noir), la
lumière des lanternes dans la première coordonnée de texture (en racine
carrée, 1 = MOST), le fil du bois dans la seconde. L'invitation y ajoute le
ciel et le soleil du moment.

    blender --background --factory-startup --python design/3d/ebale/models.py -- [rayons] [modèle…]

Écrit design/3d/build/ebale/<modèle>.glb, un aperçu .png et la position des
flammes en .json ; pack.py rassemble le tout.
"""

import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import common as c  # noqa: E402

WORK = c.WORK / "ebale"
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
RAYS = int(argv[0]) if argv else 160  # par sommet, pour l'ombre du ciel
SHADOWS = 6  # par sommet et par flamme
WANTED = argv[1:]

UP = np.array([0.0, 0.0, 1.0])
MOST = 6.0  # éclairement rangé comme « 1 »

WOOD = (0.135, 0.075, 0.042)  # bois de pirogue, ciré par l'usage
PLANK = (0.255, 0.185, 0.130)  # planches grisées par le soleil
POST = (0.165, 0.110, 0.075)
THATCH = (0.36, 0.265, 0.150)
IRON = (0.045, 0.043, 0.045)
BRASS = (0.48, 0.30, 0.10)
GLOBE = (1.0, 0.72, 0.36)
LINEN = (0.78, 0.73, 0.64)
PETAL = (0.90, 0.84, 0.76)
LEAF = (0.060, 0.115, 0.050)
CLAY = (0.33, 0.135, 0.070)
SKIN = (0.52, 0.42, 0.29)  # peau de tambour
ROPE = (0.36, 0.28, 0.18)
RAFFIA = (0.40, 0.27, 0.13)


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / max(np.linalg.norm(v), 1e-9)


def frame(direction, up=UP):
    """Deux axes perpendiculaires à une direction."""
    d = unit(direction)
    ref = up if abs(np.dot(d, up)) < 0.96 else np.array([1.0, 0, 0])
    side = unit(np.cross(d, ref))
    return side, np.cross(side, d)


def curve(points, count):
    """Courbe lisse passant par les points donnés."""
    points = np.asarray(points, dtype=float)
    if len(points) == 2:
        return np.linspace(points[0], points[1], count)
    ext = np.vstack([2 * points[0] - points[1], points, 2 * points[-1] - points[-2]])
    out = []
    for t in np.linspace(0, len(points) - 1 - 1e-9, count):
        i, f = int(t), t - int(t)
        a, b, d, e = ext[i : i + 4]
        out.append(0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f**2 + (3 * b - a - 3 * d + e) * f**3))
    return np.array(out)


class Shape:
    """Un modèle : un seul maillage, une couleur et un fil du bois par sommet."""

    def __init__(self, seed=1):
        self.rng = np.random.default_rng(seed)
        self.verts, self.colors, self.grain, self.faces, self.smooth = [], [], [], [], []
        self.lamps = []  # (position, puissance) : éclairent la cuisson
        self.marks = {}  # points repris par l'invitation

    def add(self, points, faces, color, grain=None, smooth=True):
        base = len(self.verts)
        points = np.asarray(points, dtype=float).reshape(-1, 3)
        color = np.asarray(color, dtype=float)
        self.verts.extend(points)
        self.colors.extend(np.broadcast_to(color, (len(points), 3)))
        self.grain.extend(np.zeros(len(points)) if grain is None else np.broadcast_to(grain, (len(points),)))
        for face in faces:
            self.faces.append(tuple(base + i for i in face))
            self.smooth.append(smooth)

    def sheet(self, rows, color, grain=None, closed=False, smooth=True):
        """Surface tendue sur des rangées de points."""
        rows = np.asarray(rows, dtype=float)
        n, m = rows.shape[:2]
        faces = []
        for i in range(n - 1):
            for j in range(m if closed else m - 1):
                k = (j + 1) % m
                faces.append((i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j))
        self.add(rows.reshape(-1, 3), faces, color, grain, smooth)

    def tube(self, line, radius, sides, color, grain=0.0):
        line = np.asarray(line, dtype=float)
        radius = np.broadcast_to(radius, (len(line),))
        rows = []
        side = None
        for i, p in enumerate(line):
            d = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
            if side is None:
                side, up = frame(d)
            else:
                d = unit(d)
                side = unit(side - d * np.dot(side, d))
                up = np.cross(side, d)
            a = np.arange(sides) / sides * 2 * math.pi
            rows.append(p + (np.cos(a)[:, None] * side + np.sin(a)[:, None] * up) * radius[i])
        self.sheet(rows, color, grain, closed=True)

    def beam(self, a, b, width, thick, color, cuts=1, up=UP, wear=0.0):
        """Pièce de bois à arêtes vives, coupée pour que la lumière cuite s'y dégrade."""
        a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
        side, top = frame(b - a, up)
        tint = np.asarray(color) * (1 + self.rng.uniform(-0.22, 0.22))
        g = self.rng.uniform(0.05, 0.95)
        t = np.linspace(0, 1, cuts + 1)[:, None]
        line = a + (b - a) * t
        corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        nudge = self.rng.uniform(-wear, wear, 3)
        for k in range(4):
            (x0, y0), (x1, y1) = corners[k], corners[(k + 1) % 4]
            p = line + (side * x0 * width + top * y0 * thick) / 2 + nudge
            q = line + (side * x1 * width + top * y1 * thick) / 2 + nudge
            self.sheet(np.stack([p, q], axis=1), tint, g, smooth=False)
        for end, order in ((line[0], (0, 1, 2, 3)), (line[-1], (3, 2, 1, 0))):
            points = [end + (side * x * width + top * y * thick) / 2 + nudge for x, y in corners]
            self.add(points, [order], tint * 0.85, g, smooth=False)

    def lathe(self, profile, segments, at, color, axis=UP, ref=None):
        """Objet tourné ; `profile` : (rayon, hauteur)."""
        side, up = frame(axis) if ref is None else (unit(ref), np.cross(unit(ref), unit(axis)))
        a = np.arange(segments) / segments * 2 * math.pi
        ring = np.cos(a)[:, None] * side + np.sin(a)[:, None] * up
        rows = [np.asarray(at) + ring * max(r, 1e-4) + unit(axis) * h for r, h in profile]
        self.sheet(rows, color, closed=True)

    # ── Objets ──

    def flower(self, at, facing, size, color=PETAL, petals=6):
        """Fleur blanche : des pétales creux autour d'un cœur jaune."""
        n = unit(facing)
        side, up = frame(n)
        turn = self.rng.uniform(0, 6.28)
        tint = np.asarray(color) * self.rng.uniform(0.82, 1.06)
        for k in range(petals):
            a = turn + k / petals * 2 * math.pi
            out = math.cos(a) * side + math.sin(a) * up
            across = np.cross(n, out)
            at = np.asarray(at, dtype=float)
            self.add([at, at + out * size * 0.62 + across * size * 0.34 + n * size * 0.26,
                      at + out * size * 1.02 + n * size * 0.20, at + out * size * 0.62 - across * size * 0.34 + n * size * 0.26],
                     [(0, 1, 2, 3)], [tint * 0.62, tint, tint, tint])
        self.add([at + n * size * 0.14 + side * size * 0.13 * math.cos(q) + up * size * 0.13 * math.sin(q) for q in (0, 2.1, 4.2)],
                 [(0, 1, 2)], (0.75, 0.42, 0.06))

    def leaves(self, at, facing, size, count):
        n = unit(facing)
        side, up = frame(n)
        for _ in range(count):
            a = self.rng.uniform(0, 6.28)
            out = unit(math.cos(a) * side + math.sin(a) * up + n * self.rng.uniform(-0.1, 0.5))
            across = np.cross(n, out)
            s = size * self.rng.uniform(0.7, 1.3)
            at = np.asarray(at, dtype=float)
            self.add([at, at + out * s * 0.5 + across * s * 0.2, at + out * s - n * s * 0.12, at + out * s * 0.5 - across * s * 0.2],
                     [(0, 1, 2, 3)], np.asarray(LEAF) * self.rng.uniform(0.6, 1.3))

    def garland(self, line, count, size, petals=6):
        """Guirlande de fleurs et de feuilles le long d'une ligne."""
        line = np.asarray(line)
        for i in range(count):
            t = (i + self.rng.uniform(0.2, 0.8)) / count * (len(line) - 1)
            k = min(int(t), len(line) - 2)
            at = line[k] + (line[k + 1] - line[k]) * (t - k)
            facing = unit(self.rng.normal(size=3) + UP * 0.9 + np.array([0, -0.9, 0]))
            spot = at + facing * size * 0.4
            self.leaves(spot - facing * size * 0.25, facing, size * 1.5, 2)
            self.flower(spot, facing, size * self.rng.uniform(0.75, 1.15), petals=petals)

    def lantern(self, at, scale=1.0, power=1.0, sides=14):
        """Lampe tempête : réservoir, globe, cheminée, montants et anse."""
        at = np.asarray(at, dtype=float)
        s = scale

        def ring(profile, color):
            self.lathe([(r * s, h * s) for r, h in profile], sides, at, color)

        ring([(0.0, 0.0), (0.078, 0.0), (0.082, 0.012), (0.082, 0.045), (0.066, 0.058), (0.036, 0.064), (0.034, 0.082), (0.052, 0.088)], IRON)
        ring([(0.050, 0.088), (0.060, 0.115), (0.066, 0.145), (0.060, 0.180), (0.045, 0.212), (0.040, 0.218)], GLOBE)
        ring([(0.056, 0.216), (0.058, 0.226), (0.040, 0.244), (0.034, 0.276), (0.050, 0.284), (0.044, 0.300), (0.0, 0.306)], IRON)
        for sign in (-1, 1):
            line = curve([at + np.array([sign * 0.070, 0, 0.05]) * s, at + np.array([sign * 0.094, 0, 0.13]) * s,
                          at + np.array([sign * 0.084, 0, 0.22]) * s, at + np.array([sign * 0.046, 0, 0.272]) * s], 8)
            self.tube(line, 0.0052 * s, 5, IRON)
        handle = [at + np.array([math.cos(a) * 0.088, 0, 0.235 + math.sin(a) * 0.155]) * s for a in np.linspace(0, math.pi, 11)]
        self.tube(handle, 0.0036 * s, 4, IRON)
        flame = at + UP * 0.150 * s
        self.lamps.append((flame, power))
        return flame

    def build(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([tuple(v) for v in self.verts], [], self.faces)
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        mesh.update()
        return c.link(bpy.data.objects.new(name, mesh))


# ── Pirogues ───────────────────────────────────────────────────────────────


def hull(shape, stern, bow, half, deep, sheer, color=WOOD, rings=30, ribs=13):
    """Coque creusée dans un seul tronc, le long de y ; la proue s'effile et se relève."""
    thick = 0.045
    outer, inner, rims = [], [], []
    for i in range(rings):
        t = i / (rings - 1)
        t = 1 - (1 - t) ** 1.35  # plus de coupes vers la proue
        y = stern + (bow - stern) * t
        front = max(0.0, (t - 0.42) / 0.58)
        back = max(0.0, (0.16 - t) / 0.16)
        w = half * (1 - front**2.3 * 0.93) * (1 - back**2 * 0.5)
        rim = deep[0] + sheer * front**2.0 + 0.10 * back**2
        keel = deep[1] + (rim - deep[1] - 0.10) * front**4.2 + 0.12 * back**2
        a = np.linspace(math.pi, 2 * math.pi, ribs)
        arc = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.72, np.abs(np.sin(a)) ** 0.80
        outer.append([(w * x, y, rim - (rim - keel) * z) for x, z in zip(*arc)])
        wi, floor = max(w - thick, 0.006), min(keel + thick * 1.2, rim - 0.02)
        inner.append([(wi * x, y, rim - (rim - floor) * z) for x, z in zip(*arc)])
        rims.append((w, wi, y, rim))
    # Traces d'herminette : le bois n'est jamais lisse.
    noise = shape.rng.normal(size=(rings, ribs)) * 0.0045
    inner = np.asarray(inner)
    inner[:, 1:-1, 2] += noise[:, 1:-1]
    tint = np.asarray(color) * (1 + shape.rng.uniform(-0.16, 0.16, (rings, ribs, 1)))
    grain = np.tile(np.linspace(0, 1, ribs), (rings, 1))
    shape.sheet(np.asarray(outer), (tint * 0.8).reshape(-1, 3), grain.ravel())
    shape.sheet(inner[:, ::-1], tint[:, ::-1].reshape(-1, 3), grain.ravel())
    for sign in (-1, 1):
        rows = [[(sign * w, y, z), (sign * (w - 0.004), y, z + 0.012), (sign * wi, y, z + 0.010), (sign * wi, y, z - 0.004)] for w, wi, y, z in rims]
        shape.sheet(rows, np.asarray(color) * 1.7, 0.5)
    # Le bec : une plate-forme étroite au bout de la proue.
    w, _wi, y, z = rims[-1]
    shape.beam((0, y - 0.26, z + 0.004), (0, y + 0.20, z + 0.062), 0.115, 0.050, np.asarray(color) * 1.35, 4)
    return rims


def width_at(rims, y):
    ys = [r[2] for r in rims]
    return np.interp(y, ys, [r[1] for r in rims]), np.interp(y, ys, [r[3] for r in rims])


def bench(shape, rims, y, depth=0.22, drop=0.05):
    w, rim = width_at(rims, y)
    shape.beam((-w - 0.02, y, rim - drop), (w + 0.02, y, rim - drop), depth, 0.032, np.asarray(WOOD) * 1.55, 6)
    return rim - drop + 0.016


def prow():
    """La pirogue de l'invité, vue de son siège : l'œil est à l'origine, à 1,1 m de l'eau."""
    s = Shape(11)
    rims = hull(s, -0.9, 3.75, 0.46, (0.34, -0.12), 0.36)
    seat = bench(s, rims, 2.02)
    # Lanterne posée sur la plate-forme avant, un peu à gauche du regard.
    w, rim = width_at(rims, 3.0)
    s.beam((-w - 0.03, 2.93, rim + 0.004), (w + 0.03, 2.93, rim + 0.004), 0.30, 0.026, np.asarray(WOOD) * 1.5, 6)
    s.marks["flame"] = s.lantern((-0.10, 2.92, rim + 0.018), 1.12, 1.0, 20)
    # Fleurs nouées autour de la proue et le long du bord.
    left = [(-(np.interp(y, [r[2] for r in rims], [r[0] for r in rims])), y, width_at(rims, y)[1] + 0.012) for y in np.linspace(3.10, 3.72, 8)]
    right = [(-x, y, z) for x, y, z in left]
    s.garland(left, 16, 0.040)
    s.garland(right, 16, 0.040)
    loop = [(math.cos(a) * 0.085, 3.62 + math.sin(a) * 0.05, 0.70 + math.sin(a) * 0.06) for a in np.linspace(0, 2 * math.pi, 13)]
    s.garland(loop, 14, 0.036)
    # Un pagne plié et un bouquet sur le banc.
    for k in range(4):
        z = seat + 0.010 + k * 0.017
        s.beam((0.06, 2.02, z), (0.30, 2.03, z), 0.165 - k * 0.004, 0.015, [LINEN, (0.42, 0.10, 0.05), LINEN, (0.55, 0.30, 0.08)][k], 3, wear=0.004)
    for k in range(13):
        a = k * 2.39996
        r = 0.020 * math.sqrt(k)
        spot = np.array([-0.17 + math.cos(a) * r, 1.99 + math.sin(a) * r * 0.9, seat + 0.085 - r * 0.35])
        facing = unit([math.cos(a) * r * 7, -0.35 + math.sin(a) * r * 7, 1])
        s.leaves(spot - UP * 0.02, facing, 0.055, 2)
        s.flower(spot, facing, 0.031)
    s.tube(curve([(-0.17, 1.99, seat + 0.07), (-0.10, 1.93, seat + 0.02), (-0.03, 1.90, seat + 0.012)], 6), 0.012, 6, LEAF)
    # Cordage lové au fond.
    coil = [(0.02 + math.cos(a) * (0.11 - a * 0.0022), 2.52 + math.sin(a) * (0.11 - a * 0.0022), 0.03 + a * 0.0036) for a in np.linspace(0, 24, 90)]
    s.tube(coil, 0.0105, 5, ROPE)
    return s


def sailboat():
    """La pirogue qui porte le portrait du couple. La voile elle-même est tendue par l'invitation."""
    s = Shape(12)
    rims = hull(s, -2.3, 2.4, 0.44, (0.36, -0.12), 0.40, rings=24, ribs=9)
    bench(s, rims, -0.9)
    bench(s, rims, 0.42, 0.30, 0.02)
    mast = 5.05
    s.tube([(0, 0.42, 0.0), (0, 0.42, 1.8), (0.01, 0.42, 3.6), (0, 0.42, mast)], [0.052, 0.047, 0.040, 0.026], 9, np.asarray(WOOD) * 1.5, 0.4)
    # Vergue en haut, bôme en bas : la voile est laissée entre les deux.
    top, low, half = 4.72, 1.22, 1.40
    for z, r in ((top, 0.032), (low, 0.030)):
        s.tube([(-half - 0.16, 0.34, z), (-half * 0.5, 0.335, z + 0.012), (half * 0.5, 0.335, z + 0.012), (half + 0.16, 0.34, z)], [0.018, r, r, 0.018], 8, np.asarray(WOOD) * 1.7, 0.6)
    for x in np.linspace(-half + 0.06, half - 0.06, 11):
        for z in (top, low):
            loop = [(x + 0.004 * k, 0.335 + math.cos(a) * 0.044, z + 0.012 + math.sin(a) * 0.046) for k, a in enumerate(np.linspace(0, 2 * math.pi, 9))]
            s.tube(loop, 0.007, 4, ROPE)
    for a, b in (((0, 0.42, mast - 0.05), (0, 2.42, 0.80)), ((0, 0.42, mast - 0.05), (-0.36, -1.6, 0.40)), ((0, 0.42, mast - 0.05), (0.36, -1.6, 0.40)),
                 ((-half - 0.1, 0.34, low), (-0.30, -1.2, 0.40)), ((half + 0.1, 0.34, low), (0.30, -1.2, 0.40))):
        a, b = np.array(a), np.array(b)
        s.tube(curve([a, (a + b) / 2 - UP * 0.05, b], 7), 0.007, 4, ROPE)
    s.garland(curve([(-half, 0.30, top + 0.02), (-half * 0.5, 0.26, top - 0.13), (0, 0.28, top + 0.05)], 14), 30, 0.055)
    s.garland(curve([(0, 0.28, top + 0.05), (half * 0.5, 0.26, top - 0.13), (half, 0.30, top + 0.02)], 14), 30, 0.055)
    s.garland([(-0.09, 2.10, 0.70), (-0.05, 2.35, 0.76), (0.05, 2.35, 0.76), (0.09, 2.10, 0.70)], 14, 0.045)
    # Deux lanternes au pied de la voile : elles éclairent la photo.
    s.marks["flames"] = [s.lantern((x, 0.18, 0.42), 1.15, 1.5) for x in (-0.24, 0.24)]
    s.marks["sail"] = {"half": half, "top": top - 0.03, "low": low + 0.04, "y": 0.30}
    return s


# ── Pontons ────────────────────────────────────────────────────────────────


def drum(s, at, height, radius):
    at = np.asarray(at, dtype=float)
    s.lathe([(radius * 0.55, 0), (radius * 0.62, height * 0.12), (radius * 0.80, height * 0.5), (radius, height * 0.86), (radius * 0.98, height * 0.97)], 18, at, np.asarray(WOOD) * 1.5)
    s.lathe([(radius * 1.03, height * 0.90), (radius * 1.04, height * 0.97), (radius * 0.98, height), (0, height * 1.004)], 18, at, SKIN)
    for k in range(9):
        a = k / 9 * 2 * math.pi
        for d in (-0.16, 0.16):
            s.tube([at + np.array([math.cos(a) * radius * 1.05, math.sin(a) * radius * 1.05, height * 0.91]),
                    at + np.array([math.cos(a + d) * radius * 0.83, math.sin(a + d) * radius * 0.83, height * 0.52])], 0.0055, 4, ROPE)
    s.tube([at + np.array([math.cos(a) * radius * 0.83, math.sin(a) * radius * 0.83, height * 0.52]) for a in np.linspace(0, 2 * math.pi, 19)], 0.010, 4, ROPE)


def stool(s, at, height=0.40, sides=14):
    at = np.asarray(at, dtype=float)
    s.lathe([(0.02, height - 0.05), (0.19, height - 0.045), (0.205, height - 0.02), (0.19, height), (0, height - 0.012)], sides, at, np.asarray(WOOD) * 1.6)
    for k in range(3):
        a = k / 3 * 2 * math.pi + 0.4
        out = np.array([math.cos(a), math.sin(a), 0])
        s.tube([at + out * 0.10 + UP * (height - 0.04), at + out * 0.13 + UP * height * 0.5, at + out * 0.17], [0.022, 0.019, 0.017], max(4, sides // 3), np.asarray(WOOD) * 1.4)


def jar(s, at, height, flowers=0):
    at = np.asarray(at, dtype=float)
    r = height * 0.36
    s.lathe([(r * 0.5, 0), (r * 0.8, height * 0.16), (r, height * 0.45), (r * 0.80, height * 0.76), (r * 0.44, height * 0.92), (r * 0.56, height), (r * 0.40, height * 0.99), (r * 0.36, height * 0.86)], 18, at, CLAY)
    for k in range(flowers):
        a = k * 2.39996
        lean = 0.12 + 0.55 * math.sqrt((k + 0.5) / flowers)
        out = unit([math.cos(a) * lean, math.sin(a) * lean, 1])
        tip = at + UP * height * 0.95 + out * height * s.rng.uniform(0.62, 1.0)
        s.tube([at + UP * height * 0.92, tip], 0.0045, 3, LEAF)
        s.leaves(at + UP * height + (tip - at - UP * height) * 0.6, out, 0.12, 2)
        s.flower(tip, out, s.rng.uniform(0.055, 0.080))


def candle(s, at, height, radius=0.022, sides=9):
    at = np.asarray(at, dtype=float)
    s.lathe([(radius, 0), (radius, height), (radius * 0.6, height), (0, height * 0.97)], sides, at, LINEN)
    flame = at + UP * (height + 0.022)
    s.lamps.append((flame, 0.16))
    s.marks.setdefault("candles", []).append(flame)


def cloth_table(s, at, radius, height, seed, folds=72):
    """Table ronde nappée jusqu'au sol."""
    at = np.asarray(at, dtype=float)
    a = np.arange(folds) / folds * 2 * math.pi
    ring = np.stack([np.cos(a), np.sin(a), np.zeros(folds)], axis=1)
    wave = np.cos(a * 9 + seed)
    rows, tint = [], []
    for r, h, w in ((0.02, height, 0), (radius * 0.6, height, 0), (radius * 0.98, height, 0), (radius, height - 0.012, 0.0),
                    (radius * 1.005, height * 0.7, 0.03), (radius * 1.02, height * 0.35, 0.055), (radius * 1.04, 0.01, 0.075)):
        rows.append(at + ring * (r + wave[:, None] * w) + UP * h)
        tint.append(np.asarray(LINEN) * (1 + 0.10 * wave[:, None] * (w > 0)))
    s.sheet(rows, np.concatenate(tint), closed=True)


def dock(kind):
    """Un ponton : le bout est à l'origine, la rive vers x positif, le regard vient de y négatif."""
    s = Shape(30 + kind)
    deck, depth, length = 0.62, 1.7, 8.4
    x = -0.10
    while x < length:
        w = s.rng.uniform(0.150, 0.205)
        over = s.rng.uniform(-0.05, 0.07, 2)
        s.beam((x + w / 2, -over[0], deck), (x + w / 2, depth + over[1], deck), w - 0.014, 0.040, PLANK, 4, wear=0.006)
        x += w
    for y in (0.12, depth - 0.12):
        s.beam((-0.05, y, deck - 0.085), (length, y, deck - 0.085), 0.075, 0.13, POST, 22)
    for i, x in enumerate(np.arange(0.12, length, 1.62)):
        for y in (0.02, depth - 0.02):
            top = deck + (s.rng.uniform(0.16, 0.42) if i else 0.62)
            lean = s.rng.uniform(-0.03, 0.03, 2)
            s.tube([(x, y, -0.7), (x, y, deck * 0.4), (x + lean[0], y + lean[1], top)], [0.066, 0.063, 0.056], 9, POST, s.rng.uniform())
            s.lathe([(0.056, 0), (0.04, 0.012), (0, 0.016)], 9, (x + lean[0], y + lean[1], top), np.asarray(PLANK) * 1.1)
    # Corde souple d'un pieu à l'autre.
    a, b = np.array([0.12, 0.02, deck + 0.50]), np.array([1.74, 0.02, deck + 0.22])
    s.tube(curve([a, (a + b) / 2 - UP * 0.20, b], 11), 0.013, 5, ROPE)
    # Potence et lanterne.
    px, py, tall = 0.30, depth - 0.16, 3.05
    s.tube([(px, py, deck), (px, py, 1.6), (px - 0.015, py, tall)], [0.050, 0.046, 0.038], 9, POST, 0.3)
    arm = curve([(px, py, tall - 0.12), (px - 0.10, py - 0.16, tall + 0.06), (px - 0.18, py - 0.44, tall + 0.02)], 9)
    s.tube(arm, np.linspace(0.028, 0.016, 9), 7, POST, 0.3)
    hook = arm[-1]
    s.tube([hook, hook - UP * 0.16], 0.006, 4, IRON)
    s.marks["flame"] = s.lantern(hook - UP * (0.16 + 0.385 * 1.55), 1.55, 3.2)
    s.garland(curve([(px, py - 0.03, tall - 0.05), (px + 0.05, py - 0.06, tall - 0.6), (px - 0.03, py - 0.05, tall - 1.2)], 12), 26, 0.050)
    floor = deck + 0.02
    if kind == 1:  # le coutumier : tambours et tabouret
        drum(s, (1.02, 0.72, floor), 0.78, 0.20)
        drum(s, (1.52, 0.98, floor), 0.58, 0.17)
        stool(s, (0.98, 1.22, floor))
        jar(s, (2.20, 0.62, floor), 0.46)
        jar(s, (2.55, 0.92, floor), 0.34, 7)
    elif kind == 2:  # la cérémonie : jarres fleuries
        jar(s, (0.98, 0.46, floor), 0.52, 17)
        jar(s, (1.16, 1.16, floor), 0.68, 19)
        jar(s, (2.02, 0.56, floor), 0.44, 13)
        for i, (x, y) in enumerate(((1.45, 0.42), (1.60, 0.72), (0.72, 0.36))):
            candle(s, (x, y, floor), 0.16 + 0.05 * i, 0.030)
    else:  # la fête : table nappée, verres et bougies
        at = np.array([1.35, 0.86, floor])
        cloth_table(s, at, 0.46, 0.76, 1.0)
        for i in range(3):
            q = i * 2.1 + 0.4
            candle(s, at + np.array([math.cos(q) * 0.12, math.sin(q) * 0.12, 0.76]), 0.13 + 0.05 * i)
        for i in range(4):
            q = i * 1.57 + 0.9
            spot = at + np.array([math.cos(q) * 0.31, math.sin(q) * 0.31, 0.762])
            s.lathe([(0.030, 0), (0.004, 0.006), (0.004, 0.085), (0.026, 0.115), (0.031, 0.160), (0.027, 0.205)], 9, spot, (0.62, 0.52, 0.36))
        stool(s, (2.10, 0.62, floor), 0.44)
        jar(s, (2.62, 1.05, floor), 0.44, 11)
    return s


# ── Pavillon d'arrivée ─────────────────────────────────────────────────────


def thatch(s, half_x, half_y, eave, ridge_z, ridge_half, tiers=7, around=92):
    """Toit de paille à quatre pans, en rangs superposés aux bords irréguliers."""
    a = np.arange(around) / around * 2 * math.pi
    # Rectangle arrondi, pour des arêtes douces.
    sx, sy = np.cos(a), np.sin(a)
    ox = np.sign(sx) * np.abs(sx) ** 0.42
    oy = np.sign(sy) * np.abs(sy) ** 0.42

    def ring(t, lift=0.0, jag=0.0):
        """t = 0 au bord du toit, 1 au faîte."""
        sag = 0.07 * math.sin(math.pi * t)
        x = ox * (half_x * (1 - t) + ridge_half * t)
        y = oy * (half_y * (1 - t) + 0.05 * t)
        z = eave + (ridge_z - eave) * (t - sag) + lift
        return np.stack([x, y, np.full(around, z) + (s.rng.uniform(-jag, jag, around) if jag else 0)], axis=1)

    for k in range(tiers):
        t0, t1 = k / tiers, min(1.0, (k + 1.35) / tiers)
        shade = 1 + s.rng.uniform(-0.22, 0.22, around)
        rows = [ring(max(t0 - 0.030, -0.03), 0.0, 0.050), ring(t0, 0.085, 0.012), ring((t0 + t1) / 2, 0.06, 0.012), ring(t1, 0.0)]
        tint = np.concatenate([np.asarray(THATCH)[None] * (shade * m)[:, None] for m in (0.62, 1.0, 0.95, 0.8)])
        s.sheet(np.stack(rows), tint, np.tile(s.rng.uniform(0, 1, around), 4), closed=True)
    # Dessous : la charpente éclairée par la fête.
    s.sheet(np.stack([ring(-0.02, -0.03), ring(0.5, -0.12), ring(0.97, -0.10)]), np.asarray(THATCH) * 0.7, closed=True)
    # Brins qui dépassent au bord.
    edge = ring(-0.02, 0.0)
    for i in range(around):
        for _ in range(4):
            p = edge[i] + (edge[(i + 1) % around] - edge[i]) * s.rng.uniform()
            out = unit([p[0] / half_x, p[1] / half_y, 0])
            long = s.rng.uniform(0.10, 0.30)
            across = np.array([-out[1], out[0], 0]) * 0.016
            s.add([p - across + UP * 0.04, p + across + UP * 0.04, p + out * long * 0.4 - UP * long], [(0, 1, 2)], np.asarray(THATCH) * s.rng.uniform(0.6, 1.2))
    s.tube([(-ridge_half - 0.12, 0, ridge_z + 0.04), (0, 0, ridge_z + 0.09), (ridge_half + 0.12, 0, ridge_z + 0.04)], 0.11, 9, np.asarray(THATCH) * 0.8)


def pavilion():
    """La paillote de la fête : le milieu de la première marche est à l'origine."""
    s = Shape(50)
    front, back, half, deck = 2.3, 9.3, 5.6, 1.02
    # Marches larges, de l'eau à la salle.
    for i in range(6):
        z = -0.10 + i * 0.205
        y = i * 0.40
        for j in range(3):
            s.beam((-2.1, y + 0.065 + j * 0.128, z), (2.1, y + 0.065 + j * 0.128, z), 0.118, 0.045, PLANK, 9, wear=0.004)
        s.beam((-2.05, y + 0.02, z - 0.11), (2.05, y + 0.02, z - 0.11), 0.030, 0.17, POST, 9)
    for x in (-2.18, 2.18):
        s.beam((x, -0.06, -0.10), (x, front + 0.05, deck + 0.05), 0.075, 0.24, POST, 14)
        for i, y in enumerate((0.02, 1.16)):
            z = -0.05 + y * 0.5
            s.tube([(x, y, -0.7), (x, y, z + 0.9)], [0.07, 0.055], 9, POST, 0.2)
            s.marks.setdefault("flames", []).append(s.lantern((x, y, z + 0.905), 1.35, 1.7, 11))
            s.garland([(x, y - 0.04, z + 0.85), (x + 0.03, y - 0.05, z + 0.30)], 10, 0.060, 5)
    # Plancher.
    x = -half
    while x < half:
        w = s.rng.uniform(0.21, 0.27)
        s.beam((x + w / 2, front, deck), (x + w / 2, back, deck), w - 0.014, 0.05, PLANK, 5)
        x += w
    s.beam((-half, front - 0.02, deck - 0.12), (half, front - 0.02, deck - 0.12), 0.05, 0.22, POST, 20)
    for x in np.linspace(-half + 0.1, half - 0.1, 8):
        for y in (front + 0.15, (front + back) / 2, back - 0.15):
            s.tube([(x, y, -0.7), (x, y, deck)], 0.085, 8, POST, 0.2)
    # Poteaux et toit.
    eave = 3.70
    columns = [(x, y) for x in (-half + 0.35, -2.35, 2.35, half - 0.35) for y in (front + 0.35, back - 0.35)]
    columns += [(x, (front + back) / 2) for x in (-half + 0.35, half - 0.35)]
    for x, y in columns:
        s.tube([(x, y, deck), (x + 0.02, y, 2.3), (x, y, eave + 0.35)], [0.105, 0.092, 0.085], 11, POST, s.rng.uniform())
    for y in (front + 0.35, back - 0.35):
        s.beam((-half, y, eave + 0.10), (half, y, eave + 0.10), 0.13, 0.15, POST, 16)
    middle = (front + back) / 2
    roof = Shape(51)
    thatch(roof, half + 1.15, (back - front) / 2 + 1.05, eave - 0.05, 7.6, 1.9)
    s.add(np.array(roof.verts) + np.array([0, middle, 0]), roof.faces, np.array(roof.colors), np.array(roof.grain))
    # Voilages noués aux poteaux de façade.
    for x, way in ((-2.35, -1), (-2.35, 1), (2.35, -1), (2.35, 1)):
        rows, tint = [], []
        spans = np.linspace(0, 1, 17)
        for h in np.linspace(0, 1, 16):
            pinch = 0.16 + 0.84 * (abs(h - 0.60) / 0.60) ** 1.3 if h < 0.60 else 0.16 + 0.42 * ((h - 0.60) / 0.40) ** 0.8
            fold = np.cos(spans * 25) * 0.040 * (0.5 + pinch)
            rows.append([(x + way * (0.08 + q * 1.02 * pinch), front + 0.30 - 0.06 + f, eave + 0.02 - h * (eave - deck - 0.03)) for q, f in zip(spans, fold)])
            tint.append(np.asarray(LINEN)[None] * (0.92 + 0.10 * np.cos(spans * 25))[:, None])
        s.sheet(rows, np.concatenate(tint))
        s.garland([(x + way * 0.06, front + 0.18, eave - 1.62), (x + way * 0.24, front + 0.18, eave - 1.68)], 7, 0.07)
    s.garland(curve([(-2.35, front + 0.24, eave + 0.02), (-1.2, front + 0.16, eave - 0.30), (0, front + 0.18, eave - 0.36), (1.2, front + 0.16, eave - 0.30), (2.35, front + 0.24, eave + 0.02)], 26), 54, 0.095, 5)
    # Tables dressées.
    for i, (x, y) in enumerate(((-3.55, front + 1.75), (3.55, front + 1.75), (-1.75, front + 3.4), (1.75, front + 3.4), (-3.7, back - 1.5), (3.7, back - 1.5), (0, back - 1.4))):
        at = np.array([x, y, deck + 0.025])
        cloth_table(s, at, 0.78, 0.76, i, 45)
        for k in range(3):
            q = k * 2.1 + i
            candle(s, at + np.array([math.cos(q) * 0.14, math.sin(q) * 0.14, 0.76]), 0.16 + 0.07 * k, 0.026, 6)
        for k in range(6):
            q = k * 2.39996
            r = 0.055 * math.sqrt(k + 0.4)
            s.flower(at + np.array([math.cos(q) * r, math.sin(q) * r, 0.80]), (math.cos(q) * r * 4, math.sin(q) * r * 4, 1), 0.064, petals=5)
        for k in range(4):
            q = k / 4 * 2 * math.pi + i
            seat = at + np.array([math.cos(q) * 1.12, math.sin(q) * 1.12, 0])
            stool(s, seat, 0.44, 8)
    # Lanternes suspendues sous la charpente.
    for x, y, z in ((-3.4, front + 1.5, 3.05), (0, front + 1.9, 3.25), (3.4, front + 1.5, 3.05), (-1.9, back - 2.4, 3.3), (1.9, back - 2.4, 3.3)):
        s.tube([(x, y, z + 0.60), (x, y, eave + 1.3)], 0.008, 4, IRON)
        s.marks["flames"].append(s.lantern((x, y, z), 1.6, 7.0, 9))
    s.marks["posts"] = [(x, front + 0.30, eave) for x in (-half + 0.35, -2.35, 2.35, half - 0.35)]
    s.marks["eave"] = {"half": half + 1.05, "front": middle - (back - front) / 2 - 0.95, "z": eave - 0.12}
    return s


# ── Cuisson ────────────────────────────────────────────────────────────────


def light(shape, normals):
    """Ombre du ciel et lumière des flammes, sommet par sommet, par lancer de rayons.

    Chaque sommet est regardé des deux côtés et garde le plus dégagé : une
    feuille n'a pas d'envers, et l'intérieur d'un objet plein est toujours noir.
    """
    verts = np.array(shape.verts)
    globe = np.array([np.allclose(col, GLOBE) for col in shape.colors])
    solid = [f for f in shape.faces if not globe[f[0]]]  # le verre laisse passer la lumière
    tree = BVHTree.FromPolygons([tuple(v) for v in verts], solid)
    cast = tree.ray_cast
    count = len(verts)
    rng = np.random.default_rng(5)

    direct = np.zeros((count, 2))
    for at, power in shape.lamps:
        for k in range(SHADOWS):
            spot = np.asarray(at) + rng.normal(size=3) * 0.02
            way = spot - verts
            far = np.linalg.norm(way, axis=1)
            way /= far[:, None]
            facing = np.einsum("ij,ij->i", way, normals)
            force = power / (far**2 + 0.02) / SHADOWS
            for i in np.nonzero(force * np.abs(facing) > 0.004 / SHADOWS)[0]:
                d = Vector(way[i])
                if cast(Vector(verts[i]) + d * 0.004, d, far[i] - 0.03)[0] is None:
                    side = 0 if facing[i] > 0 else 1
                    direct[i, side] += force[i] * abs(facing[i])
                    direct[i, 1 - side] += force[i] * abs(facing[i]) * 0.12
    hit_light = np.array([direct[list(f)].max(axis=1).mean() for f in solid])

    # Rayons répartis sur la sphère : la moitié pour chaque côté.
    k = np.arange(RAYS) + 0.5
    z = 1 - 2 * k / RAYS
    turn = k * math.pi * (1 + math.sqrt(5))
    sphere = np.stack([np.sqrt(1 - z * z) * np.cos(turn), np.sqrt(1 - z * z) * np.sin(turn), z], axis=1)
    ways = [Vector(w) for w in sphere]
    lean = normals @ sphere.T
    sky, bounce = np.zeros((count, 2)), np.zeros((count, 2))
    total = np.maximum(lean, 0).sum(axis=1) + 1e-6
    for i in range(count):
        at = Vector(verts[i])
        for j, w in enumerate(ways):
            hit = cast(at + w * 0.004, w, 2.4)
            side = 0 if lean[i, j] > 0 else 1
            weight = abs(lean[i, j]) / total[i]
            if hit[0] is None:
                sky[i, side] += weight
            else:
                sky[i, side] += weight * (hit[3] / 2.4) ** 1.5 * 0.7
                bounce[i, side] += weight * hit_light[hit[2]]
    shade = np.clip(sky.max(axis=1), 0, 1)
    warm = (direct + bounce * 0.42).max(axis=1)
    warm[globe] = MOST * 0.92
    shade[globe] = 1
    return shade, warm


def finish(name, shape):
    obj = shape.build(name)
    mesh = obj.data
    normals = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get("normal", normals)
    shade, warm = light(shape, normals.reshape(-1, 3).astype(float))
    albedo = np.array(shape.colors) * (0.10 + 0.90 * shade[:, None])
    warm = np.sqrt(np.clip(warm / MOST, 0, 1))

    layer = mesh.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    layer.data.foreach_set("color", np.column_stack([np.sqrt(np.clip(albedo, 0, 1)), np.ones(len(albedo))]).astype(np.float32).ravel())
    mesh.color_attributes.active_color = layer
    uv = mesh.uv_layers.new(name="UVMap")
    corners = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", corners)
    pairs = np.column_stack([warm, np.array(shape.grain)])[corners]
    uv.data.foreach_set("uv", pairs.astype(np.float32).ravel())

    WORK.mkdir(parents=True, exist_ok=True)
    keep, c.WORK = c.WORK, WORK
    c.export_glb(name, [obj])
    c.WORK = keep
    triangles = sum(len(f) - 2 for f in shape.faces)
    print("MODELE", name, len(mesh.vertices), "sommets,", triangles, "triangles, ombre %.2f, flamme %.2f" % (shade.mean(), warm.mean()))
    return obj


PREVIEWS = {
    "prow": ((0, -0.35, 1.1), (0, 3.4, 0.62), 62), "sailboat": ((2.6, -8.5, 1.3), (0, 0.4, 2.3), 44),
    "dock1": ((-2.4, -6.0, 1.3), (1.3, 0.8, 1.35), 40), "dock2": ((-2.4, -6.0, 1.3), (1.3, 0.8, 1.35), 40),
    "dock3": ((-2.4, -6.0, 1.3), (1.3, 0.8, 1.35), 40), "pavilion": ((0, -13.5, 1.5), (0, 3, 3.1), 50),
}


def preview(name, obj):
    """Aperçu : ce que verra l'invitation à la tombée de la nuit."""
    scene = bpy.context.scene
    material = bpy.data.materials.new("aperçu")
    material.use_nodes = True
    tree = material.node_tree
    nodes = {kind: tree.nodes.new(kind) for kind in ("ShaderNodeVertexColor", "ShaderNodeUVMap", "ShaderNodeSeparateXYZ", "ShaderNodeEmission")}
    nodes["ShaderNodeVertexColor"].layer_name = "Color"
    power = tree.nodes.new("ShaderNodeMath")
    power.operation = "POWER"
    power.inputs[1].default_value = 2
    gain = tree.nodes.new("ShaderNodeVectorMath")
    gain.operation = "MULTIPLY_ADD"
    warm = tree.nodes.new("ShaderNodeVectorMath")
    warm.operation = "SCALE"
    warm.inputs[0].default_value = (1.0 * MOST, 0.52 * MOST, 0.19 * MOST)
    gain.inputs[2].default_value = (0, 0, 0)
    add = tree.nodes.new("ShaderNodeVectorMath")
    add.inputs[1].default_value = (0.42, 0.50, 0.66)
    link = tree.links.new
    link(nodes["ShaderNodeUVMap"].outputs[0], nodes["ShaderNodeSeparateXYZ"].inputs[0])
    link(nodes["ShaderNodeSeparateXYZ"].outputs[0], power.inputs[0])
    link(power.outputs[0], warm.inputs["Scale"])
    link(warm.outputs[0], add.inputs[0])
    square = tree.nodes.new("ShaderNodeVectorMath")
    square.operation = "MULTIPLY"
    link(nodes["ShaderNodeVertexColor"].outputs[0], square.inputs[0])
    link(nodes["ShaderNodeVertexColor"].outputs[0], square.inputs[1])
    link(square.outputs[0], gain.inputs[0])
    link(add.outputs[0], gain.inputs[1])
    link(gain.outputs[0], nodes["ShaderNodeEmission"].inputs[0])
    link(nodes["ShaderNodeEmission"].outputs[0], next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
    obj.data.materials.clear()
    obj.data.materials.append(material)
    eye, look, fov = PREVIEWS[name]
    data = bpy.data.cameras.new(name)
    data.sensor_fit = "VERTICAL"
    data.angle = math.radians(fov)
    data.clip_start = 0.05
    camera = c.link(bpy.data.objects.new(name + "-caméra", data))
    camera.location = eye
    camera.rotation_euler = (c.vec(*look) - c.vec(*eye)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = 560, 560
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 24
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(WORK / f"{name}.png")
    bpy.ops.render.render(write_still=True)


def plain(value):
    if isinstance(value, dict):
        return {k: plain(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)) and len(value) and isinstance(value[0], (list, tuple, np.ndarray)):
        return [plain(v) for v in value]
    if isinstance(value, (list, tuple, np.ndarray)):
        x, y, z = value
        return [round(float(x), 4), round(float(z), 4), round(float(-y), 4)]  # repère du site
    return round(float(value), 4)


MODELS = {"prow": prow, "sailboat": sailboat, "dock1": lambda: dock(1), "dock2": lambda: dock(2), "dock3": lambda: dock(3), "pavilion": pavilion}


def main():
    for name, make in MODELS.items():
        if WANTED and name not in WANTED:
            continue
        c.reset()
        scene = bpy.context.scene
        world = bpy.data.worlds.new("nuit")
        world.use_nodes = True
        next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs["Strength"].default_value = 0.0
        scene.world = world
        shape = make()
        obj = finish(name, shape)
        preview(name, obj)
        (WORK / f"{name}.json").write_text(json.dumps(plain(shape.marks)), encoding="utf-8")


if __name__ == "__main__":
    main()
