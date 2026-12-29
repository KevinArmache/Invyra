"""La végétation du fleuve, pour l'invitation « Ebale » (voir README.md).

Chaque plante est modelée en entier, puis photographiée une seule fois sous
trois lumières à la fois : rouge depuis la gauche, verte depuis le ciel, bleue
depuis la droite. L'invitation remplace ces trois couleurs par celles du
moment (couchant, lanternes, nuit) : la même image sert à toute heure.

    blender --background --factory-startup --python design/3d/ebale/plants.py -- [échantillons] [échelle] [plante…]
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import common as c  # noqa: E402

WORK = c.WORK / "ebale" / "plants"
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
SAMPLES = int(argv[0]) if argv else 96
SCALE = float(argv[1]) if len(argv) > 1 else 1.0
WANTED = argv[2:]

UP = np.array([0.0, 0.0, 1.0])


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / max(np.linalg.norm(v), 1e-9)


class Plant:
    """Accumule des feuilles et des tiges dans un seul maillage."""

    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)
        self.verts, self.faces, self.kinds = [], [], []

    def add(self, points, faces, kind=0):
        base = len(self.verts)
        self.verts.extend(map(tuple, points))
        self.faces.extend(tuple(base + i for i in face) for face in faces)
        self.kinds.extend([kind] * len(faces))

    def blade(self, start, middle, end, width, normal):
        """Une feuille étroite en deux pans, repliée sur sa nervure."""
        side = unit(np.cross(end - start, normal)) * width
        dip = unit(normal) * width * 0.55
        self.add([start, middle - side + dip, middle + side + dip, end, middle],
                 [(0, 1, 4), (0, 4, 2), (1, 3, 4), (4, 3, 2)])

    def tube(self, points, radii, sides=7, kind=1):
        points = np.asarray(points, dtype=float)
        tangent = np.gradient(points, axis=0)
        rings = []
        for p, t, r in zip(points, tangent, radii):
            t = unit(t)
            a = unit(np.cross(t, UP if abs(t[2]) < 0.9 else (1, 0, 0)))
            b = np.cross(t, a)
            angles = np.linspace(0, 2 * math.pi, sides, endpoint=False)
            rings.append([p + r * (math.cos(k) * a + math.sin(k) * b) for k in angles])
        flat = [v for ring in rings for v in ring]
        faces = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
                 for i in range(len(rings) - 1) for j in range(sides)]
        self.add(flat, faces, kind)

    def frond(self, root, azimuth, elevation, length, droop, leaflets=52, reach=0.31, width=0.021):
        """Une palme : la nervure s'incline sous son poids, les folioles pendent."""
        rng = self.rng
        heading = np.array([math.cos(azimuth), math.sin(azimuth), 0.0])
        steps = 24
        point, angle, line = np.asarray(root, dtype=float), elevation, []
        for i in range(steps + 1):
            line.append(point.copy())
            angle -= droop / steps * (0.35 + 1.5 * i / steps)
            point = point + (heading * math.cos(angle) + UP * math.sin(angle)) * length / steps
        line = np.array(line)
        self.tube(line, np.linspace(0.020, 0.004, steps + 1) * length / 3, 5, kind=0)
        tangent = np.gradient(line, axis=0)
        across = unit(np.cross(heading, UP))
        for k in range(leaflets):
            t = 0.14 + 0.86 * (k + 0.5) / leaflets
            at = t * steps
            i = min(int(at), steps - 1)
            p = line[i] + (line[i + 1] - line[i]) * (at - i)
            ahead = unit(tangent[i])
            size = length * reach * math.sin(math.pi * min(1, 0.16 + 0.86 * t)) ** 0.7 * (1.05 - 0.45 * t)
            for side in (1, -1):
                if rng.random() < 0.05:
                    continue
                s = size * rng.uniform(0.82, 1.12)
                out = unit(across * side + ahead * rng.uniform(0.45, 0.8) + UP * rng.uniform(0.0, 0.35))
                middle = p + out * s * 0.5
                end = middle + unit(out - UP * rng.uniform(0.5, 1.2)) * s * 0.5
                self.blade(p, middle, end, width * length / 3 * rng.uniform(0.8, 1.2), np.cross(out, ahead) * side + UP * 0.2)

    def fan(self, root, azimuth, elevation, stalk, radius, segments=26):
        """Une feuille de rônier : un pétiole, puis un éventail plissé."""
        rng = self.rng
        heading = np.array([math.cos(azimuth), math.sin(azimuth), 0.0])
        out = heading * math.cos(elevation) + UP * math.sin(elevation)
        hub = np.asarray(root) + out * stalk - UP * stalk * 0.10
        self.tube([root, (np.asarray(root) + hub) / 2 + UP * stalk * 0.06, hub], [0.03, 0.022, 0.018], 5, kind=0)
        across = unit(np.cross(out, UP))
        face = unit(np.cross(across, out))
        for k in range(segments):
            a = math.radians(-140 + 280 * (k + 0.5) / segments)
            ray = out * math.cos(a) + across * math.sin(a)
            r = radius * (0.80 + 0.20 * math.cos(a)) * rng.uniform(0.9, 1.06)
            middle = hub + ray * r * 0.62 + face * 0.03
            end = hub + ray * r - UP * r * rng.uniform(0.05, 0.28)
            self.blade(hub, middle, end, r * 0.075, face)

    def foliage(self, centre, size, count, leaf):
        """Un bouquet de feuillage : plus serré au bord, creusé dessous."""
        rng = self.rng
        d = rng.normal(size=(count, 3))
        d /= np.linalg.norm(d, axis=1)[:, None]
        d[:, 2] = np.where(d[:, 2] < -0.25, -d[:, 2] * 0.6, d[:, 2])
        r = rng.uniform(0.55, 1.0, count) ** 0.5
        lump = 1 + 0.22 * np.sin(d[:, 0] * 5 + centre[0]) * np.cos(d[:, 1] * 4 + centre[2]) + 0.12 * np.sin(d[:, 2] * 9)
        spots = np.asarray(centre) + d * (r * lump)[:, None] * np.asarray(size)
        for p, n in zip(spots, d):
            along = unit(rng.normal(size=3) - UP * 0.5)
            s = leaf * rng.uniform(0.6, 1.3)
            side = unit(np.cross(along, n + rng.normal(size=3) * 0.5)) * s * 0.42
            self.add([p - along * s, p + side, p + along * s, p - side], [(0, 1, 2, 3)])

    def build(self, name, materials):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        for material in materials:
            mesh.materials.append(material)
        mesh.polygons.foreach_set("material_index", self.kinds)
        mesh.update()
        return bpy.data.objects.new(name, mesh)


