"""L'entrée de la salle : deux vantaux laqués, une imposte au lotus, deux lanternes.

Deux rendus depuis le parvis, porte fermée et porte ouverte. Sur le site, ces
images sont projetées sur la géométrie depuis le même point de vue : elles
tiennent pendant que la caméra avance et que les vantaux tournent
(components/home/stage/doors.js).
"""

import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402

# Le seuil est à l'origine ; dehors, c'est y négatif.
WIDTH, HEIGHT, RADIUS = 2.5, 3.05, 1.25
TRANSOM = 0.12
THICK = 0.34
EYE, LOOK, FOV = (0.0, -5.6, 1.75), (0.0, 0.0, 2.28), 62
RATIO = (1536, 1200)


def scooped(x0, z0, x1, z1, r, steps=8):
    """Rectangle aux coins rentrants, comme les cartons gravés d'Invyra."""
    points = []
    for (cx, cz), start in (((x0, z0), 90), ((x1, z0), 180), ((x1, z1), 270), ((x0, z1), 0)):
        for i in range(steps + 1):
            a = math.radians(start - 90 * i / steps)
            points.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return points


def ribbon(name, points, y, radius, material, parent=None, closed=True):
    """Filet en relief le long d'un contour (x, z)."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 1
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, (x, z) in zip(spline.points, points):
        point.co = (x, y, z, 1)
    spline.use_cyclic_u = closed
    obj = c.link(bpy.data.objects.new(name, curve), parent)
    curve.materials.append(material)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    mesh.shade_smooth()
    solid = c.link(bpy.data.objects.new(name, mesh), parent)
    bpy.data.objects.remove(obj)
    return solid


def box(name, low, high, material, parent=None, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = [low[i] + (v.co[i] + 0.5) * (high[i] - low[i]) for i in range(3)]
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    obj = c.mesh_object(name, bm, material, parent, smooth=False)
    return obj


def arch(z0, radius, half, steps=28):
    """Contour de la baie : montants puis demi-cercle, de gauche à droite."""
    points = [(-half, 0.0), (-half, z0)]
    points += [(-radius * math.cos(math.pi * i / steps), z0 + radius * math.sin(math.pi * i / steps)) for i in range(1, steps)]
    return points + [(half, z0), (half, 0.0)]


def facade(plaster, moulding, metal, stone, carpet):
    parts = []
    spring = HEIGHT + TRANSOM
    # Mur percé : des bandes entre la baie et un grand cadre.
    inner = arch(spring, RADIUS, WIDTH / 2)
    bm = bmesh.new()
    outer = []
    for x, z in inner:
        if z <= spring:
            outer.append((-6.5 if x < 0 else 6.5, z))
        else:
            a = math.atan2(z - spring, x)
            reach = min(6.5 / max(1e-6, abs(math.cos(a))), 4.6 / max(1e-6, math.sin(a)))
            outer.append((reach * math.cos(a), spring + reach * math.sin(a)))
    front = [[bm.verts.new((x, 0, z)) for x, z in ring] for ring in (inner, outer)]
    back = [bm.verts.new((x, THICK, z)) for x, z in inner]
    for i in range(len(inner) - 1):
        bm.faces.new((front[0][i], front[0][i + 1], front[1][i + 1], front[1][i]))
        bm.faces.new((front[0][i + 1], front[0][i], back[i], back[i + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    parts.append(c.mesh_object("Mur", bm, plaster, smooth=False))

    # Archivolte : trois ressauts et un filet doré.
    for index, (offset, depth) in enumerate(((0.0, 0.085), (0.13, 0.055), (0.22, 0.03))):
        ring = arch(spring, RADIUS + offset, WIDTH / 2 + offset)
        wide = arch(spring, RADIUS + offset + (0.13 if index == 0 else 0.09), WIDTH / 2 + offset + (0.13 if index == 0 else 0.09))
        bm = bmesh.new()
        rows = [[bm.verts.new((x, y, z)) for x, z in line] for line, y in ((ring, 0.0), (ring, -depth), (wide, -depth), (wide, 0.0))]
        for a, b in zip(rows, rows[1:]):
            for i in range(len(a) - 1):
                bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        obj = c.mesh_object(f"Archivolte {index}", bm, moulding)
        obj.data.set_sharp_from_angle(angle=math.radians(30))
        parts.append(obj)
    parts.append(ribbon("Filet de l'arc", arch(spring, RADIUS + 0.065, WIDTH / 2 + 0.065), -0.088, 0.0075, metal, closed=False))
    parts.append(box("Traverse", (-WIDTH / 2, -0.03, HEIGHT), (WIDTH / 2, THICK * 0.6, spring), moulding, bevel=0.008))
    parts.append(ribbon("Filet de la traverse", [(-WIDTH / 2, HEIGHT + 0.06), (WIDTH / 2, HEIGHT + 0.06)], -0.032, 0.007, metal, closed=False))

    # Panneaux du mur, de chaque côté.
    for side in (-1, 1):
        x0, x1 = sorted((side * 1.95, side * 4.1))
        parts.append(ribbon("Filet du mur", scooped(x0, 0.55, x1, 4.2, 0.16), -0.004, 0.009, moulding))
        parts.append(ribbon("Second filet du mur", scooped(x0 + 0.09, 0.64, x1 - 0.09, 4.11, 0.13), -0.003, 0.0045, moulding))
        parts.append(box("Plinthe", (min(side * 1.6, side * 6.5), -0.05, 0), (max(side * 1.6, side * 6.5), 0, 0.26), moulding, bevel=0.01))

    # Parvis et tapis.
    bm = bmesh.new()
    bm.faces.new([bm.verts.new(p) for p in ((-6.5, -7.5, 0), (6.5, -7.5, 0), (6.5, THICK, 0), (-6.5, THICK, 0))])
    parts.append(c.mesh_object("Parvis", bm, stone, smooth=False))
    parts.append(box("Tapis", (-0.85, -7.5, 0.0), (0.85, THICK, 0.012), carpet, bevel=0.004))
    for x in (-0.76, 0.76):
        parts.append(box("Lisière", (x - 0.012, -7.5, 0.0), (x + 0.012, THICK, 0.0135), metal))
    return parts


def fanlight(iron, glow):
    """L'imposte : une plaque sombre, le lotus découpé laisse passer la lumière."""
    parts = []
    spring = HEIGHT + TRANSOM
    bm = bmesh.new()
    rim = [bm.verts.new((-RADIUS * math.cos(math.pi * i / 40), 0.12, spring + RADIUS * math.sin(math.pi * i / 40))) for i in range(41)]
    bm.faces.new(rim)
    parts.append(c.mesh_object("Imposte", bm, iron, smooth=False))
    scale, cx, cz = 0.0150, 0.0, spring + 0.045
    for index, d in enumerate(c.lotus()["paths"]):
        curve = bpy.data.curves.new("Lotus", "CURVE")
        curve.dimensions = "2D"
        curve.fill_mode = "BOTH"
        spline = curve.splines.new("POLY")
        points = c.path_points(d, 10)
        spline.points.add(len(points) - 1)
        for point, (x, y) in zip(spline.points, points):
            point.co = (cx + (x - 50) * scale, cz + (78 - y) * scale, 0, 1)
        spline.use_cyclic_u = True
        obj = c.link(bpy.data.objects.new("Lotus", curve))
        obj.rotation_euler.x = math.radians(90)
        obj.location.y = 0.114 - index * 0.0004
        curve.materials.append(glow)
        parts.append(obj)
    return parts


