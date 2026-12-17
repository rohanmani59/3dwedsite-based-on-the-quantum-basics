import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sparkles, Stars, Line } from "@react-three/drei";
import { GitBranch, RotateCcw, Zap } from "lucide-react";
import { BlochSphereMesh } from "./BlochSphere";
import {
  GATES,
  TWO_QUBIT_PRESETS,
  analyzeTwoQubitState,
  applyCNOT_AB,
  applyCNOT_BA,
  applyCZ,
  applyGateToQubitA,
  applyGateToQubitB,
  applySWAP,
  formatComplex,
  measureSubsystem,
} from "../quantum/quantumMath";

function EntanglementBridge({ concurrence }) {
  const pulseRef = useRef();

  useFrame((state) => {
    if (pulseRef.current) {
      const t = state.clock.elapsedTime;
      const s = 1 + Math.sin(t * 4) * 0.12 * concurrence;
      pulseRef.current.scale.set(1, s, s);
    }
  });

  if (concurrence < 0.02) return null;

  return (
    <group>
      <Line
        points={[
          [-0.55, 0, 0],
          [0.55, 0, 0],
        ]}
        color="#c084fc"
        lineWidth={2 + concurrence * 3}
        transparent
        opacity={0.35 + concurrence * 0.65}
      />
      <mesh ref={pulseRef} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025 * concurrence, 0.025 * concurrence, 1.1, 16]} />
        <meshStandardMaterial
          color="#a855f7"
          emissive="#c084fc"
          emissiveIntensity={1.5 + concurrence * 2}
          transparent
          opacity={0.25 + concurrence * 0.45}
        />
      </mesh>
      <Sparkles
        count={Math.round(15 + concurrence * 45)}
        scale={[1.4, 0.6, 0.6]}
        size={2.5}
        speed={0.8 + concurrence}
        color="#e879f9"
      />
    </group>
  );
}

const BASIS_STATES = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];

