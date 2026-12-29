"""Outils communs aux scènes 3D de l'accueil (voir README.md).

Repère Blender : x vers la droite, y vers le fond, z vers le haut, en mètres.
À l'export glTF, y devient -z : la caméra du site regarde donc vers le fond.
"""

import json
import math
import re
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "design" / "3d" / "build"  # rendus intermédiaires, hors dépôt
OUT = ROOT / "public" / "3d"

# Couleur de la nuit (page d'accueil), en linéaire : tout objet non éclairé s'y
# fond, comme le fond de la page.
NIGHT = np.array([0x0A, 0x15, 0x12]) / 255.0


# ── Le lotus ───────────────────────────────────────────────────────────────


def _js_array(source, name):
    """Lit un tableau écrit dans lib/brand/lotus.js : une seule source."""
    match = re.search(name + r" = (\[.*?\n\]);", source, re.S)
    text = re.sub(r"//.*", "", match.group(1))
    return json.loads(re.sub(r",(\s*\])", r"\1", text))


def lotus():
    source = (ROOT / "lib" / "brand" / "lotus.js").read_text(encoding="utf-8")
    half = _js_array(source, "HALF_LINES")
    mirrored = [[[[100 - x, y] for x, y in seg] for seg in line] for line in half]
    return {"lines": half + mirrored, "paths": _js_array(source, "LOTUS_PATHS")}


def bezier(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(
        u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
        for a, b, c, d in zip(p0, p1, p2, p3)
    )


def path_points(d, steps=14):
    """Contour d'un tracé SVG fait seulement de M, C et Z."""
    numbers = [float(n) for n in re.findall(r"-?\d*\.?\d+", d)]
    pairs = list(zip(numbers[::2], numbers[1::2]))
    points, current = [pairs[0]], pairs[0]
    for i in range(1, len(pairs), 3):
        for step in range(1, steps + 1):
            points.append(bezier(current, *pairs[i : i + 3], step / steps))
        current = pairs[i + 2]
    return points[:-1]


# ── Scène ──────────────────────────────────────────────────────────────────


def reset():
    for collection in (bpy.data.objects, bpy.data.meshes, bpy.data.materials,
                       bpy.data.lights, bpy.data.cameras, bpy.data.curves,
                       bpy.data.images, bpy.data.textures):
        for item in list(collection):
            collection.remove(item)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("ONEAPI", "OPTIX", "CUDA", "HIP", "METAL"):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type != "CPU"]
        if gpus:
            for device in prefs.devices:
                device.use = device.type != "CPU"
            scene.cycles.device = "GPU"
            break
    scene.view_settings.view_transform = "Standard"
    return scene


