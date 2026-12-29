"""La table d'accueil : enveloppe à rabat, sceau au lotus, bougeoir, plateau.

Construit la scène, sans la cuire : voir bake_welcome.py.
"""

import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402

# ── Cotes (mètres) ─────────────────────────────────────────────────────────

W, H = 0.19, 0.13          # enveloppe
FLAP_TIP = 0.058           # hauteur de la pointe du rabat, sur l'enveloppe
SEAL_Z, SEAL_R = 0.0640, 0.0198
TILT = math.radians(8)     # l'enveloppe s'incline vers l'arrière
BASE = 0.006               # pied de l'enveloppe, dans la fente du socle
CANDLE = (0.172, -0.088)   # bougeoir, devant et à droite
FLAME_Z = 0.0985
TABLE_R = 0.62
# Fenêtres de la salle, vues depuis la table (voir hall.py).
WINDOW_Y, WINDOWS = 26.0, (-10.4, -5.2, 0.0, 5.2, 10.4)


def bulge(x, z):
    """L'enveloppe est garnie : ses faces sont un peu bombées."""
    u, v = 2 * x / W, 2 * z / H - 1
    return 0.0030 * max(0.0, 1 - u * u) * max(0.0, 1 - v * v)


def table_uv(r):
    """Rayon dans la texture du plateau : plus de pixels au centre."""
    if r <= 0.30:
        return r / 0.30 * 0.35
    return 0.35 + min(1.0, (r - 0.30) / (TABLE_R + 0.03 - 0.30)) * 0.145


def rounded_tip(left, tip, right, radius, steps=7):
    """Triangle dont la pointe est arrondie (contour dans le sens direct)."""
    (lx, lz), (tx, tz), (rx, rz) = left, tip, right
    a = np.array([lx - tx, lz - tz]); a /= np.linalg.norm(a)
    b = np.array([rx - tx, rz - tz]); b /= np.linalg.norm(b)
    half = math.acos(float(np.clip(a @ b, -1, 1))) / 2
    away = radius / math.tan(half)
    p, q, t = np.array(tip) + a * away, np.array(tip) + b * away, np.array(tip)
    arc = [(1 - s) ** 2 * p + 2 * s * (1 - s) * t + s * s * q for s in np.linspace(0, 1, steps)]
    return [tuple(point) for point in arc]


def sheet(name, outline, front, material, parent, thickness=0.0005, step=0.0085, base_z=0.0,
          sign=-1, keep_back=False):
    """Feuille verticale, découpée dans une grille pour pouvoir être bombée.

    `outline` : contour convexe (x, z), sens direct. `front` : décalage vers
    la caméra. `base_z` : hauteur de l'origine de l'objet (charnière du rabat).
    """
    xs, zs = [p[0] for p in outline], [p[1] for p in outline]
    width, height = max(xs) - min(xs), max(zs) - min(zs)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=max(2, round(width / step)),
                          y_segments=max(2, round(height / step)), size=0.5)
    for v in bm.verts:
        v.co = (min(xs) + (v.co.x + 0.5) * width, 0, min(zs) + (v.co.y + 0.5) * height)
    for (ax, az), (bx, bz) in zip(outline, outline[1:] + outline[:1]):
        if math.hypot(bx - ax, bz - az) < 1e-7:
            continue
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-6, plane_co=(ax, 0, az),
                               plane_no=(bz - az, 0, -(bx - ax)), clear_outer=True)
    for v in bm.verts:
        v.co.y = sign * (front + bulge(v.co.x, v.co.z))
        v.co.z -= base_z
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # Toutes les faces regardent la caméra (-y).
    for face in bm.faces:
        if face.normal.y > 0:
            face.normal_flip()
    obj = c.mesh_object(name, bm, material, parent)
    solid = obj.modifiers.new("épaisseur", "SOLIDIFY")
    solid.thickness = thickness
    solid.offset = -1
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    obj.modifiers.clear()
    obj.data = mesh
    if not keep_back:
        # Le dos des feuilles ne se voit jamais.
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y > 0.5], context="FACES")
        bm.to_mesh(mesh)
        bm.free()
    # La tranche reste une arête vive : sans cela, son ombrage bave sur la face.
    mesh.set_sharp_from_angle(angle=math.radians(35))
    c.planar_uv(obj)
    return obj


# ── Matières ───────────────────────────────────────────────────────────────


