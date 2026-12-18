// Multi-qubit pure-state simulator & Phase 7 Quantum Algorithms Engine
// Basis convention: |q0...qN-1>, where q0 is the most significant bit (MSB).

import { c, cAdd, cConj, cMul, cScale, cAbs2, formatComplex } from "./quantumMath.js";

const SQRT1_2 = Math.SQRT1_2;

export function zeroStateN(qubits) {
  const dim = 2 ** qubits;
  const out = Array.from({ length: dim }, () => c(0, 0));
  out[0] = c(1, 0);
  return out;
}

export function normalizeStateN(state) {
  const norm = Math.sqrt(state.reduce((acc, amp) => acc + cAbs2(amp), 0));
  if (norm < 1e-12) return state;
  return state.map((amp) => cScale(amp, 1 / norm));
}

export function probabilitiesN(state) {
  const probs = state.map(cAbs2);
  const total = probs.reduce((a, b) => a + b, 0);
  if (total < 1e-14) return probs;
  return probs.map((p) => p / total);
}

export function innerProductN(bra, ket) {
  let acc = c(0, 0);
  for (let i = 0; i < bra.length; i += 1) {
    acc = cAdd(acc, cMul(cConj(bra[i]), ket[i]));
  }
  return acc;
}

export function stateFidelityN(a, b) {
  return cAbs2(innerProductN(a, b));
}

const SINGLE_MATRICES = {
  I: [
    [c(1, 0), c(0, 0)],
    [c(0, 0), c(1, 0)],
  ],
  X: [
    [c(0, 0), c(1, 0)],
    [c(1, 0), c(0, 0)],
  ],
  Y: [
    [c(0, 0), c(0, -1)],
    [c(0, 1), c(0, 0)],
  ],
  Z: [
    [c(1, 0), c(0, 0)],
    [c(0, 0), c(-1, 0)],
  ],
  H: [
    [c(SQRT1_2, 0), c(SQRT1_2, 0)],
    [c(SQRT1_2, 0), c(-SQRT1_2, 0)],
  ],
  S: [
    [c(1, 0), c(0, 0)],
    [c(0, 0), c(0, 1)],
  ],
  T: [
    [c(1, 0), c(0, 0)],
    [c(0, 0), c(SQRT1_2, SQRT1_2)],
  ],
};

export function applySingleN(state, qubits, gate, target) {
  const m = SINGLE_MATRICES[gate];
  const bit = 1 << (qubits - 1 - target);
  const out = [...state];
  for (let i = 0; i < state.length; i += 1) {
    if ((i & bit) !== 0) continue;
    const j = i | bit;
    const a = state[i];
    const b = state[j];
    out[i] = cAdd(cMul(m[0][0], a), cMul(m[0][1], b));
    out[j] = cAdd(cMul(m[1][0], a), cMul(m[1][1], b));
  }
  return out;
}

