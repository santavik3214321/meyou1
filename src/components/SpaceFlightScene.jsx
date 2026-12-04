import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

class WebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function Starfield({ count = 900 }) {
  const pointsRef = useRef();

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color("#fff5e6"),
      new THREE.Color("#f3d08b"),
      new THREE.Color("#f4a5be"),
      new THREE.Color("#c4b5fd"),
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 32;
      pos[i * 3 + 2] = -Math.random() * 28 - 2;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, [count]);

  useFrame(({ clock, pointer }) => {
    if (!pointsRef.current) return;
    const t = clock.getElapsedTime();
    pointsRef.current.rotation.z = t * 0.015;
    pointsRef.current.rotation.x = THREE.MathUtils.lerp(
      pointsRef.current.rotation.x,
      pointer.y * 0.08,
      0.03
    );
    pointsRef.current.rotation.y = THREE.MathUtils.lerp(
      pointsRef.current.rotation.y,
      pointer.x * 0.08,
      0.03
    );
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.09}
        vertexColors
        transparent
        opacity={0.78}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function FlightTrajectory({ unlockedDay, selectedDay }) {
  const groupRef = useRef();

  const { nodes, flightLine } = useMemo(() => {
    const pts = [];
    const total = 30;
    for (let i = 0; i < total; i++) {
      const progress = i / (total - 1);
      const x = (progress - 0.5) * 11.0;
      const y = Math.sin(progress * Math.PI * 1.4) * 1.4 + (progress - 0.5) * 1.6;
      const z = -Math.sin(progress * Math.PI) * 2.2 - 1.5;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const sampled = curve.getPoints(140);
    const geo = new THREE.BufferGeometry().setFromPoints(sampled);
    const mat = new THREE.LineBasicMaterial({ color: "#f3d08b", transparent: true, opacity: 0.25 });
    const line = new THREE.Line(geo, mat);
    return { nodes: pts, flightLine: line };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.y = Math.sin(t * 0.5) * 0.14 + 0.35;
    groupRef.current.rotation.y = Math.sin(t * 0.25) * 0.08;
  });

  return (
    <group ref={groupRef}>
      <primitive object={flightLine} />
      {nodes.map((pos, idx) => {
        const dayNum = idx + 1;
        const isUnlocked = dayNum <= unlockedDay;
        const isSelected = dayNum === selectedDay;
        const isMilestone = dayNum === 24 || dayNum === 27 || dayNum === 30;
        const color = isSelected
          ? "#ff9ebb"
          : isMilestone
          ? "#fde047"
          : isUnlocked
          ? "#f3d08b"
          : "#475569";
        const radius = isSelected ? 0.13 : isMilestone ? 0.11 : isUnlocked ? 0.062 : 0.038;

        return (
          <mesh key={dayNum} position={pos}>
            <sphereGeometry args={[radius, 12, 12]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={isSelected || isUnlocked ? 0.95 : 0.35}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function BurstParticles({ burstKey, colorHex = "#f3d08b" }) {
  const ref = useRef();
  const count = 180;
  const ageRef = useRef(99);
  const lastKeyRef = useRef(0);

  const { baseDirs, colors } = useMemo(() => {
    const dirs = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color("#f3d08b");
    const c2 = new THREE.Color("#ff9ebb");
    const c3 = new THREE.Color("#ffffff");

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.5 + Math.random() * 5.5;
      dirs[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      dirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
      dirs[i * 3 + 2] = Math.cos(phi) * speed * 0.6;

      const pick = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      col[i * 3] = pick.r;
      col[i * 3 + 1] = pick.g;
      col[i * 3 + 2] = pick.b;
    }
    return { baseDirs: dirs, colors: col };
  }, []);

  const positions = useMemo(() => new Float32Array(count * 3), []);

  useFrame((_, delta) => {
    if (burstKey !== lastKeyRef.current) {
      lastKeyRef.current = burstKey;
      if (burstKey > 0) ageRef.current = 0;
    }
    if (!ref.current) return;
    if (ageRef.current > 3.2) {
      ref.current.visible = false;
      return;
    }
    ref.current.visible = true;
    ageRef.current += delta;
    const t = ageRef.current;
    const arr = ref.current.geometry.attributes.position.array;
    const drag = 1 - Math.exp(-t * 1.4);

    for (let i = 0; i < count; i++) {
      arr[i * 3] = baseDirs[i * 3] * drag;
      arr[i * 3 + 1] = baseDirs[i * 3 + 1] * drag - t * t * 0.45;
      arr[i * 3 + 2] = baseDirs[i * 3 + 2] * drag;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
    ref.current.material.opacity = Math.max(0, 1 - t / 3.0);
  });

  return (
    <points ref={ref} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.14}
        color={colorHex}
        vertexColors
        transparent
        opacity={1}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

export default function SpaceFlightScene({ unlockedDay = 1, selectedDay = 1, burstKey = 0 }) {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none">
      <WebGLErrorBoundary>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 8], fov: 50 }}
          gl={{ antialias: false, powerPreference: "high-performance", alpha: true }}
        >
          <Starfield count={750} />
          <FlightTrajectory unlockedDay={unlockedDay} selectedDay={selectedDay} />
          <BurstParticles burstKey={burstKey} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
