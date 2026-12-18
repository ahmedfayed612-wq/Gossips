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

type Props = { scene: SceneConfig; progress: MutableRefObject<number>; onLowFps?: () => void };

const PALETTES = {
  latte: { top: "#efe5d7", mid: "#d9b48c", base: "#6b3e26" },
  midnight_matcha: { top: "#6f9bd8", mid: "#9db8e6", base: "#5b3b6e" },
} as const;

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

function Liquid({ palette, progress }: { palette: (typeof PALETTES)[keyof typeof PALETTES]; progress: MutableRefObject<number> }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTop: { value: new THREE.Color(palette.top) },
          uMid: { value: new THREE.Color(palette.mid) },
          uBase: { value: new THREE.Color(palette.base) },
          uBloom: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vPos; varying vec3 vNormal;
          void main(){ vPos = position; vNormal = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBase; uniform float uBloom; uniform float uTime;
          varying vec3 vPos; varying vec3 vNormal;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
          float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
          void main(){
            float y = (vPos.y + 0.8) / 1.6;           // 0 bottom .. 1 top
            float a = atan(vPos.z, vPos.x);
            float n = noise(vec2(a * 2.0, y * 5.0 - uTime * 0.05)) * 0.5 + noise(vec2(a * 5.0, y * 11.0)) * 0.25;
            float front = 0.28 + uBloom * 0.42;        // espresso blooms upward as you scroll
            float m = smoothstep(front - 0.18, front + 0.18, y + (n - 0.35) * 0.45);
            vec3 col = mix(uBase, uMid, smoothstep(0.0, 0.25, y));
            col = mix(col, uTop, m);
            float light = 0.78 + 0.22 * max(dot(normalize(vNormal), normalize(vec3(0.4, 0.8, 0.6))), 0.0);
            gl_FragColor = vec4(col * light, 1.0);
          }`,
      }),
    [palette],
  );
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uBloom.value += (Math.min(1, progress.current * 1.6) - mat.uniforms.uBloom.value) * Math.min(1, dt * 2);
  });
  return (
    <mesh position={[0, 0.92, 0]} material={mat}>
      <cylinderGeometry args={[0.775, 0.6, 1.6, 48, 24, true]} />
    </mesh>
  );
}

function Ice({ glassMat }: { glassMat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cubes = useMemo(
    () => [
      [-0.32, 1.55, 0.18, 0.3],
      [0.28, 1.6, -0.1, -0.4],
      [0.05, 1.5, 0.38, 0.7],
      [-0.12, 1.62, -0.36, 0.2],
      [0.38, 1.38, 0.26, -0.6],
      [-0.4, 1.32, -0.12, 0.5],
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
    <instancedMesh ref={ref} args={[undefined, undefined, cubes.length]} material={glassMat}>
      <boxGeometry args={[0.3, 0.28, 0.3, 2, 2, 2]} />
    </instancedMesh>
  );
}

function Charm({ kind, progress }: { kind: SceneConfig["lidCharm"]; progress: MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    const target = progress.current > 0.62 ? 1 : 0.0001;
    const s = g.current.scale.x + (target - g.current.scale.x) * Math.min(1, dt * 3);
    g.current.scale.setScalar(s);
  });
  if (kind === "none") return null;
  return (
    <group ref={g} position={[-0.42, 2.36, 0.22]} scale={0.0001}>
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

function Rig({ progress, onLowFps }: { progress: MutableRefObject<number>; onLowFps?: () => void }) {
  const { camera, setDpr } = useThree();
  const frames = useRef({ n: 0, t: 0, degraded: false });
  useFrame((_, dt) => {
    // Beat 2: the camera orbits slowly with scroll. Eased, no bounce.
    const angle = -0.35 + progress.current * Math.PI * 0.9;
    const r = 5.2;
    const tx = Math.sin(angle) * r;
    const tz = Math.cos(angle) * r;
    camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 2.5);
    camera.position.z += (tz - camera.position.z) * Math.min(1, dt * 2.5);
    camera.position.y += (1.9 + progress.current * 0.6 - camera.position.y) * Math.min(1, dt * 2.5);
    camera.lookAt(0, 1.2, 0);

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

export default function CupScene({ scene, progress, onLowFps }: Props) {
  const palette = PALETTES[scene.liquid] ?? PALETTES.latte;
  const glass = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        transmission: 1,
        roughness: 0.06,
        thickness: 0.08,
        ior: 1.45,
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide,
        envMapIntensity: 0.9,
      }),
    [],
  );
  const cupGeo = useMemo(() => new THREE.LatheGeometry(cupProfile(0.62, 0.82, 2.2), 64), []);
  const lidGeo = useMemo(() => {
    const pts = [new THREE.Vector2(0, 0.22), new THREE.Vector2(0.3, 0.2), new THREE.Vector2(0.62, 0.12), new THREE.Vector2(0.86, 0.02), new THREE.Vector2(0.86, 0)];
    return new THREE.LatheGeometry(pts, 64);
  }, []);

  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.9, 5.2], fov: 32 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} style={{ background: "transparent" }}>
      <Environment />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#fff3e0" />
      <directionalLight position={[-4, 2, -2]} intensity={0.4} color="#e8eef5" />
      <group position={[0, -0.95, 0]}>
        <Liquid palette={palette} progress={progress} />
        <Ice glassMat={glass} />
        {scene.sleeve === "fairisle" && <Sleeve />}
        <mesh geometry={cupGeo} material={glass} />
        <mesh geometry={lidGeo} material={glass} position={[0, 2.22, 0]} />
        <mesh position={[0.22, 2.9, 0]} rotation={[0, 0, -0.32]}>
          <cylinderGeometry args={[0.045, 0.045, 1.6, 16]} />
          <meshStandardMaterial color="#1f1b19" roughness={0.4} />
        </mesh>
        <Charm kind={scene.lidCharm} progress={progress} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
          <circleGeometry args={[1.4, 48]} />
          <meshBasicMaterial color="#2b2522" transparent opacity={0.06} />
        </mesh>
      </group>
      <Rig progress={progress} onLowFps={onLowFps} />
    </Canvas>
  );
}