def leaf(side, lacquer, metal):
    """Un vantail, l'origine sur ses gonds. `side` : -1 à gauche, 1 à droite."""
    hinge = c.empty("Vantail gauche" if side < 0 else "Vantail droit", (side * WIDTH / 2, 0.16, 0))
    w = WIDTH / 2 - 0.004
    x0, x1 = (0.0, w) if side < 0 else (-w, 0.0)
    parts = [box("Panneau", (x0, 0, 0.0145), (x1, 0.055, HEIGHT - 0.004), lacquer, hinge, bevel=0.006)]
    inset = 0.15
    for z0, z1 in ((0.22, 1.02), (1.20, 2.86)):
        a, b = x0 + inset, x1 - inset
        parts.append(ribbon("Filet", scooped(a, z0, b, z1, 0.11), -0.003, 0.0105, metal, hinge))
        parts.append(ribbon("Filet fin", scooped(a + 0.055, z0 + 0.055, b - 0.055, z1 - 0.055, 0.095), -0.002, 0.005, metal, hinge))
        parts.append(box("Table", (a + 0.115, -0.010, z0 + 0.115), (b - 0.115, 0.01, z1 - 0.115), lacquer, hinge, bevel=0.010))
    # Poignée : une barre droite sur deux attaches.
    x = x1 - 0.062 if side < 0 else x0 + 0.062
    parts.append(ribbon("Poignée", [(x, 0.92), (x, 1.46)], -0.055, 0.012, metal, hinge, closed=False))
    for z in (0.98, 1.40):
        parts.append(box("Attache", (x - 0.008, -0.055, z - 0.008), (x + 0.008, 0, z + 0.008), metal, hinge))
    return hinge, parts


