import { BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, BufferAttribute, Matrix4, Quaternion, Vector3 } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/**
 * Lecteur minimal pour les modèles compressés par design/3d/optimize.mjs :
 * géométries seules, sans matière ni animation. Le lecteur complet de Three
 * pèserait trois fois plus que ce dont la scène a besoin.
 */
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const NAMES = { POSITION: "position", NORMAL: "normal", COLOR_0: "tint", TEXCOORD_0: "uv" };

export async function loadGlb(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`modèles : ${response.status}`);
  let file = await response.arrayBuffer();
  // Fichier rangé en gzip : on ne compte pas sur le serveur pour le compresser.
  if (new DataView(file).getUint16(0) === 0x1f8b) {
    file = await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }
  await MeshoptDecoder.ready;

  const view = new DataView(file);
  const length = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, length)));
  const binary = 20 + length + 8;

  const buffers = json.bufferViews.map((item) => {
    const packed = item.extensions?.EXT_meshopt_compression;
    if (!packed) return new Uint8Array(file, binary + (item.byteOffset ?? 0), item.byteLength).slice();
    const target = new Uint8Array(packed.count * packed.byteStride);
    const source = new Uint8Array(file, binary + (packed.byteOffset ?? 0), packed.byteLength);
    MeshoptDecoder.decodeGltfBuffer(target, packed.count, packed.byteStride, source, packed.mode, packed.filter);
    return target;
  });
  const shared = new Map();

  function attribute(index) {
    const accessor = json.accessors[index];
    const item = json.bufferViews[accessor.bufferView];
    const Type = TYPES[accessor.componentType];
    const size = SIZES[accessor.type];
    const bytes = Type.BYTES_PER_ELEMENT;
    const stride = (item.byteStride ?? size * bytes) / bytes;
    const key = `${accessor.bufferView}:${accessor.componentType}`;
    if (!shared.has(key)) {
      const { buffer, byteOffset, byteLength } = buffers[accessor.bufferView];
      shared.set(key, new InterleavedBuffer(new Type(buffer, byteOffset, byteLength / bytes), stride));
    }
    return new InterleavedBufferAttribute(shared.get(key), size, (accessor.byteOffset ?? 0) / bytes, accessor.normalized ?? false);
  }

  function indices(index) {
    const accessor = json.accessors[index];
    const Type = TYPES[accessor.componentType];
    const bytes = buffers[accessor.bufferView];
    return new BufferAttribute(new Type(bytes.buffer, bytes.byteOffset + (accessor.byteOffset ?? 0), accessor.count), 1);
  }

  const models = {};
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    const [primitive] = json.meshes[node.mesh].primitives;
    const geometry = new BufferGeometry();
    for (const [name, index] of Object.entries(primitive.attributes)) {
      if (NAMES[name]) geometry.setAttribute(NAMES[name], attribute(index));
    }
    geometry.setIndex(indices(primitive.indices));
    // Positions compactées : la mise à l'échelle est dans le nœud.
    const matrix = new Matrix4();
    if (node.matrix) matrix.fromArray(node.matrix);
    else {
      matrix.compose(
        new Vector3(...(node.translation ?? [0, 0, 0])),
        new Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
        new Vector3(...(node.scale ?? [1, 1, 1])),
      );
    }
    models[node.name] = { geometry, matrix };
  }
  return models;
}
