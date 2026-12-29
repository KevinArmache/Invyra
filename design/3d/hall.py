"""La salle : tables le long des pétales du lotus, un couvert, une chaise.

Aucune lumière cuite ici : les bougies s'allument une à une, la salle est donc
éclairée en direct (components/home/stage/hall.js). Les couleurs des petits
objets sont portées par leurs sommets.
"""

import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402

# Plan du lotus (100 × 78) vers la salle, en mètres. Mêmes valeurs dans
# components/home/stage/hall.js.
SCALE, CENTRE = 0.26, (50, 39)
TOP = 0.76       # hauteur des tables
HALF = 0.42      # demi-largeur du plateau


def ground(point):
    """Point du dessin vers le sol de Blender (y vers le fond)."""
    return np.array([(point[0] - CENTRE[0]) * SCALE, -(point[1] - CENTRE[1]) * SCALE])


def runs():
    """Lignes du lotus, coupées à leurs angles vifs : une table par morceau."""
    result = []
    for line in c.lotus()["lines"]:
        current = []
        for segment in line:
            points = [ground(c.bezier(*segment, t)) for t in np.linspace(0, 1, 60)]
            if current:
                a = current[-1] - current[-2]
                b = points[1] - points[0]
                turn = math.degrees(math.acos(float(np.clip(a @ b / np.linalg.norm(a) / np.linalg.norm(b), -1, 1))))
                if turn > 30:
                    result.append(np.array(current))
                    current = []
                else:
                    points = points[1:]
            current.extend(points)
        result.append(np.array(current))
    return result


def resample(points, step):
    lengths = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    count = max(2, round(lengths[-1] / step))
    where = np.linspace(0, lengths[-1], count + 1)
    return where, np.stack([np.interp(where, lengths, points[:, k]) for k in (0, 1)], axis=1)


