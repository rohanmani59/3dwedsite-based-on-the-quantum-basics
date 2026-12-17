import { useEffect, useState, useMemo } from "react";
import { RotateCcw, Undo2, Sparkles } from "lucide-react";
import BlochSphere from "./BlochSphere";
import {
  GATES,
  anglesToState,
  applySingleGate,
  blochToAngles,
  c,
  cAbs2,
  canonicalGlobalPhase,
  formatComplex,
  rotationGate,
  stateToBloch,
} from "../quantum/quantumMath";

const PRESETS = [
  { label: "|0⟩", theta: 0, phi: 0, desc: "Ground state at the North Pole (P(0) = 100%)." },
  { label: "|1⟩", theta: Math.PI, phi: 0, desc: "Excited state at the South Pole (P(1) = 100%)." },
  { label: "|+⟩", theta: Math.PI / 2, phi: 0, desc: "Equal superposition along +X (H|0⟩)." },
  { label: "|−⟩", theta: Math.PI / 2, phi: Math.PI, desc: "Equal superposition with π phase along −X (H|1⟩)." },
  { label: "|+i⟩", theta: Math.PI / 2, phi: Math.PI / 2, desc: "Circular superposition along +Y (S|+⟩)." },
  { label: "|−i⟩", theta: Math.PI / 2, phi: (3 * Math.PI) / 2, desc: "Circular superposition along −Y." },
];