# ── Les plantes ────────────────────────────────────────────────────────────


def curve(points, count=16):
    points = np.asarray(points, dtype=float)
    t = np.linspace(0, len(points) - 1, count)
    return np.stack([np.interp(t, range(len(points)), points[:, k]) for k in range(3)], axis=1)


def oil_palm(seed, height=7.0, lean=0.5):
    """Palmier à huile : stipe épais hérissé de chicots, couronne très fournie."""
    p = Plant(seed)
    rng = p.rng
    t = np.linspace(0, 1, 18)
    trunk = np.stack([lean * t**2, 0 * t, height * t], axis=1)
    p.tube(trunk, 0.27 - 0.07 * t + 0.10 * np.exp(-t * 12), 10)
    for i in range(int(height * 26)):
        k = rng.uniform(0.12, 1.0)
        a = i * 2.39996
        base = np.array([lean * k**2, 0, height * k])
        out = np.array([math.cos(a), math.sin(a), 0])
        q = base + out * 0.19
        p.blade(q, q + out * 0.10 + UP * 0.10, q + out * 0.15 + UP * 0.26, 0.05, out)
        p.kinds[-4:] = [1] * 4
    top = np.array([lean, 0, height])
    for i in range(44):
        young = i / 44
        p.frond(top + UP * (0.25 * (1 - young)), i * 2.39996 + rng.uniform(-0.2, 0.2),
                math.radians(82 - 105 * young + rng.uniform(-6, 6)), rng.uniform(3.0, 3.7), 1.15 + 0.5 * (1 - young))
    return p