def paper(name="Papier", color="#efe6d2"):
    material, node = c.principled(name, c.hexa(color), roughness=0.82)
    tree = material.node_tree
    coords = tree.nodes.new("ShaderNodeTexCoord")
    fibre = tree.nodes.new("ShaderNodeTexNoise")
    fibre.inputs["Scale"].default_value = 950
    fibre.inputs["Detail"].default_value = 6
    fibre.inputs["Roughness"].default_value = 0.62
    tree.links.new(coords.outputs["Object"], fibre.inputs["Vector"])
    c.add_bump(material, node, fibre.outputs["Fac"], 0.32, 0.00035)
    node.inputs["Subsurface Weight"].default_value = 0.12
    node.inputs["Subsurface Radius"].default_value = (0.004, 0.0028, 0.0016)
    return material


def wood():
    """Noyer ciré, presque noir hors de la lumière."""
    material, node = c.principled("Noyer", (0.03, 0.014, 0.007), roughness=0.3)
    tree = material.node_tree
    coords = tree.nodes.new("ShaderNodeTexCoord")
    mapping = tree.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.0, 11.0, 1.0)
    mapping.inputs["Rotation"].default_value = (0, 0, math.radians(4))
    tree.links.new(coords.outputs["Object"], mapping.inputs["Vector"])
    warp = tree.nodes.new("ShaderNodeTexNoise")
    warp.inputs["Scale"].default_value = 3.2
    warp.inputs["Detail"].default_value = 3
    warp.inputs["Distortion"].default_value = 0.8
    tree.links.new(mapping.outputs["Vector"], warp.inputs["Vector"])
    fine = tree.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 34
    fine.inputs["Detail"].default_value = 8
    fine.inputs["Roughness"].default_value = 0.7
    tree.links.new(mapping.outputs["Vector"], fine.inputs["Vector"])
    mix = tree.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = 0.45
    tree.links.new(fine.outputs["Fac"], mix.inputs[0])
    half = tree.nodes.new("ShaderNodeMath")
    half.operation = "MULTIPLY"
    half.inputs[1].default_value = 0.6
    tree.links.new(warp.outputs["Fac"], half.inputs[0])
    tree.links.new(half.outputs["Value"], mix.inputs[2])
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.36
    ramp.color_ramp.elements[0].color = (0.012, 0.0055, 0.003, 1)
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (0.105, 0.046, 0.019, 1)
    middle = ramp.color_ramp.elements.new(0.52)
    middle.color = (0.046, 0.0195, 0.0085, 1)
    tree.links.new(mix.outputs["Value"], ramp.inputs["Fac"])
    tree.links.new(ramp.outputs["Color"], node.inputs["Base Color"])
    rough = tree.nodes.new("ShaderNodeMapRange")
    rough.inputs["To Min"].default_value = 0.2
    rough.inputs["To Max"].default_value = 0.4
    tree.links.new(fine.outputs["Fac"], rough.inputs["Value"])
    tree.links.new(rough.outputs["Result"], node.inputs["Roughness"])
    c.add_bump(material, node, fine.outputs["Fac"], 0.06, 0.0004)
    node.inputs["Coat Weight"].default_value = 0.35
    node.inputs["Coat Roughness"].default_value = 0.12
    return material


def brass():
    material, node = c.principled("Laiton", c.hexa("#c08f45"), roughness=0.24, metallic=1.0)
    tree = material.node_tree
    coords = tree.nodes.new("ShaderNodeTexCoord")
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 60
    noise.inputs["Detail"].default_value = 5
    tree.links.new(coords.outputs["Object"], noise.inputs["Vector"])
    rough = tree.nodes.new("ShaderNodeMapRange")
    rough.inputs["To Min"].default_value = 0.17
    rough.inputs["To Max"].default_value = 0.36
    tree.links.new(noise.outputs["Fac"], rough.inputs["Value"])
    tree.links.new(rough.outputs["Result"], node.inputs["Roughness"])
    return material


def wax(name, color, roughness, radius, weight=1.0):
    material, node = c.principled(name, color, roughness=roughness)
    node.inputs["Subsurface Weight"].default_value = weight
    node.inputs["Subsurface Radius"].default_value = radius
    node.inputs["Subsurface Scale"].default_value = 1.0
    return material


# ── Le sceau ───────────────────────────────────────────────────────────────


