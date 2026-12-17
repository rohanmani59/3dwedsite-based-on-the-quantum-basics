// Scientifically accurate single-qubit & two-qubit complex linear algebra engine

export const c = (re = 0, im = 0) => ({ re, im });

export const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
export const cMul = (a, b) => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const cScale = (a, s) => ({ re: a.re * s, im: a.im * s });
export const cConj = (a) => ({ re: a.re, im: -a.im });
export const cAbs2 = (a) => a.re * a.re + a.im * a.im;
export const cAbs = (a) => Math.sqrt(cAbs2(a));

export const cExpI = (angle) => ({
  re: Math.cos(angle),
  im: Math.sin(angle),
});

const SQRT1_2 = Math.SQRT1_2;

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function normalizeState(state) {
  const norm = Math.sqrt(state.reduce((acc, amp) => acc + cAbs2(amp), 0));
  if (norm < 1e-12) return state;
  return state.map((amp) => cScale(amp, 1 / norm));
}

// Convert (theta, phi) to standard single-qubit ket [alpha, beta]
export function anglesToState(theta, phi) {
  const alpha = c(Math.cos(theta / 2), 0);
  const sinHalf = Math.sin(theta / 2);
  const beta = c(sinHalf * Math.cos(phi), sinHalf * Math.sin(phi));
  return [alpha, beta];
}

// Convert single-qubit ket [alpha, beta] to Bloch vector (x, y, z)
// Uses exact Pauli expectation values: <sigma_x>, <sigma_y>, <sigma_z>
export function stateToBloch([alpha, beta]) {
  const aConjB = cMul(cConj(alpha), beta);
  const x = clamp(2 * aConjB.re, -1, 1);
  const y = clamp(2 * aConjB.im, -1, 1);
  const z = clamp(cAbs2(alpha) - cAbs2(beta), -1, 1);
  return { x, y, z };
}

// Convert Bloch vector (x, y, z) to spherical angles (theta, phi)
export function blochToAngles({ x, y, z }, fallbackPhi = 0) {
  const r = Math.sqrt(x * x + y * y + z * z);
  const nz = r > 1e-9 ? clamp(z / r, -1, 1) : 1;
  const theta = Math.acos(nz);
  const xyMag = Math.sqrt(x * x + y * y);
  let phi = fallbackPhi;
  if (xyMag > 1e-5) {
    phi = Math.atan2(y, x);
    if (phi < 0) phi += 2 * Math.PI;
  }
  return { theta, phi };
}

// Right-handed mapping from mathematical Bloch (x, y, z) to Three.js scene (X, Y, Z)
// Bloch +Z (|0>) -> Three +Y (up)
// Bloch +X (|+>) -> Three +Z (front-left)
// Bloch +Y (|+i>) -> Three +X (right)
// Check: Bloch_X x Bloch_Y = (0,0,1) x (1,0,0) = (0,1,0) = Bloch_Z (right-handed)
export function blochToThree({ x, y, z }) {
  return [y, z, x];
}

// Apply 2x2 unitary matrix to single-qubit state
export function applySingleGate(matrix, [alpha, beta]) {
  const nextAlpha = cAdd(cMul(matrix[0][0], alpha), cMul(matrix[0][1], beta));
  const nextBeta = cAdd(cMul(matrix[1][0], alpha), cMul(matrix[1][1], beta));
  return normalizeState([nextAlpha, nextBeta]);
}