export function applyCNOTN(state, qubits, control, target) {
  const cMask = 1 << (qubits - 1 - control);
  const tMask = 1 << (qubits - 1 - target);
  const out = [...state];
  for (let i = 0; i < state.length; i += 1) {
    if ((i & cMask) !== 0 && (i & tMask) === 0) {
      const j = i | tMask;
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
  }
  return out;
}

export function applySwapN(state, qubits, qA, qB) {
  const aMask = 1 << (qubits - 1 - qA);
  const bMask = 1 << (qubits - 1 - qB);
  const out = [...state];
  for (let i = 0; i < state.length; i += 1) {
    if ((i & aMask) === 0 && (i & bMask) !== 0) {
      const j = i ^ aMask ^ bMask;
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
  }
  return out;
}

export function applyControlledPhaseN(state, qubits, control, target, angle) {
  const cMask = 1 << (qubits - 1 - control);
  const tMask = 1 << (qubits - 1 - target);
  const phase = c(Math.cos(angle), Math.sin(angle));
  return state.map((amp, i) => ((i & cMask) !== 0 && (i & tMask) !== 0 ? cMul(amp, phase) : amp));
}

export function reducedQubitInfoN(state, qubits, q) {
  const bit = 1 << (qubits - 1 - q);
  let p0 = 0;
  let p1 = 0;
  let rho10 = c(0, 0);
  for (let i = 0; i < state.length; i += 1) {
    if ((i & bit) !== 0) continue;
    const j = i | bit;
    p0 += cAbs2(state[i]);
    p1 += cAbs2(state[j]);
    rho10 = cAdd(rho10, cMul(cConj(state[i]), state[j]));
  }
  const x = 2 * rho10.re;
  const y = 2 * rho10.im;
  const z = p0 - p1;
  const purity = 0.5 * (1 + x * x + y * y + z * z);
  return { x, y, z, purity, p0, p1 };
}

export function sampleStateMeasurements(state, shots, random = Math.random) {
  const probs = probabilitiesN(state);
  const qubits = Math.log2(probs.length);
  const counts = {};
  for (let k = 0; k < shots; k += 1) {
    const r = Math.min(1 - Number.EPSILON, Math.max(0, random()));
    let acc = 0;
    let picked = probs.length - 1;
    for (let i = 0; i < probs.length; i += 1) {
      acc += probs[i];
      if (r < acc) {
        picked = i;
        break;
      }
    }
    const key = picked.toString(2).padStart(qubits, "0");
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function formatAmplitudeCompact(v) {
  return formatComplex(v);
}

/* -------------------------------------------------------------------------- */
/* 1. GROVER'S SEARCH                                                         */
/* -------------------------------------------------------------------------- */

export function groverOptimalIterations(dimension) {
  return Math.max(1, Math.floor((Math.PI / 4) * Math.sqrt(dimension)));
}

export function groverTheoreticalProbability(dimension, iteration) {
  const theta = Math.asin(1 / Math.sqrt(dimension));
  const val = Math.sin((2 * iteration + 1) * theta);
  return val * val;
}

function applyAllHadamards(state, qubits) {
  let next = state;
  for (let q = 0; q < qubits; q += 1) {
    next = applySingleN(next, qubits, "H", q);
  }
  return next;
}

function applyGroverDiffusion(state, qubits) {
  let next = applyAllHadamards(state, qubits);
  next = next.map((amp, idx) => (idx === 0 ? amp : cScale(amp, -1)));
  return applyAllHadamards(next, qubits);
}

function computeGroverPlanePoint(stepId, label, state, markedIndex) {
  const markedAmp = state[markedIndex].re;
  let perpSum = 0;
  let perpSignAcc = 0;
  for (let i = 0; i < state.length; i += 1) {
    if (i === markedIndex) continue;
    perpSum += cAbs2(state[i]);
    perpSignAcc += state[i].re;
  }
  const perpSign = perpSignAcc < -1e-12 ? -1 : 1;
  const perpAmplitude = perpSign * Math.sqrt(perpSum);
  const angleDeg = (Math.atan2(markedAmp, perpAmplitude) * 180) / Math.PI;
  return {
    stepId,
    label,
    perpAmplitude,
    markedAmplitude: markedAmp,
    angleDeg,
    markedProbability: cAbs2(state[markedIndex]),
  };
}

function buildGroverQiskitCode(qubits, markedBitstring, iterations) {
  const zeroBits = markedBitstring
    .split("")
    .map((bit, idx) => (bit === "0" ? idx : -1))
    .filter((idx) => idx >= 0);

  const lines = [
    "from qiskit import QuantumCircuit",
    "from qiskit_aer import AerSimulator",
    "",
    `n = ${qubits}`,
    `marked = "${markedBitstring}"  # |q0...q${qubits - 1}>`,
    `iterations = ${iterations}`,
    "qc = QuantumCircuit(n, n)",
    "",
    "# 1. Prepare uniform superposition |s>",
    "qc.h(range(n))",
  ];

  const mczBlock =
    qubits === 1
      ? ["qc.z(0)"]
      : qubits === 2
        ? ["qc.cz(0, 1)"]
        : ["qc.h(n - 1)", "qc.mcx(list(range(n - 1)), n - 1)", "qc.h(n - 1)"];

  for (let r = 1; r <= iterations; r += 1) {
    lines.push("", `# Iteration ${r}: Oracle U_f for |${markedBitstring}>`);
    if (zeroBits.length) lines.push(`qc.x([${zeroBits.join(", ")}])`);
    lines.push(...mczBlock);
    if (zeroBits.length) lines.push(`qc.x([${zeroBits.join(", ")}])`);
    lines.push(`# Iteration ${r}: Diffusion U_s = 2|s><s| - I`);
    lines.push("qc.h(range(n))", "qc.x(range(n))", ...mczBlock, "qc.x(range(n))", "qc.h(range(n))");
  }

  lines.push(
    "",
    "qc.measure([n - 1 - i for i in range(n)], range(n))",
    "counts = AerSimulator().run(qc, shots=2048).result().get_counts()",
    "print(counts)"
  );
  return lines.join("\n");
}

export function buildGroverSimulation(qubits, markedIndex, iterations) {
  const dimension = 2 ** qubits;
  const markedBitstring = markedIndex.toString(2).padStart(qubits, "0");
  const optimalIterations = groverOptimalIterations(dimension);
  const groverAngleRad = Math.asin(1 / Math.sqrt(dimension));
  const steps = [];
  let current = zeroStateN(qubits);

  const pushStep = (id, label, stage, detail, gateSummary) => {
    steps.push({
      id,
      label,
      stage,
      detail,
      gateSummary,
      state: current,
      probabilities: probabilitiesN(current),
    });
  };

  pushStep(
    "init",
    "Initial register |0…0⟩",
    "Initialize",
    `All amplitude starts concentrated on |${"0".repeat(qubits)}⟩.`,
    `Reset ${qubits} qubits`
  );

  current = applyAllHadamards(current, qubits);
  pushStep(
    "superposition",
    "Uniform superposition |s⟩",
    "Prepare",
    `H⊗${qubits} spreads amplitude equally: each state starts at 1/√${dimension} = ${(1 / Math.sqrt(dimension)).toFixed(3)}.`,
    `H on q0…q${qubits - 1}`
  );

  for (let r = 1; r <= iterations; r += 1) {
    current = current.map((amp, idx) => (idx === markedIndex ? cScale(amp, -1) : amp));
    pushStep(
      `oracle-${r}`,
      `Oracle U_f · Iter ${r}`,
      `Iteration ${r}`,
      `Phase oracle flips only |${markedBitstring}⟩ to negative amplitude, preserving probabilities until diffusion interferes.`,
      `Phase flip on |${markedBitstring}⟩`
    );

    current = applyGroverDiffusion(current, qubits);
    pushStep(
      `diffusion-${r}`,
      `Diffusion U_s · Iter ${r}`,
      `Iteration ${r}`,
      `Inversion about the mean reflects amplitudes across the average, amplifying |${markedBitstring}⟩ to P = ${(cAbs2(current[markedIndex]) * 100).toFixed(2)}%.`,
      `H⊗${qubits} · (2|0⟩⟨0|−I) · H⊗${qubits}`
    );
  }

  const planeTrajectory = steps
    .filter((s) => s.id !== "init")
    .map((s) => computeGroverPlanePoint(s.id, s.label, s.state, markedIndex));

  const maxCurve = Math.max(6, optimalIterations + 3, iterations);
  const theoreticalCurve = Array.from({ length: maxCurve + 1 }, (_, k) => ({
    iteration: k,
    probability: groverTheoreticalProbability(dimension, k),
  }));

  return {
    qubits,
    dimension,
    markedIndex,
    markedBitstring,
    iterations,
    optimalIterations,
    groverAngleRad,
    steps,
    planeTrajectory,
    theoreticalCurve,
    qiskitCode: buildGroverQiskitCode(qubits, markedBitstring, iterations),
  };
}

/* -------------------------------------------------------------------------- */
/* 2. QUANTUM TELEPORTATION                                                   */
/* -------------------------------------------------------------------------- */

export function buildTeleportationSimulation(thetaRad, phiRad, measurementOutcome) {
  const alpha = c(Math.cos(thetaRad / 2), 0);
  const beta = c(Math.sin(thetaRad / 2) * Math.cos(phiRad), Math.sin(thetaRad / 2) * Math.sin(phiRad));
  const inputState = [alpha, beta];
  const inputBloch = {
    x: Math.sin(thetaRad) * Math.cos(phiRad),
    y: Math.sin(thetaRad) * Math.sin(phiRad),
    z: Math.cos(thetaRad),
  };

  let current = zeroStateN(3).map((_, idx) => {
    if (idx === 0) return alpha;
    if (idx === 4) return beta;
    return c(0, 0);
  });

  const steps = [];
  const pushStep = (id, label, stage, detail, gateSummary) => {
    steps.push({
      id,
      label,
      stage,
      detail,
      gateSummary,
      state: current,
      probabilities: probabilitiesN(current),
      bobReduced: reducedQubitInfoN(current, 3, 2),
    });
  };

  pushStep(
    "init",
    "Prepare |ψ⟩ on q₀",
    "Input",
    "Alice holds message qubit q₀ in |ψ⟩ = α|0⟩ + β|1⟩; Bell ancillas q₁, q₂ start in |00⟩.",
    "|ψ⟩ ⊗ |00⟩"
  );

  current = applySingleN(current, 3, "H", 1);
  pushStep(
    "bell-h",
    "Hadamard on q₁",
    "Bell Pair",
    "Prepares q₁ in |+⟩ to create the shared entangled Bell pair.",
    "H(q₁)"
  );

  current = applyCNOTN(current, 3, 1, 2);
  pushStep(
    "bell-cx",
    "Entangle q₁ → q₂",
    "Bell Pair",
    "q₁ and q₂ form |Φ⁺⟩. Bob’s reduced state ρ₂ becomes maximally mixed (½ I) — proving no faster-than-light signaling.",
    "CNOT(q₁, q₂)"
  );

  current = applyCNOTN(current, 3, 0, 1);
  pushStep(
    "alice-cx",
    "Alice CNOT q₀ → q₁",
    "Bell Measure",
    "Couples Alice’s message qubit q₀ with her entangled partner q₁.",
    "CNOT(q₀, q₁)"
  );

  current = applySingleN(current, 3, "H", 0);
  pushStep(
    "alice-h",
    "Alice H on q₀",
    "Bell Measure",
    "Rotates (q₀, q₁) into the Bell basis; each classical pair 00, 01, 10, 11 occurs with 25% probability.",
    "H(q₀)"
  );

  const targetPrefix = parseInt(measurementOutcome, 2);
  current = normalizeStateN(current.map((amp, idx) => ((idx >> 1) === targetPrefix ? amp : c(0, 0))));
  pushStep(
    "measure",
    `Measure q₀q₁ → ${measurementOutcome}`,
    "Classical Bits",
    `Alice’s projective measurement collapses (q₀, q₁) to |${measurementOutcome}⟩ and projects Bob’s q₂ into a Pauli-rotated copy of |ψ⟩.`,
    `Measure(q₀,q₁) = ${measurementOutcome}`
  );

  const m0 = measurementOutcome[0] === "1";
  const m1 = measurementOutcome[1] === "1";

  if (m1) current = applySingleN(current, 3, "X", 2);
  pushStep(
    "corr-x",
    m1 ? "Bob applies X(q₂)" : "X correction skipped (m₁=0)",
    "Correction",
    m1 ? "Classical bit m₁ = 1 triggers Pauli-X bit flip on Bob’s qubit q₂." : "Classical bit m₁ = 0 requires no X correction.",
    m1 ? "if m₁==1: X(q₂)" : "Identity (m₁=0)"
  );

  if (m0) current = applySingleN(current, 3, "Z", 2);
  pushStep(
    "corr-z",
    m0 ? "Bob applies Z(q₂)" : "Z correction skipped (m₀=0)",
    "Recovered",
    m0 ? "Classical bit m₀ = 1 triggers Pauli-Z phase flip on q₂, recovering |ψ⟩ exactly." : "Classical bit m₀ = 0 requires no Z correction; |ψ⟩ is recovered on q₂.",
    m0 ? "if m₀==1: Z(q₂)" : "Identity (m₀=0)"
  );

  const baseIdx = targetPrefix << 1;
  const bobFinalState = normalizeStateN([current[baseIdx], current[baseIdx | 1]]);
  const fidelity = stateFidelityN(inputState, bobFinalState);

  const qiskitCode = [
    "from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister",
    "",
    'q = QuantumRegister(3, "q")',
    'c = ClassicalRegister(2, "m")',
    "qc = QuantumCircuit(q, c)",
    `qc.ry(${thetaRad.toFixed(6)}, q[0])`,
    `qc.rz(${phiRad.toFixed(6)}, q[0])`,
    "qc.h(q[1])",
    "qc.cx(q[1], q[2])",
    "qc.cx(q[0], q[1])",
    "qc.h(q[0])",
    "qc.measure(q[0], c[0])",
    "qc.measure(q[1], c[1])",
    "with qc.if_test((c[1], 1)): qc.x(q[2])",
    "with qc.if_test((c[0], 1)): qc.z(q[2])",
  ].join("\n");

  return {
    thetaRad,
    phiRad,
    inputState,
    inputBloch,
    measurementOutcome,
    bobFinalState,
    fidelity,
    steps,
    qiskitCode,
  };
}

/* -------------------------------------------------------------------------- */
/* 3. DEUTSCH-JOZSA ALGORITHM                                                 */
/* -------------------------------------------------------------------------- */

export function evaluateDeutschOracle(oracleId, xIndex, inputQubits) {
  const bits = Array.from({ length: inputQubits }, (_, q) => (xIndex >> (inputQubits - 1 - q)) & 1);
  switch (oracleId) {
    case "const-0":
      return 0;
    case "const-1":
      return 1;
    case "balanced-q0":
      return bits[0];
    case "balanced-xor01":
      return (bits[0] ^ bits[1]) & 1;
    case "balanced-parity":
      return bits.reduce((acc, b) => acc ^ b, 0) & 1;
    default:
      return 0;
  }
}

export function buildDeutschJozsaSimulation(inputQubits, oracleId) {
  const totalQubits = inputQubits + 1;
  const ancilla = inputQubits;
  const oracleType = oracleId.startsWith("const") ? "constant" : "balanced";
  const oracleLabels = {
    "const-0": "f(x) = 0 (Constant zero)",
    "const-1": "f(x) = 1 (Constant one)",
    "balanced-q0": "f(x) = x₀ (Balanced projection)",
    "balanced-xor01": "f(x) = x₀ ⊕ x₁ (Balanced pairwise XOR)",
    "balanced-parity": `f(x) = ${Array.from({ length: inputQubits }, (_, i) => `x${i}`).join(" ⊕ ")} (Balanced parity)`,
  };

  let current = zeroStateN(totalQubits);
  const steps = [];
  const pushStep = (id, label, stage, detail, gateSummary) => {
    steps.push({
      id,
      label,
      stage,
      detail,
      gateSummary,
      state: current,
      probabilities: probabilitiesN(current),
    });
  };

  pushStep(
    "init",
    "Initialize |0…0⟩|0⟩",
    "Initialize",
    `${inputQubits} query qubits + 1 phase-kickback ancilla q${ancilla} start in |0⟩.`,
    `Reset ${totalQubits} qubits`
  );

  current = applySingleN(current, totalQubits, "X", ancilla);
  pushStep(
    "ancilla-x",
    `Flip ancilla q${ancilla} → |1⟩`,
    "Prepare Ancilla",
    "Prepares ancilla in |1⟩ so Hadamard creates the |−⟩ phase-kickback state.",
    `X(q${ancilla})`
  );

  current = applyAllHadamards(current, totalQubits);
  pushStep(
    "hadamard-in",
    "Superpose query + ancilla",
    "Hadamard Layer",
    `Creates |+⟩⊗${inputQubits} |−⟩ — one oracle query evaluates all ${2 ** inputQubits} inputs simultaneously.`,
    `H on q0…q${ancilla}`
  );

  let oracleGateLabel = "I (no-op)";
  if (oracleId === "const-1") {
    current = applySingleN(current, totalQubits, "X", ancilla);
    oracleGateLabel = `X(q${ancilla})`;
  } else if (oracleId === "balanced-q0") {
    current = applyCNOTN(current, totalQubits, 0, ancilla);
    oracleGateLabel = `CNOT(q0 → q${ancilla})`;
  } else if (oracleId === "balanced-xor01") {
    current = applyCNOTN(current, totalQubits, 0, ancilla);
    current = applyCNOTN(current, totalQubits, 1, ancilla);
    oracleGateLabel = `CNOT(q0,q1 → q${ancilla})`;
  } else if (oracleId === "balanced-parity") {
    for (let q = 0; q < inputQubits; q += 1) {
      current = applyCNOTN(current, totalQubits, q, ancilla);
    }
    oracleGateLabel = `CNOT(q0…q${inputQubits - 1} → q${ancilla})`;
  }

  pushStep(
    "oracle",
    `Oracle U_f (${oracleType})`,
    "Phase Kickback",
    "The |−⟩ ancilla converts bit output f(x) into a (−1)^{f(x)} phase on each basis state |x⟩.",
    oracleGateLabel
  );

  for (let q = 0; q < inputQubits; q += 1) {
    current = applySingleN(current, totalQubits, "H", q);
  }
  pushStep(
    "hadamard-out",
    "Interference H⊗n on query",
    "Interference",
    oracleType === "constant"
      ? "Constructive interference places 100% probability on |0…0⟩."
      : "Destructive interference cancels |0…0⟩ completely (P(|0…0⟩) = 0%).",
    `H on q0…q${inputQubits - 1}`
  );

  const fullProbs = probabilitiesN(current);
  const inputDim = 2 ** inputQubits;
  const inputMarginalProbabilities = Array.from({ length: inputDim }, (_, x) => fullProbs[2 * x] + fullProbs[2 * x + 1]);
  const zeroInputProbability = inputMarginalProbabilities[0];
  const truthTable = Array.from({ length: inputDim }, (_, x) => ({
    input: x.toString(2).padStart(inputQubits, "0"),
    output: evaluateDeutschOracle(oracleId, x, inputQubits),
  }));

  const oracleQiskit = {
    "const-0": ["# f(x) = 0: identity"],
    "const-1": [`qc.x(${ancilla})`],
    "balanced-q0": [`qc.cx(0, ${ancilla})`],
    "balanced-xor01": [`qc.cx(0, ${ancilla})`, `qc.cx(1, ${ancilla})`],
    "balanced-parity": Array.from({ length: inputQubits }, (_, q) => `qc.cx(${q}, ${ancilla})`),
  };

  const qiskitCode = [
    "from qiskit import QuantumCircuit",
    "from qiskit_aer import AerSimulator",
    "",
    `n = ${inputQubits}`,
    "qc = QuantumCircuit(n + 1, n)",
    "qc.x(n)",
    "qc.h(range(n + 1))",
    ...(oracleQiskit[oracleId] || []),
    "qc.h(range(n))",
    "qc.measure([n - 1 - i for i in range(n)], range(n))",
    "print(AerSimulator().run(qc, shots=1024).result().get_counts())",
  ].join("\n");

  return {
    inputQubits,
    totalQubits,
    oracleId,
    oracleType,
    oracleLabel: oracleLabels[oracleId],
    zeroInputProbability,
    inputMarginalProbabilities,
    truthTable,
    steps,
    qiskitCode,
  };
}

/* -------------------------------------------------------------------------- */
/* 4. QUANTUM FOURIER TRANSFORM (QFT)                                         */
/* -------------------------------------------------------------------------- */

export function analyticalQftBasisState(qubits, x) {
  const N = 2 ** qubits;
  const invRootN = 1 / Math.sqrt(N);
  return Array.from({ length: N }, (_, k) => {
    const angle = (2 * Math.PI * x * k) / N;
    return c(invRootN * Math.cos(angle), invRootN * Math.sin(angle));
  });
}

export function buildQftSimulation(qubits, inputIndex, includeInverse = false) {
  const dimension = 2 ** qubits;
  const inputBitstring = inputIndex.toString(2).padStart(qubits, "0");
  let current = zeroStateN(qubits);
  const steps = [];

  const pushStep = (id, label, stage, detail, gateSummary) => {
    steps.push({
      id,
      label,
      stage,
      detail,
      gateSummary,
      state: current,
      probabilities: probabilitiesN(current),
    });
  };

  pushStep("zero", "Register |0…0⟩", "Initialize", "All qubits begin in the ground state.", `Reset ${qubits} qubits`);

  const preparedBits = [];
  for (let q = 0; q < qubits; q += 1) {
    if (((inputIndex >> (qubits - 1 - q)) & 1) === 1) {
      current = applySingleN(current, qubits, "X", q);
      preparedBits.push(q);
    }
  }
  pushStep(
    "prepare",
    `Encode |${inputBitstring}⟩ (x = ${inputIndex})`,
    "Input Basis",
    `Encodes classical integer x = ${inputIndex} into basis state |${inputBitstring}⟩.`,
    preparedBits.length ? `X on ${preparedBits.map((q) => `q${q}`).join(",")}` : "Identity (x = 0)"
  );

  for (let j = 0; j < qubits; j += 1) {
    current = applySingleN(current, qubits, "H", j);
    pushStep(`qft-h-${j}`, `H(q${j})`, `QFT q${j}`, `Creates binary-fraction superposition on qubit q${j}.`, `H(q${j})`);
    for (let k = j + 1; k < qubits; k += 1) {
      const denom = 2 ** (k - j);
      current = applyControlledPhaseN(current, qubits, k, j, Math.PI / denom);
      pushStep(
        `qft-cp-${j}-${k}`,
        `CP(π/${denom}) q${k}→q${j}`,
        `QFT q${j}`,
        `Adds controlled phase rotation π/${denom} conditioned on q${k}.`,
        `CP(π/${denom}, q${k}→q${j})`
      );
    }
  }

  for (let j = 0; j < Math.floor(qubits / 2); j += 1) {
    const partner = qubits - 1 - j;
    current = applySwapN(current, qubits, j, partner);
    pushStep(
      `swap-${j}`,
      `SWAP(q${j}, q${partner})`,
      "Bit Reversal",
      "Reverses qubit ordering so Fourier phases align with |q₀…qₙ₋₁⟩.",
      `SWAP(q${j}, q${partner})`
    );
  }

  if (includeInverse) {
    for (let j = Math.floor(qubits / 2) - 1; j >= 0; j -= 1) {
      current = applySwapN(current, qubits, j, qubits - 1 - j);
    }
    for (let j = qubits - 1; j >= 0; j -= 1) {
      for (let k = qubits - 1; k >= j + 1; k -= 1) {
        current = applyControlledPhaseN(current, qubits, k, j, -Math.PI / 2 ** (k - j));
      }
      current = applySingleN(current, qubits, "H", j);
    }
    pushStep(
      "iqft",
      "Inverse QFT† round-trip",
      "Verify IQFT",
      `Applying QFT† reverses all phase rotations and restores |${inputBitstring}⟩ with 100% probability.`,
      "QFT† circuit"
    );
  }

  const expectedQftState = includeInverse ? steps[1].state : analyticalQftBasisState(qubits, inputIndex);
  const fidelityWithTarget = stateFidelityN(current, expectedQftState);
  const finalProbs = probabilitiesN(current);

  const phases = current.map((amp, k) => {
    const magnitude = Math.sqrt(cAbs2(amp));
    const rawRad = magnitude > 1e-10 ? Math.atan2(amp.im, amp.re) : 0;
    const phaseRad = ((rawRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return {
      basis: k.toString(2).padStart(qubits, "0"),
      amplitude: amp,
      magnitude,
      probability: finalProbs[k],
      phaseRad,
      phaseDeg: (phaseRad * 180) / Math.PI,
    };
  });

  const qiskitLines = [
    "import numpy as np",
    "from qiskit import QuantumCircuit",
    "from qiskit.quantum_info import Statevector",
    "",
    `n = ${qubits}`,
    "qc = QuantumCircuit(n)",
    ...preparedBits.map((q) => `qc.x(${q})`),
  ];
  for (let j = 0; j < qubits; j += 1) {
    qiskitLines.push(`qc.h(${j})`);
    for (let k = j + 1; k < qubits; k += 1) {
      qiskitLines.push(`qc.cp(np.pi / ${2 ** (k - j)}, ${k}, ${j})`);
    }
  }
  for (let j = 0; j < Math.floor(qubits / 2); j += 1) {
    qiskitLines.push(`qc.swap(${j}, ${qubits - 1 - j})`);
  }
  qiskitLines.push("", "print(Statevector.from_instruction(qc))");

  return {
    qubits,
    dimension,
    inputIndex,
    inputBitstring,
    includeInverse,
    steps,
    expectedQftState,
    fidelityWithTarget,
    phases,
    qiskitCode: qiskitLines.join("\n"),
  };
}

/* -------------------------------------------------------------------------- */
/* 5. SHOR'S FACTORING ALGORITHM                                              */
/* -------------------------------------------------------------------------- */

export const SHOR_CASES = [
  { N: 15, label: "N = 15 (3 × 5)", coprimeBases: [2, 4, 7, 8, 11, 13, 14], recommendedBase: 7, recommendedCountingQubits: 4 },
  { N: 21, label: "N = 21 (3 × 7)", coprimeBases: [2, 4, 5, 8, 10, 11, 13, 16], recommendedBase: 2, recommendedCountingQubits: 5 },
  { N: 33, label: "N = 33 (3 × 11)", coprimeBases: [2, 4, 5, 7, 10, 13, 16, 20], recommendedBase: 5, recommendedCountingQubits: 5 },
  { N: 35, label: "N = 35 (5 × 7)", coprimeBases: [2, 3, 4, 6, 8, 9, 11, 12], recommendedBase: 2, recommendedCountingQubits: 5 },
];

export function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function modPow(base, exp, mod) {
  if (mod === 1) return 0;
  let result = 1;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0) {
    if ((e & 1) === 1) result = (result * b) % mod;
    e >>= 1;
    b = (b * b) % mod;
  }
  return result;
}

export function continuedFractionConvergents(numerator, denominator, maxDenominator) {
  if (denominator <= 0) return [];
  if (numerator === 0) return [{ quotient: 0, numerator: 0, denominator: 1 }];
  const out = [];
  let num = numerator;
  let den = denominator;
  let pPrev = 0;
  let pCurr = 1;
  let qPrev = 1;
  let qCurr = 0;
  while (den !== 0) {
    const q = Math.floor(num / den);
    const pNext = q * pCurr + pPrev;
    const qNext = q * qCurr + qPrev;
    if (qNext >= maxDenominator) break;
    out.push({ quotient: q, numerator: pNext, denominator: qNext });
    pPrev = pCurr;
    pCurr = pNext;
    qPrev = qCurr;
    qCurr = qNext;
    const rem = num % den;
    num = den;
    den = rem;
  }
  return out;
}

export function trueMultiplicativeOrder(a, N) {
  if (gcd(a, N) !== 1) return 0;
  let val = a % N;
  let r = 1;
  while (val !== 1 && r <= N) {
    val = (val * a) % N;
    r += 1;
  }
  return val === 1 ? r : 0;
}

function applyExactQft(state, qubits) {
  let current = state;
  for (let j = 0; j < qubits; j += 1) {
    current = applySingleN(current, qubits, "H", j);
    for (let k = j + 1; k < qubits; k += 1) {
      current = applyControlledPhaseN(current, qubits, k, j, Math.PI / 2 ** (k - j));
    }
  }
  for (let j = 0; j < Math.floor(qubits / 2); j += 1) {
    current = applySwapN(current, qubits, j, qubits - 1 - j);
  }
  return current;
}

export function buildShorSimulation(N, a, countingQubits, selectedM, workSampleIndex = 0) {
  const Q = 2 ** countingQubits;
  const g = gcd(a, N);
  const modExpSequence = Array.from({ length: Q }, (_, x) => ({ x, fx: modPow(a, x, N) }));
  const observedWorkValue = modExpSequence[Math.abs(workSampleIndex) % Q].fx;
  const periodicSupportIndices = modExpSequence.filter((row) => row.fx === observedWorkValue).map((row) => row.x);
  const truePeriod = trueMultiplicativeOrder(a, N);

  const steps = [];
  let current = zeroStateN(countingQubits);
  const pushStep = (id, label, stage, detail, gateSummary) => {
    steps.push({ id, label, stage, detail, gateSummary, state: current, probabilities: probabilitiesN(current) });
  };

  pushStep(
    "init",
    `Initialize |0…0⟩|1⟩ (N=${N}, a=${a})`,
    "Initialize",
    `Counting register has t = ${countingQubits} qubits (Q = ${Q}); work register starts in |1⟩.`,
    `|0⟩⊗${countingQubits} ⊗ |1⟩`
  );

  current = applyAllHadamards(current, countingQubits);
  pushStep(
    "superposition",
    `Superpose counting register H⊗${countingQubits}`,
    "Prepare",
    `Creates 1/√${Q} ∑|x⟩ across all ${Q} exponents.`,
    `H on q0…q${countingQubits - 1}`
  );

  pushStep(
    "modexp",
    `Modular exponentiation |x⟩|${a}^x mod ${N}⟩`,
    "Entangle",
    `Entangles counting register |x⟩ with periodic values ${a}^x mod ${N} (period r = ${truePeriod || "N/A"}).`,
    `U_{${a}, ${N}}|x⟩|1⟩`
  );

  current = normalizeStateN(current.map((_, x) => (modExpSequence[x].fx === observedWorkValue ? c(1, 0) : c(0, 0))));
  pushStep(
    "work-collapse",
    `Work register → |${observedWorkValue}⟩ (comb)`,
    "Periodic Comb",
    `Projects counting register onto periodic subset {${periodicSupportIndices.slice(0, 6).join(", ")}${periodicSupportIndices.length > 6 ? ", …" : ""}}.`,
    `Project f(x)=${observedWorkValue}`
  );

  current = applyExactQft(current, countingQubits);
  const qftProbabilities = probabilitiesN(current);
  pushStep(
    "qft",
    `Apply QFT_${Q} on counting register`,
    "Period Peaks",
    `QFT transforms spacing r into frequency peaks near integer multiples of Q/r = ${Q}/${truePeriod || "?"}.`,
    `QFT on ${countingQubits} qubits`
  );

  let defaultM = 0;
  let bestProb = -1;
  for (let m = 1; m < Q; m += 1) {
    if (qftProbabilities[m] > bestProb) {
      bestProb = qftProbabilities[m];
      defaultM = m;
    }
  }
  const sampledM =
    selectedM !== undefined && Number.isInteger(selectedM) && selectedM >= 0 && selectedM < Q ? selectedM : defaultM;

  const convergents = g > 1 ? [] : continuedFractionConvergents(sampledM, Q, N);
  let candidatePeriod = null;
  let candidateValid = false;
  let factors = null;
  let factorSummary = "";

  if (g > 1) {
    factors = [g, N / g];
    candidateValid = true;
    factorSummary = `Classical shortcut: gcd(${a}, ${N}) = ${g} → ${g} × ${N / g} = ${N}.`;
  } else if (sampledM === 0) {
    factorSummary = "Measured m = 0 (trivial peak). Sample another non-zero QFT peak m.";
  } else {
    const candidates = [];
    for (let i = convergents.length - 1; i >= 0; i -= 1) {
      const den = convergents[i].denominator;
      if (den > 1 && den < N) {
        candidates.push(den);
        if (2 * den < N) candidates.push(2 * den);
      }
    }
    for (const rCand of candidates) {
      if (modPow(a, rCand, N) === 1) {
        candidatePeriod = rCand;
        candidateValid = true;
        break;
      }
    }
    if (!candidatePeriod && convergents.length > 0) candidatePeriod = convergents[convergents.length - 1].denominator;

    if (!candidateValid || !candidatePeriod) {
      factorSummary = `Convergents for ${sampledM}/${Q} did not yield r with ${a}^r ≡ 1 (mod ${N}). Pick another peak.`;
    } else if (candidatePeriod % 2 !== 0) {
      factorSummary = `Period r = ${candidatePeriod} is odd; choose another coprime base a.`;
    } else {
      const halfPower = modPow(a, candidatePeriod / 2, N);
      if (halfPower === N - 1) {
        factorSummary = `r = ${candidatePeriod} gives ${a}^{${candidatePeriod / 2}} ≡ -1 (mod ${N}); pick another base a.`;
      } else {
        const f1 = gcd(halfPower - 1, N);
        const f2 = gcd(halfPower + 1, N);
        const nontrivial = [f1, f2].find((f) => f > 1 && f < N);
        if (nontrivial) {
          const other = N / nontrivial;
          factors = nontrivial <= other ? [nontrivial, other] : [other, nontrivial];
          factorSummary = `Success! r = ${candidatePeriod} → gcd(${a}^{${candidatePeriod / 2}}±1, ${N}) = {${f1}, ${f2}} → ${N} = ${factors[0]} × ${factors[1]}.`;
        } else {
          factorSummary = `Extracted factors were trivial for r = ${candidatePeriod}; retry with another peak.`;
        }
      }
    }
  }

  const qiskitCode = [
    "import numpy as np",
    "from fractions import Fraction",
    "from math import gcd",
    "from qiskit import QuantumCircuit",
    "",
    `N, a, t = ${N}, ${a}, ${countingQubits}`,
    "qc = QuantumCircuit(t, t)",
    "qc.h(range(t))",
    "for j in range(t):",
    "    qc.h(j)",
    "    for k in range(j + 1, t):",
    "        qc.cp(np.pi / (2 ** (k - j)), k, j)",
    "for j in range(t // 2):",
    "    qc.swap(j, t - 1 - j)",
    "qc.measure(range(t), range(t))",
  ].join("\n");

  return {
    N,
    a,
    countingQubits,
    Q,
    truePeriod,
    modExpSequence,
    observedWorkValue,
    periodicSupportIndices,
    steps,
    qftProbabilities,
    sampledM,
    convergents,
    candidatePeriod,
    candidateValid,
    factors,
    factorSummary,
    qiskitCode,
  };
}