def lotus_mask(size, blur):
    """Le lotus en niveaux de gris, `size` pixels de côté, centré."""
    scale = 100 / size
    ys, xs = np.mgrid[0:size, 0:size]
    px, py = (xs + 0.5) * scale, (ys + 0.5) * scale - 11
    total = np.zeros((size, size), dtype=bool)
    for d in c.lotus()["paths"]:
        points = np.array(c.path_points(d))
        inside = np.zeros((size, size), dtype=bool)
        for (ax, ay), (bx, by) in zip(points, np.roll(points, -1, axis=0)):
            if ay == by:
                continue
            crosses = (ay > py) != (by > py)
            inside ^= crosses & (px < (bx - ax) * (py - ay) / (by - ay) + ax)
        total |= inside
    mask = total.astype(np.float64)
    if blur:
        radius = int(blur * 3)
        kernel = np.exp(-0.5 * (np.arange(-radius, radius + 1) / blur) ** 2)
        kernel /= kernel.sum()
        for axis in (0, 1):
            mask = np.apply_along_axis(lambda row: np.convolve(row, kernel, "same"), axis, mask)
    return mask


def seal_rim(angle):
    """Contour d'une coulée de cire : ovale, un peu bosselé, jamais anguleux."""
    return SEAL_R * (1 + 0.042 * math.sin(2 * angle + 0.7) + 0.024 * math.sin(3 * angle + 2.1)
                     + 0.009 * math.sin(5 * angle + 1.3))


def seal_height(x, z):
    """Relief de la cire : bourrelet au bord, creux du cachet au milieu."""
    r = math.hypot(x, z)
    t = r / seal_rim(math.atan2(z, x))
    if t >= 1:
        return 0.0
    if t > 0.76:
        s = (t - 0.76) / 0.24
        return 0.0033 * math.sqrt(max(0.0, 1 - s ** 2.6))
    well = 0.0021
    s = min(1.0, max(0.0, (t - 0.70) / 0.06))
    s = s * s * (3 - 2 * s)
    return well + (0.0033 - well) * s


def crack(x):
    """La ligne où le sceau cède."""
    u = x / SEAL_R
    return SEAL_R * (0.10 * math.sin(5.1 * u + 0.6) + 0.05 * math.sin(13 * u + 1.9) - 0.05 * u - 0.12)


def crack_end(side):
    """Où la cassure rejoint le bord : `side` vaut 1 à droite, -1 à gauche."""
    low, high = 0.5 * SEAL_R, 1.2 * SEAL_R
    for _ in range(40):
        middle = side * (low + high) / 2
        if math.hypot(middle, crack(middle)) < seal_rim(math.atan2(crack(middle), middle)):
            low = abs(middle)
        else:
            high = abs(middle)
    return side * low, math.atan2(crack(side * low), side * low)