def tables():
    """Nappes d'un seul tenant : dessus plat, tombé à plis jusqu'au sol, bouts arrondis."""
    bm = bmesh.new()
    shade = bm.loops.layers.float_color.new("Couleur")
    # Coupe de la nappe : (écart au bord, hauteur, ampleur des plis, clarté).
    skirt = [(-0.03, 0.0, 0.0, 1.0), (0.0, -0.012, 0.0, 0.80), (0.010, -0.10, 0.22, 0.52),
             (0.022, -0.36, 0.72, 0.36), (0.040, -0.752, 1.0, 0.20)]
    for points in runs():
        _, line = resample(points, 0.16)
        tangent = np.gradient(line, axis=0)
        tangent /= np.linalg.norm(tangent, axis=1)[:, None]
        normal = np.stack([-tangent[:, 1], tangent[:, 0]], axis=1)
        last = len(line) - 1
        # Contour de la table : un côté, le bout, l'autre côté, l'autre bout.
        rim = [(i, normal[i]) for i in range(len(line))]
        rim += [(last, normal[-1] * math.cos(a) + tangent[-1] * math.sin(a)) for a in np.linspace(0, math.pi, 10)[1:-1]]
        rim += [(i, -normal[i]) for i in range(last, -1, -1)]
        rim += [(0, -normal[0] * math.cos(a) - tangent[0] * math.sin(a)) for a in np.linspace(0, math.pi, 10)[1:-1]]
        edge = np.array([line[i] + n * HALF for i, n in rim])
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(edge, axis=0), axis=1))])
        around = along[-1] + np.linalg.norm(edge[0] - edge[-1])
        folds = round(around / 0.40)
        middle = [bm.verts.new((p[0], p[1], TOP)) for p in line]
        columns = []
        for (i, n), s in zip(rim, along):
            wave = 0.5 + 0.5 * math.sin(2 * math.pi * folds * s / around + 0.8 * math.sin(2 * math.pi * 5 * s / around))
            column = []
            for out, height, depth, light in skirt:
                q = line[i] + n * (HALF + out + depth * 0.075 * wave)
                column.append((bm.verts.new((q[0], q[1], TOP + height)), light * (1 - 0.72 * depth * (1 - wave))))
            columns.append((i, column))
        for (i, a), (j, b) in zip(columns, columns[1:] + columns[:1]):
            top = [(a[0][0], 1.0), (b[0][0], 1.0), (middle[j], 1.0)]
            if i != j:
                top.append((middle[i], 1.0))
            quads = [top] + [[a[k + 1], b[k + 1], b[k], a[k]] for k in range(len(skirt) - 1)]
            for corners in quads:
                face = bm.faces.new([v for v, _ in corners])
                for loop, (_, value) in zip(face.loops, corners):
                    loop[shade] = (value, value, value, 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = c.mesh_object("tables", bm)
    obj.data.set_sharp_from_angle(angle=math.radians(70))
    obj.data.color_attributes.active_color_index = 0
    return obj


# ── Petits objets, couleur aux sommets ─────────────────────────────────────

IVORY = c.hexa("#e9e0cc")
BRASS = c.hexa("#b98a3e")
WAX = c.hexa("#f1e6cf")
WALNUT = c.hexa("#5b3a22")
VELVET = c.hexa("#23483c")
GLASS = c.hexa("#c9d2c8")


class Builder:
    """Accumule des volumes simples dans un seul maillage coloré."""

    def __init__(self):
        self.bm = bmesh.new()
        self.shade = self.bm.loops.layers.float_color.new("Couleur")

    def paint(self, faces, color, glow=0.0):
        for face in faces:
            for loop in face.loops:
                loop[self.shade] = (*color, 1 - glow)

    def turned(self, profile, sides, color, at=(0, 0, 0), glow=0.0):
        rings = []
        for radius, height in profile:
            if radius < 1e-6:
                rings.append([self.bm.verts.new((at[0], at[1], at[2] + height))])
            else:
                rings.append([self.bm.verts.new((at[0] + radius * math.cos(2 * math.pi * i / sides),
                                                 at[1] + radius * math.sin(2 * math.pi * i / sides), at[2] + height))
                              for i in range(sides)])
        faces = []
        for a, b in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                if len(a) == 1:
                    faces.append(self.bm.faces.new((a[0], b[i], b[j])))
                elif len(b) == 1:
                    faces.append(self.bm.faces.new((a[j], a[i], b[0])))
                else:
                    faces.append(self.bm.faces.new((a[i], b[i], b[j], a[j])))
        self.paint(faces, color, glow)

    def box(self, low, high, color, skip=()):
        (x0, y0, z0), (x1, y1, z1) = low, high
        v = [self.bm.verts.new(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                                           (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
        sides = {"bottom": (3, 2, 1, 0), "top": (4, 5, 6, 7), "front": (0, 1, 5, 4), "right": (1, 2, 6, 5),
                 "back": (2, 3, 7, 6), "left": (3, 0, 4, 7)}
        self.paint([self.bm.faces.new([v[i] for i in order]) for key, order in sides.items() if key not in skip], color)

    def quad(self, points, color):
        self.paint([self.bm.faces.new([self.bm.verts.new(p) for p in points])], color)

    def finish(self, name, angle=40):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        obj = c.mesh_object(name, self.bm)
        obj.data.set_sharp_from_angle(angle=math.radians(angle))
        obj.data.color_attributes.active_color_index = 0
        return obj


def place():
    """Un couple de couverts : bougie au milieu, assiettes et cartons de part et d'autre.

    x suit la table, y la traverse ; l'origine est au milieu, sur la nappe.
    """
    b = Builder()
    b.turned([(0.050, 0.010), (0.046, 0.004), (0.017, 0.004), (0.013, 0.010), (0.0165, 0.022)], 10, BRASS)
    b.turned([(0.0112, 0.012), (0.0108, 0.076), (0.0070, 0.0785), (0, 0.0765)], 8, WAX, glow=1.0)
    for side in (1, -1):
        y = side * 0.255
        b.turned([(0.135, 0.016), (0.092, 0.006), (0, 0.006)], 18, IVORY, at=(0.0, y, 0.001))
        b.turned([(0.034, 0.108), (0.036, 0.070), (0.024, 0.052), (0.004, 0.044), (0.004, 0.004), (0.030, 0.001)], 8,
                 GLASS, at=(-0.185, side * 0.17, 0))
        # Le carton de l'invité, plié en chevalet.
        x, w, d, h = 0.17, 0.045, 0.016, 0.044
        y = side * 0.15
        b.quad([(x - w, y - d, 0.001), (x + w, y - d, 0.001), (x + w, y, h), (x - w, y, h)], WAX)
        b.quad([(x + w, y + d, 0.001), (x - w, y + d, 0.001), (x - w, y, h), (x + w, y, h)], WAX)
    return b.finish("place")


def chair():
    """Chaise de réception : assise de velours, dossier à barreaux.

    L'assise regarde y négatif ; l'origine est au sol, sous l'assise.
    """
    b = Builder()
    seat, half, depth, leg = 0.445, 0.195, 0.185, 0.013
    b.box((-half, -depth, seat - 0.018), (half, depth, seat + 0.026), VELVET, skip=("bottom",))
    for x in (-half + 0.012, half - 0.012):
        b.box((x - leg, -depth, 0), (x + leg, -depth + 2 * leg, seat - 0.018), BRASS, skip=("top", "bottom"))
        b.box((x - leg, depth - 2 * leg, 0), (x + leg, depth, 0.93), BRASS, skip=("bottom",))
    for z, tall in ((0.90, 0.030), (0.80, 0.014), (0.56, 0.014)):
        b.box((-half, depth - 0.02, z), (half, depth, z + tall), BRASS, skip=("left", "right"))
    for x in (-0.105, -0.035, 0.035, 0.105):
        b.box((x - 0.007, depth - 0.016, 0.57), (x + 0.007, depth - 0.004, 0.81), BRASS, skip=("top", "bottom"))
    return b.finish("chair", 30)


def pedestal():
    """Le pied de la table d'accueil, origine au centre du plateau."""
    b = Builder()
    b.turned([(0.24, -0.034), (0.10, -0.05), (0.045, -0.11), (0.036, -0.20), (0.055, -0.30), (0.075, -0.38),
              (0.050, -0.46), (0.042, -0.60), (0.09, -0.68), (0.27, -0.725), (0.30, -0.745), (0.30, -0.76)], 24, WALNUT)
    return b.finish("pedestal", 60)


def main():
    c.reset()
    objects = [tables(), place(), chair(), pedestal()]
    for obj in objects:
        triangles = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        print("TRIANGLES", obj.name, triangles)
    c.export_glb("hall", objects)


if __name__ == "__main__":
    main()
