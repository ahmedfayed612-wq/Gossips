"use client";
/* eslint-disable react-hooks/immutability -- react-three-fiber mutates three.js objects imperatively inside the frame loop by design. */
/**
 * The 3D hero: Gossips' clear cup with the signature iced latte, built procedurally
 * (lathe geometry + transmission, shader liquid, instanced ice). No model download.
 * Lazy-loaded by HeroCup only after the page is interactive. Never imported by ordering pages.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { SceneConfig } from "@/lib/db/schema";

type Props = { scene: SceneConfig; progress: MutableRefObject<number>; onLowFps?: () => void; onReady?: () => void };

/** Same layering as their cups (docs/brand-reference/04): optional cold foam, body, optional base syrup. */
type Palette = { body: string; streak: string; foam: string | null; base: string | null; ice: boolean };
const PALETTES: Record<SceneConfig["liquid"], Palette> = {
  latte: { body: "#dcab78", streak: "#6b3a1f", foam: null, base: null, ice: true },
  midnight_matcha: { body: "#f3ebe0", streak: "#c9c2e6", foam: "#6e95db", base: "#5e2b4c", ice: false },
};
const LIQ_H = 1.95;
const LIQ_Y = 1.02;

function cupProfile(rBottom: number, rTop: number, h: number, wall = 0.02) {
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0, 0));
  pts.push(new THREE.Vector2(rBottom, 0));
  for (let i = 0; i <= 12; i++) {
    const y = (i / 12) * h;
    pts.push(new THREE.Vector2(rBottom + (rTop - rBottom) * (y / h), y));
  }
  pts.push(new THREE.Vector2(rTop + 0.03, h + 0.02));
  pts.push(new THREE.Vector2(rTop - wall, h));
  for (let i = 12; i >= 0; i--) {
    const y = (i / 12) * h;
    pts.push(new THREE.Vector2(rBottom - wall + (rTop - rBottom) * (y / h), y + wall));
  }
  return pts;
}

function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Liquid({ palette, progress }: { palette: Palette; progress: MutableRefObject<number> }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uBody: { value: new THREE.Color(palette.body) },
          uStreak: { value: new THREE.Color(palette.streak) },
          uFoam: { value: new THREE.Color(palette.foam ?? palette.body) },
          uBase: { value: new THREE.Color(palette.base ?? palette.body) },
          uHasFoam: { value: palette.foam ? 1 : 0 },
          uHasBase: { value: palette.base ? 1 : 0 },
          uBloom: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vPos; varying vec3 vNormal;
          void main(){ vPos = position; vNormal = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uBody; uniform vec3 uStreak; uniform vec3 uFoam; uniform vec3 uBase;
          uniform float uHasFoam; uniform float uHasBase; uniform float uBloom; uniform float uTime;
          varying vec3 vPos; varying vec3 vNormal;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
          float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
          float fbm(vec2 p){ float v = 0.0, k = 0.5; for (int i = 0; i < 5; i++) { v += k * noise(p); p = p * 2.03 + 1.7; k *= 0.5; } return v; }
          void main(){
            float y = (vPos.y + ${(LIQ_H / 2).toFixed(3)}) / ${LIQ_H.toFixed(3)};   // 0 bottom .. 1 top
            // Seamless around the cup: sample with x/z instead of the angle.
            vec2 q = vec2(vPos.x * 1.4 + vPos.z * 0.9, y * 2.6);
            float warp = fbm(q + vec2(0.0, -uTime * 0.025));
            // Poured-coffee ribbons: soft wavy bands, warped, thicker as you scroll (espresso settling).
            float ribbon = sin((y * 7.0 + warp * 3.2 + vPos.x * 0.8) * 3.14159);
            float width = 0.62 - uBloom * 0.22;
            float s = smoothstep(width, 1.0, ribbon) * (0.5 + 0.5 * fbm(q * 2.2 + 4.0));
            s *= smoothstep(0.04, 0.2, y) * (1.0 - smoothstep(0.74, 0.92, y));
            // milkier towards the top, where the ice sits
            vec3 body = mix(uBody, mix(uBody, vec3(0.96, 0.93, 0.88), 0.35), smoothstep(0.55, 1.0, y));
            vec3 col = mix(body, uStreak, s * 0.7);
            float wob = (noise(vec2(vPos.x * 3.0 + vPos.z * 2.0, 1.0)) - 0.5) * 0.04;
            col = mix(col, uBase, uHasBase * (1.0 - smoothstep(0.13, 0.17, y + wob)));
            col = mix(col, uFoam, uHasFoam * smoothstep(0.80, 0.83, y + wob));
            vec3 nrm = normalize(vNormal);
            float light = 0.93 + 0.1 * max(dot(nrm, normalize(vec3(0.4, 0.8, 0.6))), 0.0);
            float rim = 1.0 - 0.18 * pow(1.0 - abs(nrm.z), 2.0);   // rounder: darker at the curving edges
            gl_FragColor = vec4(col * light * rim, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [palette],
  );
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uBloom.value += (Math.min(1, progress.current * 1.6) - mat.uniforms.uBloom.value) * Math.min(1, dt * 2);
  });
  return (
    <mesh position={[0, LIQ_Y, 0]} material={mat}>
      <cylinderGeometry args={[0.77, 0.6, LIQ_H, 48, 32, true]} />
    </mesh>
  );
}

