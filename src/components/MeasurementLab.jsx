import { useMemo, useState } from "react";
import { Activity, BarChart3, RotateCcw, Zap } from "lucide-react";
import BlochSphere from "./BlochSphere";
import {
  GATES,
  anglesToState,
  applySingleGate,
  getBasisProbabilities,
  stateToBloch,
} from "../quantum/quantumMath";

const PREP_PRESETS = [
  { label: "|+⟩ (50/50 Z)", state: () => anglesToState(Math.PI / 2, 0) },
  { label: "θ=60° (75/25 Z)", state: () => anglesToState(Math.PI / 3, Math.PI / 4) },
  { label: "|+i⟩ (Y eigenstate)", state: () => anglesToState(Math.PI / 2, Math.PI / 2) },
  { label: "|0⟩ (North Pole)", state: () => anglesToState(0, 0) },
];

export default function MeasurementLab() {
  const [preparedState, setPreparedState] = useState(() =>
    anglesToState(Math.PI / 3, Math.PI / 4)
  );
  const [liveState, setLiveState] = useState(() =>
    anglesToState(Math.PI / 3, Math.PI / 4)
  );
  const [basis, setBasis] = useState("Z");
  const [collapsedOutcome, setCollapsedOutcome] = useState(null);
  const [counts, setCounts] = useState([0, 0]);

  const bloch = useMemo(() => stateToBloch(liveState), [liveState]);
  const basisInfo = useMemo(
    () => getBasisProbabilities(preparedState, basis),
    [preparedState, basis]
  );

  const totalShots = counts[0] + counts[1];
  const emp0 = totalShots > 0 ? (counts[0] / totalShots) * 100 : 0;
  const emp1 = totalShots > 0 ? (counts[1] / totalShots) * 100 : 0;

  const prepareNewState = (newState) => {
    setPreparedState(newState);
    setLiveState(newState);
    setCollapsedOutcome(null);
    setCounts([0, 0]);
  };

  const handleMeasureOnce = () => {
    const currentBasis = getBasisProbabilities(liveState, basis);
    const p0 = currentBasis.probs[0];
    const outcomeIndex = Math.random() < p0 ? 0 : 1;
    const collapsed = currentBasis.eigenstates[outcomeIndex];
    setLiveState(collapsed);
    setCollapsedOutcome(currentBasis.labels[outcomeIndex]);
    setCounts((prev) =>
      outcomeIndex === 0 ? [prev[0] + 1, prev[1]] : [prev[0], prev[1] + 1]
    );
  };

  const handleRunShots = (n) => {
    const p0 = basisInfo.probs[0];
    let c0 = 0;
    let c1 = 0;
    for (let i = 0; i < n; i++) {
      if (Math.random() < p0) c0++;
      else c1++;
    }
    setCounts((prev) => [prev[0] + c0, prev[1] + c1]);
    setLiveState(preparedState);
    setCollapsedOutcome(null);
  };

  const handleRestorePrepared = () => {
    setLiveState(preparedState);
    setCollapsedOutcome(null);
  };

  return (
    <div className="lab-layout">
      <div className="lab-visual-col">
        <div className="panel-card">
          <div className="panel-header-row">
            <div>
              <span className="eyebrow">MODULE 04 / BORN RULE & COLLAPSE</span>
              <h2>Quantum Measurement & Statistics</h2>
            </div>
            <div className="bloch-coords-pill">
              <span>Basis: {basis}-Axis</span>
              <span>Shots: {totalShots}</span>
            </div>
          </div>

          <BlochSphere
            blochVector={bloch}
            highlightBasis={basis}
            accentColor={collapsedOutcome ? "#f472b6" : "#00e5ff"}
            height={470}
          />

          <div className="state-readout-grid">
            <div className="readout-box">
              <span className="readout-label">Born Rule Prediction ({basis}-Basis)</span>
              <div className="mono-math">
                P({basisInfo.labels[0]}) = {(basisInfo.probs[0] * 100).toFixed(1)}% · P(
                {basisInfo.labels[1]}) = {(basisInfo.probs[1] * 100).toFixed(1)}%
              </div>
            </div>
            <div className="readout-box">
              <span className="readout-label">Collapse Status</span>
              <div className="mono-math">
                {collapsedOutcome
                  ? `Collapsed onto eigenstate ${collapsedOutcome}`
                  : "Superposition intact (ready to measure)"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lab-control-col">
        <div className="panel-card">
          <span className="section-label">1. Select Measurement Basis</span>
          <div className="subtab-bar">
            {["Z", "X", "Y"].map((b) => (
              <button
                key={b}
                className={`subtab-btn ${basis === b ? "active" : ""}`}
                onClick={() => {
                  setBasis(b);
                  setCounts([0, 0]);
                  setCollapsedOutcome(null);
                  setLiveState(preparedState);
                }}
              >
                {b}-Basis
              </button>
            ))}
          </div>

          <span className="section-label">2. Prepare Test State |ψ⟩</span>
          <div className="preset-grid">
            {PREP_PRESETS.map((p) => (
              <button
                key={p.label}
                className="chip-btn"
                onClick={() => prepareNewState(p.state())}
              >
                {p.label}
              </button>
            ))}
            <button
              className="chip-btn"
              onClick={() => prepareNewState(applySingleGate(GATES.H.matrix, preparedState))}
            >
              Apply H
            </button>
            <button
              className="chip-btn"
              onClick={() => prepareNewState(applySingleGate(GATES.T.matrix, preparedState))}
            >
              Apply T
            </button>
          </div>

          <div className="action-row" style={{ marginTop: 18 }}>
            <button className="btn-primary" onClick={handleMeasureOnce}>
              <Zap size={16} />
              Measure Once (Collapse)
            </button>
            <button className="btn-secondary" onClick={handleRestorePrepared}>
              <RotateCcw size={16} />
              Re-prepare |ψ⟩
            </button>
          </div>

          <span className="section-label" style={{ marginTop: 20, display: "block" }}>
            3. Run Repeated Shots (Born Rule Verification)
          </span>
          <div className="preset-grid">
            {[10, 100, 1000].map((n) => (
              <button key={n} className="chip-btn" onClick={() => handleRunShots(n)}>
                +{n} Shots
              </button>
            ))}
            <button
              className="chip-btn"
              onClick={() => {
                setCounts([0, 0]);
                setCollapsedOutcome(null);
                setLiveState(preparedState);
              }}
            >
              Clear Stats
            </button>
          </div>

          <div className="prob-panel">
            <h3>
              <BarChart3 size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Empirical Results vs Theory ({totalShots} shots)
            </h3>

            <div className="prob-row">
              <div className="prob-meta">
                <span>
                  {basisInfo.labels[0]} · Observed: {counts[0]} ({emp0.toFixed(1)}%)
                </span>
                <span className="mono-val">
                  Theory: {(basisInfo.probs[0] * 100).toFixed(1)}%
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill zero" style={{ width: `${emp0}%` }} />
              </div>
            </div>

            <div className="prob-row">
              <div className="prob-meta">
                <span>
                  {basisInfo.labels[1]} · Observed: {counts[1]} ({emp1.toFixed(1)}%)
                </span>
                <span className="mono-val">
                  Theory: {(basisInfo.probs[1] * 100).toFixed(1)}%
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill one" style={{ width: `${emp1}%` }} />
              </div>
            </div>
          </div>

          <div className="insight-box">
            <div className="insight-header">
              <Activity size={16} />
              <strong>Why does the arrow jump?</strong>
            </div>
            <p>
              Measurement projects |ψ⟩ onto one of the two eigenvectors of the chosen basis
              with probability P = |⟨eigenstate|ψ⟩|². Once collapsed, measuring again in the same
              basis gives the exact same result 100% of the time until you re-prepare |ψ⟩.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
