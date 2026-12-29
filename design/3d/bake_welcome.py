"""Cuit la lumière de la table d'accueil et exporte la première scène.

Lancer : voir README.md. Produit public/3d/welcome.glb, welcome.webp (objets,
enveloppe fermée), welcome-open.webp (enveloppe ouverte) et trois plateaux :
table.webp et table-portrait.webp (avec l'enveloppe, un par cadrage, car les
reflets dépendent du point de vue), table-bare.webp (bougeoir seul).
"""

import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402
import welcome  # noqa: E402

EXPOSURE = 1.7
ATLAS_WIDTH = 2048
# Pixels par mètre de chaque objet dans la texture commune.
# Points de vue (x, y, z) d'où sont cuits les reflets du plateau : première image
# en portrait, puis table vue d'en haut (components/home/stage/track.js).
PORTRAIT_EYE = (0.50, -0.94, 0.21)
ABOVE_EYE = (0.0, -0.84, 0.66)
DENSITY = {
    "left": 5000, "right": 5000, "bottom": 5000, "flap": 5000,
    "seal_top": 12500, "seal_low": 12500, "stand": 7600,
    "dish": 2300, "cup": 4200, "handle": 4600, "candle": 5200,
}


def target(image, materials):
    """L'image à cuire, posée comme nœud actif de chaque matière."""
    for material in materials:
        tree = material.node_tree
        node = tree.nodes.get("cuisson") or tree.nodes.new("ShaderNodeTexImage")
        node.name = "cuisson"
        node.image = image
        for other in tree.nodes:
            other.select = False
        node.select = True
        tree.nodes.active = node


def new_image(name, width, height):
    image = bpy.data.images.new(name, width, height, alpha=False, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    return image


def joined(objects):
    """Copie d'un seul tenant : une cuisson au lieu d'une par objet."""
    bpy.ops.object.select_all(action="DESELECT")
    copies = []
    for obj in objects:
        copy = obj.copy()
        copy.data = obj.data.copy()
        bpy.context.scene.collection.objects.link(copy)
        copy.hide_render = copy.hide_viewport = False
        copy.select_set(True)
        copies.append(copy)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    single = bpy.context.view_layer.objects.active
    # Les tranches n'ont pas de surface dans la texture : la marge des faces
    # voisines les remplit.
    layer = single.data.uv_layers.get("UVMap")
    if layer:
        ratios = []
        for face in single.data.polygons:
            points = [layer.data[i].uv for i in face.loop_indices]
            area = 0.5 * abs(sum(a.x * b.y - b.x * a.y for a, b in zip(points, points[1:] + points[:1])))
            ratios.append(area / max(face.area, 1e-12))
        limit = 0.06 * float(np.median(ratios))
        bm = bmesh.new()
        bm.from_mesh(single.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.faces[i] for i, r in enumerate(ratios) if r < limit], context="FACES")
        bm.to_mesh(single.data)
        bm.free()
    return single


def bake(objects, image, samples, fine=None, margin=8):
    """Cuit la lumière reçue par `objects` ; `fine` : leur version détaillée."""
    scene = bpy.context.scene
    visible = {obj: obj.hide_render for obj in objects + (fine or [])}
    low = joined(objects)
    high = joined(fine) if fine else None
    for obj in visible:
        obj.hide_render = True
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = False
    settings = scene.render.bake
    settings.view_from = "ACTIVE_CAMERA"
    settings.margin = margin
    settings.use_clear = False
    settings.use_selected_to_active = high is not None
    settings.cage_extrusion = 0.003
    settings.max_ray_distance = 0.006
    bpy.ops.object.select_all(action="DESELECT")
    if high:
        high.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    target(image, {slot.material for slot in low.material_slots})
    bpy.ops.object.bake(type="COMBINED")
    for obj in filter(None, (low, high)):
        bpy.data.objects.remove(obj)
    for obj, hidden in visible.items():
        obj.hide_render = hidden


def finish(image, path, quality=82):
    linear = c.denoise(c.pixels_of(image))
    c.save_image(path, c.to_srgb(c.expose(linear, EXPOSURE)), quality)
    return linear


def main(samples=256, scale=1.0, tables=True):
    """`samples` à 0 : la géométrie seule, sans refaire les images ; `tables` à
    faux : sans refaire les plateaux, qui prennent le plus de temps."""
    scene_objects = welcome.build()
    get = scene_objects.__getitem__
    height = c.pack([(get(key), density) for key, density in DENSITY.items()], ATLAS_WIDTH)
    # Le fond de l'enveloppe n'apparaît qu'ouvert : il prend, dans la seconde
    # texture, la place du rabat.
    fit_uv(get("liner"), uv_box(get("flap")))
    if samples:
        size = (round(ATLAS_WIDTH * scale), round(height * scale))
        bake_all(scene_objects, size, samples, scale, tables)
    save_glb(scene_objects)


