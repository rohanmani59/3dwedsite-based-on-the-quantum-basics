import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Html, Line, OrbitControls, Sparkles, Stars } from "@react-three/drei";
import * as THREE from "three";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Sparkles as SparklesIcon,
} from "lucide-react";
import {
  buildDeutschJozsaSimulation,
  buildGroverSimulation,
  buildQftSimulation,
  buildTeleportationSimulation,
  formatAmplitudeCompact,
  sampleStateMeasurements,
} from "../quantum/algorithmsMath";
import { blochToThree } from "../quantum/quantumMath";
import { playQuantumChime, unlockAudio } from "../audio/rohanAudio";

const ALGORITHM_TABS = [
  { id: "grover", label: "01 · Grover's Search", tag: "O(√N)" },
  { id: "teleportation", label: "02 · Teleportation", tag: "Bell + Classical" },
  { id: "deutsch-jozsa", label: "03 · Deutsch–Jozsa", tag: "1-Query Oracle" },
  { id: "qft", label: "04 · Quantum Fourier (QFT)", tag: "Phase Spiral" },
];

const TELEPORT_PRESETS = [
  { label: "|0⟩", thetaDeg: 0, phiDeg: 0 },
  { label: "|1⟩", thetaDeg: 180, phiDeg: 0 },
  { label: "|+⟩", thetaDeg: 90, phiDeg: 0 },
  { label: "|−⟩", thetaDeg: 90, phiDeg: 180 },
  { label: "|+i⟩", thetaDeg: 90, phiDeg: 90 },
];

const DEUTSCH_ORACLES = [
  { id: "const-0", label: "f(x) = 0", kind: "Constant" },
  { id: "const-1", label: "f(x) = 1", kind: "Constant" },
  { id: "balanced-q0", label: "f(x) = x₀", kind: "Balanced" },
  { id: "balanced-xor01", label: "f(x) = x₀ ⊕ x₁", kind: "Balanced" },
  { id: "balanced-parity", label: "Parity ⊕ xᵢ", kind: "Balanced" },
];

function phaseColor(re, im, highlighted) {
  if (highlighted && re < -1e-6) return "#f472b6";
  if (highlighted) return "#38bdf8";
  const mag = Math.hypot(re, im);
  if (mag < 1e-6) return "#334155";
  const deg = ((Math.atan2(im, re) * 180) / Math.PI + 360) % 360;
  if (deg < 90) return "#38bdf8";
  if (deg < 180) return "#a855f7";
  if (deg < 270) return "#f472b6";
  return "#34d399";
}

