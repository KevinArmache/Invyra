"""Range les plantes dans une seule image et rassemble la position des flammes.

    python design/3d/ebale/pack.py

À lancer après plants.py et models.py. Écrit public/immersive/ebale/v1/plants.webp
et design/immersive/ebale/{plants,lights}.json.
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
WORK = ROOT / "design" / "3d" / "build" / "ebale"
OUT = ROOT / "public" / "immersive" / "ebale" / "v1"
SCENE = ROOT / "design" / "immersive" / "ebale"
WIDTH, HEIGHT = 2048, 1024

# Place de chaque plante : x, y, largeur, puis son cadre en mètres (gauche, bas,
# droite, haut), le même que dans plants.py.
PLACES = {
    "forest": (0, 4, 1536, (-17.0, -0.02, 17.0, 12.6)),
    "hyacinth": (1546, 4, 494, (-1.75, -0.16, 1.75, 0.55)),
    "banana": (1546, 114, 340, (-3.3, -0.02, 3.3, 4.3)),
    "papyrus": (1546, 346, 330, (-2.0, -0.02, 2.0, 2.95)),
    "palm": (4, 586, 338, (-3.9, -0.02, 4.7, 10.9)),
    "palm2": (352, 594, 380, (-5.0, -0.02, 3.2, 9.1)),
    "borassus": (742, 586, 148, (-1.85, -0.02, 2.55, 12.6)),
    "kapok": (900, 586, 454, (-7.2, -0.02, 7.6, 14.0)),
}

sheet = np.zeros((HEIGHT, WIDTH, 4), dtype=np.uint8)
used = np.zeros((HEIGHT, WIDTH), dtype=bool)
rects = {}
for name, (x, y, width, box) in PLACES.items():
    pixels = np.load(WORK / "plants" / f"{name}.npy").astype(np.float32) / 255
    pixels[:, :, :3] **= 2  # la réduction se fait en lumière, pas en racine carrée
    height = round(width * pixels.shape[0] / pixels.shape[1])
    small = np.stack([
        np.asarray(Image.fromarray(pixels[:, :, k]).resize((width, height), Image.Resampling.BOX if pixels.shape[1] > width * 1.8 else Image.Resampling.HAMMING))
        for k in range(4)
    ], axis=2)
    small[:, :, :3] = np.sqrt(np.clip(small[:, :, :3], 0, 1))
    assert not used[y : y + height, x : x + width].any() and y + height <= HEIGHT and x + width <= WIDTH, name
    used[y : y + height, x : x + width] = True
    sheet[y : y + height, x : x + width] = (np.clip(small, 0, 1) * 255 + 0.5).astype(np.uint8)
    rects[name] = {
        "uv": [round(v, 5) for v in (x / WIDTH, 1 - (y + height) / HEIGHT, (x + width) / WIDTH, 1 - y / HEIGHT)],
        "box": box,
    }

OUT.mkdir(parents=True, exist_ok=True)
SCENE.mkdir(parents=True, exist_ok=True)
Image.fromarray(sheet, "RGBA").save(OUT / "plants.webp", quality=58, alpha_quality=60, method=6, exact=True)
(SCENE / "plants.json").write_text(json.dumps(rects, indent=1) + "\n", encoding="utf-8")
marks = {file.stem: json.loads(file.read_text(encoding="utf-8")) for file in sorted(WORK.glob("*.json"))}
(SCENE / "lights.json").write_text(json.dumps(marks) + "\n", encoding="utf-8")
print("plants.webp", (OUT / "plants.webp").stat().st_size // 1024, "Ko ;", len(marks), "modèles")
