import * as THREE from "three";
import { gsap } from "gsap";

export function createFlower(container) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  renderer.setSize(180, 180, false);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 4;
  const bloom = new THREE.Group();
  scene.add(bloom, new THREE.AmbientLight(0xfff5ed, 1.65));
  const light = new THREE.DirectionalLight(0xfff9cf, 2.1);
  light.position.set(-2, 3, 4);
  scene.add(light);
  const sphere = new THREE.SphereGeometry(1, 20, 14);
  const materials = [0xffbe0b, 0xff9000, 0x602f12, 0x311904].map(
    (color) => new THREE.MeshStandardMaterial({ color }),
  );
  function part(color, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(sphere, materials[color]);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    bloom.add(mesh);
    return mesh;
  }
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14;
    const petal = part(
      i % 2,
      0.53 * Math.cos(a),
      0.53 * Math.sin(a),
      i % 2 ? -0.08 : 0,
      0.41,
      0.13,
      0.06,
    );
    petal.rotation.set(0, 0.18, a, "ZYX");
  }
  part(2, 0, 0, 0.1, 0.38, 0.38, 0.17);
  for (let i = 1; i <= 72; i++) {
    const a = i * 2.4,
      r = 0.037 * Math.sqrt(i);
    part(
      3,
      r * Math.cos(a),
      r * Math.sin(a),
      0.27 - 0.68 * r * r,
      0.03,
      0.03,
      0.024,
    );
  }
  // Render only during movement, with no idle animation loop.
  const draw = () => renderer.render(scene, camera);
  draw();
  container.append(canvas);
  container.style.background = "none";
  return {
    spin: () =>
      gsap.to(bloom.rotation, {
        z: "+=" + Math.PI,
        duration: 0.9,
        ease: "power3.out",
        overwrite: "auto",
        onUpdate: draw,
      }),
    turn: (x, y) =>
      gsap.to(bloom.rotation, {
        x: y,
        y: x,
        duration: 0.4,
        overwrite: "auto",
        onUpdate: draw,
      }),
  };
}
