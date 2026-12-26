import * as THREE from 'three';

/** Pelota: esfera blanca con los 12 parches oscuros centrados en los vértices de un icosaedro. */
export function createBall() {
  const geo = new THREE.SphereGeometry(0.62, 96, 64);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.35 });
  const f = (1 + Math.sqrt(5)) / 2;
  const v = [[0, 1, f], [0, -1, f], [1, f, 0], [-1, f, 0], [f, 0, 1], [-f, 0, 1]].map((p) => new THREE.Vector3(...(p as [number, number, number])).normalize());
  mat.onBeforeCompile = (s) => {
    s.uniforms.spots = { value: v };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform vec3 spots[6];')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = normalize(vP); float a = 0., b = 0.;
        for (int i = 0; i < 6; i++) { float c = abs(dot(q, spots[i])); if (c > a) { b = a; a = c; } else if (c > b) b = c; }
        float seam = (1. - smoothstep(.0, .012, a - b)) * step(a, .93);
        diffuseColor.rgb = mix(vec3(.96), vec3(.05), max(smoothstep(.925, .935, a), seam));`);
  };
  const ball = new THREE.Mesh(geo, mat);
  ball.castShadow = true;
  return ball;
}