// Standard Quantum Gates (2x2 unitary matrices)
export const GATES = {
  I: {
    name: "Identity (I)",
    symbol: "I",
    summary: "Leaves the qubit state unchanged.",
    axis: "None",
    angle: "0",
    matrix: [
      [c(1, 0), c(0, 0)],
      [c(0, 0), c(1, 0)],
    ],
  },
  X: {
    name: "Pauli-X (NOT)",
    symbol: "X",
    summary: "Bit-flip gate: rotates 180° (π rad) around the X-axis. Swaps |0⟩ and |1⟩.",
    axis: "X",
    angle: "π",
    matrix: [
      [c(0, 0), c(1, 0)],
      [c(1, 0), c(0, 0)],
    ],
  },
  Y: {
    name: "Pauli-Y",
    symbol: "Y",
    summary: "Bit + phase flip: rotates 180° (π rad) around the Y-axis.",
    axis: "Y",
    angle: "π",
    matrix: [
      [c(0, 0), c(0, -1)],
      [c(0, 1), c(0, 0)],
    ],
  },
  Z: {
    name: "Pauli-Z",
    symbol: "Z",
    summary: "Phase-flip gate: rotates 180° (π rad) around the Z-axis. Leaves |0⟩ fixed, negates |1⟩.",
    axis: "Z",
    angle: "π",
    matrix: [
      [c(1, 0), c(0, 0)],
      [c(0, 0), c(-1, 0)],
    ],
  },
  H: {
    name: "Hadamard (H)",
    symbol: "H",
    summary: "Creates equal superposition: rotates 180° around the diagonal (X+Z)/√2 axis. Maps |0⟩ → |+⟩.",
    axis: "(X+Z)/√2",
    angle: "π",
    matrix: [
      [c(SQRT1_2, 0), c(SQRT1_2, 0)],
      [c(SQRT1_2, 0), c(-SQRT1_2, 0)],
    ],
  },
  S: {
    name: "Phase (S / √Z)",
    symbol: "S",
    summary: "Quarter-turn phase gate: rotates 90° (π/2 rad) around the Z-axis.",
    axis: "Z",
    angle: "π/2",
    matrix: [
      [c(1, 0), c(0, 0)],
      [c(0, 0), c(0, 1)],
    ],
  },
  T: {
    name: "T Gate (π/8)",
    symbol: "T",
    summary: "Eighth-turn phase gate: rotates 45° (π/4 rad) around the Z-axis.",
    axis: "Z",
    angle: "π/4",
    matrix: [
      [c(1, 0), c(0, 0)],
      [c(0, 0), cExpI(Math.PI / 4)],
    ],
  },
};

export function rotationGate(axis, angleRad) {
  const half = angleRad / 2;
  const cosH = Math.cos(half);
  const sinH = Math.sin(half);
  if (axis === "X") {
    return [
      [c(cosH, 0), c(0, -sinH)],
      [c(0, -sinH), c(cosH, 0)],
    ];
  }
  if (axis === "Y") {
    return [
      [c(cosH, 0), c(-sinH, 0)],
      [c(sinH, 0), c(cosH, 0)],
    ];
  }
  return [
    [cExpI(-half), c(0, 0)],
    [c(0, 0), cExpI(half)],
  ];
}

// Format a complex number nicely for UI display (removing global phase optionally)
export function formatComplex(z, decimals = 3) {
  const re = Math.abs(z.re) < 1e-4 ? 0 : z.re;
  const im = Math.abs(z.im) < 1e-4 ? 0 : z.im;
  if (re === 0 && im === 0) return "0";
  if (im === 0) return re.toFixed(decimals);
  if (re === 0) return `${im >= 0 ? "" : "-"}${Math.abs(im).toFixed(decimals)}i`;
  const sign = im >= 0 ? " + " : " - ";
  return `(${re.toFixed(decimals)}${sign}${Math.abs(im).toFixed(decimals)}i)`;
}

// Strip global phase so alpha is real non-negative (or beta real if alpha ~ 0) for clean Dirac display
export function canonicalGlobalPhase([alpha, beta]) {
  const absA = cAbs(alpha);
  if (absA > 1e-6) {
    const phase = Math.atan2(alpha.im, alpha.re);
    const inv = cExpI(-phase);
    return [cMul(alpha, inv), cMul(beta, inv)];
  }
  const absB = cAbs(beta);
  if (absB > 1e-6) {
    const phase = Math.atan2(beta.im, beta.re);
    const inv = cExpI(-phase);
    return [c(0, 0), cMul(beta, inv)];
  }
  return [alpha, beta];
}