function AmplitudeConstellation({ algorithm, state, probabilities, qubits, markedIndex = 0 }) {
  const N = state.length;
  const radius = N <= 4 ? 1.8 : N <= 8 ? 2.35 : 2.85;
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.25) * 0.05;
    }
  });

  const ringPoints = useMemo(() => {
    return Array.from({ length: 97 }, (_, i) => {
      const a = (i / 96) * Math.PI * 2;
      return [Math.cos(a) * radius, 0, Math.sin(a) * radius];
    });
  }, [radius]);

  return (
    <group ref={groupRef} position={[0, -0.5, 0]}>
      <Line points={ringPoints} color="#38bdf8" transparent opacity={0.32} lineWidth={1.3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[radius - 0.14, radius + 0.14, 64]} />
        <meshBasicMaterial color="#4f46e5" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>

      {state.map((amp, idx) => {
        const angle = (idx / N) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const prob = probabilities[idx] ?? 0;
        const mag = Math.hypot(amp.re, amp.im);
        const phase = mag > 1e-8 ? Math.atan2(amp.im, amp.re) : 0;

        const isMarked = algorithm === "grover" && idx === markedIndex;
        const isDjZero = algorithm === "deutsch-jozsa" && idx <= 1;
        const isNegFlip = algorithm === "grover" && amp.re < -1e-6;

        const rawHeight = Math.max(0.08, prob * 2.45);
        const yPos = isNegFlip ? -rawHeight / 2 : rawHeight / 2;
        const color = phaseColor(amp.re, amp.im, isMarked || isDjZero);
        const label = idx.toString(2).padStart(qubits, "0");

        return (
          <group key={idx} position={[x, 0, z]}>
            <mesh position={[0, yPos, 0]}>
              <cylinderGeometry args={[N > 8 ? 0.11 : 0.16, N > 8 ? 0.13 : 0.18, rawHeight, 20]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={prob > 0.01 ? 0.75 + prob * 0.9 : 0.18}
                transparent
                opacity={prob > 0.005 ? 0.9 : 0.35}
                roughness={0.25}
                metalness={0.25}
              />
            </mesh>

            {isMarked && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
                <ringGeometry args={[0.24, 0.32, 32]} />
                <meshBasicMaterial color={isNegFlip ? "#f472b6" : "#38bdf8"} side={THREE.DoubleSide} />
              </mesh>
            )}

            {mag > 1e-4 && (
              <group position={[0, isNegFlip ? -rawHeight - 0.15 : rawHeight + 0.15, 0]} rotation={[0, -phase, 0]}>
                <Line points={[[0, 0, 0], [0.24, 0, 0]]} color="#ffffff" lineWidth={1.6} transparent opacity={0.85} />
                <mesh position={[0.24, 0, 0]}>
                  <sphereGeometry args={[0.036, 12, 12]} />
                  <meshBasicMaterial color={color} />
                </mesh>
              </group>
            )}

            {(N <= 8 || idx % 2 === 0 || isMarked || prob > 0.05) && (
              <Html position={[0, -0.34, 0]} center>
                <span className={`ket-label ${isMarked ? "ket-y" : ""}`}>|{label}⟩</span>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

function TeleportOrb({ position, title, subtitle, color, bloch }) {
  const threeVec = bloch ? blochToThree(bloch) : null;
  const vec = threeVec ? new THREE.Vector3(...threeVec) : null;
  const len = vec ? vec.length() : 0;
  const dir = vec && len > 1e-4 ? vec.clone().normalize() : new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

  return (
    <group position={position}>
      <Float speed={1.1} rotationIntensity={0.08} floatIntensity={0.18}>
        <mesh>
          <sphereGeometry args={[0.66, 40, 40]} />
          <meshPhysicalMaterial color={color} transparent opacity={0.18} roughness={0.2} metalness={0.15} side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.68, 24, 24]} />
          <meshBasicMaterial color={color} wireframe transparent opacity={0.26} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.78, 0.009, 8, 72]} />
          <meshBasicMaterial color={color} transparent opacity={0.55} />
        </mesh>

        {vec && len > 0.03 ? (
          <group>
            <mesh position={dir.clone().multiplyScalar((len * 0.62) / 2)} quaternion={quat}>
              <cylinderGeometry args={[0.018, 0.018, len * 0.62, 12]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={dir.clone().multiplyScalar(len * 0.62)}>
              <sphereGeometry args={[0.065, 16, 16]} />
              <meshBasicMaterial color={color} />
            </mesh>
          </group>
        ) : (
          <mesh>
            <sphereGeometry args={[0.09, 18, 18]} />
            <meshBasicMaterial color={color} transparent opacity={0.6} />
          </mesh>
        )}
      </Float>

      <Html position={[0, -0.98, 0]} center>
        <div className="bloch-title-pill">{title}</div>
      </Html>
      <Html position={[0, -1.32, 0]} center>
        <span className="ket-label">{subtitle}</span>
      </Html>
    </group>
  );
}

function TeleportationStage({ inputBloch, bobReduced, stepId }) {
  const bellFormed = !["init", "bell-h"].includes(stepId);
  const aliceCoupled = ["alice-cx", "alice-h", "measure", "corr-x", "corr-z"].includes(stepId);
  const classicalSent = ["measure", "corr-x", "corr-z"].includes(stepId);

  return (
    <group position={[0, 0.15, 0]}>
      <TeleportOrb position={[-2.15, 0, 0]} title="q₀ · Message" subtitle="Input |ψ⟩" color="#38bdf8" bloch={inputBloch} />
      <TeleportOrb position={[0, 0, 0]} title="q₁ · Alice Bell" subtitle={aliceCoupled ? "Coupled" : "Entangled"} color="#a855f7" />
      <TeleportOrb
        position={[2.15, 0, 0]}
        title="q₂ · Bob Target"
        subtitle={`Purity ${bobReduced.purity.toFixed(2)}`}
        color={stepId === "corr-z" ? "#34d399" : "#60a5fa"}
        bloch={bobReduced}
      />

      {bellFormed && (
        <Line
          points={[[0.68, 0.08, 0], [1.08, 0.28, 0.14], [1.47, 0.08, 0]]}
          color="#a855f7"
          lineWidth={2.2}
          transparent
          opacity={classicalSent ? 0.25 : 0.85}
        />
      )}
      {aliceCoupled && (
        <Line
          points={[[-1.47, 0.08, 0], [-1.08, 0.26, -0.14], [-0.68, 0.08, 0]]}
          color="#38bdf8"
          lineWidth={2.2}
          transparent
          opacity={0.8}
        />
      )}
      {classicalSent && (
        <Line
          points={[[-1.05, 0.92, 0], [0.55, 1.15, 0], [2.15, 0.78, 0]]}
          color="#34d399"
          lineWidth={1.8}
          dashed
          dashSize={0.12}
          gapSize={0.08}
        />
      )}
    </group>
  );
}

function GroverPlaneSvg({ points, activeStepId }) {
  const active = points.find((p) => p.stepId === activeStepId) ?? points[0];
  const cx = 130;
  const cy = 115;
  const r = 84;

  return (
    <div className="readout-box">
      <span className="readout-label">2D Geometric Amplification Plane · span&#123;|s⊥⟩, |m⟩&#125;</span>
      <svg viewBox="0 0 260 212" width="100%" aria-label="Grover geometric rotation plane">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" />
        <line x1={cx - r - 12} y1={cy} x2={cx + r + 12} y2={cy} stroke="rgba(148,163,184,0.28)" />
        <line x1={cx} y1={cy - r - 12} x2={cx} y2={cy + r + 12} stroke="rgba(148,163,184,0.28)" />
        <text x={cx + r + 5} y={cy - 5} fill="#94a3b8" fontSize="10">|s⊥⟩</text>
        <text x={cx + 6} y={cy - r - 3} fill="#38bdf8" fontSize="10">|m⟩</text>
        {points.map((pt) => {
          const px = cx + pt.perpAmplitude * r;
          const py = cy - pt.markedAmplitude * r;
          const isActive = pt.stepId === active?.stepId;
          return (
            <g key={pt.stepId}>
              <line x1={cx} y1={cy} x2={px} y2={py} stroke={isActive ? "#38bdf8" : "rgba(168,85,247,0.34)"} strokeWidth={isActive ? 2.5 : 1.2} />
              <circle cx={px} cy={py} r={isActive ? 5 : 2.6} fill={isActive ? "#38bdf8" : "#a855f7"} />
            </g>
          );
        })}
        {active && (
          <text x={10} y={205} fill="#bae6fd" fontSize="10">
            Angle θ = {active.angleDeg.toFixed(1)}° · P(m) = {(active.markedProbability * 100).toFixed(1)}%
          </text>
        )}
      </svg>
    </div>
  );
}

function GroverCurveSvg({ curve, selectedIterations, optimalIterations }) {
  const w = 270;
  const h = 212;
  const padL = 34;
  const padR = 14;
  const padT = 18;
  const padB = 34;
  const maxK = Math.max(1, curve[curve.length - 1]?.iteration ?? 1);
  const toX = (k) => padL + (k / maxK) * (w - padL - padR);
  const toY = (p) => h - padB - p * (h - padT - padB);
  const poly = curve.map((pt) => `${toX(pt.iteration)},${toY(pt.probability)}`).join(" ");

  return (
    <div className="readout-box">
      <span className="readout-label">Success Probability Curve · sin²((2k+1)θ_G)</span>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" aria-label="Grover probability curve">
        <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="rgba(148,163,184,0.28)" />
        <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="rgba(148,163,184,0.28)" />
        <text x={4} y={padT + 6} fill="#94a3b8" fontSize="9">100%</text>
        <text x={14} y={h - padB} fill="#94a3b8" fontSize="9">0%</text>
        <polyline fill="none" stroke="#a855f7" strokeWidth="2.2" points={poly} />
        {curve.map((pt) => {
          const isSel = pt.iteration === selectedIterations;
          const isOpt = pt.iteration === optimalIterations;
          return (
            <g key={pt.iteration}>
              <circle
                cx={toX(pt.iteration)}
                cy={toY(pt.probability)}
                r={isSel ? 5.5 : isOpt ? 4 : 2.8}
                fill={isSel ? "#38bdf8" : isOpt ? "#34d399" : "#a855f7"}
              />
              <text x={toX(pt.iteration)} y={h - padB + 14} textAnchor="middle" fill={isSel ? "#38bdf8" : "#94a3b8"} fontSize="9">
                {pt.iteration}
              </text>
            </g>
          );
        })}
        <text x={padL} y={h - 6} fill="#cbd5e1" fontSize="9">
          Iterations k (green = optimal R={optimalIterations})
        </text>
      </svg>
    </div>
  );
}

export default function AlgorithmsLab() {
  const [algorithm, setAlgorithm] = useState("grover");
  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [shots, setShots] = useState(1024);
  const [counts, setCounts] = useState(null);
  const [codeOpen, setCodeOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [groverQubits, setGroverQubits] = useState(3);
  const [markedIndex, setMarkedIndex] = useState(5);
  const [groverIterations, setGroverIterations] = useState(2);

  const [tpThetaDeg, setTpThetaDeg] = useState(65);
  const [tpPhiDeg, setTpPhiDeg] = useState(40);
  const [tpOutcome, setTpOutcome] = useState("10");

  const [djInputQubits, setDjInputQubits] = useState(3);
  const [djOracle, setDjOracle] = useState("balanced-parity");

  const [qftQubits, setQftQubits] = useState(3);
  const [qftInput, setQftInput] = useState(5);
  const [qftInverse, setQftInverse] = useState(false);

  const groverSim = useMemo(
    () => buildGroverSimulation(groverQubits, Math.min(markedIndex, 2 ** groverQubits - 1), groverIterations),
    [groverQubits, markedIndex, groverIterations]
  );

  const teleportSim = useMemo(
    () => buildTeleportationSimulation((tpThetaDeg * Math.PI) / 180, (tpPhiDeg * Math.PI) / 180, tpOutcome),
    [tpThetaDeg, tpPhiDeg, tpOutcome]
  );

  const djSim = useMemo(() => buildDeutschJozsaSimulation(djInputQubits, djOracle), [djInputQubits, djOracle]);

  const qftSim = useMemo(
    () => buildQftSimulation(qftQubits, Math.min(qftInput, 2 ** qftQubits - 1), qftInverse),
    [qftQubits, qftInput, qftInverse]
  );

  const activeData = useMemo(() => {
    if (algorithm === "grover") return { steps: groverSim.steps, qubits: groverSim.qubits, qiskitCode: groverSim.qiskitCode };
    if (algorithm === "teleportation") return { steps: teleportSim.steps, qubits: 3, qiskitCode: teleportSim.qiskitCode };
    if (algorithm === "deutsch-jozsa") return { steps: djSim.steps, qubits: djSim.totalQubits, qiskitCode: djSim.qiskitCode };
    return { steps: qftSim.steps, qubits: qftSim.qubits, qiskitCode: qftSim.qiskitCode };
  }, [algorithm, groverSim, teleportSim, djSim, qftSim]);

  const clampedStepIdx = Math.min(stepIdx, activeData.steps.length - 1);
  const currentStep = activeData.steps[clampedStepIdx];
  const finalStep = activeData.steps[activeData.steps.length - 1];

  useEffect(() => {
    if (!autoPlay) return;
    if (clampedStepIdx >= activeData.steps.length - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = setTimeout(() => {
      setStepIdx((s) => Math.min(activeData.steps.length - 1, s + 1));
    }, 900);
    return () => clearTimeout(timer);
  }, [autoPlay, clampedStepIdx, activeData.steps.length]);

  const switchAlgo = (next) => {
    unlockAudio();
    playQuantumChime(540);
    setAlgorithm(next);
    setStepIdx(0);
    setAutoPlay(false);
    setCounts(null);
  };

  const resetProgress = () => {
    setStepIdx(0);
    setAutoPlay(false);
    setCounts(null);
  };

  const pct = (v) => `${(v * 100).toFixed(2)}%`;

  const teleportStepInfo =
    algorithm === "teleportation"
      ? {
          inputBloch: teleportSim.inputBloch,
          bobReduced: teleportSim.steps[clampedStepIdx].bobReduced,
          stepId: currentStep.id,
        }
      : null;

  return (
    <div className="algo-lab-root">
      <div className="subtab-bar">
        {ALGORITHM_TABS.map((tab) => (
          <button
            key={tab.id}
            className={`subtab-btn ${algorithm === tab.id ? "active" : ""}`}
            onClick={() => switchAlgo(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="lab-layout">
        <div className="panel-card">
          <div className="panel-header-row">
            <div>
              <span className="eyebrow">PHASE 07 · QUANTUM ALGORITHM OBSERVATORY</span>
              <h2>
                {algorithm === "grover"
                  ? "Grover Amplitude Constellation"
                  : algorithm === "teleportation"
                    ? "Three-Qubit Teleportation Chamber"
                    : algorithm === "deutsch-jozsa"
                      ? "Deutsch–Jozsa Interference Stage"
                      : "Quantum Fourier Phase Spiral"}
              </h2>
            </div>
            <div className="bloch-coords-pill">
              <span>2^{activeData.qubits} amplitudes</span>
              <span>Step {clampedStepIdx + 1}/{activeData.steps.length}</span>
            </div>
          </div>

          <div className="canvas-wrapper" style={{ height: 390 }}>
            <Canvas camera={{ position: [0, 2.35, 5.7], fov: 44 }} dpr={[1, 2]}>
              <color attach="background" args={["#050814"]} />
              <ambientLight intensity={0.65} />
              <pointLight position={[2, 4, 4]} intensity={2} color="#38bdf8" />
              <pointLight position={[-3, 2, -2]} intensity={1.5} color="#a855f7" />
              <Stars radius={30} depth={22} count={800} factor={2} fade speed={0.35} />
              <Sparkles count={55} scale={[6.5, 3.8, 6.5]} size={1.6} speed={0.22} opacity={0.45} color="#7dd3fc" />

              {algorithm === "teleportation" && teleportStepInfo ? (
                <TeleportationStage {...teleportStepInfo} />
              ) : (
                <AmplitudeConstellation
                  algorithm={algorithm}
                  state={currentStep.state}
                  probabilities={currentStep.probabilities}
                  qubits={activeData.qubits}
                  markedIndex={algorithm === "grover" ? groverSim.markedIndex : 0}
                />
              )}

              <OrbitControls enablePan={false} minDistance={3.6} maxDistance={9.5} />
            </Canvas>
            <div className="canvas-hint">
              {algorithm === "grover"
                ? "Cyan = amplified · Pink below plane = negative oracle phase · Drag to orbit"
                : algorithm === "teleportation"
                  ? "Violet arc = Bell pair · Dashed green = classical bits · Drag to orbit"
                  : algorithm === "qft"
                    ? "Pillar height = |αₖ|² · Top needle = phase arg(αₖ) · Drag to orbit"
                    : "Cyan = |0…0⟩ query target · Violet = orthogonal states · Drag to orbit"}
            </div>
          </div>

          <div className="algo-timeline-row">
            {activeData.steps.map((st, idx) => (
              <button
                key={st.id}
                className={`algo-step-chip ${idx === clampedStepIdx ? "active" : ""}`}
                onClick={() => {
                  setAutoPlay(false);
                  setStepIdx(idx);
                  setCounts(null);
                }}
              >
                <small>{String(idx + 1).padStart(2, "0")} · {st.stage}</small>
                <strong>{st.label}</strong>
              </button>
            ))}
          </div>

          <div className="action-row">
            <button
              className="btn-secondary"
              disabled={clampedStepIdx === 0}
              onClick={() => {
                setAutoPlay(false);
                setStepIdx(0);
              }}
            >
              <ChevronLeft size={15} /> Start
            </button>
            <button
              className="btn-secondary"
              disabled={clampedStepIdx === 0}
              onClick={() => {
                setAutoPlay(false);
                setStepIdx((s) => Math.max(0, s - 1));
              }}
            >
              Prev
            </button>
            <button
              className="btn-secondary"
              disabled={clampedStepIdx >= activeData.steps.length - 1}
              onClick={() => {
                setAutoPlay(false);
                setStepIdx((s) => Math.min(activeData.steps.length - 1, s + 1));
              }}
            >
              Next <ChevronRight size={15} />
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                if (clampedStepIdx >= activeData.steps.length - 1) setStepIdx(0);
                setAutoPlay((p) => !p);
              }}
            >
              {autoPlay ? <Pause size={15} /> : <Play size={15} />}
              {autoPlay ? "Pause" : "Auto-Play"}
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                unlockAudio();
                playQuantumChime(660);
                setAutoPlay(false);
                setStepIdx(activeData.steps.length - 1);
                setCounts(null);
              }}
            >
              Run to Final
            </button>
          </div>

          <div className="insight-box" style={{ marginTop: 14 }}>
            <div className="insight-header">
              <SparklesIcon size={15} />
              <strong>{currentStep.label} — <code>{currentStep.gateSummary}</code></strong>
            </div>
            <p>{currentStep.detail}</p>
          </div>

          {algorithm === "grover" && (
            <div className="state-readout-grid" style={{ marginTop: 14 }}>
              <GroverPlaneSvg points={groverSim.planeTrajectory} activeStepId={currentStep.id} />
              <GroverCurveSvg
                curve={groverSim.theoreticalCurve}
                selectedIterations={groverIterations}
                optimalIterations={groverSim.optimalIterations}
              />
            </div>
          )}

          {algorithm === "teleportation" && teleportStepInfo && (
            <div className="state-readout-grid" style={{ marginTop: 14 }}>
              <div className="readout-box">
                <span className="readout-label">Input Message q₀</span>
                <div className="mono-math">
                  α = {formatAmplitudeCompact(teleportSim.inputState[0])} | β = {formatAmplitudeCompact(teleportSim.inputState[1])}
                </div>
                <span className="helper-text">
                  Bloch: ({teleportSim.inputBloch.x.toFixed(2)}, {teleportSim.inputBloch.y.toFixed(2)}, {teleportSim.inputBloch.z.toFixed(2)})
                </span>
              </div>
              <div className="readout-box">
                <span className="readout-label">Bob Reduced State q₂ (No-Signaling Monitor)</span>
                <div className="mono-math">
                  Purity Tr(ρ₂²) = {teleportStepInfo.bobReduced.purity.toFixed(3)} · P(0) = {pct(teleportStepInfo.bobReduced.p0)}
                </div>
                <span className="helper-text">
                  Bloch: ({teleportStepInfo.bobReduced.x.toFixed(2)}, {teleportStepInfo.bobReduced.y.toFixed(2)}, {teleportStepInfo.bobReduced.z.toFixed(2)})
                </span>
              </div>
            </div>
          )}

          {algorithm === "deutsch-jozsa" && (
            <div className="state-readout-grid" style={{ marginTop: 14 }}>
              <div className="readout-box">
                <span className="readout-label">Oracle Truth Table · {djSim.oracleLabel}</span>
                <div className="algo-truth-grid">
                  {djSim.truthTable.map((row) => (
                    <div key={row.input} className="algo-truth-cell">
                      <span>|{row.input}⟩</span>
                      <strong>{row.output}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div className="readout-box">
                <span className="readout-label">Final Query Marginal Probabilities</span>
                {djSim.inputMarginalProbabilities.map((prob, idx) => (
                  <div key={idx} style={{ marginBottom: 7 }}>
                    <div className="slider-label-row" style={{ marginBottom: 3, fontSize: 12 }}>
                      <code>|{idx.toString(2).padStart(djInputQubits, "0")}⟩</code>
                      <span className="mono-val">{pct(prob)}</span>
                    </div>
                    <div className="algo-prob-track">
                      <div style={{ width: `${prob * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {algorithm === "qft" && (
            <div className="readout-box" style={{ marginTop: 14 }}>
              <span className="readout-label">Final Complex Phasors · arg(αₖ) = 2π x k / N</span>
              <div className="algo-phase-grid">
                {qftSim.phases.map((entry) => {
                  const x2 = 24 + Math.cos(entry.phaseRad) * 16;
                  const y2 = 24 - Math.sin(entry.phaseRad) * 16;
                  return (
                    <div key={entry.basis} className="algo-phase-tile">
                      <code>|{entry.basis}⟩</code>
                      <svg width="48" height="48" viewBox="0 0 48 48">
                        <circle cx="24" cy="24" r="18" fill="none" stroke="rgba(148,163,184,0.25)" />
                        {entry.magnitude > 1e-6 && (
                          <>
                            <line x1="24" y1="24" x2={x2} y2={y2} stroke="#38bdf8" strokeWidth="2.2" />
                            <circle cx={x2} cy={y2} r="3" fill="#a855f7" />
                          </>
                        )}
                      </svg>
                      <small>{entry.magnitude > 1e-6 ? `${entry.phaseDeg.toFixed(0)}°` : "0 amp"}</small>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="panel-card">
          <div className="panel-header-row">
            <div>
              <span className="eyebrow">CONTROLS &amp; STATE INSPECTOR</span>
              <h2>Experiment Controls</h2>
            </div>
            <button className="btn-secondary" style={{ flex: "0 0 auto", padding: "7px 12px" }} onClick={resetProgress}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="control-section">
            {algorithm === "grover" && (
              <>
                <div className="slider-group">
                  <span className="section-label">Search Space Size (2^n)</span>
                  <div className="preset-grid">
                    {[2, 3, 4].map((n) => (
                      <button
                        key={n}
                        className={`chip-btn ${groverQubits === n ? "active" : ""}`}
                        onClick={() => {
                          setGroverQubits(n);
                          setMarkedIndex((m) => Math.min(m, 2 ** n - 1));
                          setGroverIterations(n === 2 ? 1 : n === 3 ? 2 : 3);
                          resetProgress();
                        }}
                      >
                        {n} qubits ({2 ** n})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="slider-group">
                  <div className="slider-label-row">
                    <span>Marked Target |m⟩</span>
                    <span className="mono-val">|{groverSim.markedBitstring}⟩</span>
                  </div>
                  <div className="preset-grid">
                    {Array.from({ length: groverSim.dimension }, (_, idx) => (
                      <button
                        key={idx}
                        className={`chip-btn ${groverSim.markedIndex === idx ? "active" : ""}`}
                        onClick={() => {
                          setMarkedIndex(idx);
                          setCounts(null);
                        }}
                      >
                        |{idx.toString(2).padStart(groverQubits, "0")}⟩
                      </button>
                    ))}
                  </div>
                </div>

                <div className="slider-group">
                  <div className="slider-label-row">
                    <span>Grover Iterations R</span>
                    <span className="mono-val">{groverIterations} (optimal R = {groverSim.optimalIterations})</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="6"
                    value={groverIterations}
                    onChange={(e) => {
                      setGroverIterations(Number(e.target.value));
                      setStepIdx(0);
                      setCounts(null);
                    }}
                  />
                  <span className="helper-text">
                    {groverIterations > groverSim.optimalIterations
                      ? `Over-rotation! Past R=${groverSim.optimalIterations}, P(|${groverSim.markedBitstring}⟩) drops to ${pct(finalStep.probabilities[groverSim.markedIndex])}.`
                      : `Final marked probability: ${pct(finalStep.probabilities[groverSim.markedIndex])}`}
                  </span>
                </div>
              </>
            )}

            {algorithm === "teleportation" && (
              <>
                <div className="slider-group">
                  <span className="section-label">Prepare Message State |ψ⟩ on q₀</span>
                  <div className="preset-grid">
                    {TELEPORT_PRESETS.map((pr) => (
                      <button
                        key={pr.label}
                        className={`chip-btn ${tpThetaDeg === pr.thetaDeg && tpPhiDeg === pr.phiDeg ? "active" : ""}`}
                        onClick={() => {
                          setTpThetaDeg(pr.thetaDeg);
                          setTpPhiDeg(pr.phiDeg);
                          setCounts(null);
                        }}
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="slider-group">
                  <div className="slider-label-row">
                    <span>Polar θ</span>
                    <span className="mono-val">{tpThetaDeg}°</span>
                  </div>
                  <input type="range" min="0" max="180" value={tpThetaDeg} onChange={(e) => { setTpThetaDeg(Number(e.target.value)); setCounts(null); }} />
                  <div className="slider-label-row" style={{ marginTop: 10 }}>
                    <span>Azimuthal φ</span>
                    <span className="mono-val">{tpPhiDeg}°</span>
                  </div>
                  <input type="range" min="-180" max="180" value={tpPhiDeg} onChange={(e) => { setTpPhiDeg(Number(e.target.value)); setCounts(null); }} />
                </div>

                <div className="slider-group">
                  <div className="slider-label-row">
                    <span>Alice Classical Bits m₀m₁</span>
                    <span className="mono-val">{tpOutcome}</span>
                  </div>
                  <div className="preset-grid">
                    {["00", "01", "10", "11"].map((branch) => (
                      <button
                        key={branch}
                        className={`chip-btn ${tpOutcome === branch ? "active" : ""}`}
                        onClick={() => {
                          setTpOutcome(branch);
                          setCounts(null);
                        }}
                      >
                        {branch}
                      </button>
                    ))}
                  </div>
                  <span className="helper-text">
                    Teleportation fidelity |⟨ψ|ψ_Bob⟩|² = {(teleportSim.fidelity * 100).toFixed(4)}%
                  </span>
                </div>
              </>
            )}

            {algorithm === "deutsch-jozsa" && (
              <>
                <div className="slider-group">
                  <span className="section-label">Query Qubits n (+ 1 ancilla)</span>
                  <div className="preset-grid">
                    {[2, 3].map((n) => (
                      <button
                        key={n}
                        className={`chip-btn ${djInputQubits === n ? "active" : ""}`}
                        onClick={() => {
                          setDjInputQubits(n);
                          resetProgress();
                        }}
                      >
                        n = {n} ({2 ** n} inputs)
                      </button>
                    ))}
                  </div>
                </div>

                <div className="slider-group">
                  <span className="section-label">Oracle Function U_f</span>
                  <div className="preset-grid">
                    {DEUTSCH_ORACLES.map((o) => (
                      <button
                        key={o.id}
                        className={`chip-btn ${djOracle === o.id ? "active" : ""}`}
                        onClick={() => {
                          setDjOracle(o.id);
                          setCounts(null);
                        }}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                  <span className="helper-text">
                    P(|{"0".repeat(djInputQubits)}⟩) = {pct(djSim.zeroInputProbability)} →{" "}
                    <strong>{djSim.oracleType.toUpperCase()}</strong> in 1 query.
                  </span>
                </div>
              </>
            )}

            {algorithm === "qft" && (
              <>
                <div className="slider-group">
                  <span className="section-label">Register Size</span>
                  <div className="preset-grid">
                    {[2, 3, 4].map((n) => (
                      <button
                        key={n}
                        className={`chip-btn ${qftQubits === n ? "active" : ""}`}
                        onClick={() => {
                          setQftQubits(n);
                          setQftInput((x) => Math.min(x, 2 ** n - 1));
                          resetProgress();
                        }}
                      >
                        {n} qubits ({2 ** n})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="slider-group">
                  <div className="slider-label-row">
                    <span>Input Basis Integer |x⟩</span>
                    <span className="mono-val">|{qftSim.inputBitstring}⟩ (x={qftSim.inputIndex})</span>
                  </div>
                  <div className="preset-grid">
                    {Array.from({ length: qftSim.dimension }, (_, idx) => (
                      <button
                        key={idx}
                        className={`chip-btn ${qftSim.inputIndex === idx ? "active" : ""}`}
                        onClick={() => {
                          setQftInput(idx);
                          setCounts(null);
                        }}
                      >
                        {idx}
                      </button>
                    ))}
                  </div>
                  <label className="slider-label-row" style={{ marginTop: 12, cursor: "pointer" }}>
                    <span>Append Inverse QFT† round-trip</span>
                    <input type="checkbox" checked={qftInverse} onChange={(e) => { setQftInverse(e.target.checked); resetProgress(); }} />
                  </label>
                  <span className="helper-text">
                    Fidelity vs analytical {qftInverse ? `|${qftSim.inputBitstring}⟩` : "DFT"}: {(qftSim.fidelityWithTarget * 100).toFixed(6)}%
                  </span>
                </div>
              </>
            )}

            <div className="readout-box">
              <span className="readout-label">State Vector Amplitudes (Step {clampedStepIdx + 1})</span>
              <div className="algo-amp-scroll">
                {currentStep.state.map((amp, idx) => {
                  const prob = currentStep.probabilities[idx];
                  if (prob < 1e-6 && currentStep.state.length > 8) return null;
                  return (
                    <div key={idx} className="algo-amp-row">
                      <code>|{idx.toString(2).padStart(activeData.qubits, "0")}⟩</code>
                      <span>{formatAmplitudeCompact(amp)}</span>
                      <b>{pct(prob)}</b>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="readout-box">
              <span className="readout-label">Born-Rule Measurement Simulator</span>
              <div className="action-row" style={{ marginTop: 8 }}>
                <select className="algo-select" value={shots} onChange={(e) => setShots(Number(e.target.value))}>
                  {[100, 512, 1024, 2048, 4096].map((n) => (
                    <option key={n} value={n}>{n} shots</option>
                  ))}
                </select>
                <button
                  className="btn-primary"
                  onClick={() => {
                    unlockAudio();
                    playQuantumChime(740);
                    setCounts(sampleStateMeasurements(currentStep.state, shots));
                  }}
                >
                  <Activity size={14} /> Sample Shots
                </button>
              </div>
              {counts && (
                <div className="algo-counts-grid">
                  {Object.entries(counts)
                    .sort((a, b) => a[0].localeCompare(b[0]))
                    .slice(0, 8)
                    .map(([basis, cnt]) => (
                      <div key={basis} className="algo-count-box">
                        <code>|{basis}⟩</code>
                        <strong>{cnt}</strong>
                        <small>{pct(cnt / shots)}</small>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="readout-box">
              <div className="slider-label-row">
                <span className="readout-label" style={{ marginBottom: 0 }}>Qiskit Export</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    className="chip-btn"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeData.qiskitCode);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                  >
                    <Copy size={12} /> {copied ? "Copied" : "Copy"}
                  </button>
                  <button className="chip-btn" onClick={() => setCodeOpen((v) => !v)}>
                    <Code2 size={12} /> {codeOpen ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              {codeOpen && <pre className="algo-code-pre">{activeData.qiskitCode}</pre>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