def bake_all(scene_objects, size, samples, scale, tables):
    get = scene_objects.__getitem__
    seals = ("seal_top", "seal_low")
    for key in seals:
        get(key).hide_render = True

    # ── Enveloppe fermée ──
    closed = new_image("fermée", *size)
    bake([get(k) for k in DENSITY if k not in seals], closed, samples)
    bake([get(k) for k in seals], closed, samples, fine=[get(f"{k}_fine") for k in seals])
    finish(closed, c.OUT / "welcome.webp", 84)

    if tables:
        bake_table(get("table"), "table", samples, scale)
        bake_table(get("table"), "table-portrait", samples, scale, eye=PORTRAIT_EYE)

    # ── Enveloppe ouverte : rabat relevé, l'intérieur s'éclaire ──
    hinge = bpy.data.objects["Charnière"]
    hinge.rotation_euler.x = math.radians(-168)
    opened = new_image("ouverte", size[0] // 2, size[1] // 2)
    bake([get(k) for k in ("left", "right", "bottom", "liner")], opened, samples)
    finish(opened, c.OUT / "welcome-open.webp", 80)
    hinge.rotation_euler.x = 0
    if not tables:
        return

    # ── Table débarrassée : il ne reste que la bougie ──
    kept = {"table", "dish", "cup", "handle", "candle", "wick"}
    away = [obj for key, obj in scene_objects.items() if key not in kept]
    hidden = {obj: obj.hide_render for obj in away}
    for obj in away:
        obj.hide_render = True
    bake_table(get("table"), "table-bare", samples, scale, eye=ABOVE_EYE)
    for obj, state in hidden.items():
        obj.hide_render = state


def bake_table(table, name, samples, scale, eye=None):
    """Cuit le plateau tel qu'on le voit depuis `eye` (par défaut, l'accueil)."""
    camera = bpy.context.scene.camera
    before = camera.matrix_world.copy()
    if eye:
        camera.location = eye
        camera.rotation_euler = (c.vec(0, 0, 0.05) - camera.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.view_layer.update()
    side = round(1536 * scale)
    image = new_image(name, side, side)
    bake([table], image, samples)
    finish(image, c.OUT / f"{name}.webp", 80)
    camera.matrix_world = before
    bpy.context.view_layer.update()


def uv_box(obj):
    data = obj.data.uv_layers["UVMap"].data
    flat = np.array([d.uv[:] for d in data])
    return flat.min(axis=0), flat.max(axis=0)


def fit_uv(obj, box):
    low, high = uv_box(obj)
    for d in obj.data.uv_layers["UVMap"].data:
        s = (np.array(d.uv[:]) - low) / (high - low)
        d.uv = box[0] + s * (box[1] - box[0])


def merge(name, objects, parent=None):
    """Un seul objet par matière : moins d'appels de dessin."""
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.hide_render = obj.hide_viewport = False
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    single = bpy.context.view_layer.objects.active
    if parent is None and single.parent is not None:
        bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    single.data.materials.clear()
    single.name = single.data.name = name
    return single


def save_glb(o):
    """Exporte la géométrie seule : les textures sont chargées à part."""
    for key in ("back", "seal_top_fine", "seal_low_fine"):
        bpy.data.objects.remove(o[key])
    envelope, hinge = bpy.data.objects["Enveloppe"], bpy.data.objects["Charnière"]
    envelope.name, hinge.name = "envelope", "hinge"
    kept = [
        merge("table", [o["table"]]),
        merge("set", [o[k] for k in ("dish", "cup", "handle", "candle")]),
        merge("stand", [o["stand"]]),
        merge("wick", [o["wick"]]),
        merge("body", [o[k] for k in ("left", "right", "bottom")], envelope),
        merge("inside", [o["liner"]], envelope),
        merge("sealLow", [o["seal_low"]], envelope),
        merge("flap", [o["flap"]], hinge),
        merge("flapInside", [o["flap_liner"]], hinge),
        merge("sealTop", [o["seal_top"]], hinge),
        envelope, hinge,
    ]
    c.export_glb("welcome", kept)


if __name__ == "__main__":
    extra = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    main(samples=int(extra[0]) if extra else 256, scale=float(extra[1]) if len(extra) > 1 else 1.0,
         tables="objets" not in extra)
