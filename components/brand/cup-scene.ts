/**
 * The real Christmas cup in 3D. Loaded on demand by CupStage and nowhere else.
 * Camera, light and starting angle match public/cup/hero.webp exactly, so the still and the live
 * cup are interchangeable: change one, re-shoot the other.
 */
import { DirectionalLight, Group, Mesh, MeshStandardMaterial, NoToneMapping, PerspectiveCamera, PMREMGenerator, Scene, WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type CupHandle = { setAngle: (radians: number) => void; resize: () => void; dispose: () => void };

/** The file is stored at true size (9 cm wide) for AR; the scene works in cup radii. */
const LIFE_SIZE = 1 / 0.045;

export async function mountCup(host: HTMLElement, startAngle: number): Promise<CupHandle> {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.42;
  const key = new DirectionalLight("#fff0dc", 2.3);
  key.position.set(-4, 6, 5);
  const rim = new DirectionalLight("#ffd9b0", 0.9);
  rim.position.set(5, 3, -4);
  scene.add(key, rim);

  const camera = new PerspectiveCamera(26, 14 / 15, 0.1, 60);
  camera.position.set(0, 3.6, 8.9);
  camera.lookAt(0.18, 1.42, 0);

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/cup/gossips-cup.glb");
  gltf.scene.scale.setScalar(LIFE_SIZE);
  const cup = new Group();
  cup.add(gltf.scene);
  cup.rotation.y = startAngle;
  scene.add(cup);
  cup.traverse((o) => {
    if (o instanceof Mesh && o.material instanceof MeshStandardMaterial && o.material.map) o.material.map.anisotropy = 8;
  });

  const draw = () => renderer.render(scene, camera);
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    draw();
  };
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  await renderer.compileAsync(scene, camera);
  host.append(renderer.domElement);
  resize();

  return {
    setAngle(radians) {
      cup.rotation.y = radians;
      draw();
    },
    resize,
    dispose() {
      cup.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        const m = o.material as MeshStandardMaterial;
        m.map?.dispose();
        m.dispose();
      });
      scene.environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