def seal_half(name, upper, columns, rows, material, parent, origin, relief=None, wall=True, inset=1.0):
    """Une moitié du sceau : des colonnes, de la cassure jusqu'au contour."""
    bm = bmesh.new()
    grid = []
    (left_x, left), (right_x, right) = crack_end(-1), crack_end(1)
    left %= 2 * math.pi
    if not upper:
        right += 2 * math.pi
    for i in range(columns + 1):
        angle = left + (right - left) * i / columns
        rim = seal_rim(angle) * inset
        end = (rim * math.cos(angle), rim * math.sin(angle))
        x = (left_x + (right_x - left_x) * (1 - math.cos(math.pi * i / columns)) / 2) * inset
        start = (x, crack(x)) if 0 < i < columns else end
        column = []
        if wall:
            column.append(bm.verts.new((start[0], 0, start[1])))
        for j in range(rows + 1):
            # Plus de points vers le bord, où la cire s'arrondit.
            s = 1 - (1 - j / rows) ** 1.7
            x, z = (a + (b - a) * s for a, b in zip(start, end))
            height = seal_height(x, z)
            if relief is not None:
                height += relief(x, z)
            column.append(bm.verts.new((x, -height, z)))
        grid.append(column)
    for a, b in zip(grid, grid[1:]):
        for j in range(len(a) - 1):
            try:
                bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]) if upper else (a[j + 1], b[j + 1], b[j], a[j]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = c.mesh_object(name, bm, material, parent)
    c.planar_uv(obj)
    obj.location = origin
    return obj


def seal_relief():
    """Le lotus en relief et le grain de la cire, pour la version détaillée."""
    size = 420
    mask = lotus_mask(size, 2.4)
    side = SEAL_R * 1.2  # côté du carré où s'inscrit le lotus

    def relief(x, z):
        u, v = x / side + 0.5, 0.5 - z / side
        height = 0.0
        if 0 < u < 1 and 0 < v < 1:
            fx, fy = u * size - 0.5, v * size - 0.5
            ix, iy = int(max(0, min(size - 2, fx))), int(max(0, min(size - 2, fy)))
            ax, ay = fx - ix, fy - iy
            height = 0.0013 * (
                (mask[iy, ix] * (1 - ax) + mask[iy, ix + 1] * ax) * (1 - ay)
                + (mask[iy + 1, ix] * (1 - ax) + mask[iy + 1, ix + 1] * ax) * ay)
        grain = c.vec(x * 420, 0, z * 420)
        from mathutils import noise
        return height + 0.00009 * noise.noise(grain) + 0.00016 * noise.noise(grain * 0.28)

    return relief


def unroll(obj, coordinates, periods=(None, None)):
    """Texture déroulée ; `periods` recolle les faces à cheval sur la couture."""
    mesh = obj.data
    layer = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
    for face in mesh.polygons:
        values = [list(coordinates(mesh.vertices[mesh.loops[i].vertex_index].co)) for i in face.loop_indices]
        for axis, period in enumerate(periods):
            if period and max(v[axis] for v in values) - min(v[axis] for v in values) > period / 2:
                for v in values:
                    v[axis] += period if v[axis] < 0 else 0
        for i, v in zip(face.loop_indices, values):
            layer.data[i].uv = v


# ── Construction ───────────────────────────────────────────────────────────


def build(seal_color="#8e3b1e"):
    scene = c.reset()
    ivory, walnut, metal = paper(), wood(), brass()
    seal_wax = wax("Cire", c.hexa(seal_color), 0.27, (0.0016, 0.0004, 0.0002), 0.55)
    candle_wax = wax("Bougie", c.hexa("#f4ead6"), 0.42, (0.016, 0.0075, 0.003))
    liner, _ = c.principled("Doublure", c.hexa("#1d3a31"), roughness=0.7)
    black, _ = c.principled("Mèche", (0.004, 0.003, 0.003), roughness=0.9)
    objects = {}

    # Plateau : dessus plat, bord en doucine.
    edge = [(TABLE_R - 0.006 + 0.006 * math.sin(a), -0.006 + 0.006 * math.cos(a))
            for a in np.linspace(0, math.pi / 2, 6)]
    profile = [(0, 0), (0.06, 0), (0.13, 0), (0.21, 0), (0.30, 0), (0.38, 0), (0.47, 0), (0.55, 0)]
    profile += edge + [(TABLE_R - 0.004, -0.016), (TABLE_R - 0.016, -0.026), (TABLE_R - 0.05, -0.034)]
    objects["table"] = c.lathe("Table", profile, 96, walnut)
    layer = objects["table"].data.uv_layers["UVMap"].data
    for loop in objects["table"].data.loops:
        co = objects["table"].data.vertices[loop.vertex_index].co
        r = math.hypot(co.x, co.y)
        s = table_uv(r - co.z * 0.6) / r if r > 1e-6 else 0
        layer[loop.index].uv = (0.5 + co.x * s, 0.5 + co.y * s)

    # Enveloppe : quatre pans repliés, dans un repère incliné vers l'arrière.
    envelope = c.empty("Enveloppe", (0, 0, BASE))
    envelope.rotation_euler = (-TILT, 0, 0)
    apex = 0.072
    back = [(-W / 2, 0), (W / 2, 0), (W / 2, H), (-W / 2, H)]
    objects["back"] = sheet("Dos", back, 0.0009, ivory, envelope, sign=1)
    objects["liner"] = sheet("Fond", [(-W / 2 + 0.002, 0.045), (W / 2 - 0.002, 0.045), (W / 2 - 0.002, H - 0.0015), (-W / 2 + 0.002, H - 0.0015)],
                             0.0002, liner, envelope, thickness=0.0002, sign=1)
    for side, name in ((-1, "Pan gauche"), (1, "Pan droit")):
        outline = [(-W / 2, 0), *rounded_tip((-W / 2, 0), (-0.004, H * 0.5), (-W / 2, H), 0.006), (-W / 2, H)]
        if side > 0:
            outline = [(-x, z) for x, z in reversed(outline)]
        objects["left" if side < 0 else "right"] = sheet(name, outline, 0.0004, ivory, envelope)
    bottom = [(-W / 2, 0), (W / 2, 0), *rounded_tip((W / 2, 0), (0, apex), (-W / 2, 0), 0.007)]
    objects["bottom"] = sheet("Pan bas", bottom, 0.0012, ivory, envelope)

    hinge = c.empty("Charnière", (0, -0.0016, H), envelope)
    flap = [(W / 2, H), (-W / 2, H), *rounded_tip((-W / 2, H), (0, FLAP_TIP), (W / 2, H), 0.0085)]
    objects["flap"] = sheet("Rabat", flap, 0.0006, ivory, hinge, thickness=0.0006, base_z=H)
    # L'envers du rabat : la doublure verte, visible une fois l'enveloppe ouverte.
    inside = [(x * 0.955, H - (H - z) * 0.955 - 0.0012) for x, z in flap]
    objects["flap_liner"] = sheet("Doublure du rabat", inside, -0.0001, liner, hinge, thickness=0.0002, base_z=H)
    objects["flap_liner"].data.flip_normals()

    # Sceau : version détaillée, qu'on cuit, et version légère, qu'on exporte.
    front = 0.0022 + bulge(0, SEAL_Z) + 0.0004
    relief = seal_relief()
    top_origin = (0, -(front - 0.0016), SEAL_Z - H)
    low_origin = (0, -front, SEAL_Z)
    # Un peu plus petite que la version détaillée : son bord prend la couleur
    # de la cire, pas celle du papier.
    objects["seal_top"] = seal_half("Sceau haut", True, 44, 8, seal_wax, hinge, top_origin, inset=0.965)
    objects["seal_low"] = seal_half("Sceau bas", False, 44, 8, seal_wax, envelope, low_origin, inset=0.965)
    objects["seal_top_fine"] = seal_half("Sceau haut fin", True, 300, 170, seal_wax, hinge, top_origin, relief, False)
    objects["seal_low_fine"] = seal_half("Sceau bas fin", False, 300, 170, seal_wax, envelope, low_origin, relief, False)

    # Socle en laiton : un demi-cylindre fendu.
    bm = bmesh.new()
    rings = []
    for x in (-0.039, -0.0375, 0.0375, 0.039):
        r = 0.0125 if abs(x) < 0.038 else 0.0113
        ring = [bm.verts.new((x, r * math.cos(a), r * 0.86 * math.sin(a))) for a in np.linspace(0, math.pi, 17)]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for j in range(16):
            bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    objects["stand"] = c.mesh_object("Socle", bm, metal)
    unroll(objects["stand"], lambda co: (co.x, 0.0125 * math.atan2(co.z, -co.y)))
    objects["stand"].data.set_sharp_from_angle(angle=math.radians(40))

    # Bougeoir : soucoupe, bobèche, anse ; puis la bougie et sa mèche.
    holder = c.empty("Bougeoir", (*CANDLE, 0))
    dish = [(0, 0.0032), (0.02, 0.0030), (0.040, 0.0034), (0.0465, 0.0050), (0.0505, 0.0092), (0.0520, 0.0096),
            (0.0524, 0.0088), (0.0490, 0.0036), (0.0430, 0.0006), (0.030, 0.0), (0, 0.0)]
    objects["dish"] = c.lathe("Soucoupe", dish, 64, metal, holder)
    cup = [(0.0165, 0.0030), (0.0135, 0.0048), (0.0122, 0.0085), (0.0126, 0.0165), (0.0150, 0.0205), (0.0172, 0.0215),
           (0.0172, 0.0222), (0.0146, 0.0220), (0.0116, 0.0190), (0.0113, 0.0160)]
    objects["cup"] = c.lathe("Bobèche", cup, 48, metal, holder)
    bm = bmesh.new()
    major, minor, sides, turns = 0.0138, 0.0021, 12, 36
    ring = [[bm.verts.new(((major + minor * math.cos(b)) * math.cos(a), minor * 0.8 * math.sin(b),
                           (major + minor * math.cos(b)) * math.sin(a)))
             for b in np.linspace(0, 2 * math.pi, sides, endpoint=False)]
            for a in np.linspace(0, 2 * math.pi, turns, endpoint=False)]
    for i in range(turns):
        for j in range(sides):
            a, b = ring[i], ring[(i + 1) % turns]
            bm.faces.new((a[j], a[(j + 1) % sides], b[(j + 1) % sides], b[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    handle = c.mesh_object("Anse", bm, metal, holder)
    unroll(handle, lambda co: (major * math.atan2(co.z, co.x),
                               minor * math.atan2(co.y / 0.8, math.hypot(co.x, co.z) - major)),
           (2 * math.pi * major, 2 * math.pi * minor))
    angle = math.radians(-28)
    handle.location = (0.0655 * math.cos(angle), 0.0655 * math.sin(angle), 0.0135)
    handle.rotation_euler = (0, 0, angle)
    objects["handle"] = handle

    top = 0.0785
    body = [(0, top - 0.0022), (0.0035, top - 0.0021), (0.0068, top - 0.0012), (0.0088, top + 0.0002), (0.0100, top - 0.0002),
            (0.0107, top - 0.0016), (0.0109, top - 0.006), (0.0108, top - 0.03), (0.0109, 0.014)]
    candle = c.lathe("Bougie", body, 40, candle_wax, holder)
    for v in candle.data.vertices:
        # Bord un peu fondu, plus bas d'un côté.
        a = math.atan2(v.co.y, v.co.x)
        if v.co.z > top - 0.004:
            v.co.z += 0.0011 * math.sin(a + 0.5) + 0.0005 * math.sin(3 * a)
    objects["candle"] = candle
    bm = bmesh.new()
    previous = None
    for i in range(6):
        t = i / 5
        centre = (0.0018 * t * t, -0.0008 * t * t, top - 0.003 + 0.0118 * t)
        ring = [bm.verts.new((centre[0] + 0.00062 * math.cos(a), centre[1] + 0.00062 * math.sin(a), centre[2]))
                for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)]
        if previous:
            for j in range(7):
                bm.faces.new((previous[j], previous[(j + 1) % 7], ring[(j + 1) % 7], ring[j]))
        previous = ring
    bm.faces.new(previous)
    objects["wick"] = c.mesh_object("Mèche", bm, black, holder)

    lights(scene)
    camera(scene)
    return objects


def lights(scene):
    flame = bpy.data.lights.new("Flamme", "POINT")
    flame.energy = 0.95
    flame.color = (1.0, 0.74, 0.46)
    flame.shadow_soft_size = 0.0055
    lamp = c.link(bpy.data.objects.new("Flamme", flame))
    lamp.location = (*CANDLE, FLAME_Z)

    # Les hautes fenêtres du fond de la salle : on ne voit d'elles, ici, que
    # leur reflet dans le bois ciré.
    night = bpy.data.materials.new("Nuit")
    night.use_nodes = True
    tree = night.node_tree
    tree.nodes.clear()
    glow = tree.nodes.new("ShaderNodeEmission")
    glow.inputs["Color"].default_value = (0.32, 0.58, 0.80, 1)
    glow.inputs["Strength"].default_value = 0.34
    tree.links.new(glow.outputs[0], tree.nodes.new("ShaderNodeOutputMaterial").inputs[0])
    bm = bmesh.new()
    for x in WINDOWS:
        corners = [(x - 0.8, WINDOW_Y, 0.45), (x + 0.8, WINDOW_Y, 0.45), (x + 0.8, WINDOW_Y, 5.6), (x - 0.8, WINDOW_Y, 5.6)]
        bm.faces.new([bm.verts.new(p) for p in corners])
    c.mesh_object("Fenêtres", bm, night)

    # Leur liseré froid sur les arêtes, sans se refléter comme un panneau.
    moon = bpy.data.lights.new("Lune", "AREA")
    moon.energy = 1.1
    moon.color = (0.42, 0.68, 0.92)
    moon.size = 0.9
    lamp = c.link(bpy.data.objects.new("Lune", moon))
    lamp.location = (-1.1, 1.7, 1.3)
    lamp.rotation_euler = (c.vec(0, 0, 0.05) - lamp.location).to_track_quat("-Z", "Y").to_euler()
    lamp.visible_glossy = False

    world = scene.world or bpy.data.worlds.new("Monde")
    scene.world = world
    world.use_nodes = True
    background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    background.inputs["Color"].default_value = (0.10, 0.17, 0.16, 1)
    background.inputs["Strength"].default_value = 0.035


def camera(scene):
    """Point de vue de la première image, version paysage."""
    data = bpy.data.cameras.new("Accueil")
    data.lens_unit = "FOV"
    data.sensor_fit = "VERTICAL"
    data.angle = math.radians(26)
    cam = c.link(bpy.data.objects.new("Accueil", data))
    cam.location = (0.10, -0.80, 0.175)
    target = c.vec(0.055, -0.02, 0.068)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 1280, 800


if __name__ == "__main__":
    build()