export default function EntanglementLab() {
  const [state, setState] = useState(TWO_QUBIT_PRESETS.phiPlus.state);
  const [eventMsg, setEventMsg] = useState(
    "Bell state |Φ⁺⟩ = (|00⟩ + |11⟩)/√2 active. Notice both Bloch vectors shrink to the origin because each individual qubit is maximally mixed (50/50) while the joint pair is 100% entangled!"
  );

  const analysis = useMemo(() => analyzeTwoQubitState(state), [state]);
  const { probs, blochA, blochB, concurrence, entropy, purityA } = analysis;

  const applyPreset = (key) => {
    const preset = TWO_QUBIT_PRESETS[key];
    setState(preset.state);
    setEventMsg(`${preset.name}: ${preset.description}`);
  };

  const handleSingleA = (gateKey) => {
    setState((prev) => applyGateToQubitA(GATES[gateKey].matrix, prev));
    setEventMsg(`Applied ${gateKey} ⊗ I to Qubit A.`);
  };

  const handleSingleB = (gateKey) => {
    setState((prev) => applyGateToQubitB(GATES[gateKey].matrix, prev));
    setEventMsg(`Applied I ⊗ ${gateKey} to Qubit B.`);
  };

  const handleTwoQubitGate = (type) => {
    if (type === "CNOT_AB") {
      setState((prev) => applyCNOT_AB(prev));
      setEventMsg("Applied CNOT (Control: A → Target: B). Flips B when A is |1⟩.");
    } else if (type === "CNOT_BA") {
      setState((prev) => applyCNOT_BA(prev));
      setEventMsg("Applied CNOT (Control: B → Target: A). Flips A when B is |1⟩.");
    } else if (type === "CZ") {
      setState((prev) => applyCZ(prev));
      setEventMsg("Applied Controlled-Z (CZ). Adds a −1 phase to |11⟩.");
    } else if (type === "SWAP") {
      setState((prev) => applySWAP(prev));
      setEventMsg("Applied SWAP. Exchanged the quantum states of Qubit A and Qubit B.");
    }
  };

  const handleMeasure = (target) => {
    const { outcome, nextState } = measureSubsystem(state, target);
    setState(nextState);
    const other = target === "A" ? "B" : "A";
    if (concurrence > 0.5) {
      setEventMsg(
        `Measured Qubit ${target} → |${outcome}⟩! Entanglement collapsed instantaneously: Qubit ${other} snapped onto its correlated pure state on the Bloch surface.`
      );
    } else {
      setEventMsg(
        `Measured Qubit ${target} → |${outcome}⟩. Since entanglement was low/zero, Qubit ${other} stayed independent.`
      );
    }
  };

  return (
    <div className="lab-layout">
      <div className="lab-visual-col">
        <div className="panel-card">
          <div className="panel-header-row">
            <div>
              <span className="eyebrow">MODULE 03 / TWO-QUBIT ENTANGLEMENT</span>
              <h2>Coupled Bloch Spheres & Partial Trace</h2>
            </div>
            <div className="entanglement-meter">
              <span>Concurrence: </span>
              <strong className={concurrence > 0.5 ? "text-violet" : "text-cyan"}>
                {(concurrence * 100).toFixed(0)}%
              </strong>
            </div>
          </div>

          <div className="canvas-wrapper" style={{ height: 460 }}>
            <Canvas camera={{ position: [0, 1.5, 5.4], fov: 42 }} dpr={[1, 2]}>
              <color attach="background" args={["#050814"]} />
              <ambientLight intensity={0.75} />
              <pointLight position={[4, 5, 5]} intensity={1.8} color="#38bdf8" />
              <pointLight position={[-4, -3, 3]} intensity={1.3} color="#a855f7" />
              <Stars radius={45} depth={30} count={950} factor={2.4} fade speed={0.5} />

              <BlochSphereMesh
                blochVector={blochA}
                position={[-1.65, 0, 0]}
                scale={0.95}
                label="Qubit A (ρ_A)"
                accentColor="#38bdf8"
                showCardinalLabels={false}
              />

              <EntanglementBridge concurrence={concurrence} />

              <BlochSphereMesh
                blochVector={blochB}
                position={[1.65, 0, 0]}
                scale={0.95}
                label="Qubit B (ρ_B)"
                accentColor="#34d399"
                showCardinalLabels={false}
              />

              <OrbitControls enablePan={false} minDistance={3.2} maxDistance={8.5} />
            </Canvas>
            <div className="canvas-hint">
              Purple core = mixed reduced state (|r| → 0 during entanglement)
            </div>
          </div>

          <div className="state-readout-grid">
            <div className="readout-box">
              <span className="readout-label">Joint 2-Qubit State |Ψ⟩</span>
              <div className="mono-math">
                {BASIS_STATES.map((ket, i) => `${formatComplex(state[i], 2)}${ket}`).join(" + ")}
              </div>
            </div>
            <div className="readout-box">
              <span className="readout-label">Entanglement Entropy & Purity</span>
              <div className="mono-math">
                S(ρ<sub>A</sub>) = {entropy.toFixed(3)} ebits · Tr(ρ<sub>A</sub>²) = {purityA.toFixed(3)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lab-control-col">
        <div className="panel-card">
          <span className="section-label">Bell State & Product Presets</span>
          <div className="preset-grid">
            {Object.entries(TWO_QUBIT_PRESETS).map(([key, item]) => (
              <button
                key={key}
                className="chip-btn"
                onClick={() => applyPreset(key)}
                title={item.description}
              >
                {item.name.split(" ")[0]}
              </button>
            ))}
          </div>

          <div className="two-qubit-gates">
            <div className="gate-column">
              <span className="section-label">Qubit A Gates</span>
              <div className="mini-gate-row">
                {["H", "X", "Z"].map((g) => (
                  <button key={g} className="chip-btn" onClick={() => handleSingleA(g)}>
                    {g}<sub>A</sub>
                  </button>
                ))}
              </div>
            </div>
            <div className="gate-column">
              <span className="section-label">Qubit B Gates</span>
              <div className="mini-gate-row">
                {["H", "X", "Z"].map((g) => (
                  <button key={g} className="chip-btn" onClick={() => handleSingleB(g)}>
                    {g}<sub>B</sub>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="entangling-gates">
            <span className="section-label">Two-Qubit Entangling Gates</span>
            <div className="entangle-btn-grid">
              <button className="gate-btn gate-h" onClick={() => handleTwoQubitGate("CNOT_AB")}>
                <span className="gate-symbol">CNOT</span>
                <span className="gate-meta">A → B</span>
              </button>
              <button className="gate-btn gate-s" onClick={() => handleTwoQubitGate("CNOT_BA")}>
                <span className="gate-symbol">CNOT</span>
                <span className="gate-meta">B → A</span>
              </button>
              <button className="gate-btn gate-z" onClick={() => handleTwoQubitGate("CZ")}>
                <span className="gate-symbol">CZ</span>
                <span className="gate-meta">Controlled-Z</span>
              </button>
              <button className="gate-btn gate-x" onClick={() => handleTwoQubitGate("SWAP")}>
                <span className="gate-symbol">SWAP</span>
                <span className="gate-meta">A ↔ B</span>
              </button>
            </div>
          </div>

          <div className="prob-panel">
            <h3>Joint Outcome Probabilities</h3>
            {BASIS_STATES.map((ket, idx) => (
              <div key={ket} className="prob-row">
                <div className="prob-meta">
                  <span>P({ket})</span>
                  <span className="mono-val">{(probs[idx] * 100).toFixed(1)}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${idx === 0 || idx === 3 ? "zero" : "one"}`}
                    style={{ width: `${probs[idx] * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="insight-box">
            <div className="insight-header">
              <GitBranch size={16} />
              <strong>Entanglement State Inspector</strong>
            </div>
            <p>{eventMsg}</p>
          </div>

          <div className="action-row">
            <button className="btn-primary" onClick={() => handleMeasure("A")}>
              <Zap size={16} />
              Measure Qubit A
            </button>
            <button className="btn-primary" onClick={() => handleMeasure("B")}>
              <Zap size={16} />
              Measure Qubit B
            </button>
            <button className="btn-secondary" onClick={() => applyPreset("zero00")}>
              <RotateCcw size={16} />
              |00⟩
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