def borassus(seed, height=10.5):
    """Rônier : fût lisse renflé aux deux tiers, tête ronde de feuilles en éventail."""
    p = Plant(seed)
    rng = p.rng
    t = np.linspace(0, 1, 26)
    trunk = np.stack([0.35 * np.sin(t * 1.6), 0 * t, height * t], axis=1)
    p.tube(trunk, 0.20 + 0.09 * np.exp(-((t - 0.66) / 0.13) ** 2) + 0.12 * np.exp(-t * 14) - 0.03 * t, 12)
    top = trunk[-1]
    for i in range(52):
        young = i / 52
        p.fan(top, i * 2.39996, math.radians(88 - 150 * young + rng.uniform(-16, 16)), rng.uniform(0.55, 1.1), rng.uniform(0.85, 1.15))
    return p


def kapok(seed, height=13.0, leaves=26000):
    """Fromager : contreforts, long fût clair, parasol posé en étages."""
    p = Plant(seed)
    rng = p.rng
    t = np.linspace(0, 1, 20)
    fork = height * 0.66
    p.tube(np.stack([0.2 * np.sin(t * 2), 0 * t, fork * t], axis=1), 0.34 - 0.14 * t + 0.25 * np.exp(-t * 16), 12)
    for i in range(7):
        a = i * 2 * math.pi / 7 + 0.3
        out = np.array([math.cos(a), math.sin(a), 0])
        s = rng.uniform(0.9, 1.35)
        thick = np.array([-out[1], out[0], 0]) * 0.05
        p.add([out * 0.2 + UP * 1.9 * s - thick, out * s - thick, out * 0.1 - thick,
               out * 0.2 + UP * 1.9 * s + thick, out * s + thick, out * 0.1 + thick],
              [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1)], 1)
    clumps = []
    for i in range(15):
        a = i * 2.39996 + rng.uniform(-0.3, 0.3)
        reach = rng.uniform(2.2, 5.2)
        out = np.array([math.cos(a), math.sin(a) * 0.75, 0])
        start = np.array([0.2 * math.sin(2), 0, fork * rng.uniform(0.86, 1.0)])
        tip = start + out * reach + UP * rng.uniform(1.2, 3.6) * (1.15 - reach / 8)
        bend = (start + tip) / 2 + UP * rng.uniform(-0.1, 0.5)
        p.tube(curve([start, bend, tip], 9), np.linspace(0.13, 0.03, 9), 6)
        clumps.append((tip, reach))
    for x, z in ((-0.9, 0.90), (1.2, 0.88), (0.2, 0.95)):
        tip = np.array([x, rng.uniform(-0.6, 0.6), height * z])
        p.tube(curve([(0.18, 0, fork * 0.98), (0.1 + x * 0.3, 0, height * 0.80), tip], 9), np.linspace(0.12, 0.03, 9), 6)
        clumps.append((tip, 2.0))
    for tip, reach in clumps:
        size = rng.uniform(1.3, 2.0)
        p.foliage(tip + UP * 0.25, (size * 1.3, size, size * 0.62), leaves // len(clumps), 0.115)
    # Lianes qui pendent des branches.
    for _ in range(26):
        tip, _reach = clumps[rng.integers(len(clumps))]
        q = tip + np.array([rng.uniform(-1.2, 1.2), rng.uniform(-1, 1), -0.2])
        drop = rng.uniform(0.8, 3.4)
        p.tube(curve([q, q + [0.06, 0, -drop * 0.5], q + [0, 0, -drop]], 6), np.full(6, 0.012), 4)
    return p


def bush(seed, width=3.2, height=2.0, leaves=9000):
    p = Plant(seed)
    rng = p.rng
    for _ in range(9):
        x = rng.uniform(-width / 2, width / 2)
        h = height * (1 - (x / width * 1.5) ** 2) * rng.uniform(0.55, 1)
        p.foliage((x, rng.uniform(-0.6, 0.6), h * 0.52), (0.75, 0.7, max(h * 0.52, 0.2)), leaves // 9, 0.09)
    return p


def dome(seed, height=8.0, leaves=15000):
    """Un grand feuillu à cime ronde, pour remplir la lisière."""
    p = Plant(seed)
    rng = p.rng
    p.tube(curve([(0, 0, 0), (0.1, 0, height * 0.3), (0, 0, height * 0.7)], 8), np.linspace(0.24, 0.10, 8), 8)
    for i in range(18):
        a = i * 2.39996
        up = 0.34 + 0.56 * i / 18
        reach = height * 0.36 * math.sin(math.pi * min(1, 0.32 + 0.62 * i / 18)) * rng.uniform(0.6, 1)
        spot = np.array([math.cos(a) * reach, math.sin(a) * reach * 0.7, height * up])
        size = height * rng.uniform(0.13, 0.19)
        p.foliage(spot, (size * 1.15, size, size * 0.85), leaves // 18, 0.10)
    return p


def banana(seed, size=2.6):
    """Bananier : grandes feuilles déchirées par le vent."""
    p = Plant(seed)
    rng = p.rng
    for stem in range(3):
        x, y = rng.uniform(-0.9, 0.9), rng.uniform(-0.4, 0.4)
        h = size * rng.uniform(0.28, 0.5)
        p.tube([(x, y, 0), (x, y, h * 0.5), (x, y, h)], [0.12, 0.10, 0.07], 8)
        for i in range(9):
            a = i * 2.39996 + stem
            heading = np.array([math.cos(a), math.sin(a), 0])
            length, angle = size * rng.uniform(0.85, 1.2), math.radians(rng.uniform(66, 90) - i * 2.5)
            q, line = np.array([x, y, h]), []
            for k in range(15):
                line.append(q.copy())
                angle -= 0.045 + 0.0165 * k
                q = q + (heading * math.cos(angle) + UP * math.sin(angle)) * length / 14
            line = np.array(line)
            across = np.array([-heading[1], heading[0], 0])
            p.tube(line, np.linspace(0.03, 0.006, 15), 5, kind=0)
            for k in range(1, 14):
                w = size * 0.135 * math.sin(math.pi * (k + 0.6) / 15) ** 0.6
                for side in (1, -1):
                    if rng.random() < 0.06:
                        continue
                    fall = rng.uniform(0.10, 0.55)
                    e0 = line[k] + across * side * w - UP * w * fall
                    e1 = line[k + 1] + across * side * w - UP * w * (fall + rng.uniform(-0.06, 0.06))
                    e1 = e0 + (e1 - e0) * rng.uniform(0.80, 1.0)
                    p.add([line[k], line[k + 1], e1, e0], [(0, 1, 2, 3)])
    return p


def papyrus(seed, width=2.6, stems=58):
    """Papyrus : tiges nues, chacune coiffée d'une ombelle de fils retombants."""
    p = Plant(seed)
    rng = p.rng
    for _ in range(stems):
        x = np.clip(rng.normal() * width / 4.4, -1.15, 1.15)
        y = rng.uniform(-0.5, 0.5)
        h = rng.uniform(1.1, 2.5) * (1 - 0.30 * abs(x) / width)
        tip = np.array([np.clip(x + rng.normal() * 0.20 + x * 0.16, -1.45, 1.45), y, h])
        p.tube(curve([(x, y, 0), (x * 1.03, y, h * 0.55), tip], 8), np.linspace(0.016, 0.009, 8), 5)
        spread = rng.uniform(0.26, 0.42)
        for k in range(74):
            a = k * 2.39996
            up = rng.uniform(-0.35, 1.15)
            out = unit([math.cos(a), math.sin(a), up])
            middle = tip + out * spread * 0.55
            end = middle + unit(out - UP * 0.75) * spread * 0.5
            p.blade(tip, middle, end, 0.0042, UP + out)
    for _ in range(90):
        x = np.clip(rng.normal() * width / 4, -1.4, 1.4)
        s = rng.uniform(0.5, 1.3)
        lean = rng.normal() * 0.45
        root = np.array([x, rng.uniform(-0.5, 0.5), 0])
        p.blade(root, root + [lean * 0.35 * s, 0, s * 0.62], root + [lean * s, 0, s * 0.95], 0.016, np.array([0.3, 1, 0]))
    return p


def hyacinth(seed, width=3.0):
    """Jacinthes d'eau, « Congo ya sika » : radeau de feuilles rondes et d'épis fleuris."""
    p = Plant(seed)
    rng = p.rng
    for _ in range(130):
        x = rng.uniform(-1, 1)
        y = rng.uniform(-1, 1)
        if x * x + y * y > 1:
            continue
        root = np.array([x * width / 2, y * 0.8, 0])
        for k in range(6):
            a = k * 2.39996 + x * 9
            out = np.array([math.cos(a), math.sin(a), 0])
            tall = rng.uniform(0.10, 0.27) * (1.2 - 0.5 * abs(x))
            stem = root + out * 0.07 + UP * tall
            p.tube([root, root + out * 0.05 + UP * tall * 0.6, stem], [0.012, 0.013, 0.006], 4)
            r = rng.uniform(0.050, 0.085)
            lean = unit(out * 0.8 + UP)
            side = unit(np.cross(lean, UP))
            ring = [stem + lean * r * (1 - math.cos(q)) + side * r * math.sin(q) for q in np.linspace(0, 2 * math.pi, 9)[:-1]]
            p.add(ring, [tuple(range(8))])
        if rng.random() < 0.30:
            for k in range(16):
                a = k * 2.39996
                q = root + UP * (0.20 + 0.011 * k) + np.array([math.cos(a), math.sin(a), 0]) * 0.028
                p.add([q, q + [0.035, 0, 0.012], q + [0.004, 0, 0.042], q + [-0.035, 0, 0.012]], [(0, 1, 2, 3)], 2)
    return p


# ── Prise de vue ───────────────────────────────────────────────────────────


def leaf_material(name, translucent, value):
    material, node = c.principled(name, (value,) * 3, roughness=0.62)
    tree = material.node_tree
    output = next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL")
    through = tree.nodes.new("ShaderNodeBsdfTranslucent")
    through.inputs["Color"].default_value = (value, value, value, 1)
    mix = tree.nodes.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = translucent
    tree.links.new(node.outputs[0], mix.inputs[1])
    tree.links.new(through.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], output.inputs["Surface"])
    return material


def sun(color, direction, energy, angle=8):
    data = bpy.data.lights.new("lumière", "SUN")
    data.color, data.energy, data.angle = color, energy, math.radians(angle)
    obj = c.link(bpy.data.objects.new("lumière", data))
    obj.rotation_euler = c.vec(*direction).to_track_quat("-Z", "Y").to_euler()


def shoot(name, objects, box, density, tilt=0.0):
    """Photographie `objects` dans le cadre `box` (gauche, bas, droite, haut), en mètres."""
    scene = bpy.context.scene
    for obj in objects:
        c.link(obj)
    left, low, right, high = box
    data = bpy.data.cameras.new(name)
    data.type = "ORTHO"
    data.clip_end = 400
    width, height = right - left, high - low
    data.ortho_scale = max(width, height)
    camera = c.link(bpy.data.objects.new(name, data))
    middle = c.vec((left + right) / 2, 0, (low + high) / 2)
    camera.location = middle + c.vec(0, -120 * math.cos(tilt), 120 * math.sin(tilt))
    camera.rotation_euler = (math.pi / 2 - tilt, 0, 0)
    scene.camera = camera
    scene.render.resolution_x = round(width * density * SCALE)
    scene.render.resolution_y = round(height * density * SCALE)
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = False
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_mode = "RGBA"
    WORK.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(WORK / f"{name}.exr")
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(scene.render.filepath, check_existing=False)
    w, h = image.size
    pixels = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(h, w, 4)[::-1]
    bpy.data.images.remove(image)
    # Couleur déjà multipliée par l'opacité, en racine carrée pour les ombres.
    pixels = np.sqrt(np.clip(pixels, 0, 1))
    pixels[:, :, 3] = pixels[:, :, 3] ** 2
    np.save(WORK / f"{name}.npy", (pixels * 255 + 0.5).astype(np.uint8))
    print("PLANTE", name, w, h)
    for obj in [*objects, camera]:
        bpy.context.scene.collection.objects.unlink(obj)


def main():
    c.reset()
    scene = bpy.context.scene
    world = bpy.data.worlds.new("rien")
    world.use_nodes = True
    next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs["Strength"].default_value = 0
    scene.world = world
    scene.cycles.max_bounces = 3
    sun((1, 0, 0), (1.0, -0.28, -0.22), 3.0)
    sun((0, 1, 0), (0.05, 0.20, -1.0), 2.6, 70)
    sun((0, 0, 1), (-1.0, -0.28, -0.22), 3.0)

    materials = [leaf_material("feuille", 0.36, 0.78), leaf_material("bois", 0.0, 0.62), leaf_material("fleur", 0.5, 1.0)]

    def copy(source, x, y, scale, flip=1):
        obj = bpy.data.objects.new(source.name, source.data)
        obj.location = (x, y, 0)
        obj.scale = (scale * flip, scale, scale)
        return obj

    def forest(seed, width):
        """Un pan de lisière : grands arbres derrière, palmiers et buissons devant."""
        rng = np.random.default_rng(seed)
        kinds = {k: v.build(k, materials) for k, v in {
            "kapok": kapok(seed + 1, 12, 14000), "kapok2": kapok(seed + 2, 10, 14000), "palm": oil_palm(seed + 3, 6.0),
            "palm2": oil_palm(seed + 4, 7.6, -0.6), "bush": bush(seed + 5), "bush2": bush(seed + 6, 4.0, 2.8), "dome": dome(seed + 7), "dome2": dome(seed + 8, 6.4)}.items()}
        items = []

        def plant(kind, x, y, scale):
            # Chaque arbre est répété d'un pan au suivant : les bords se raccordent.
            flip = rng.choice([-1, 1])
            for turn in (-width, 0, width):
                items.append(copy(kinds[kind], x + turn, y, scale, flip))

        def row(count, spread):
            step = width / count
            return [-width / 2 + (i + 0.5) * step + rng.uniform(-spread, spread) for i in range(count)]

        for i, x in enumerate(row(5, 1.4)):
            plant("kapok" if i % 2 else "kapok2", x, 7 + rng.uniform(-1, 1), rng.uniform(0.66, 1.0))
        for x in row(12, 0.8):
            plant(rng.choice(["dome", "dome2"]), x, rng.uniform(5, 9), rng.uniform(0.75, 1.08))
        for x in row(16, 0.5):
            plant("bush2", x, 4.5, rng.uniform(1.0, 1.55))
        for x in row(10, 1.2):
            plant(rng.choice(["palm", "palm2"]), x, rng.uniform(1, 4), rng.uniform(0.55, 1.0))
        for x in row(19, 0.6):
            plant(rng.choice(["bush", "bush2"]), x, rng.uniform(-1.5, 0.5), rng.uniform(0.7, 1.25))
        return items

    shots = {
        "palm": lambda: ([oil_palm(3).build("palm", materials)], (-3.9, -0.02, 4.7, 10.9), 86, 0),
        "palm2": lambda: ([oil_palm(17, 5.2, -1.1).build("palm2", materials)], (-5.0, -0.02, 3.2, 9.1), 80, 0),
        "borassus": lambda: ([borassus(5).build("borassus", materials)], (-1.85, -0.02, 2.55, 12.6), 78, 0),
        "kapok": lambda: ([kapok(8).build("kapok", materials)], (-7.2, -0.02, 7.6, 14.0), 62, 0),
        "banana": lambda: ([banana(4).build("banana", materials)], (-3.3, -0.02, 3.3, 4.3), 100, 0),
        "papyrus": lambda: ([papyrus(6).build("papyrus", materials)], (-2.0, -0.02, 2.0, 2.95), 190, 0),
        "hyacinth": lambda: ([hyacinth(9).build("hyacinth", materials)], (-1.75, -0.16, 1.75, 0.55), 190, math.radians(9)),
        "forest": lambda: (forest(21, 34), (-17.0, -0.02, 17.0, 12.6), 56, 0),
    }
    for name, make in shots.items():
        if WANTED and name not in WANTED:
            continue
        objects, box, density, tilt = make()
        shoot(name, objects, box, density, tilt)


if __name__ == "__main__":
    main()