def link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def mesh_object(name, bm, material=None, parent=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        mesh.shade_smooth()
    obj = link(bpy.data.objects.new(name, mesh), parent)
    if material is not None:
        mesh.materials.append(material)
    return obj


def empty(name, location=(0, 0, 0), parent=None):
    obj = link(bpy.data.objects.new(name, None), parent)
    obj.location = location
    return obj


def lathe(name, profile, segments, material=None, parent=None, close=False):
    """Objet tourné autour de z ; `profile` : couples (rayon, hauteur).

    Les coordonnées de texture sont en mètres : tour complet en largeur,
    longueur du profil en hauteur.
    """
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    lengths = [0.0]
    for (r0, h0), (r1, h1) in zip(profile, profile[1:]):
        lengths.append(lengths[-1] + math.hypot(r1 - r0, h1 - h0))
    around = 2 * math.pi * max(r for r, _ in profile)
    where = {}
    rings = []
    for radius, height in profile:
        if radius <= 1e-6:
            rings.append([bm.verts.new((0, 0, height))])
            continue
        rings.append([
            bm.verts.new((radius * math.cos(2 * math.pi * i / segments),
                          radius * math.sin(2 * math.pi * i / segments), height))
            for i in range(segments)
        ])
    pairs = list(zip(rings, rings[1:]))
    if close:
        pairs.append((rings[-1], rings[0]))
    for a, b in pairs:
        for i in range(segments):
            j = (i + 1) % segments
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    for k, ring in enumerate(rings):
        for i, v in enumerate(ring):
            where[v] = (None if len(ring) == 1 else i, lengths[k])
    for face in bm.faces:
        columns = [where[loop.vert][0] for loop in face.loops]
        known = [i for i in columns if i is not None]
        wraps = max(known) - min(known) > segments / 2
        known = [i + segments if wraps and i < segments / 2 else i for i in known]
        middle = sum(known) / len(known)
        for loop, i in zip(face.loops, columns):
            column = middle if i is None else i + segments if wraps and i < segments / 2 else i
            loop[uv].uv = (column / segments * around, where[loop.vert][1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_object(name, bm, material, parent)


def planar_uv(obj, axes=(0, 2)):
    """Texture projetée à plat, en mètres ; la tranche prend la couleur du bord."""
    mesh = obj.data
    layer = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        co = mesh.vertices[loop.vertex_index].co
        layer.data[loop.index].uv = (co[axes[0]], co[axes[1]])


def pack(items, width, gap=10):
    """Range les îlots en étagères dans une texture de `width` pixels.

    `items` : couples (objet, pixels par mètre). Convertit les coordonnées en
    mètres en coordonnées de texture et rend la hauteur utilisée.
    """
    boxes = []
    for obj, density in items:
        data = obj.data.uv_layers["UVMap"].data
        flat = np.empty(len(data) * 2)
        data.foreach_get("uv", flat)
        flat = flat.reshape(-1, 2) * density
        low = flat.min(axis=0)
        boxes.append([obj, flat - low, flat.max(axis=0) - low])
    boxes.sort(key=lambda box: -box[2][1])
    x = y = gap
    shelf = 0
    placed = []
    for obj, flat, (w, h) in boxes:
        if x + w + gap > width:
            x, y, shelf = gap, y + shelf + gap, 0
        placed.append((obj, flat, x, y))
        x += w + gap
        shelf = max(shelf, h)
    height = int(math.ceil((y + shelf + gap) / 64) * 64)
    for obj, flat, x, y in placed:
        flat = (flat + (x, y)) / (width, height)
        obj.data.uv_layers["UVMap"].data.foreach_set("uv", flat.ravel())
        obj.data.update()
    return height


# ── Matières ───────────────────────────────────────────────────────────────


def principled(name, color, roughness=0.5, metallic=0.0, **inputs):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    node = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    node.inputs["Base Color"].default_value = (*color, 1)
    node.inputs["Roughness"].default_value = roughness
    node.inputs["Metallic"].default_value = metallic
    for key, value in inputs.items():
        node.inputs[key.replace("_", " ")].default_value = value
    return material, node


def add_bump(material, node, height_socket, strength, distance):
    tree = material.node_tree
    bump = tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance
    tree.links.new(height_socket, bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"], node.inputs["Normal"])
    return bump


# ── Couleur ────────────────────────────────────────────────────────────────


def to_linear(srgb):
    srgb = np.asarray(srgb, dtype=np.float64)
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def to_srgb(linear):
    linear = np.clip(linear, 0, 1)
    return np.where(linear <= 0.0031308, linear * 12.92, 1.055 * linear ** (1 / 2.4) - 0.055)


def expose(radiance, exposure=1.0):
    """Exposition commune aux images cuites et aux shaders du site.

    Même formule dans components/home/stage/shaders.js : la lumière sature en
    douceur, et le noir vaut la couleur de la page.
    """
    night = to_linear(NIGHT)
    return night + (1 - night) * (1 - np.exp(-np.maximum(radiance, 0) * exposure))


def hexa(value):
    value = value.lstrip("#")
    return tuple(float(c) for c in to_linear([int(value[i : i + 2], 16) / 255 for i in (0, 2, 4)]))


def save_image(path, rgb, quality=None):
    """Enregistre un tableau (hauteur, largeur, 3) déjà en sRGB, haut en premier."""
    height, width = rgb.shape[:2]
    image = bpy.data.images.new("sortie", width, height, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    pixels = np.ones((height, width, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip(rgb, 0, 1)[::-1]
    image.pixels.foreach_set(pixels.ravel())
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    image.filepath_raw = str(path)
    image.file_format = "WEBP" if path.suffix == ".webp" else "PNG"
    if quality is None:
        image.save()
    else:
        image.save(quality=quality)
    bpy.data.images.remove(image)


def pixels_of(image):
    width, height = image.size
    data = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    return data.reshape(height, width, 4)[::-1, :, :3].astype(np.float64)


def vec(*values):
    return Vector(values)


def denoise(pixels):
    """Débruite un tableau linéaire avec Open Image Denoise, via le compositeur."""
    height, width = pixels.shape[:2]
    source = bpy.data.images.new("bruit", width, height, alpha=False, float_buffer=True)
    source.colorspace_settings.name = "Non-Color"
    data = np.ones((height, width, 4), dtype=np.float32)
    data[:, :, :3] = pixels[::-1]
    source.pixels.foreach_set(data.ravel())
    source.update()

    tree = bpy.data.node_groups.new("débruitage", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    image, clean, out = (tree.nodes.new(kind) for kind in
                         ("CompositorNodeImage", "CompositorNodeDenoise", "NodeGroupOutput"))
    image.image = source
    tree.links.new(image.outputs["Image"], clean.inputs["Image"])
    tree.links.new(clean.outputs["Image"], out.inputs["Image"])

    scene = bpy.data.scenes.new("débruitage")
    scene.camera = bpy.data.objects.new("vide", bpy.data.cameras.new("vide"))
    scene.collection.objects.link(scene.camera)
    scene.compositing_node_group = tree
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_depth = "32"
    path = WORK / "debruite.exr"
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True, scene=scene.name)
    result = bpy.data.images.load(str(path), check_existing=False)
    output = pixels_of(result)
    bpy.data.images.remove(result)
    bpy.data.images.remove(source)
    bpy.data.scenes.remove(scene)
    bpy.data.node_groups.remove(tree)
    path.unlink()
    return output


def export_glb(name, objects):
    """Géométrie seule dans design/3d/build ; optimize.mjs la compresse."""
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    WORK.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(WORK / f"{name}.glb"), export_format="GLB", use_selection=True, export_yup=True,
        export_materials="NONE", export_animations=False, export_cameras=False, export_lights=False,
        export_texcoords=True, export_normals=True, export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True)