// Basis measurement probabilities for Z, X, Y bases
export function getBasisProbabilities(state, basis = "Z") {
  const [alpha, beta] = state;
  if (basis === "X") {
    const plus = cScale(cAdd(alpha, beta), SQRT1_2);
    const minus = cScale(cSub(alpha, beta), SQRT1_2);
    return {
      labels: ["|+⟩", "|−⟩"],
      probs: [cAbs2(plus), cAbs2(minus)],
      eigenstates: [
        [c(SQRT1_2, 0), c(SQRT1_2, 0)],
        [c(SQRT1_2, 0), c(-SQRT1_2, 0)],
      ],
    };
  }
  if (basis === "Y") {
    const minusIBeta = cMul(c(0, -1), beta);
    const plusIBeta = cMul(c(0, 1), beta);
    const plusI = cScale(cAdd(alpha, minusIBeta), SQRT1_2);
    const minusI = cScale(cAdd(alpha, plusIBeta), SQRT1_2);
    return {
      labels: ["|+i⟩", "|−i⟩"],
      probs: [cAbs2(plusI), cAbs2(minusI)],
      eigenstates: [
        [c(SQRT1_2, 0), c(0, SQRT1_2)],
        [c(SQRT1_2, 0), c(0, -SQRT1_2)],
      ],
    };
  }
  return {
    labels: ["|0⟩", "|1⟩"],
    probs: [cAbs2(alpha), cAbs2(beta)],
    eigenstates: [
      [c(1, 0), c(0, 0)],
      [c(0, 0), c(1, 0)],
    ],
  };
}

// ========================
// TWO-QUBIT ENTANGLEMENT ENGINE
// State ordering: [|00>, |01>, |10>, |11>] (Qubit A = MSB, Qubit B = LSB)
// ========================

export const TWO_QUBIT_PRESETS = {
  zero00: {
    name: "|00⟩ (Separable)",
    description: "Both qubits in the ground state. Zero entanglement.",
    state: [c(1, 0), c(0, 0), c(0, 0), c(0, 0)],
  },
  phiPlus: {
    name: "|Φ⁺⟩ = (|00⟩ + |11⟩)/√2",
    description: "Bell state: measurements of A and B are always identical (00 or 11).",
    state: [c(SQRT1_2, 0), c(0, 0), c(0, 0), c(SQRT1_2, 0)],
  },
  phiMinus: {
    name: "|Φ⁻⟩ = (|00⟩ − |11⟩)/√2",
    description: "Bell state with relative π phase: correlated in Z, anti-correlated in X.",
    state: [c(SQRT1_2, 0), c(0, 0), c(0, 0), c(-SQRT1_2, 0)],
  },
  psiPlus: {
    name: "|Ψ⁺⟩ = (|01⟩ + |10⟩)/√2",
    description: "Bell state: measurements of A and B are always opposite (01 or 10).",
    state: [c(0, 0), c(SQRT1_2, 0), c(SQRT1_2, 0), c(0, 0)],
  },
  psiMinus: {
    name: "|Ψ⁻⟩ = (|01⟩ − |10⟩)/√2",
    description: "Singlet state: anti-correlated along every measurement axis (X, Y, and Z).",
    state: [c(0, 0), c(SQRT1_2, 0), c(-SQRT1_2, 0), c(0, 0)],
  },
};

export function applyGateToQubitA(matrix, [c00, c01, c10, c11]) {
  return normalizeState([
    cAdd(cMul(matrix[0][0], c00), cMul(matrix[0][1], c10)),
    cAdd(cMul(matrix[0][0], c01), cMul(matrix[0][1], c11)),
    cAdd(cMul(matrix[1][0], c00), cMul(matrix[1][1], c10)),
    cAdd(cMul(matrix[1][0], c01), cMul(matrix[1][1], c11)),
  ]);
}

export function applyGateToQubitB(matrix, [c00, c01, c10, c11]) {
  return normalizeState([
    cAdd(cMul(matrix[0][0], c00), cMul(matrix[0][1], c01)),
    cAdd(cMul(matrix[1][0], c00), cMul(matrix[1][1], c01)),
    cAdd(cMul(matrix[0][0], c10), cMul(matrix[0][1], c11)),
    cAdd(cMul(matrix[1][0], c10), cMul(matrix[1][1], c11)),
  ]);
}

export function applyCNOT_AB([c00, c01, c10, c11]) {
  return [c00, c01, c11, c10];
}

export function applyCNOT_BA([c00, c01, c10, c11]) {
  return [c00, c11, c10, c01];
}

export function applyCZ([c00, c01, c10, c11]) {
  return [c00, c01, c10, cScale(c11, -1)];
}

export function applySWAP([c00, c01, c10, c11]) {
  return [c00, c10, c01, c11];
}