LANTERN = (2.02, -0.17, 2.02)  # flamme de la lanterne de droite


def lanterns(metal):
    parts = []
    for side in (-1, 1):
        x, y, z = side * LANTERN[0], LANTERN[1], LANTERN[2]
        holder = c.lathe(f"Coupelle {side}", [(0, -0.185), (0.018, -0.18), (0.030, -0.150), (0.075, -0.128), (0.088, -0.112), (0.084, -0.106),
                                              (0.030, -0.118), (0.021, -0.112), (0.021, -0.095), (0.026, -0.088)], 28, metal)
        holder.location = (x, y, z)
        parts.append(holder)
        wax, _ = c.principled("Cire claire", c.hexa("#f4ead6"), roughness=0.5, Emission_Strength=1.6)
        node = next(n for n in wax.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        node.inputs["Emission Color"].default_value = (1.0, 0.62, 0.30, 1)
        candle = c.lathe(f"Cierge {side}", [(0, -0.022), (0.014, -0.022), (0.0165, -0.028), (0.0165, -0.11)], 16, wax)
        candle.location = (x, y, z)
        parts.append(candle)
        parts.append(box(f"Bras {side}", (x - 0.009, y, z - 0.172), (x + 0.009, 0, z - 0.154), metal))
        parts.append(box(f"Platine {side}", (x - 0.045, -0.014, z - 0.30), (x + 0.045, 0, z - 0.03), metal, bevel=0.006))
        lamp = bpy.data.lights.new("Lanterne", "POINT")
        lamp.energy = 13
        lamp.color = (1.0, 0.70, 0.40)
        lamp.shadow_soft_size = 0.03
        obj = c.link(bpy.data.objects.new("Lanterne", lamp))
        obj.location = (x, y - 0.02, z + 0.03)
    return parts


def build():
    scene = c.reset()
    metal, _ = c.principled("Laiton", c.hexa("#c08f45"), roughness=0.28, metallic=1.0)
    lacquer, _ = c.principled("Laque", c.hexa("#1c3d33"), roughness=0.24, Coat_Weight=0.5, Coat_Roughness=0.1)
    plaster, node = c.principled("Enduit", c.hexa("#26463c"), roughness=0.78)
    tree = plaster.node_tree
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.5
    noise.inputs["Detail"].default_value = 9
    c.add_bump(plaster, node, noise.outputs["Fac"], 0.10, 0.02)
    moulding, _ = c.principled("Moulure", c.hexa("#2b4d42"), roughness=0.5)
    stone, node = c.principled("Pierre", c.hexa("#3b4642"), roughness=0.34)
    tree = stone.node_tree
    brick = tree.nodes.new("ShaderNodeTexBrick")
    coords = tree.nodes.new("ShaderNodeTexCoord")
    tree.links.new(coords.outputs["Object"], brick.inputs["Vector"])
    for name, value in (("Scale", 1.0), ("Brick Width", 1.1), ("Row Height", 1.1), ("Mortar Size", 0.006)):
        brick.inputs[name].default_value = value
    brick.inputs["Color1"].default_value = (*c.hexa("#3a4541"), 1)
    brick.inputs["Color2"].default_value = (*c.hexa("#333d3a"), 1)
    brick.inputs["Mortar"].default_value = (*c.hexa("#1b2421"), 1)
    tree.links.new(brick.outputs["Color"], node.inputs["Base Color"])
    carpet, _ = c.principled("Tapis", c.hexa("#123a2f"), roughness=0.95, Sheen_Weight=0.4)
    iron, _ = c.principled("Fer", c.hexa("#101c18"), roughness=0.5, metallic=0.4)
    glow = bpy.data.materials.new("Lueur")
    glow.use_nodes = True
    glow.node_tree.nodes.clear()
    emission = glow.node_tree.nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = (1.0, 0.66, 0.30, 1)
    emission.inputs["Strength"].default_value = 1.5
    glow.node_tree.links.new(emission.outputs[0], glow.node_tree.nodes.new("ShaderNodeOutputMaterial").inputs[0])

    parts = facade(plaster, moulding, metal, stone, carpet) + fanlight(iron, glow) + lanterns(metal)
    left, left_parts = leaf(-1, lacquer, metal)
    right, right_parts = leaf(1, lacquer, metal)

    # Le porche : une lumière rasante qui dessine les panneaux et les filets.
    porch = bpy.data.lights.new("Porche", "AREA")
    porch.shape = "RECTANGLE"
    porch.size, porch.size_y = 2.6, 0.5
    porch.energy = 95
    porch.color = (1.0, 0.76, 0.50)
    lamp = c.link(bpy.data.objects.new("Porche", porch))
    lamp.location = (0, -1.9, 5.0)
    lamp.rotation_euler = (c.vec(0, 0.1, 1.5) - lamp.location).to_track_quat("-Z", "Y").to_euler()

    # La salle éclairée, derrière la porte.
    hall = bpy.data.lights.new("Salle", "AREA")
    hall.shape = "RECTANGLE"
    hall.size, hall.size_y = 2.3, 2.8
    hall.energy = 80
    hall.color = (1.0, 0.72, 0.42)
    lamp = c.link(bpy.data.objects.new("Salle", hall))
    lamp.location = (0, 1.5, 1.5)
    lamp.rotation_euler = (c.vec(0, -3, 0.9) - lamp.location).to_track_quat("-Z", "Z").to_euler()

    world = scene.world or bpy.data.worlds.new("Monde")
    scene.world = world
    world.use_nodes = True
    background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    background.inputs["Color"].default_value = (0.10, 0.17, 0.18, 1)
    background.inputs["Strength"].default_value = 0.05

    data = bpy.data.cameras.new("Parvis")
    data.lens_unit = "FOV"
    data.sensor_fit = "VERTICAL"
    data.angle = math.radians(FOV)
    camera = c.link(bpy.data.objects.new("Parvis", data))
    camera.location = EYE
    camera.rotation_euler = (c.vec(*LOOK) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = RATIO
    return {"parts": parts, "left": (left, left_parts), "right": (right, right_parts), "hall": hall}


def shoot(path, samples, exposure):
    scene = bpy.context.scene
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.filepath = str(c.WORK / "doors.exr")
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(scene.render.filepath, check_existing=False)
    pixels = c.pixels_of(image)
    bpy.data.images.remove(image)
    c.save_image(path, c.to_srgb(c.expose(pixels, exposure)), 82)


def main(samples=192, scale=100):
    o = build()
    scene = bpy.context.scene
    scene.render.resolution_percentage = scale
    exposure = 1.5
    # Porte fermée : un simple liseré de lumière entre les vantaux et au sol.
    bright = o["hall"].energy
    o["hall"].energy = 14
    shoot(c.OUT / "doors.webp", samples, exposure)
    o["hall"].energy = bright
    o["left"][0].rotation_euler.z = math.radians(97)
    o["right"][0].rotation_euler.z = math.radians(-97)
    shoot(c.OUT / "doors-open.webp", samples, exposure)
    for key in ("left", "right"):
        o[key][0].rotation_euler.z = 0

    # Géométrie : tout ce qui est fixe en un objet, puis les deux vantaux.
    kept = []
    bpy.ops.object.select_all(action="DESELECT")
    for name, parts, parent in (("facade", o["parts"], None), ("leafLeft", o["left"][1], o["left"][0]),
                                ("leafRight", o["right"][1], o["right"][0])):
        bpy.ops.object.select_all(action="DESELECT")
        for obj in parts:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.convert(target="MESH")
        bpy.ops.object.join()
        single = bpy.context.view_layer.objects.active
        single.data.materials.clear()
        single.name = single.data.name = name
        kept.append(single)
        if parent is not None:
            parent.name = f"{name}Hinge"
            kept.append(parent)
        print("TRIANGLES", name, sum(len(p.vertices) - 2 for p in single.data.polygons))
    for obj in kept:
        while obj.type == "MESH" and obj.data.uv_layers:
            obj.data.uv_layers.remove(obj.data.uv_layers[0])
    c.export_glb("doors", kept)


if __name__ == "__main__":
    extra = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    main(samples=int(extra[0]) if extra else 192, scale=int(extra[1]) if len(extra) > 1 else 100)