/** The cup's print: white GO&SIPS and the raspberry handwritten line, facing the camera. */
function Print() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 256;
    const x = c.getContext("2d")!;
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-unbounded").trim() || "sans-serif";
    x.fillStyle = "rgba(255,255,255,0.92)";
    x.textAlign = "center";
    x.font = `500 46px ${fam}`;
    x.fillText("GO&SIPS", 512, 112);
    x.strokeStyle = "#cd4a69";
    x.lineWidth = 7;
    x.lineCap = "round";
    x.beginPath();
    x.lineWidth = 6;
    x.moveTo(436, 160);
    for (let i = 0; i < 6; i++) x.quadraticCurveTo(445 + i * 19, i % 2 ? 180 : 140, 455 + i * 19, 160);
    x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
  return (
    <mesh position={[0, 1.05, 0]} rotation={[0, Math.PI, 0]}>
      <cylinderGeometry args={[0.735, 0.715, 0.55, 64, 1, true]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

function Ice() {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#f6e9da", transparent: true, opacity: 0.62, roughness: 0.12, clearcoat: 1, envMapIntensity: 1.2 }), []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const cubes = useMemo(
    () => [
      [-0.32, 1.86, 0.2, 0.3],
      [0.28, 1.9, -0.1, -0.4],
      [0.06, 1.84, 0.4, 0.7],
      [-0.12, 1.92, -0.36, 0.2],
      [0.4, 1.74, 0.28, -0.6],
      [-0.42, 1.7, -0.12, 0.5],
    ],
    [],
  );
  useEffect(() => {
    const m = new THREE.Matrix4();
    cubes.forEach(([x, y, z, r], i) => {
      m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r, r * 1.3, r * 0.7)), new THREE.Vector3(1, 1, 1));
      ref.current?.setMatrixAt(i, m);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [cubes]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cubes.length]} material={mat}>
      <boxGeometry args={[0.3, 0.28, 0.3, 2, 2, 2]} />
    </instancedMesh>
  );
}

/** The season's lid charm. Always on the lid, matching the drawn still it replaces. */
function Charm({ kind }: { kind: SceneConfig["lidCharm"] }) {
  if (kind === "none") return null;
  return (
    <group position={[-0.42, 2.37, 0.3]}>
      {kind === "pumpkin" ? (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.05, 0, Math.sin((i / 6) * Math.PI * 2) * 0.05]} scale={[0.7, 0.8, 0.7]}>
              <sphereGeometry args={[0.12, 20, 16]} />
              <meshStandardMaterial color="#e2702a" roughness={0.55} />
            </mesh>
          ))}
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.018, 0.025, 0.08, 8]} />
            <meshStandardMaterial color="#4e7a3a" />
          </mesh>
        </>
      ) : (
        <>
          <mesh>
            <cylinderGeometry args={[0.09, 0.12, 0.2, 6]} />
            <meshStandardMaterial color="#c9a227" metalness={0.6} roughness={0.35} emissive="#6b5310" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <coneGeometry args={[0.09, 0.1, 6]} />
            <meshStandardMaterial color="#b08a1c" metalness={0.6} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}