export default function SingleQubitLab({ initialTab = "qubits" }) {
  const [tab, setTab] = useState(initialTab === "gates" ? "gates" : "qubits");

  useEffect(() => {
    setTab(initialTab === "gates" ? "gates" : "qubits");
  }, [initialTab]);

  const [state, setState] = useState(() => anglesToState(Math.PI / 3, Math.PI / 4));
  const [history, setHistory] = useState([]);
  const [lastAction, setLastAction] = useState({
    title: "Initial Superposition State",
    detail: "θ = 60°, φ = 45° → P(|0⟩) = cos²(30°) = 75%, P(|1⟩) = sin²(30°) = 25%.",
  });
  const [rotAxis, setRotAxis] = useState("Y");
  const [rotDegrees, setRotDegrees] = useState(45);

  const bloch = useMemo(() => stateToBloch(state), [state]);
  const { theta, phi } = useMemo(() => blochToAngles(bloch), [bloch]);
  const [canonAlpha, canonBeta] = useMemo(() => canonicalGlobalPhase(state), [state]);

  const prob0 = cAbs2(state[0]);
  const prob1 = cAbs2(state[1]);

  const handleAngleChange = (newTheta, newPhi) => {
    setState(anglesToState(newTheta, newPhi));
    setHistory([]);
    setLastAction({
      title: "Manual Spherical Coordinates",
      detail: `Set θ = ${Math.round((newTheta * 180) / Math.PI)}°, φ = ${Math.round((newPhi * 180) / Math.PI)}°. Coordinates update (x, y, z) = (sinθ cosφ, sinθ sinφ, cosθ).`,
    });
  };

  const handlePreset = (preset) => {
    setState(anglesToState(preset.theta, preset.phi));
    setHistory([preset.label]);
    setLastAction({
      title: `Prepared ${preset.label}`,
      detail: preset.desc,
    });
  };

  const handleGate = (gateKey) => {
    const gate = GATES[gateKey];
    setHistory((prev) => [...prev, { label: gate.symbol, prevState: state }]);
    setState((prev) => applySingleGate(gate.matrix, prev));
    setLastAction({
      title: `Applied ${gate.name}`,
      detail: `${gate.summary} (Matrix multiplication: U|ψ⟩)`,
    });
  };

  const handleRotationGate = () => {
    const rad = (rotDegrees * Math.PI) / 180;
    const mat = rotationGate(rotAxis, rad);
    const label = `R${rotAxis.toLowerCase()}(${rotDegrees}°)`;
    setHistory((prev) => [...prev, { label, prevState: state }]);
    setState((prev) => applySingleGate(mat, prev));
    setLastAction({
      title: `Applied ${label}`,
      detail: `Rotated the Bloch vector by ${rotDegrees}° around the ${rotAxis}-axis using unitary exp(-i θ σ_${rotAxis}/2).`,
    });
  };

  const handleUndo = () => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (last.prevState) {
        setState(last.prevState);
        setLastAction({
          title: `Undid ${last.label}`,
          detail: "Restored the exact previous quantum state vector.",
        });
      }
      return prev.slice(0, -1);
    });
  };

  const handleReset = () => {
    setState([c(1, 0), c(0, 0)]);
    setHistory([]);
    setLastAction({
      title: "Reset to |0⟩",
      detail: "State initialized to the computational basis ground state |0⟩ (North Pole).",
    });
  };

  const thetaDeg = Math.round((theta * 180) / Math.PI);
  const phiDeg = Math.round((phi * 180) / Math.PI);

  return (
    <div className="lab-layout">
      <div className="lab-visual-col">
        <div className="panel-card">
          <div className="panel-header-row">
            <div>
              <span className="eyebrow">
                {tab === "qubits" ? "MODULE 01 / SINGLE QUBIT" : "MODULE 02 / QUANTUM GATES"}
              </span>
              <h2>Interactive 3D Bloch Sphere</h2>
            </div>
            <div className="bloch-coords-pill">
              <span>x: {bloch.x.toFixed(2)}</span>
              <span>y: {bloch.y.toFixed(2)}</span>
              <span>z: {bloch.z.toFixed(2)}</span>
            </div>
          </div>

          <BlochSphere blochVector={bloch} height={470} />

          <div className="state-readout-grid">
            <div className="readout-box">
              <span className="readout-label">Quantum State (Complex Amplitudes)</span>
              <div className="mono-math">
                |ψ⟩ = {formatComplex(canonAlpha)}|0⟩ + {formatComplex(canonBeta)}|1⟩
              </div>
            </div>
            <div className="readout-box">
              <span className="readout-label">Bloch Parameterization</span>
              <div className="mono-math">
                |ψ⟩ = cos({(thetaDeg / 2).toFixed(1)}°)|0⟩ + e<sup>i·{phiDeg}°</sup> sin({(thetaDeg / 2).toFixed(1)}°)|1⟩
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lab-control-col">
        <div className="panel-card">
          <div className="subtab-bar">
            <button
              className={`subtab-btn ${tab === "qubits" ? "active" : ""}`}
              onClick={() => setTab("qubits")}
            >
              01 · State Angles (θ, φ)
            </button>
            <button
              className={`subtab-btn ${tab === "gates" ? "active" : ""}`}
              onClick={() => setTab("gates")}
            >
              02 · Quantum Gates
            </button>
          </div>

          {tab === "qubits" ? (
            <div className="control-section">
              <div className="slider-group">
                <div className="slider-label-row">
                  <label htmlFor="theta-slider">Polar angle (θ)</label>
                  <span className="mono-val">{thetaDeg}° ({theta.toFixed(2)} rad)</span>
                </div>
                <input
                  id="theta-slider"
                  type="range"
                  min="0"
                  max="180"
                  step="1"
                  value={thetaDeg}
                  onChange={(e) => handleAngleChange((Number(e.target.value) * Math.PI) / 180, phi)}
                />
                <small className="helper-text">
                  Controls superposition amplitude ratio between |0⟩ (0°) and |1⟩ (180°).
                </small>
              </div>

              <div className="slider-group">
                <div className="slider-label-row">
                  <label htmlFor="phi-slider">Azimuthal phase (φ)</label>
                  <span className="mono-val">{phiDeg}° ({phi.toFixed(2)} rad)</span>
                </div>
                <input
                  id="phi-slider"
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  value={phiDeg}
                  onChange={(e) => handleAngleChange(theta, (Number(e.target.value) * Math.PI) / 180)}
                />
                <small className="helper-text">
                  Controls relative quantum phase e<sup>iφ</sup> — rotates around the Z-axis without changing Z-basis probabilities.
                </small>
              </div>

              <div className="preset-section">
                <span className="section-label">Cardinal Basis States</span>
                <div className="preset-grid">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      className="chip-btn"
                      onClick={() => handlePreset(p)}
                      title={p.desc}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="control-section">
              <span className="section-label">Standard Single-Qubit Unitary Gates</span>
              <div className="gate-grid">
                {["H", "X", "Y", "Z", "S", "T"].map((key) => (
                  <button
                    key={key}
                    className={`gate-btn gate-${key.toLowerCase()}`}
                    onClick={() => handleGate(key)}
                    title={GATES[key].summary}
                  >
                    <span className="gate-symbol">{GATES[key].symbol}</span>
                    <span className="gate-meta">{GATES[key].axis} ({GATES[key].angle})</span>
                  </button>
                ))}
              </div>

              <div className="rotation-box">
                <div className="rotation-header">
                  <span className="section-label">Continuous Rotation Gate</span>
                  <div className="axis-pills">
                    {["X", "Y", "Z"].map((ax) => (
                      <button
                        key={ax}
                        className={`mini-pill ${rotAxis === ax ? "active" : ""}`}
                        onClick={() => setRotAxis(ax)}
                      >
                        R<sub>{ax.toLowerCase()}</sub>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rotation-controls">
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step="15"
                    value={rotDegrees}
                    onChange={(e) => setRotDegrees(Number(e.target.value))}
                  />
                  <button className="btn-accent-sm" onClick={handleRotationGate}>
                    Apply R<sub>{rotAxis.toLowerCase()}</sub>({rotDegrees}°)
                  </button>
                </div>
              </div>

              <div className="circuit-strip">
                <span className="section-label">Applied Sequence</span>
                <div className="circuit-tokens">
                  <span className="circuit-init">|ψ₀⟩</span>
                  {history.length === 0 ? (
                    <span className="circuit-empty">Click any gate above to transform |ψ⟩</span>
                  ) : (
                    history.slice(-8).map((item, idx) => (
                      <span key={idx} className="circuit-token">
                        {typeof item === "string" ? item : item.label}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="prob-panel">
            <h3>Measurement Probabilities (Z-Basis)</h3>
            <div className="prob-row">
              <div className="prob-meta">
                <span>P(|0⟩) = |α|²</span>
                <span className="mono-val">{(prob0 * 100).toFixed(1)}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill zero" style={{ width: `${prob0 * 100}%` }} />
              </div>
            </div>
            <div className="prob-row">
              <div className="prob-meta">
                <span>P(|1⟩) = |β|²</span>
                <span className="mono-val">{(prob1 * 100).toFixed(1)}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill one" style={{ width: `${prob1 * 100}%` }} />
              </div>
            </div>
          </div>

          <div className="insight-box">
            <div className="insight-header">
              <Sparkles size={16} />
              <strong>{lastAction.title}</strong>
            </div>
            <p>{lastAction.detail}</p>
          </div>

          <div className="action-row">
            <button
              className="btn-secondary"
              onClick={handleUndo}
              disabled={history.length === 0 || typeof history[history.length - 1] === "string"}
            >
              <Undo2 size={16} />
              Undo Gate
            </button>
            <button className="btn-primary" onClick={handleReset}>
              <RotateCcw size={16} />
              Reset to |0⟩
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
