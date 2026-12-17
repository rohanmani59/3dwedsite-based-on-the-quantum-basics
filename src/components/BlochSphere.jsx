import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Line, OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import { blochToThree } from "../quantum/quantumMath";

function buildCirclePoints(plane, radius = 1.002, segments = 96) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const c = Math.cos(a) * radius;
    const s = Math.sin(a) * radius;
    if (plane === "equator") {
      pts.push(blochToThree({ x: c, y: s, z: 0 }));
    } else if (plane === "xz") {
      pts.push(blochToThree({ x: c, y: 0, z: s }));
    } else {
      pts.push(blochToThree({ x: 0, y: c, z: s }));
    }
  }
  return pts;
}

function StateVectorArrow({ blochVector, accentColor = "#00e5ff" }) {
  const arrowGroupRef = useRef();
  const mixedCoreRef = useRef();
  const projLineRef = useRef();

  const targetThree = blochToThree(blochVector);
  const targetVec = useMemo(
    () => new THREE.Vector3(targetThree[0], targetThree[1], targetThree[2]),
    [targetThree[0], targetThree[1], targetThree[2]]
  );

  const animDirRef = useRef(new THREE.Vector3(0, 1, 0));
  const animLenRef = useRef(1);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpStepQuat = useMemo(() => new THREE.Quaternion(), []);
  const identQuat = useMemo(() => new THREE.Quaternion(), []);
  const perpCandidates = useMemo(
    () => [new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)],
    []
  );

  useFrame((_, delta) => {
    const t = 1 - Math.exp(-11 * Math.min(delta, 0.05));
    const targetLen = Math.min(1, targetVec.length());
    animLenRef.current = THREE.MathUtils.lerp(animLenRef.current, targetLen, t);

    if (targetLen > 0.02) {
      const targetDir = targetVec.clone().normalize();
      const curDir = animDirRef.current;
      const dot = THREE.MathUtils.clamp(curDir.dot(targetDir), -1, 1);

      if (dot < -0.999) {
        const perp =
          Math.abs(curDir.dot(perpCandidates[0])) < 0.9
            ? perpCandidates[0]
            : perpCandidates[1];
        const axis = new THREE.Vector3().crossVectors(curDir, perp).normalize();
        tmpStepQuat.setFromAxisAngle(axis, Math.PI * t);
        curDir.applyQuaternion(tmpStepQuat).normalize();
      } else if (dot < 0.99999) {
        tmpQuat.setFromUnitVectors(curDir, targetDir);
        tmpStepQuat.copy(identQuat).slerp(tmpQuat, t);
        curDir.applyQuaternion(tmpStepQuat).normalize();
      } else {
        curDir.copy(targetDir);
      }
    }

    const len = animLenRef.current;
    const dir = animDirRef.current;

    if (arrowGroupRef.current) {
      const visible = len > 0.03;
      arrowGroupRef.current.visible = visible;
      if (visible) {
        arrowGroupRef.current.quaternion.setFromUnitVectors(upVec, dir);
        arrowGroupRef.current.scale.set(1, len, 1);
      }
    }

    if (mixedCoreRef.current) {
      const mixedness = 1 - Math.min(1, len);
      mixedCoreRef.current.visible = mixedness > 0.04;
      const pulse = 0.12 + mixedness * 0.22;
      mixedCoreRef.current.scale.setScalar(pulse);
    }

    if (projLineRef.current) {
      projLineRef.current.visible = len > 0.08;
      const posAttr = projLineRef.current.geometry.attributes.position;
      posAttr.setXYZ(0, dir.x * len, dir.y * len, dir.z * len);
      posAttr.setXYZ(1, dir.x * len, 0, dir.z * len);
      posAttr.setXYZ(2, 0, 0, 0);
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Precision sharp vector anchored at origin (0,0,0) -> tip at (0,1,0) */}
      <group ref={arrowGroupRef}>
        <mesh position={[0, 0.39, 0]}>
          <cylinderGeometry args={[0.013, 0.013, 0.78, 24]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.85}
            metalness={0.35}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, 0.89, 0]}>
          <coneGeometry args={[0.045, 0.22, 32]} />
          <meshStandardMaterial
            color="#e0f7ff"
            emissive={accentColor}
            emissiveIntensity={0.95}
            metalness={0.4}
            roughness={0.18}
          />
        </mesh>
      </group>

      {/* Mixed-state core orb (visible when |r| < 1 during entanglement) */}
      <mesh ref={mixedCoreRef} visible={false}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshStandardMaterial
          color="#c084fc"
          emissive="#a855f7"
          emissiveIntensity={1.6}
          transparent
          opacity={0.7}
        />
      </mesh>

      <line ref={projLineRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={3}
            array={new Float32Array([0, 1, 0, 0, 0, 0, 0, 0, 0])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#7dd3fc" transparent opacity={0.4} />
      </line>
    </group>
  );
}

