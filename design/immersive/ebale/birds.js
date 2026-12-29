import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial } from "three";

import { AIR } from "./glsl.js";

/** Un vol qui rentre au couchant. */
export function createBirds(air, count = 9) {
  const position = [];
  const bird = [];
  for (let i = 0; i < count; i += 1) {
    const rank = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    for (const side of [-1, 1]) {
      // Une aile en deux morceaux : corps, coude, pointe.
      for (const [x, z] of [[0, -0.16], [0, 0.2], [0.55, -0.02], [0.55, -0.02], [0, 0.2], [0.55, 0.16], [0.55, -0.02], [0.55, 0.16], [1.15, 0.18]]) {
        position.push(x * side, 0, z);
        bird.push(rank, i * 0.7);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("bird", new BufferAttribute(new Float32Array(bird), 2));
  const object = new Mesh(geometry, new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...air },
    vertexShader: /* glsl */ `
      attribute vec2 bird;
      uniform float uTime;
      varying vec3 vWorld;
      void main() {
        float beat = sin(uTime * 5.2 + bird.y);
        float out_ = abs(position.x);
        vec3 p = position;
        p.y += out_ * beat * 0.55 - max(out_ - 0.55, 0.0) * beat * 0.5 + 0.12;
        p += vec3(bird.x * 1.9, abs(bird.x) * -0.35 + sin(uTime * 0.6 + bird.y) * 0.3, abs(bird.x) * 1.7);
        float way = mod(uTime * 1.5 + 34.0, 120.0) - 60.0;
        float c = cos(-0.95), s = sin(-0.95);
        p.xz = mat2(c, -s, s, c) * p.xz;
        vec4 world = vec4(cameraPosition.x + way, 27.0, cameraPosition.z - 95.0 - way * 0.35, 1.0);
        world.xyz += p;
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      ${AIR}
      varying vec3 vWorld;
      void main() {
        if (uMirror > 0.5) discard;
        gl_FragColor = vec4(finish(uZenith * 0.35 + uMid * 0.12), 1.0);
      }
    `,
  }));
  object.frustumCulled = false;
  return object;
}