// Partial trace -> reduced density matrix elements and Bloch vectors for Qubit A and Qubit B
// For pure 2-qubit state:
// rho_A = [[rho00, rho01], [rho01*, rho11]]
// rhoA_00 = |c00|^2 + |c01|^2, rhoA_11 = |c10|^2 + |c11|^2
// rhoA_01 = c00*conj(c10) + c01*conj(c11)
// Bloch_A: x = 2 Re(rhoA_01), y = -2 Im(rhoA_01) = 2 Im(rhoA_10), z = rhoA_00 - rhoA_11
export function analyzeTwoQubitState([c00, c01, c10, c11]) {
  const p00 = cAbs2(c00);
  const p01 = cAbs2(c01);
  const p10 = cAbs2(c10);
  const p11 = cAbs2(c11);

  const rhoA00 = p00 + p01;
  const rhoA11 = p10 + p11;
  const rhoA01 = cAdd(cMul(c00, cConj(c10)), cMul(c01, cConj(c11)));

  const blochA = {
    x: clamp(2 * rhoA01.re, -1, 1),
    y: clamp(-2 * rhoA01.im, -1, 1),
    z: clamp(rhoA00 - rhoA11, -1, 1),
  };

  const rhoB00 = p00 + p10;
  const rhoB11 = p01 + p11;
  const rhoB01 = cAdd(cMul(c00, cConj(c01)), cMul(c10, cConj(c11)));

  const blochB = {
    x: clamp(2 * rhoB01.re, -1, 1),
    y: clamp(-2 * rhoB01.im, -1, 1),
    z: clamp(rhoB00 - rhoB11, -1, 1),
  };

  // Concurrence C = 2 |c00*c11 - c01*c10| (exact for pure 2-qubit states)
  const det = cSub(cMul(c00, c11), cMul(c01, c10));
  const concurrence = clamp(2 * cAbs(det), 0, 1);

  // Von Neumann entanglement entropy S(rho_A) in bits (ebits)
  const rA = Math.min(1, Math.sqrt(blochA.x ** 2 + blochA.y ** 2 + blochA.z ** 2));
  const lam1 = clamp(0.5 * (1 + rA), 0, 1);
  const lam2 = clamp(0.5 * (1 - rA), 0, 1);
  const h = (p) => (p > 1e-9 ? -p * Math.log2(p) : 0);
  const entropy = clamp(h(lam1) + h(lam2), 0, 1);

  return {
    probs: [p00, p01, p10, p11],
    blochA,
    blochB,
    purityA: clamp(0.5 * (1 + rA * rA), 0.5, 1),
    concurrence,
    entropy,
  };
}

// Collapse subsystem A or B in computational Z basis and return { outcome, nextState }
export function measureSubsystem(state, target = "A") {
  const [c00, c01, c10, c11] = state;
  if (target === "A") {
    const pA0 = cAbs2(c00) + cAbs2(c01);
    const outcome = Math.random() < pA0 ? 0 : 1;
    const nextState =
      outcome === 0
        ? normalizeState([c00, c01, c(0, 0), c(0, 0)])
        : normalizeState([c(0, 0), c(0, 0), c10, c11]);
    return { outcome, nextState };
  }
  const pB0 = cAbs2(c00) + cAbs2(c10);
  const outcome = Math.random() < pB0 ? 0 : 1;
  const nextState =
    outcome === 0
      ? normalizeState([c00, c(0, 0), c10, c(0, 0)])
      : normalizeState([c(0, 0), c01, c(0, 0), c11]);
  return { outcome, nextState };
}

// Inverse of blochToThree: maps Three.js unit point [tx, ty, tz] back to Bloch (x, y, z)
export function threeToBloch([tx, ty, tz]) {
  const len = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
  return {
    x: clamp(tz / len, -1, 1),
    y: clamp(tx / len, -1, 1),
    z: clamp(ty / len, -1, 1),
  };
}

// Pure-state fidelity F = |<a|b>|^2 in [0, 1] for single-qubit or multi-qubit arrays
export function stateFidelity(stateA, stateB) {
  let overlap = c(0, 0);
  for (let i = 0; i < stateA.length; i++) {
    overlap = cAdd(overlap, cMul(cConj(stateA[i]), stateB[i]));
  }
  return clamp(cAbs2(overlap), 0, 1);
}