export function BlochSphereMesh({
  blochVector,
  position = [0, 0, 0],
  scale = 1,
  label,
  accentColor = "#00e5ff",
  highlightBasis = null,
  showCardinalLabels = true,
}) {
  const equatorPts = useMemo(() => buildCirclePoints("equator"), []);
  const xzPts = useMemo(() => buildCirclePoints("xz"), []);
  const yzPts = useMemo(() => buildCirclePoints("yz"), []);

  const xMinus = blochToThree({ x: -1.28, y: 0, z: 0 });
  const xPlus = blochToThree({ x: 1.28, y: 0, z: 0 });
  const yMinus = blochToThree({ x: 0, y: -1.28, z: 0 });
  const yPlus = blochToThree({ x: 0, y: 1.28, z: 0 });
  const zMinus = blochToThree({ x: 0, y: 0, z: -1.28 });
  const zPlus = blochToThree({ x: 0, y: 0, z: 1.28 });

  return (
    <group position={position} scale={scale}>
      {label && (
        <Html position={[0, 1.58, 0]} center style={{ pointerEvents: "none" }}>
          <div className="bloch-title-pill">{label}</div>
        </Html>
      )}

      {/* Smooth glass shell */}
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshPhysicalMaterial
          color="#13264d"
          transparent
          opacity={0.16}
          roughness={0.2}
          metalness={0.15}
          clearcoat={0.8}
          depthWrite={false}
        />
      </mesh>

      {/* Clean subtle latitude/longitude wireframe */}
      <mesh>
        <sphereGeometry args={[0.999, 24, 16]} />
        <meshBasicMaterial
          color="#3b82f6"
          wireframe
          transparent
          opacity={0.055}
        />
      </mesh>

      <Line points={equatorPts} color="#38bdf8" lineWidth={1.3} transparent opacity={0.48} />
      <Line points={xzPts} color="#64748b" lineWidth={0.9} transparent opacity={0.22} />
      <Line points={yzPts} color="#64748b" lineWidth={0.9} transparent opacity={0.22} />

      <Line
        points={[xMinus, xPlus]}
        color={highlightBasis === "X" ? "#fb7185" : "#f43f5e"}
        lineWidth={highlightBasis === "X" ? 3.2 : 1.4}
        transparent
        opacity={highlightBasis === "X" ? 1 : 0.68}
      />
      <Line
        points={[yMinus, yPlus]}
        color={highlightBasis === "Y" ? "#38bdf8" : "#0ea5e9"}
        lineWidth={highlightBasis === "Y" ? 3.2 : 1.4}
        transparent
        opacity={highlightBasis === "Y" ? 1 : 0.68}
      />
      <Line
        points={[zMinus, zPlus]}
        color={highlightBasis === "Z" ? "#34d399" : "#10b981"}
        lineWidth={highlightBasis === "Z" ? 3.2 : 1.4}
        transparent
        opacity={highlightBasis === "Z" ? 1 : 0.72}
      />

      <mesh>
        <sphereGeometry args={[0.025, 16, 16]} />
        <meshBasicMaterial color="#94a3b8" />
      </mesh>

      {showCardinalLabels && (
        <>
          <Html position={blochToThree({ x: 0, y: 0, z: 1.38 })} center style={{ pointerEvents: "none" }}>
            <span className="ket-label ket-z">|0⟩</span>
          </Html>
          <Html position={blochToThree({ x: 0, y: 0, z: -1.38 })} center style={{ pointerEvents: "none" }}>
            <span className="ket-label ket-z">|1⟩</span>
          </Html>
          <Html position={blochToThree({ x: 1.4, y: 0, z: 0 })} center style={{ pointerEvents: "none" }}>
            <span className="ket-label ket-x">|+⟩ (X)</span>
          </Html>
          <Html position={blochToThree({ x: -1.4, y: 0, z: 0 })} center style={{ pointerEvents: "none" }}>
            <span className="ket-label ket-x">|−⟩</span>
          </Html>
          <Html position={blochToThree({ x: 0, y: 1.4, z: 0 })} center style={{ pointerEvents: "none" }}>
            <span className="ket-label ket-y">|+i⟩ (Y)</span>
          </Html>
          <Html position={blochToThree({ x: 0, y: -1.4, z: 0 })} center style={{ pointerEvents: "none" }}>
            <span className="ket-label ket-y">|−i⟩</span>
          </Html>
        </>
      )}

      <StateVectorArrow blochVector={blochVector} accentColor={accentColor} />
    </group>
  );
}

export default function BlochSphere({
  blochVector,
  accentColor = "#00e5ff",
  highlightBasis = null,
  height = 460,
}) {
  return (
    <div className="canvas-wrapper" style={{ height }}>
      <Canvas camera={{ position: [2.35, 1.55, 2.45], fov: 42 }} dpr={[1, 2]}>
        <color attach="background" args={["#050814"]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 6, 5]} intensity={1.8} color="#f8fafc" />
        <pointLight position={[4, 4, 4]} intensity={1.2} color="#7dd3fc" />
        <pointLight position={[-5, -4, -4]} intensity={0.9} color="#a855f7" />
        <Stars radius={45} depth={30} count={600} factor={2} saturation={0.2} fade speed={0.4} />

        <BlochSphereMesh
          blochVector={blochVector}
          accentColor={accentColor}
          highlightBasis={highlightBasis}
        />

        <OrbitControls
          enablePan={false}
          minDistance={2.2}
          maxDistance={6}
          rotateSpeed={0.85}
        />
      </Canvas>
      <div className="canvas-hint">Drag to rotate · Scroll to zoom</div>
    </div>
  );
}