function Sleeve() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const x = c.getContext("2d")!;
    x.fillStyle = "#b0b49a";
    x.fillRect(0, 0, 256, 64);
    x.fillStyle = "#eab3bb";
    for (let i = 0; i < 16; i++) {
      x.fillRect(i * 16 + 4, 10, 8, 8);
      x.fillRect(i * 16, 28, 4, 8);
      x.fillRect(i * 16 + 8, 28, 4, 8);
      x.fillRect(i * 16 + 4, 46, 8, 8);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(2, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh position={[0, 0.9, 0]}>
      <cylinderGeometry args={[0.735, 0.69, 0.55, 48, 1, true]} />
      <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
}

function SoftShadow() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(43,37,34,0.22)");
    g.addColorStop(0.55, "rgba(43,37,34,0.08)");
    g.addColorStop(1, "rgba(43,37,34,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
      <planeGeometry args={[2.2, 2.2]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

function Rig({ progress, onLowFps, onReady }: { progress: MutableRefObject<number>; onLowFps?: () => void; onReady?: () => void }) {
  const { camera, setDpr } = useThree();
  const frames = useRef({ n: 0, t: 0, degraded: false, total: 0 });
  useFrame((_, dt) => {
    // Tell the hero the first frames are on screen, so the still can hand over without a blank gap.
    if (++frames.current.total === 3) onReady?.();
    // Beat 2: the camera orbits slowly with scroll. Eased, no bounce.
    const angle = -0.35 + progress.current * Math.PI * 0.9;
    const r = 5.8;
    const tx = Math.sin(angle) * r;
    const tz = Math.cos(angle) * r;
    camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 2.5);
    camera.position.z += (tz - camera.position.z) * Math.min(1, dt * 2.5);
    camera.position.y += (1.05 + progress.current * 0.7 - camera.position.y) * Math.min(1, dt * 2.5);
    camera.lookAt(0, 0.2, 0);

    // Drop quality when frames fall below ~45 fps on this device.
    const f = frames.current;
    f.n++;
    f.t += dt;
    if (f.t > 2) {
      const fps = f.n / f.t;
      if (fps < 45 && !f.degraded) {
        f.degraded = true;
        setDpr(1);
        onLowFps?.();
      }
      f.n = 0;
      f.t = 0;
    }
  });
  return null;
}

export default function CupScene({ scene, progress, onLowFps, onReady }: Props) {
  const palette = PALETTES[scene.liquid] ?? PALETTES.latte;
  const glass = useMemo(
    () =>
      // Clear PET plastic: a thin transparent shell with sharp reflections (cheaper than transmission on phones).
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        roughness: 0.04,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        envMapIntensity: 1.5,
      }),
    [],
  );
  const lidMat = useMemo(() => {
    const m = glass.clone();
    m.opacity = 0.3;
    return m;
  }, [glass]);
  const cupGeo = useMemo(() => new THREE.LatheGeometry(cupProfile(0.62, 0.82, 2.2), 64), []);
  const lidGeo = useMemo(() => {
    // Flat lid with a raised rim, like the TOWER lids on their cups.
    const pts = [new THREE.Vector2(0, 0.05), new THREE.Vector2(0.7, 0.05), new THREE.Vector2(0.84, 0.09), new THREE.Vector2(0.88, 0.04), new THREE.Vector2(0.87, -0.03)];
    return new THREE.LatheGeometry(pts, 64);
  }, []);

  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.05, 5.8], fov: 32 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} style={{ background: "transparent" }}>
      <Environment />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#fff3e0" />
      <directionalLight position={[-4, 2, -2]} intensity={0.4} color="#e8eef5" />
      <group position={[0, -0.95, 0]}>
        <Liquid palette={palette} progress={progress} />
        {palette.ice && <Ice />}
        {scene.sleeve === "fairisle" && <Sleeve />}
        <Print />
        <mesh geometry={cupGeo} material={glass} />
        <mesh geometry={lidGeo} material={lidMat} position={[0, 2.2, 0]} />
        <Charm kind={scene.lidCharm} />
        <SoftShadow />
      </group>
      <Rig progress={progress} onLowFps={onLowFps} onReady={onReady} />
    </Canvas>
  );
}
